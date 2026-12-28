---
trigger: always_on
description: Enrutamiento de 3 roles (Neon planifica/verifica, Helium ejecuta pasos acotados, Carbon resuelve trabajo profundo) para minimizar consumo de tokens en Antigravity.
---

# Orquestación Gemini 4 — Neon / Helium / Carbon (Ahorro de Tokens)

> Regla basada en la guía *Gemini 4 Agents* de Google Cloud (Dic 2026), **sustituyendo Hydrogen por Gemini Helium** como ejecutor rápido de pasos acotados. Plantillas completas, prompts y código SDK en la skill bajo demanda [`gemini-4-orchestrator`](../skills/gemini-4-orchestrator/SKILL.md).

## 1. Tres Roles Obligatorios (`invoke_subagent`)

| Rol | Modelo (`Model` exacto) | Pensamiento | Cuándo usarlo | Costo relativo (in/out 1M) |
|---|---|---|---|---|
| **Planificador / Verificador** | `Gemini Neon (High)` *(default)* · `(XHigh)` solo multi-archivo complejo · `(Low)` routing/clasificación | `HIGH` → `XHIGH` / `LOW` | Planear (3–6 pasos), asignar dueño/archivos/check y verificar resultados (`pass` / `revise`) | `$3 / $15` (`$0.15` cached) |
| **Worker Rápido (reemplaza Hydrogen)** | `Gemini Helium (Medium)` *(default turnos con tools)* · `(Low)` routing/extracción · `(High)` pasos con lógica moderada | `LOW` / `MEDIUM` / `HIGH` | **Un solo paso acotado**: archivos exactos + un check verificable. Paralelizable si los archivos no se solapan | `$1.50 / $7.50` |
| **Worker Profundo** | `Gemini Carbon (Medium)` *(default)* · `(High)` arquitectura, ingeniería multi-archivo o seguridad | `MEDIUM` / `HIGH` *(sin XHIGH)* | Solo el paso más difícil (long-horizon, diseño de arquitectura, migraciones, finanzas/ciencia/seguridad) | `$4 / $20` |

## 2. Guardrails para Ahorrar Tokens

1. **Nunca delegues la tarea completa a un worker:** envía a Helium **solo 1 paso**, lista exacta de archivos permitidos y 1 check de aceptación. No arrastres historial conversacional completo.
2. **Paralelismo limpio:** lanza múltiples subagentes Helium en paralelo únicamente cuando toquen archivos disjuntos.
3. **Salida estructurada del worker:** exige respuesta JSON compacta (`step`, `files_changed`, `commands_run`, `result`: `"pass"|"fail"`, `notes`).
4. **Circuit breaker (2 fallos):** si una llamada a herramienta falla **2 veces**, el worker **se detiene y reporta**; no quema tokens reintentando en bucle. Neon/Carbon decide el siguiente paso.
5. **Estado por herramienta / JSON, no prosa suelta:** registra avance con `{ "previous_step", "plan", "next_step" }`.
6. **Cache implícito (≥ 4,096 tokens):** mantén instrucciones estáticas al inicio y estables entre segmentos; no cambies modelo ni `system_instruction` en medio de un ciclo de continuación. Los resultados de herramientas van como output de herramienta, no pegados en turnos nuevos.
7. **No sobre-enrutar:** para cambios triviales de 1 paso, resuélvelos directo sin abrir subagentes; delegar tiene overhead fijo de contexto.
