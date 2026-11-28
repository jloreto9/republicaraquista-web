# Spec 040: Generador Admin de Insights para X (𝕏) con Gemini (`gemini-3.8-flash`) y Tarjeta Dato PNG

**Slug:** `040-admin-x-insights-gemini`  
**Autor:** Spec-Kit Swarm & Jorge Leonardo Loreto  
**Fecha:** 2026-11-28  
**Estado:** Especificado (Fase 1 de Spec-Kit)  
**Relacionados:** [Spec 027](file:///c:/Users/Administrator/Projets/republicaraquista-web/specs/027-admin-lineup-card-generator/spec.md) · [`src/app/api/noticueva/route.ts`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/app/api/noticueva/route.ts) · [`src/lib/noticueva-service.ts`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/lib/noticueva-service.ts) · [`src/lib/x-insights-core.ts`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/lib/x-insights-core.ts) · [`src/app/api/noticueva/x-insights/stream/route.ts`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/app/api/noticueva/x-insights/stream/route.ts) · [`src/components/noticueva/noticueva-admin.tsx`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/components/noticueva/noticueva-admin.tsx) · [`src/lib/probabilidades-card-canvas.ts`](file:///c:/Users/Administrator/Projets/republicaraquista-web/src/lib/probabilidades-card-canvas.ts)

---

## 1. Contexto y Problema

El equipo editorial de **REPUBLICARAQUISTAPP** gestiona diariamente la cuenta `@RepubCaraquista` en X (antes Twitter) desde el panel administrativo `/admin` (`NotiCuevaAdmin`). Aunque ya existen herramientas de publicación de notas (`NotiCueva`), tarjetas de alineación (`Tarjeta Lineup`) y notificaciones (`Web Push`), el flujo para redactar publicaciones e hilos de alto enganche sobre **Leones del Caracas** y la **LVBP** carecía de asistencia integrada:

1. **Ausencia de síntesis editorial basada en datos reales del ecosistema:** Redactar tuits e hilos requería cruzar manualmente estadísticas de equipo, rachas, último juego, líderes ofensivos/pitcheo, historial frente a rivales y tabla de posiciones.
2. **Riesgo de alucinaciones y violaciones de reglas del dominio:** Usar un LLM genérico sin contexto estructurado ni guardrails podía inventar cifras, usar métricas Statcast inexistentes en la LVBP, mencionar términos prohibidos (`ELO`, `sabermétrico/a/sabermetría`) o atribuir erróneamente la sede de los Leones fuera del **Estadio Monumental Simón Bolívar (Caracas)**.
3. **Falta de estudio visual compacto para X (`1200×675` y `1080×1080`):** No existía un generador directo desde `/admin` para convertir el dato principal de un borrador en una **Tarjeta Dato 𝕏 (PNG)** lista para adjuntar al tuit o hilo.

---

## 2. Requerimientos Funcionales

### RF-01: Contratos Compartidos y Configuración de Entorno (`.env.example`, `src/types/x-insights.ts`)
- Actualizar `.env.example` preservando todas las variables existentes y agregando:
  - `GEMINI_API_KEY=tu-api-key-de-google-ai-studio`
  - `GEMINI_MODEL=gemini-3.8-flash`
- Definir e exportar en `src/types/x-insights.ts` el contrato compartido:
  - `XInsightFocus = "auto" | "postgame" | "tendencia" | "debate" | "hilo"`
  - `XInsightCardVisualData`: `{ kicker: string; headline: string; primaryStatValue: string; primaryStatLabel: string; comparisonText: string; sourceFooter: string }`
  - `XInsightDraft`: `{ id: string; angleLabel: string; format: "single" | "thread"; tweets: string[]; backingFact: string; engagementHook: string; pollOptions?: string[]; cardSuggestion: XInsightCardVisualData }`
  - `XInsightsContextSummary`: `{ leonesRecord: string; leonesPosition: number; streak: string; lastGameHeadline: string }`
  - `SignedLvbpContextToken`: `{ payload: string; expiresAt: number; sig: string }`
  - `XInsightsRequestPayload`: `{ focus?: XInsightFocus; manualContext?: string; forceRefresh?: boolean; season?: number; signedContext?: SignedLvbpContextToken }`
  - `XInsightsResponseData`: `{ season: number; model: string; generatedAt: string; focus: XInsightFocus; cached: boolean; contextSummary: XInsightsContextSummary; drafts: XInsightDraft[] }`

### RF-02: Núcleo Edge-Safe, Contexto LVBP y Cliente Gemini (`src/lib/x-insights-core.ts`, `src/lib/x-insights-service.ts`)
- Desacoplar en `src/lib/x-insights-core.ts` toda la lógica pura 100% compatible con Edge Runtime y Node.js (cero imports de `node:*`, `fs`, `supabase`, `noticueva-service` ni `Buffer`) y re-exportarla desde `src/lib/x-insights-service.ts`:
  - `buildXInsightsPrompt(snapshot, focus, manualContext?)`:
    - Estructura el prompt con delimitadores XML explícitos: `<role>`, `<constraints>`, `<focus_directive>`, `<verified_data>` y `<manual_context>`.
    - Compacta el snapshot (`compactSnapshotForPrompt`) y sanitiza caracteres de control/inyección recortando `manualContext` a un máximo de **400 caracteres**.
    - Incluye reglas explícitas: sede oficial de Leones en el **Estadio Monumental Simón Bolívar (Caracas)**, prohibición absoluta de inventar cifras fuera de `<verified_data>`, prohibición de mencionar métricas Statcast/Hawk-Eye (`Exit Velocity`, `Launch Angle`, `Barrels`, `Sprint Speed`), prohibición de usar `"ELO"` o `"sabermétrico/sabermétrica/sabermetría"`, voz deportiva en español para `@RepubCaraquista` con ganchos fuertes, CTAs de debate/encuesta y límite de `<= 280` caracteres por tuit en `tweets[]`.
  - `normalizeXInsightsResponse(rawText, snapshot, focus, model, cached)`:
    - Limpia cercas Markdown (` ```json ... ``` `) si el modelo las emite y parsea JSON de manera segura.
    - Elimina o sustituye términos prohibidos (`sabermétrico`, `sabermétrica`, `sabermetría`, `ELO`, términos Statcast) en los campos textuales devueltos.
    - Garantiza que cada elemento de `tweets[]` respete `<= 280` caracteres (truncado limpio con resguardo).
    - Provee fallbacks defensivos para `cardSuggestion`, `contextSummary` y campos parciales.
  - `buildGeminiGenerationConfig(model, includeThinkingConfig)`: configura `temperature: 0.75`, `maxOutputTokens: 4096`, `responseMimeType: "application/json"`, `responseSchema` y `thinkingConfig` liviano según familia (`gemini-3*` / `gemini-2.5*`).
  - `verifySignedSnapshotTokenWebCrypto(token, secret)`: verifica en Edge Runtime la firma HMAC-SHA256 y expiración de `SignedLvbpContextToken` mediante `globalThis.crypto.subtle` y `TextDecoder` UTF-8 (comparación constant-time sin `Buffer`), 100% compatible con `createSignedSnapshotToken` de `node:crypto`.
  - `parseGeminiSseDataLine(line)`: parsea líneas `data: {...}` de `streamGenerateContent?alt=sse` devolviendo `{ textDelta, finishReason?, errorMessage? } | null`.
- Implementar en `src/lib/x-insights-service.ts` `collectLvbpContextSnapshot(season)` mediante `Promise.allSettled` con caché en memoria (3 min), `withSoftTimeout` para WPA y valores de respaldo defensivos para que el fallo parcial de una fuente nunca aborte la generación. Debe consolidar datos reales de:
  - `getStandings` (`src/lib/supabase.ts`)
  - `getLeonesAdvancedStats`, `getLastGameDetail`, `getRecentTrends`, `getCaracasTeamLeaders`, `getHeadToHeadRecords` (`src/lib/leones-stats-service.ts`)
  - `getStreaksData` (`src/lib/streaks-service.ts`)
  - `getCollectiveStats` (`src/lib/collective.ts`)
  - `fetchSeasonWpaLeaders` (`src/lib/wpa-engine.ts`)
  - Tabla de posiciones y comparativa colectiva de los 8 equipos de la LVBP.
- Mantener `createSignedSnapshotToken`, `verifySignedSnapshotToken`, caché en memoria (`Map`) con TTL de 5 minutos indexado por `season:focus:normalizedManualContext`, `clearXInsightsCache()` y `generateXInsightsWithGemini(options)` (usando `x-goog-api-key` en cabecera, `AbortSignal.timeout(25000)` y errores claros en español).

### RF-03: Flujo en 2 Pasos y Streaming SSE Edge (`src/app/api/noticueva/x-insights/route.ts`, `src/app/api/noticueva/x-insights/stream/route.ts`)
Para evitar timeouts HTTP 504 en funciones serverless no-streaming de Vercel cuando Gemini demora >10s generando el JSON:
- **Paso 1 — `GET /api/noticueva/x-insights`** (`dynamic = "force-dynamic"`, `maxDuration = 300`):
  - Valida `x-admin-key` contra `NOTICUEVA_ADMIN_PASSWORD` (`401` fail-closed).
  - Ejecuta `collectLvbpContextSnapshot(season)`, deriva `contextSummary` y firma `signedContext` (`createSignedSnapshotToken` con TTL 5 min), respondiendo `{ success: true, data: { season, contextSummary, signedContext } }` con `Cache-Control: no-store, max-age=0`.
  - Conserva `POST /api/noticueva/x-insights` (`maxDuration = 300`) con cooldown de 4s por IP (`429 Retry-After`), validación de `focus` (`400`) y `GEMINI_API_KEY` (`503`).
- **Paso 2 — `POST /api/noticueva/x-insights/stream`** (`runtime = "edge"`, `dynamic = "force-dynamic"`):
  - Valida `x-admin-key` (o `body.password`) contra `process.env.NOTICUEVA_ADMIN_PASSWORD` (`401`), `focus` (`400`), `GEMINI_API_KEY` (`503`) y `signedContext` vía `verifySignedSnapshotTokenWebCrypto` (`400` si falta o expiró).
  - Abre inmediatamente un `ReadableStream` SSE (`Content-Type: text/event-stream; charset=utf-8`, `Cache-Control: no-store, no-transform`, `Connection: keep-alive`, `X-Accel-Buffering: no`) logrando TTFB < 50ms:
    - Emite `event: status` (`{"message":"Conectando con Gemini..."}`) al instante y heartbeat `: ping` cada 2500ms.
    - Consume `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse` con `x-goog-api-key` y timeout de `55_000ms` (reintentando una vez sin `thinkingConfig` si Gemini responde `400` por `thinking`).
    - Emite `event: progress` (`{"chars": N}`), normaliza el JSON acumulado con `normalizeXInsightsResponse` y emite `event: result` (`{"success": true, "data": XInsightsResponseData}`) o `event: error` (`{"error": string, "status"?: number}`) sin devolver páginas HTML de error.

### RF-04: Motor Canvas Tarjeta Dato 𝕏 (`src/lib/x-insight-card-canvas.ts`)
- Exportar `XInsightCardFormat = "landscape" | "square"`:
  - `"landscape"`: `1200×675` (feed panorámico de X).
  - `"square"`: `1080×1080` (formato cuadrado 1:1).
- Exportar `renderXInsightCardOnCanvas(canvas, cardData, format)` y `generateXInsightCardBlob(cardData, format)`.
- Diseño editorial deportivo limpio: capas planas navy `#070B19` / `#002D62`, bordes nítidos de `1px` en `#1E2B4D`, acento dorado Caracas `#FDB827`, cifras principales con `tabular-nums`, ajuste automático de líneas, logo oficial `/assets/logo.png` (carga CORS-safe) y pie `@RepubCaraquista`. Cero brillo neón artificial y cero menciones prohibidas.

### RF-05: Panel Admin `Insights 𝕏 (IA)` y Pestañas en `/admin` (`src/components/admin/x-insights-panel.tsx`, `src/components/noticueva/noticueva-admin.tsx`)
- En `NotiCuevaAdmin` (Vista 2 autenticada), agregar un selector limpio de 4 pestañas inmediatamente debajo de la barra de bienvenida:
  - `"NotiCueva"` (activa por defecto) | `"Insights 𝕏 (IA)"` | `"Tarjeta Lineup"` | `"Web Push"`
  - Preservar sin regresiones todo el estado y comportamiento existente del editor/publicaciones de NotiCueva, `<LineupCardGeneratorPanel adminPassword={password} />` y `<PushBroadcastPanel adminPassword={password} />`.
- En `XInsightsPanel` (`{ adminPassword: string }`):
  - Selector de enfoque en pills (`"Automático"`, `"Postgame"`, `"Tendencia / Dato"`, `"Debate / Polémica"`, `"Hilo 3-4 tuits"`), input opcional de contexto manual (máx. 400 caracteres), botón principal `"Generar Insights para 𝕏"` y botón `"Regenerar"` (`forceRefresh: true`).
  - Flujo cliente en 2 pasos con `AbortController` (`useRef`, cancelación al desmontar o relanzar):
    1. `GET /api/noticueva/x-insights` (`x-admin-key: adminPassword`) recopila y cachea `signedContext` en `signedContextRef` (`Recopilando datos LVBP...`). Si el stream devuelve HTTP `400` por token expirado, limpia `signedContextRef` y reintenta 1 vez con contexto fresco.
    2. `POST /api/noticueva/x-insights/stream` (`Accept: text/event-stream`, `x-admin-key: adminPassword`) consume el stream SSE (`status`, `progress`, `result`, `error`, ignorando heartbeats `: ping`), actualizando `loadingStage` tanto en el botón principal como en `Regenerar`.
  - Mostrar barra compacta de resumen de contexto (récord, posición, racha, último juego) y 3–4 tarjetas editables con:
    - Badge de ángulo y formato (`"Post Único"` / `"Hilo N tuits"`).
    - `textarea` editable por tuit con contador de caracteres en vivo (`N / 280`, color de advertencia si supera 280).
    - `"Dato de respaldo verificado"` y `"Sugerencia de encuesta / CTA"` con botón para copiar opciones.
    - Acciones rápidas: `"Copiar texto"`, `"Abrir en 𝕏"` (`https://x.com/intent/tweet?text=...`) y `"Usar en Tarjeta PNG"`.
  - Estudio opcional inline/colapsable `"Tarjeta Dato 𝕏 (PNG)"`: toggle de formato (`1200×675` / `1080×1080`), inputs editables en vivo (`kicker`, `headline`, `primaryStatValue`, `primaryStatLabel`, `comparisonText`), vista previa `<canvas>`, y botones de **Descargar PNG** y **Copiar Imagen**.
  - Persistir el último `XInsightsResponseData` en `sessionStorage` (`"noticueva_x_insights_cache"`) para no perder borradores al cambiar de pestaña en `/admin`.

---

## 3. Invariantes y Guardrails Obligatorios

1. **Idioma y Copy Deportivo Limpio (`GEMINI.md` §1.1):** 100% en español deportivo directo; **cero ocurrencias** de `"sabermétrico"`, `"sabermétrica"`, `"sabermetría"` ni `"ELO"` en UI, tarjetas PNG, prompts o respuestas normalizadas.
2. **Prohibición Estricta de Statcast en LVBP (`GEMINI.md` §1.1):** Prohibido promover o mostrar métricas Hawk-Eye/Statcast (`Exit Velocity`, `Launch Angle`, `Barrels`, `Sprint Speed`).
3. **Sede Oficial de Leones del Caracas:** El estadio de local de Leones del Caracas es **Estadio Monumental Simón Bolívar (Caracas)**, nunca otros parques antiguos ni estadios de rivales.
4. **Cero Inventiva Numérica:** Los tuits y tarjetas deben fundamentarse exclusivamente en los datos verificados de `<verified_data>`.
5. **Seguridad de Credenciales y API (`CLAUDE.md` §13):**
   - `GEMINI_API_KEY` solo se lee en servidor y se envía en la cabecera `x-goog-api-key` (nunca en query string ni en bundles cliente).
   - `POST /api/noticueva/x-insights` valida `x-admin-key` de forma fail-closed contra `NOTICUEVA_ADMIN_PASSWORD`.
6. **Acceso Defensivo y Timeouts:** `Promise.allSettled` con fallbacks seguros para fuentes internas y `AbortSignal.timeout(25000)` para llamadas a Gemini.

---

## 4. Criterios de Aceptación

1. **CA-01 (Prompt Builder):** `buildXInsightsPrompt` incluye los bloques `<role>`, `<constraints>`, `<focus_directive>`, `<verified_data>` y `<manual_context>`, declara la regla del Estadio Monumental Simón Bolívar, prohíbe Statcast/ELO/sabermetría y sanea/trunca `manualContext` a `<= 400` caracteres.
2. **CA-02 (Normalizador Defensivo):** `normalizeXInsightsResponse` procesa JSON válido o envuelto en cercas Markdown, garantiza tuits `<= 280` caracteres, limpia términos prohibidos si el modelo los emite y aplica fallbacks seguros ante campos parciales.
3. **CA-03 (Cliente Gemini y Caché):** Con `globalThis.fetch` mockeado, `generateXInsightsWithGemini` solicita `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent`, envía `x-goog-api-key` en header (no en URL), configura `responseMimeType: "application/json"`, maneja clave faltante / `429` / `401` / timeout, reutiliza caché en memoria y la omite cuando `forceRefresh=true`.
4. **CA-04 (Endpoint `/admin`, Canvas y Navegación por Pestañas):** `/api/noticueva/x-insights` aplica auth fail-closed, cooldown de 4s y códigos `401`/`400`/`429`/`503`/`200`; `x-insight-card-canvas.ts` genera tarjetas `1200×675` y `1080×1080`; `NotiCuevaAdmin` expone las 4 pestañas sin regresiones en las vistas existentes.
5. **CA-05 (Pruebas, Lint y Compilación):** `npx tsx src/lib/__tests__/x-insights.test.ts` y `npx tsx src/lib/__tests__/lineup-card.test.ts` pasan al 100%, `npx eslint` sobre los archivos nuevos/modificados pasa sin errores y `npm run build` compila limpio.
6. **CA-06 (Compatibilidad Node -> Edge WebCrypto y Streaming SSE):** `verifySignedSnapshotTokenWebCrypto` valida tokens generados por `createSignedSnapshotToken` preservando UTF-8 (tildes y `Ñ`) y rechaza firmas alteradas o tokens expirados; `parseGeminiSseDataLine` procesa chunks SSE, heartbeats, `[DONE]` y errores; `POST /api/noticueva/x-insights/stream` emite `text/event-stream` con `status`, `progress` y `result` o `event: error` ante HTTP `429`/`500` de Gemini sin devolver HTML.
