<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Contexto y Reglas del Proyecto (`republicaraquista-web`)

> Fuente única de verdad para agentes locales y **Remote Agents** (`CLAUDE.md` importa este archivo con `@AGENTS.md`).

### 1. Invariantes del Dominio LVBP
- **Convención de Temporada:** La temporada 2025–2026 se almacena como `season=2025`; la temporada 2026–2027 como `season=2026`. No confundir con año calendario.
- **Esquema Supabase fijo:** No alterar esquemas de tablas (`batting_stats`, `pitching_stats`, `games`, `teams`, `players`) sin migración downstream coordinada.
- **Métricas avanzadas:** Para wOBA, FIP, xERA, xwOBA y BABIP, documentar siempre la fórmula y el año de las constantes usadas.
- **Prohibición estricta de Statcast en LVBP:** La LVBP no cuenta con Hawk-Eye/Statcast. Prohibido incluir métricas o badges de *Exit Velocity*, *Launch Angle*, *Barrels* o *Sprint Speed*. Usar modelo determinístico BIS para Spray Charts y PBP para pitcheo.
- **Idioma y tono:** Interfaz 100% en **español** (labels, tooltips, errores). Prohibido usar "sabermétrico/a", "sabermetría" o jerga corporativa en títulos o botones; usar lenguaje deportivo directo ("Líderes", "Bateo", "Pitcheo", "Posiciones").
- **Visibilidad estricta de `ELO` y navegación:** No exponer la sigla "ELO" en títulos, subtítulos, tarjetas (`Power Rankings`, nunca `Power Rankings ELO`), enlaces, disclaimers ni tarjetas descargables. Mostrar `ELO` **únicamente** en la columna `ELO` de la tabla *Probabilidades de Clasificación por Franquicia* (manteniendo los cálculos internos sin regresiones). La categoría de analítica en la barra lateral se llama **Analítica Avanzada** (no *Laboratorio Sabermétrico*).
- **Acceso defensivo:** En pipelines y datos deportivos, usar `.get()` (Python) o optional chaining / fallbacks seguros (TS) para campos opcionales o ausentes.

### 2. Reglas de Ingeniería
- **Jerarquía de prioridades:** 1) No romper nada (compatibilidad/no regresión) → 2) Causa raíz (no síntomas) → 3) Fuente de verdad → 4) Cambio mínimo → 5) Elegancia.
- **Diagnóstico antes de editar:** Reproducir → Aislar → Corregir → Demostrar. No asumir causa raíz sin evidencia de código, logs o tests.
- **Edición directa y sin archivos temporales:** Modificar directamente el archivo fuente real. Prohibido crear scripts temporales (`fix.py`, `patch.py`, `temp.py`) para parchear otros archivos.
- **Seguridad y entorno:** Nunca hardcodear tokens, URLs privadas ni credenciales; usar variables de entorno (ver `.env.example`). Validar entradas externas y manejar explícitamente errores de conexión con Supabase o APIs.
- **Dependencias:** No agregar librerías nuevas sin necesidad real; si se agregan, actualizar `package.json` / `package-lock.json` en el mismo commit.
- **Verificación obligatoria:** No declarar una tarea lista sin ejecutar pruebas relevantes, `npm run lint` / typecheck / build o la validación específica del flujo tocado.
- **Commits en Git:** Siempre en **español** con formato convencional (`feat:`, `fix:`, `refactor:`, `docs:`, `test:`, `chore:`). En **Remote Agents**, trabajar preferiblemente en una rama y abrir PR hacia `main` si el usuario no indicó push directo.

### 3. Documentación y Activos del Repositorio
- **Diseño y UI:** Lee [`DESIGN.md`](DESIGN.md) antes de modificar estilos o componentes.
- **Specs y tareas:** Revisa `specs/` (47 features especificadas en SDD) y `tasks/todo.md`.
- **Reglas activas (`.agents/rules/`):** `impeccable.md`, `ponytail.md`, `security-audit.md`, `spec-driven.md`, `gemini-4-orchestration.md` (`trigger: always_on`).
- **Skills disponibles (`.agents/skills/`):** `baseball-web-architect`, `saber-analytics`, `security-audit-master`, `ponytail-master`, `speckit-master`, `modern-web-master`, `gemini-4-orchestrator`.
- **Entorno remoto:** [`.agents/environment.json`](.agents/environment.json) instala `npm ci`, `tsx`, `beautifulsoup4` y `pypdf`.

