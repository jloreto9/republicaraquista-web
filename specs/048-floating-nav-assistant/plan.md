# Plan Técnico: `048-floating-nav-assistant`

- **Especificación:** [spec.md](./spec.md)
- **Rama:** `main`

## Archivos
- `src/lib/nav-assistant-catalog.ts` (nuevo): catálogo de rutas, `normalizeQuery`, `extractPlayerCandidate`, `routeLocally`, `sanitizeAssistantLinks`, `parseLlmJsonResponse`.
- `src/lib/__tests__/nav-assistant-catalog.test.ts` (nuevo): pruebas unitarias completas.
- `src/app/api/nav-assistant/route.ts` (nuevo): `POST` híbrido (búsqueda de jugador → router local → Gemma Free con fallback).
- `src/components/layout/nav-assistant-widget.tsx` (nuevo): mini-chat flotante discreto integrado con `useRadio()`.
- `src/app/layout.tsx` (modificar): montar `<NavAssistantWidget />` junto a `<RadioPlayer />`.

## Seguridad
- Validación de `question` (1–240 chars) y rate-limit `20 req/min` por IP.
- Delimitación XML `<user_question>...</user_question>` en el prompt de Gemma Free.
- Whitelist estricta en `sanitizeAssistantLinks` impidiendo rutas inventadas o esquemas inseguros.
