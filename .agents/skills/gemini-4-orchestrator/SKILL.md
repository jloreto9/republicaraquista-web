---
name: gemini-4-orchestrator
description: >-
  Orquesta flujos multi-agente y multi-paso con el patrón de 3 roles de Google Cloud Gemini 4
  para ahorrar tokens en Antigravity y Gemini API: Neon (planificador y verificador),
  Helium (worker rápido y paralelo que sustituye a Hydrogen) y Carbon (worker profundo long-horizon).
  Activar cuando el usuario quiera planear/delegar tareas complejas gastando menos tokens,
  configurar subagentes con modelos óptimos, usar Orchestrator o implementar la Interactions API
  con Neon/Helium/Carbon.
---

# Gemini 4 Orchestrator — Neon / Helium / Carbon

> Adaptación directa de las 4 guías oficiales *Google Cloud — Gemini 4 Agents* (Dic 2026), **aplicando Gemini Helium (`gemini-helium`) en todos los puntos donde la guía original indicaba Hydrogen**.

---

## 1. Arquitectura de 3 Asientos (Resumen Operativo)

```text
Usuario / Prompt
   │
   ▼
[1. NEON — Planner]  (Gemini Neon High | XHigh solo multi-archivo complejo)
   │  Escribe plan numerado (3–6 pasos): dueño, archivos permitidos, check
   ├──► Pasos independientes ──► [2. HELIUM — Worker A/B/C en paralelo]
   │                               (Gemini Helium Low/Medium/High, 1 paso acotado c/u)
   └──► Paso más difícil ──────► [3. CARBON — Deep Worker]
                                   (Gemini Carbon Medium/High, sin XHIGH)
   │
   ▼
[Join + estado estructurado: previous_step / plan / next_step]
   │
   ▼
[4. NEON — Verifier]  (pass / revise con fix exacto)
```

---

## 2. Tabla de Selección de Modelo y Pensamiento

| Caso de uso | En Antigravity (`invoke_subagent` → `Model`) | En API (`model`) | `thinking_level` | Notas de ahorro |
|---|---|---|---|---|
| Routing, clasificación, extracción masiva | `Gemini Helium (Low)` | `gemini-helium` | `LOW` | Mínimo gasto en razonamiento |
| Paso de código acotado, tool calls con latencia sensible | `Gemini Helium (Medium)` | `gemini-helium` | `MEDIUM` | Mejor relación velocidad/costo |
| Paso acotado con lógica moderada | `Gemini Helium (High)` | `gemini-helium` | `HIGH` | Default de Helium |
| Planificar (3–6 pasos) y verificar resultados | `Gemini Neon (High)` | `gemini-4-neon` | `HIGH` | Default recomendado en loops con tools |
| Refactor/diseño multi-archivo muy complejo | `Gemini Neon (XHigh)` | `gemini-4-neon` | `XHIGH` | Ganarse el uso de XHIGH; no usarlo por defecto |
| Routing/triaje desde el planificador | `Gemini Neon (Low)` | `gemini-4-neon` | `LOW` | Evita pensar de más en clasificación |
| Coding profundo, Q&A documental, tool use complejo | `Gemini Carbon (Medium)` | `gemini-4-carbon` | `MEDIUM` | Default de Carbon |
| Arquitectura multi-archivo, migraciones, seguridad | `Gemini Carbon (High)` | `gemini-4-carbon` | `HIGH` | Carbon **no tiene `XHIGH`** |

**Reglas compartidas (Neon / Helium / Carbon):**
- Ventana compartida `input + output`: **1,048,576 tokens**.
- **Cache implícito** en prefijos estables ≥ **4,096 tokens**: no alteres el prefijo estático ni el orden de instrucciones entre turnos.
- Los tokens de razonamiento cuentan dentro de `max_output_tokens`.
- En `gemini-4-neon` y `gemini-4-carbon`: `thinking_budget` y `MINIMAL` devuelven **HTTP 400** (no usarlos). En `gemini-helium`, usa `LOW`/`MEDIUM`/`HIGH`/`XHIGH` según la tabla y da forma a la salida con `response_schema`, no con `temperature`.
- En Antigravity **App/IDE**, también puedes elegir el selector nativo **Orchestrator (Neon)** u **Orchestrator (Carbon)** para que el entorno haga el split planificador → ejecutor automáticamente.

---

## 3. Prompts Canónicos (Listos para Copiar / Delegar)

### A. Seat 1 — Planner / Verifier (`Gemini Neon (High)`)

```text
Eres el planificador y verificador. Lee la tarea y los archivos adjuntos, luego escribe un plan numerado de 3 a 6 pasos.
Para cada paso indica:
- dueño (`worker` = Helium, o `deep_job` = Carbon),
- archivos exactos que puede tocar (disjuntos si corren en paralelo),
- check concreto que demuestra que está terminado.
No edites archivos en esta fase.
Cuando los workers reporten, verifica cada paso y responde únicamente `pass` o `revise` con el fix exacto.
```

### B. Seat 2 — Scoped Fast Worker (`Gemini Helium (Medium)` / `(Low)` / `(High)`)

```text
Eres worker <A/B/C>. Ejecuta el paso <N> del plan y nada más.
Puedes leer/editar únicamente: <glob o lista exacta de archivos>.
Check de aceptación: <comando o aserción concreta>.
Devuelve únicamente JSON con este esquema:
{
  "step": <N>,
  "files_changed": [],
  "commands_run": [],
  "result": "pass" | "fail",
  "notes": "resumen conciso sin logs crudos"
}
Si una llamada a herramienta falla dos veces seguidas, detente y reporta exactamente qué falló (no sigas reintentando).
```

### C. Seat 3 — Deep Long-Horizon Worker (`Gemini Carbon (Medium)` / `(High)`)

```text
Eres el deep worker. Usa los archivos del repositorio y el plan para resolver el paso <N> (<título>).
Mapea dependencias, compara dos enfoques y devuelve etapas con un check de aceptación por cada una.
Lista cada supuesto que cambiaría el plan.
No edites archivos hasta que el planificador apruebe el enfoque.
```

*(Si el paso es de implementación aprobada, reemplaza la última línea por los archivos exactos permitidos y el check de aceptación).*

---

## 4. Esquemas Estructurados y Recetas SDK (`google-genai`)

### Esquema `update` (log de estado en lugar de texto suelto)

```json
{
  "name": "update",
  "parameters": {
    "type": "OBJECT",
    "properties": {
      "previous_step": { "type": "STRING" },
      "plan": { "type": "STRING" },
      "next_step": { "type": "STRING" }
    },
    "required": ["previous_step", "plan", "next_step"]
  }
}
```

### Encadenamiento Interactions API (Neon → Helium, sin reenviar el plan)

```python
from google import genai

client = genai.Client()

# 1. Neon planea y guarda estado en servidor
plan = client.interactions.create(
    model="gemini-4-neon",
    input=task,
    store=True,
)

# 2. Helium ejecuta el paso 1 reutilizando el plan vía previous_interaction_id
# Nota: tools, system_instruction y generation_config son por interacción;
# re-especifícalos si aplican.
step = client.interactions.create(
    model="gemini-helium",
    input="Ejecuta el paso 1 del plan y nada más.",
    previous_interaction_id=plan.id,
)
```

### Configuración de Worker Helium con `GenerateContentConfig`

```python
from google.genai import types
from pydantic import BaseModel

class StepReport(BaseModel):
    step: int
    files_changed: list[str]
    commands_run: list[str]
    result: str  # "pass" | "fail"
    notes: str

config = types.GenerateContentConfig(
    thinking_config=types.ThinkingConfig(thinking_level="MEDIUM"),
    response_mime_type="application/json",
    response_schema=StepReport,
    # Sin temperature ni thinking_budget
)
```

### Trabajo profundo con Long Decode (Carbon, hasta 1,048,576 tokens)

```python
# Requiere API v1beta1 para decodes largos (> 65,536 streaming / > 32,768 no streaming)
job = client.interactions.create(
    model="gemini-4-carbon",
    input=deep_step,
    store=True,
    background=True,
)
# No cambies model, system_instruction, thinking_level ni declaraciones de tools
# entre segmentos de continuación (devuelve HTTP 400).
```

### Reglas de Llamadas a Herramientas y Multimedia
- **Resultados como tool output:** devuelve PDFs, archivos de Office, imágenes, audio y video dentro de `FunctionResponse` (tool result), no como un nuevo turno de usuario. El video permanece estático hasta usar `media_processing="agentic"`.
- **Parallel calls limpias:** en turnos paralelos, solo el primer `functionCall` lleva `thought_signature`; conserva todas las llamadas en un turno del modelo y todas las respuestas en un solo turno de usuario con `id`, `name` y orden coincidentes (si no → HTTP 400).

---

## 5. Checklist de Higiene de Tokens en Antigravity

1. **Cuándo NO delegar:** si la tarea cabe en 1–2 ediciones o lecturas, hazla directo en el turno actual. Abrir subagentes también carga reglas base.
2. **Usa `/compact`** cuando una conversación supere ~10–15 intercambios extensos o antes de iniciar un tema nuevo (o abre una conversación nueva).
3. **Audita reglas `always_on` y plugins activos:** cada KB de reglas activas se paga en **todos** los turnos. Desactiva plugins/MCPs que no uses en la sesión y mueve guías largas a skills bajo demanda.
4. **Lee rangos exactos** (`StartLine`/`EndLine`) en archivos grandes en lugar de volcar archivos enteros repetidamente.
