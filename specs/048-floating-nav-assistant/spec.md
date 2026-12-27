# Especificación: Chat Guía Flotante Híbrido (`048-floating-nav-assistant`)

- **Slug:** `048-floating-nav-assistant`
- **Rama Git:** `main`
- **Estado:** En Implementación
- **Fecha:** 2026-12-27

## 1. Propósito
Incorporar un mini-chat flotante discreto (**Guía Caraquista**) que permita a cualquier fanático preguntar en lenguaje natural *dónde encontrar cualquier dato, sección o jugador* dentro de RepubliCaraquistApp, operando al **menor costo posible ($0)** mediante una arquitectura híbrida de 2 capas:
1. **Capa 1 — Búsqueda real de jugador + Router local determinístico ($0, `< 10ms`)**: resuelve jugadores activos/históricos y la gran mayoría de consultas de navegación sin consumir tokens externos.
2. **Capa 2 — Gemma Free (Google AI Studio vía `GEMINI_API_KEY` existente)**: solo se invoca cuando la Capa 1 no tiene confianza suficiente, devolviendo JSON validado contra una whitelist estricta de rutas reales.

## 2. Requerimientos Funcionales
- **RF1 — Catálogo canónico y router local (`src/lib/nav-assistant-catalog.ts`):** cubrir todas las rutas reales de la app (incluyendo `#radio`, `/jugadores?mode=historical` y `/standings?tab=magic`) con sinónimos venezolanos del dominio LVBP.
- **RF2 — Detección y búsqueda directa de jugadores:** reconocer preguntas como *"números de Leal"*, *"cómo batea Bericoto"* o *"perfil de Baudilio"* y devolver enlaces directos a `/jugadores?player=...` o `/jugadores?mode=historical&hid=...`.
- **RF3 — Endpoint híbrido seguro (`POST /api/nav-assistant`):**
  - Validación de longitud (`<= 240` chars) y rate-limit ligero en memoria por IP (`20 req/min`).
  - Fallback silencioso a Capa 1 si falta `GEMINI_API_KEY`, si Gemma responde `429` o si devuelve JSON inválido.
  - Whitelist estricta (`sanitizeAssistantLinks`) que bloquea URLs externas, `javascript:` o rutas inexistentes.
- **RF4 — Widget flotante discreto (`src/components/layout/nav-assistant-widget.tsx`):**
  - Botón compacto cerrado por defecto (sin tapar tablas ni `BottomNav`), desplazándose limpiamente si el `RadioPlayer` está visible.
  - Panel `w-[calc(100vw-2rem)] sm:w-[360px]` con 4 sugerencias rápidas, respuestas breves en `Geist`, enlaces clickeables que cierran el chat al navegar, acción `#radio` conectada a `useRadio()` y cierre con `Escape`.

## 3. Invariantes
- 100% español, cero Statcast/Hawk-Eye, cero "sabermétrico/a", cero `ELO` en textos/títulos.
- Cero credenciales hardcodeadas; cero nuevas dependencias npm.
- Compatibilidad total con `gemma-3-27b-it` / `gemma-3-12b-it` (sin `systemInstruction` ni `responseMimeType`).

## 4. Criterios de Aceptación
1. `nav-assistant-catalog.test.ts` + tests clave pasando al 100%.
2. `eslint` y `npm run build` sin errores.
3. Publicado en `origin/main`.
