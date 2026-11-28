import { NextRequest, NextResponse } from "next/server";
import {
  buildGeminiGenerationConfig,
  buildXInsightsPrompt,
  DEFAULT_GEMINI_MODEL,
  isValidXInsightFocus,
  normalizeXInsightsResponse,
  parseGeminiSseDataLine,
  verifySignedSnapshotTokenWebCrypto,
  XInsightsError,
} from "@/lib/x-insights-core";
import { XInsightFocus, XInsightsRequestPayload } from "@/types/x-insights";

export const runtime = "edge";
export const dynamic = "force-dynamic";

const JSON_NO_STORE_HEADERS = {
  "Cache-Control": "no-store, max-age=0",
};

const SSE_HEADERS = {
  "Content-Type": "text/event-stream; charset=utf-8",
  "Cache-Control": "no-store, no-transform",
  Connection: "keep-alive",
  "X-Accel-Buffering": "no",
};

const GEMINI_STREAM_TIMEOUT_MS = 55_000;
const HEARTBEAT_INTERVAL_MS = 2_500;
const PROGRESS_EMIT_STEP_CHARS = 250;

function formatSseEvent(event: string, data: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

function sanitizeUpstreamMessage(rawMessage: string, apiKey: string): string {
  let clean = rawMessage.replace(/[\u0000-\u001F\u007F]/g, " ").trim();
  if (apiKey) {
    clean = clean.split(apiKey).join("[REDACTED]");
  }
  return clean.slice(0, 180);
}

interface GeminiErrorPayload {
  error?: {
    message?: string;
  };
}

async function callGeminiStreamEndpoint(
  endpoint: string,
  apiKey: string,
  prompt: string,
  generationConfig: Record<string, unknown>,
  signal: AbortSignal
): Promise<Response> {
  return fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      contents: [
        {
          role: "user",
          parts: [{ text: prompt }],
        },
      ],
      generationConfig,
    }),
    signal,
  });
}

async function readErrorMessageSafe(res: Response, apiKey: string): Promise<string> {
  try {
    const body = (await res.clone().json()) as GeminiErrorPayload;
    const msg = body?.error?.message;
    if (typeof msg === "string" && msg.trim()) {
      return sanitizeUpstreamMessage(msg, apiKey);
    }
  } catch {
    // ignorar si no es JSON
  }
  return "";
}

export async function POST(request: NextRequest) {
  let body: (XInsightsRequestPayload & { password?: string }) | null = null;
  try {
    body = (await request.json()) as XInsightsRequestPayload & { password?: string };
  } catch {
    return NextResponse.json(
      { success: false, error: "Cuerpo JSON inválido." },
      { status: 400, headers: JSON_NO_STORE_HEADERS }
    );
  }

  const adminPassword = (process.env.NOTICUEVA_ADMIN_PASSWORD || "").trim();
  const authHeader = request.headers.get("x-admin-key") || "";
  const password = (
    authHeader ||
    (typeof body?.password === "string" ? body.password : "") ||
    ""
  ).trim();

  if (!adminPassword || !password || password !== adminPassword) {
    return NextResponse.json(
      { success: false, error: "No autorizado. Clave de redactor requerida." },
      { status: 401, headers: JSON_NO_STORE_HEADERS }
    );
  }

  const rawFocus = body?.focus ?? "auto";
  if (!isValidXInsightFocus(rawFocus)) {
    return NextResponse.json(
      {
        success: false,
        error: "Enfoque inválido. Valores permitidos: auto, postgame, tendencia, debate, hilo.",
      },
      { status: 400, headers: JSON_NO_STORE_HEADERS }
    );
  }
  const focus: XInsightFocus = rawFocus;

  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey) {
    return NextResponse.json(
      {
        success: false,
        error: "Servicio de Insights con IA no configurado en el servidor (falta GEMINI_API_KEY).",
      },
      { status: 503, headers: JSON_NO_STORE_HEADERS }
    );
  }

  const snapshot = await verifySignedSnapshotTokenWebCrypto(body?.signedContext, adminPassword);
  if (!snapshot) {
    return NextResponse.json(
      {
        success: false,
        error: "El contexto verificado LVBP falta o expiró. Recopila los datos nuevamente.",
      },
      { status: 400, headers: JSON_NO_STORE_HEADERS }
    );
  }

  const model = (process.env.GEMINI_MODEL || "").trim() || DEFAULT_GEMINI_MODEL;
  const manualContext = typeof body?.manualContext === "string" ? body.manualContext : undefined;
  const prompt = buildXInsightsPrompt(snapshot, focus, manualContext);
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:streamGenerateContent?alt=sse`;

  const encoder = new TextEncoder();
  let closed = false;
  let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  let timeoutTimer: ReturnType<typeof setTimeout> | null = null;
  let timedOut = false;
  const upstreamAbort = new AbortController();

  const cleanupTimers = () => {
    if (heartbeatTimer !== null) {
      clearInterval(heartbeatTimer);
      heartbeatTimer = null;
    }
    if (timeoutTimer !== null) {
      clearTimeout(timeoutTimer);
      timeoutTimer = null;
    }
  };

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const enqueueRaw = (text: string) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(text));
        } catch {
          closed = true;
        }
      };

      const onRequestAbort = () => {
        upstreamAbort.abort();
      };
      request.signal?.addEventListener("abort", onRequestAbort, { once: true });

      timeoutTimer = setTimeout(() => {
        timedOut = true;
        upstreamAbort.abort();
      }, GEMINI_STREAM_TIMEOUT_MS);

      heartbeatTimer = setInterval(() => {
        enqueueRaw(": ping\n\n");
      }, HEARTBEAT_INTERVAL_MS);

      try {
        enqueueRaw(formatSseEvent("status", { message: "Conectando con Gemini..." }));

        let res = await callGeminiStreamEndpoint(
          endpoint,
          apiKey,
          prompt,
          buildGeminiGenerationConfig(model, true),
          upstreamAbort.signal
        );

        if (res.status === 400) {
          const errMsg = await readErrorMessageSafe(res, apiKey);
          if (/thinking/i.test(errMsg)) {
            if (/minimal|thinkingLevel|INVALID_ARGUMENT/i.test(errMsg)) {
              res = await callGeminiStreamEndpoint(
                endpoint,
                apiKey,
                prompt,
                buildGeminiGenerationConfig(model, true, "low"),
                upstreamAbort.signal
              );
            }
            if (res.status === 400) {
              const errMsg2 = await readErrorMessageSafe(res, apiKey);
              if (/thinking/i.test(errMsg2)) {
                res = await callGeminiStreamEndpoint(
                  endpoint,
                  apiKey,
                  prompt,
                  buildGeminiGenerationConfig(model, false),
                  upstreamAbort.signal
                );
              }
            }
          }
        }

        if (res.status === 401 || res.status === 403) {
          enqueueRaw(
            formatSseEvent("error", {
              error: "La clave de Gemini API fue rechazada o no tiene permisos (401/403).",
              status: 502,
            })
          );
          return;
        }

        if (res.status === 429) {
          enqueueRaw(
            formatSseEvent("error", {
              error:
                "Límite de solicitudes alcanzado en Gemini API (429). Intenta nuevamente en unos segundos.",
              status: 429,
            })
          );
          return;
        }

        if (!res.ok) {
          const detail = await readErrorMessageSafe(res, apiKey);
          const suffix = detail ? ` — ${detail}` : "";
          enqueueRaw(
            formatSseEvent("error", {
              error: `Error al consultar Gemini API (HTTP ${res.status}, modelo ${model})${suffix}`,
              status: 502,
            })
          );
          return;
        }

        if (!res.body) {
          enqueueRaw(
            formatSseEvent("error", {
              error: "Gemini no devolvió flujo de respuesta.",
              status: 502,
            })
          );
          return;
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder("utf-8");
        let buffer = "";
        let fullText = "";
        let lastEmittedChars = 0;
        let lastFinishReason: string | undefined;

        const processLine = (rawLine: string) => {
          const parsed = parseGeminiSseDataLine(rawLine);
          if (!parsed) return;

          if (parsed.finishReason) {
            lastFinishReason = parsed.finishReason;
          }

          if (parsed.errorMessage) {
            throw new XInsightsError(
              "UPSTREAM_ERROR",
              `Error en stream de Gemini: ${sanitizeUpstreamMessage(parsed.errorMessage, apiKey)}`,
              502
            );
          }

          if (parsed.finishReason === "SAFETY") {
            throw new XInsightsError(
              "INVALID_RESPONSE",
              "La generación fue bloqueada por los filtros de seguridad de Gemini.",
              502
            );
          }

          if (parsed.textDelta) {
            fullText += parsed.textDelta;
            if (
              lastEmittedChars === 0 ||
              fullText.length - lastEmittedChars >= PROGRESS_EMIT_STEP_CHARS
            ) {
              lastEmittedChars = fullText.length;
              enqueueRaw(formatSseEvent("progress", { chars: fullText.length }));
            }
          }
        };

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          let newlineIdx = buffer.indexOf("\n");
          while (newlineIdx !== -1) {
            const line = buffer.slice(0, newlineIdx).replace(/\r$/, "");
            buffer = buffer.slice(newlineIdx + 1);
            processLine(line);
            newlineIdx = buffer.indexOf("\n");
          }
        }

        const tail = decoder.decode();
        if (tail) buffer += tail;
        if (buffer.trim()) {
          for (const remainingLine of buffer.split(/\r?\n/)) {
            processLine(remainingLine);
          }
        }

        const trimmedText = fullText.trim();
        if (!trimmedText) {
          throw new XInsightsError(
            "INVALID_RESPONSE",
            "Gemini devolvió una respuesta vacía.",
            502
          );
        }

        if (fullText.length > lastEmittedChars) {
          enqueueRaw(formatSseEvent("progress", { chars: fullText.length }));
        }

        const normalized = normalizeXInsightsResponse(
          trimmedText,
          snapshot,
          focus,
          model,
          false,
          { finishReason: lastFinishReason, chars: trimmedText.length }
        );
        enqueueRaw(formatSseEvent("result", { success: true, data: normalized }));
      } catch (err) {
        if (timedOut || (err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError"))) {
          enqueueRaw(
            formatSseEvent("error", {
              error: "Tiempo de espera agotado al consultar Gemini API. Intenta de nuevo.",
              status: 504,
            })
          );
        } else if (err instanceof XInsightsError) {
          enqueueRaw(
            formatSseEvent("error", {
              error: err.message,
              status: err.status,
            })
          );
        } else {
          const message =
            err instanceof Error && err.message
              ? sanitizeUpstreamMessage(err.message, apiKey)
              : "Error inesperado al generar insights con Gemini.";
          enqueueRaw(formatSseEvent("error", { error: message, status: 502 }));
        }
      } finally {
        request.signal?.removeEventListener("abort", onRequestAbort);
        cleanupTimers();
        if (!closed) {
          closed = true;
          try {
            controller.close();
          } catch {
            // ignorar si ya fue cerrado
          }
        }
      }
    },
    cancel() {
      closed = true;
      cleanupTimers();
      upstreamAbort.abort();
    },
  });

  return new NextResponse(stream, {
    status: 200,
    headers: SSE_HEADERS,
  });
}
