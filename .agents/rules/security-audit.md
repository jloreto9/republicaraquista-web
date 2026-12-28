---
trigger: always_on
description: Regla de seguridad defensiva y análisis de vulnerabilidades basada en Cloudflare Security Audit Skill (source-first y límites de confianza reales).
---

# Security Audit: Regla de Seguridad Defensiva y Análisis de Vulnerabilidades (Cloudflare)

> Basado en la metodología oficial de **Cloudflare Security Audit Skill** (`cloudflare/security-audit-skill`).
> Aplica a Claude, Gemini, Cursor, Codex, Windsurf y cualquier agente que realice auditorías de código, análisis de seguridad, revisión de APIs o remediación de vulnerabilidades en este repositorio.

---

## 1. Principio Fundamental: "Defensa Basada en el Código Fuente y Límites de Confianza"

Toda evaluación o auditoría de seguridad debe ser **estrictamente defensiva, basada en el análisis de código fuente (*source-first*) y enfocada en límites de confianza reales (*real trust boundaries*)**:
1. **Un candidato no es un hallazgo confirmado sin evidencia concreta:** Un reporte que no identifique un actor afectado (*principal*), un recurso vulnerado o un impacto demostrable en la seguridad no es una vulnerabilidad; es ruido o falso positivo.
2. **Identificación rigurosa del flujo Fuente $\to$ Sumidero (*Source to Sink*):** Rastrear cada dato no confiable desde su punto de entrada (request HTTP, webhook, prompt de usuario, archivo cargado) hasta la función sensible (ejecución de comando, consulta a BD, renderizado DOM, llamada a herramienta LLM).
3. **Solución Mínima Efectiva (*Smallest Effective Fix*):** Diseñar mitigaciones que ataquen la causa raíz en la fuente de verdad con el menor impacto en la arquitectura y sin introducir regresiones funcionales.

---

## 2. Leyes Innegociables de Seguridad Defensiva

### 🚫 Prohibiciones Absolutas
1. **Prohibido el sondeo o ataque a infraestructura en vivo:** Nunca ejecutar payloads, pruebas de denegación de servicio (DoS) ni escaneos contra servidores desplegados, bases de datos en producción o APIs externas. Todas las pruebas deben ser estáticas o confinadas a fixtures locales aislados.
2. **Prohibidos los falsos positivos por contexto no privilegiado:** No clasificar como vulnerabilidad situaciones donde el actor ya posee privilegios completos sobre el entorno (ej. un usuario ejecutando un script propio en su terminal local).
3. **Prohibido asumir seguridad por oscuridad:** El cifrado casero, el ofuscamiento de parámetros o la validación exclusiva del lado del cliente nunca sustituyen controles en el backend.
4. **Prohibidos los parches cosméticos o scripts temporales:** En concordancia con `CLAUDE.md`, las mitigaciones deben aplicarse directamente en el archivo fuente donde vive el fallo, sin crear wrappers ni scripts auxiliares.

### ✅ Estándares Obligatorios
1. **Validación estricta de entradas en fronteras de confianza:** Usar tipado estricto, listas blancas (*whitelists*), esquemas (Pydantic, Zod) y sanitización adecuada antes de procesar entradas externas.
2. **Manejo defensivo de credenciales:** Ninguna API key, token de Supabase, connection string ni secreto de entorno debe estar hardcodeado o expuesto en logs.
3. **Principio de Mínimo Privilegio (PoLP):** En integraciones de bases de datos (Supabase/PostgreSQL) y herramientas de agentes (MCP), restringir permisos al mínimo necesario para operar (políticas RLS activas, roles dedicados).
4. **Resiliencia en pipelines de IA/LLM:** Prevenir ataques de *indirect prompt injection*, validar respuestas de modelos antes de ejecutar llamadas a herramientas (*tool calling*) y aislar la memoria de conversaciones multi-tenant.

---

## 3. Orquestador Maestro Unificado: `security-audit-master`

Para eliminar la carga de memorizar comandos y módulos de auditoría, se dispone de la skill maestra **`security-audit-master`** ([`.agents/skills/security-audit-master/SKILL.md`](../skills/security-audit-master/SKILL.md)):
- **Punto de Entrada Único:** Se activa con `security-audit`, `/security-audit`, `security-audit-master` o especificando el comando (`review`, `recon`, `hunt`, `audit`, `verify`, `classes`, `status`).
- **Autodiagnóstico Automático:** Detecta el stack del repositorio (Python, Node.js, Docker, etc.) y los límites de confianza antes de proponer el plan de auditoría.
- **Enrutamiento por Intención:** 
  - `review <target>`: Modo orientación / revisión rápida sin generar artefactos en disco.
  - `recon`: Mapeo de superficie y límites de confianza.
  - `hunt`: Cacería sistemática por clases de ataque y oleadas de cobertura.
  - `audit`: Auditoría completa de 6 fases con generación de `findings.json` y `REPORT.md`.
  - `classes <ai|web|client|cloud|data|memory|dos|supply>`: Taxonomía especializada de Cloudflare por tecnología.
