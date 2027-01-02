# Spec 055 — La Quiniela Caraquista (`/quiniela`)

> **Estado:** Listo para aprobación del usuario (revisado por Builder Check independiente)
> **Fecha:** 2027-01-02
> **Rama de trabajo:** `pruebas` (nunca tocar `main` hasta aprobación final)
> **Enfoque elegido:** Enfoque A — Tablas aisladas `quiniela_*` en Supabase + liquidación automática *on-demand* en API Next.js (sin cron adicional).

---

## 1. Intención y Por Qué

`republicaraquista-web` ya ofrece analítica en vivo, calendario oficial, probabilidades previas al juego y tarjetas descargables, pero el usuario hoy consume información de forma pasiva. **La Quiniela Caraquista** convierte cada noche de pelota LVBP en un ritual interactivo de 30 segundos antes del playball: el fanático pronostica los ganadores de la jornada, responde el **Reto Leones**, compite contra el modelo de probabilidades de la app y comparte su tarjeta en X o WhatsApp.

---

## 2. Objetivos, No-Objetivos y Anti-Objetivos

### Objetivos (Goals)
1. **Engagement recurrente en noches de juego LVBP:** permitir completar toda la jornada en < 30 segundos desde móvil sin fricción de registro.
2. **Identidad caraquista:** destacar el juego de Leones del Caracas con 2 props exclusivos (*Reto Leones*) 100% auto-liquidables.
3. **Competencia comunitaria real:** ranking semanal y de temporada en Supabase con puntaje ponderado por dificultad (*"Vence al Modelo"*), rachas y rangos caraquistas.
4. **Viralidad orgánica:** exportar tarjeta Canvas HD (*"Mis Picks de Hoy"* antes del juego / *"Mi Resultado"* al finalizar) lista para X y WhatsApp.
5. **Cero pantallas vacías:** experiencia útil en días libres y temporada muerta (ranking acumulado, historial personal y modo práctica con la última jornada disponible).

### No-Objetivos (Non-Goals para v1)
- No incluye login con email, OAuth (Google/X) ni recuperación de contraseña (v1 usa alias instantáneo + cookie `HttpOnly` de dispositivo).
- No incluye notificaciones Web Push de recordatorio o resultados (planificado para v2).
- No incluye dinero real, apuestas, cuotas en formato casa de apuestas ni premios monetarios.
- No incluye ligas privadas por invitación (evaluar en v2 si hay tracción).

### Anti-Objetivos (Qué haría que esto falle aunque técnicamente funcione)
- Pedir registro o formulario largo antes de dejar elegir el primer ganador.
- Requerir intervención manual del administrador para liquidar jornadas o props.
- Alterar o romper las tablas deportivas existentes en Supabase (`games`, `batting_stats`, `pitching_stats`, `teams`, `players`).
- Usar jerga de casas de apuestas o términos prohibidos en la UI ("ELO", "sabermétrico", inglés en labels).

---

## 3. Restricciones e Invariantes

- **Rama de trabajo y despliegue:** Todo el desarrollo, migración de prueba, specs y verificación se realizan exclusivamente en la rama `pruebas` (sin tocar `main` hasta aprobación final).
- **Idioma y tono:** 100% español deportivo nativo (ej. *Jornada*, *Pronósticos*, *Tabla de Posiciones*, *Alta / Baja*, *Jonrón de Leones*). Nunca exponer "ELO" ni "sabermétrico".
- **Convención de temporada:** Temporada 2025–2026 = `season = 2025`; 2026–2027 = `season = 2026`.
- **Fases LVBP incluidas *(decisión propuesta)*:** Todas las fases oficiales de la temporada (`Regular`, `Comodín`, `Round Robin` y `Final`) alimentan la misma Quiniela y la Tabla de Temporada, para mantener continuidad en postemporada.
- **Aislamiento de esquema Supabase:** Cero cambios a tablas deportivas existentes. Solo tablas nuevas prefijadas con `quiniela_*`.
- **Escritura protegida en servidor:** Todas las mutaciones (`POST /api/quiniela/picks`, registro de alias, liquidación) pasan por Route Handlers de Next.js con `supabaseAdmin` (`SUPABASE_SERVICE_ROLE_KEY`); el cliente nunca escribe directo en Supabase ni envía puntajes precalculados.
- **Diseño UI (`DESIGN.md` & Impeccable):** Seguir la estética Dark Navy + Dorado Leones, WCAG AA, cero cards anidadas innecesarias, cero emojis como iconos (usar `lucide-react`), y móvil primero (`390px+`).

---

## 4. Enfoques Considerados

| Enfoque | Resumen | Trade-offs | Decisión |
|---|---|---|---|
| **A. Tablas `quiniela_*` + Liquidación *on-demand* en API Next.js** | Tablas aisladas en Supabase. La primera lectura tras un juego `Final` liquida automáticamente e idempotentemente los picks de ese juego usando `games` + `batting_stats`. | Cero cron/infra extra, integridad total en servidor. Costo: ~300–500 ms una sola vez en la primera consulta post-juego. | **Elegido** — Menor complejidad operativa (Escalera Ponytail), anti-trampas y extensible a cron/Push en v2. |
| **B. Tablas `quiniela_*` + Cron de liquidación en background** | Igual esquema en Supabase, pero un job cada 15 min liquida en `/api/quiniela/settle`. | Ranking siempre pre-calculado y listo para Push en v2, pero requiere mantener un cron activo todo el año para 4 meses de temporada. | Descartado para v1 (evolución natural en v2). |
| **C. Híbrido ligero (`localStorage` + puntaje enviado a Supabase)** | Picks solo en el navegador; el cliente envía el score final a una tabla única. | Mínimo backend, pero trivial de manipular desde DevTools y sin consenso comunitario real. | Descartado por integridad y falta de consenso social. |

---

## 5. Flujo de Usuario y Diseño de Pantallas

### 5.1. Identidad sin fricción (Alias Instantáneo)
1. El usuario puede empezar a tocar ganadores **inmediatamente** al entrar a `/quiniela`.
2. Al presionar **"Guardar mis pronósticos"** por primera vez, aparece un modal/drawer compacto pidiendo únicamente un **Alias** (3–20 caracteres, alfanumérico + `_`, único insensible a mayúsculas, validado contra lista básica de términos ofensivos), con una nota breve indicando que su sesión queda vinculada a ese navegador.
3. *(Decisión propuesta)* El servidor genera un `device_token` aleatorio seguro (UUID v4, guardado como hash SHA-256 en BD) y lo entrega **exclusivamente en una cookie `HttpOnly; Secure; SameSite=Lax` de 180 días** (sin copia en `localStorage`, evitando exposición XSS).

### 5.2. Boceto de `/quiniela` (Móvil / Desktop)

```text
┌──────────────────────────────────────────────────────────┐
│ LA QUINIELA CARAQUISTA   [Jornada Hoy] [Tabla] [Historial]│
│ @jorge_leones · Cuarto Bate (245 pts) · Racha: 4 días    │
├──────────────────────────────────────────────────────────┤
│ ★ RETO LEONES — Leones vs Magallanes (7:00 PM)           │
│   1. ¿Total de carreras? (Línea: 9.5)                    │
│      [ ALTA (10+) · +15 pts ]  [ BAJA (≤9) · +15 pts ]   │
│   2. ¿Conecta Jonrón Leones hoy?                         │
│      [ SÍ · +15 pts ]          [ NO · +15 pts ]          │
├──────────────────────────────────────────────────────────┤
│ JORNADA LVBP (4 juegos) — Cierre por juego al playball   │
│ ┌──────────────────────────────────────────────────────┐ │
│ │ 7:00 PM · En 42 min                                  │ │
│ │ [Magallanes 46% (+17 pts)] vs [Leones 54% (+15 pts)] │ │
│ │ Consenso de la Cueva: 78% Leones (visible tras votar)│ │
│ └──────────────────────────────────────────────────────┘ │
│ ... (resto de juegos del día)                            │
├──────────────────────────────────────────────────────────┤
│ [ Guardar Pronósticos (4/4 + Reto) ] [ Compartir HD ]    │
└──────────────────────────────────────────────────────────┘
```

### 5.3. Tarjeta en Home (`dashboard`)
- Tarjeta compacta en el Centro de Mando (`dashboard`):
  - **En día de juego (sin votar):** *"Quiniela abierta: 4 juegos hoy · Reto Leones activo"* + CTA **"Jugar en 30s"**.
  - **En día de juego (ya votó):** *"Tus picks están guardados · Posición #14 en la Tabla"* + CTA **"Ver / Compartir"**.
  - **Día libre / Off-season:** *"Tabla de la Quiniela · Líder: @alias (410 pts)"* + CTA **"Ver Ranking / Modo Práctica"**.

### 5.4. Días sin juegos / Temporada Muerta (Modo Práctica)
Cuando no hay juegos programados para la fecha venezolana actual (`getVenezuelanToday()`):
- La pestaña principal muestra la **Tabla de Posiciones** (semanal / temporada) y el **Resumen de la última jornada jugada**.
- Incluye un bloque **"Modo Práctica (Última Jornada Histórica)"**: el usuario puede probar sus pronósticos contra una jornada real pasada y compararlos contra el modelo y el resultado real (no suma puntos al ranking oficial; claramente etiquetado *"Práctica — sin puntos oficiales"*).

---

## 6. Reglas de Puntaje, Racha y Rangos

### 6.1. Ganador de cada juego LVBP ("Vence al Modelo")
Usando la probabilidad previa al juego del equipo elegido $p \in [0.15, 0.85]$ congelada en el snapshot diario del juego (`quiniela_game_lines`, obtenido de `probabilidades-service.ts`; fallback $p = 0.50$):
- **Acertar ganador *(fórmula calibrada para diferenciar favoritos vs. sorpresas)*:**
  $$\text{Puntos} = \text{round}(8 + (1 - p) \times 16)$$
  - Favorito fuerte ($p = 0.70$) $\rightarrow$ **13 pts**
  - Leve favorito ($p = 0.54$) $\rightarrow$ **15 pts**
  - Juego parejo ($p = 0.50$) $\rightarrow$ **16 pts**
  - Leve underdog ($p = 0.46$) $\rightarrow$ **17 pts**
  - Sorpresa / Underdog ($p = 0.30$) $\rightarrow$ **19 pts**
- **Fallar:** `0 pts`.
- **Juego pospuesto / suspendido:** si no termina en resultado oficial antes de las 10:00 AM VET del día siguiente, se marca `void` (0 pts, no rompe la racha ni obliga a recalcular jornadas pasadas). Los juegos acortados declarados oficiales (`Final` / `Completed Early`) liquidan normalmente con su marcador oficial.

### 6.2. Reto Leones (Solo días en que juegan los Leones del Caracas)
- *(Decisión propuesta)* En caso de **doble juego (doubleheader)** de Leones, el Reto Leones aplica únicamente al **Juego 1** para mantener una sola tarjeta de reto por jornada.
1. **Alta / Baja de carreras totales:** línea dinámica redondeada a `.5` a partir de `expectedTotalRuns` de `probabilidades-service.ts` (ej. `9.5`, evitando empates exactos; fallback `9.5`), congelada en `quiniela_game_lines`. Acertar = **+15 pts**.
2. **¿Conecta Jonrón Leones? (Sí / No):** se liquida revisando `SUM(hr) > 0` de Leones en `batting_stats` para ese `game_id` (con fallback al boxscore de MLB Stats API si `batting_stats` aún no ha sincronizado). Acertar = **+15 pts**.

### 6.3. Bono de Jornada Perfecta y Racha *(reglas exactas para picks parciales)*
- **Jornada Perfecta (+20 pts):** requiere haber pronosticado y acertado el **100% de los juegos válidos programados en esa `game_date`** (mínimo 3 juegos válidos; los juegos `void` se excluyen del denominador). Si un usuario llega tarde y solo vota 2 de 4 juegos, no califica para Jornada Perfecta.
- **Racha activa:** número consecutivo de jornadas con al menos 1 pick de ganador válido en las que el usuario acertó $\ge 50\%$ de sus picks de ganadores (votar solo en el Reto Leones sin elegir ganadores no extiende ni rompe la racha; días libres o jornadas totalmente `void` tampoco la rompen). Al alcanzar 3+ jornadas seguidas recibe insignia visual de racha.

### 6.4. Rangos Caraquistas (por puntos acumulados de temporada)
| Rango | Puntos mínimos |
|---|---|
| Novato | 0 |
| Titular | 100 |
| Cuarto Bate | 250 |
| Mánager | 500 |
| Salón de la Fama | 900 |

---

## 7. Modelo de Datos en Supabase (Tablas Aisladas)

Cero alteraciones a tablas existentes. Migración nueva en Supabase con 4 tablas aisladas:

1. **`quiniela_profiles`** *(identidad global entre temporadas)*
   - `id` (`uuid`, PK)
   - `alias` (`text`, UNIQUE en `lower(alias)`, 3–20 chars)
   - `token_hash` (`text`, UNIQUE, SHA-256 del token de dispositivo)
   - `created_at`, `updated_at`

2. **`quiniela_season_stats`** *(estadísticas acumuladas por temporada — preserva historial al cambiar de `2026` a `2027`)*
   - `profile_id` (`uuid`, FK $\rightarrow$ `quiniela_profiles.id`), `season` (`int`, ej. `2026`)
   - `total_points` (`int`, default `0`)
   - `current_streak` (`int`, default `0`), `best_streak` (`int`, default `0`)
   - `correct_picks` (`int`, default `0`), `total_picks` (`int`, default `0`)
   - `updated_at` (`timestamptz`)
   - `PRIMARY KEY (profile_id, season)`

3. **`quiniela_game_lines`** *(snapshot diario único por juego — todos compiten con las mismas líneas/probabilidades)*
   - `game_id` (`bigint`, PK)
   - `season` (`int`), `game_date` (`date`)
   - `home_win_prob` (`numeric(4,3)`), `away_win_prob` (`numeric(4,3)`)
   - `leones_total_line` (`numeric(4,1)`, nullable)
   - `locked_at` (`timestamptz`)

4. **`quiniela_picks`**
   - `id` (`uuid`, PK)
   - `profile_id` (`uuid`, FK $\rightarrow$ `quiniela_profiles.id`)
   - `season` (`int`), `game_date` (`date`, fecha LVBP en VET)
   - `game_id` (`bigint`, referencia lógica a `games.id`)
   - `pick_type` (`text`: `'winner' | 'leones_total' | 'leones_hr'`)
   - `selection` (`text`: `team_id` como string, `'over' | 'under'`, o `'yes' | 'no'`)
   - `locked_prob` (`numeric(4,3)`), `locked_line` (`numeric(4,1)`)
   - `status` (`text`: `'pending' | 'won' | 'lost' | 'void'`)
   - `points_awarded` (`int`, default `0`), `settled_at` (`timestamptz`, nullable)
   - `UNIQUE (profile_id, game_id, pick_type)` (permite editar el pick antes del cierre del juego)

5. **`quiniela_daily_scores`**
   - `profile_id` (`uuid`, FK), `season` (`int`), `game_date` (`date`)
   - `points` (`int`), `perfect_day_bonus` (`int`), `winners_correct` (`int`), `winners_total` (`int`), `scheduled_valid_games` (`int`), `leones_props_correct` (`int`)
   - `PRIMARY KEY (profile_id, season, game_date)` — acelera el ranking semanal (últimos 7 días) y el historial por jornada.

**RLS:** Habilitado en todas las tablas `quiniela_*` con lectura pública solo de columnas no sensibles (nunca exponer `token_hash`) y escritura bloqueada para `anon` (solo `service_role` desde los Route Handlers de Next.js).

---

## 8. Reglas de Cierre, Liquidación *On-Demand* y Seguridad

- **Cierre individual por juego:** El servidor rechaza crear o editar un pick si el juego ya inició (`status !== 'Scheduled'`/`'Pre-Game'` o `now >= game_datetime` en hora VET).
- **Snapshot diario único:** La primera consulta a `/api/quiniela/slate` en un día de juego congela `quiniela_game_lines` desde `probabilidades-service.ts` para todos los juegos de la fecha, evitando recálculos pesados por cada envío de pick y garantizando condiciones iguales para toda la comunidad.
- **Liquidación automática *on-demand* (idempotente):**
  - Al consultar `/api/quiniela/slate` o `/api/quiniela/leaderboard`, el backend verifica si existen picks con `status = 'pending'` cuyo `game_id` ya figura como `Final` (o excedió el corte de las 10:00 AM VET del día siguiente como pospuesto/suspendido), con cooldown en memoria de 60s para evitar trabajo repetido bajo tráfico concurrente.
  - Evalúa cada pick en lote idempotente (solo actualiza filas aún en `'pending'`), calcula el bono de jornada perfecta cuando todos los juegos de esa `game_date` cerraron, y actualiza `quiniela_daily_scores` y `quiniela_season_stats`.
  - Si `batting_stats` aún no contiene filas para el juego de Leones cuando `games.status = 'Final'`, consulta el boxscore en vivo de MLB Stats API (`game_pk`) como fallback; si tampoco está listo, deja solo `leones_hr` en `'pending'` hasta la siguiente consulta.
- **Anti-spam básico:** Límite de creación de perfiles y envíos por IP/ventana en el Route Handler + validación estricta de `game_id` y `selection` contra la jornada real del día.

---

## 9. Tarjeta Compartible Canvas HD (`quiniela-card-canvas.ts`)

Siguiendo la arquitectura de `probabilidades-card-canvas.ts` (Canvas HD optimizado para X/WhatsApp con branding oficial `REPUBLICARAQUISTAPP`):
- **Modo Pre-Juego ("Mis Picks de Hoy"):** Alias + Rango, los picks elegidos con logos de equipos LVBP, el Reto Leones y los puntos potenciales.
- **Modo Post-Juego ("Mi Resultado de la Jornada"):** Puntos ganados, aciertos (`3/4 + Reto Leones`), posición actual en la tabla y racha activa.
- Botones de descarga PNG y compartir directo (Web Share API en móvil + fallback descarga en desktop).

---

## 10. Qué queda a criterio del implementador

- Detalles exactos de layout Tailwind, animaciones de feedback al seleccionar picks y diseño visual fino de la tarjeta Canvas (respetando `DESIGN.md` y la paleta oficial).
- Estructura interna de los helpers de liquidación y tests unitarios del motor de puntaje (`quiniela-engine.test.ts`).
- Lista concreta de filtros de palabras inapropiadas para alias y parámetros finos de rate-limiting en los endpoints.
