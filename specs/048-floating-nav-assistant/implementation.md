# Informe de Implementación: `048-floating-nav-assistant`

- **Rama Git:** `main`
- **Fecha:** 2026-12-27
- **Estado:** CONVERGIDO — verificado en verde

## Entregables
1. **`src/lib/nav-assistant-catalog.ts`**: catálogo canónico de 21 rutas/acciones (incluyendo `#radio`, `/jugadores?mode=historical` y `/standings?tab=magic`), `normalizeQuery`, `extractPlayerCandidate`, `routeLocally` (con prioridad automática para años históricos `1946–2024`), `sanitizeAssistantLinks` (whitelist estricta) y `parseLlmJsonResponse`.
2. **`src/lib/__tests__/nav-assistant-catalog.test.ts`**: pruebas unitarias para enrutamiento local, años históricos, detección de jugadores, whitelist XSS/URLs externas y parsing JSON de Gemma.
3. **`src/app/api/nav-assistant/route.ts`**: `POST /api/nav-assistant` con validación `<= 240` chars, rate-limit `20 req/min` por IP, Capa 0 (búsqueda real de jugador activo/histórico \$0), Capa 1 (router local \$0) y Capa 2 (Gemma Free `gemma-3-27b-it` → `gemma-3-12b-it` vía `GEMINI_API_KEY` existente, sin `systemInstruction` ni `responseMimeType`, con fallback silencioso a Capa 1).
4. **`src/components/layout/nav-assistant-widget.tsx`** montado en `src/app/layout.tsx`: botón flotante discreto **¿Qué buscas?** (cerrado por defecto, se desplaza si `RadioPlayer` está visible), 4 sugerencias rápidas, links clickeables directos que cierran al navegar, acción `#radio` y cierre con `Escape`.

## Verificación
- `nav-assistant-catalog.test.ts`: **ALL PASSED**
- `season-scope.test.ts`: **ALL PASSED**
- `percentiles-engine.test.ts`: **ALL PASSED**
- `eslint` (5 archivos): **0 errores, 0 warnings**
- `npm run build`: **PASS** (`21/21` páginas, `ƒ /api/nav-assistant` compilado).
