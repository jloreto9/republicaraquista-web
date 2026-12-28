# Guía Operativa de Consumo de MLB Stats API

> Parámetros, endpoints oficiales y convenciones de ligas invernales (LVBP, LIDOM) y MLB.

---

## 1. Endpoints Principales (Base URL: `https://statsapi.mlb.com/api/v1`)

### 1.1. Parámetros de Identificación de Liga
- **LVBP (Liga Venezolana de Béisbol Profesional)**: `sportId=17`, `leagueId=135`.
- **LIDOM (Liga Dominicana de Béisbol Profesional)**: `sportId=17`, `leagueId=131`.
- **MLB (Major League Baseball)**: `sportId=1`, `leagueId=103,104`.

---

## 2. Endpoints Frecuentes

### 2.1. Calendario y Resultados (Schedule)
```http
GET https://statsapi.mlb.com/api/v1/schedule?sportId=17&leagueId=135&season=2025&hydrate=team,linescore,probablePitcher
```

### 2.2. Play-by-Play y Datos Detallados de Juego
```http
GET https://statsapi.mlb.com/api/v1.1/game/{game_pk}/feed/live
```
Extrae:
- `allPlays`: Lista cronológica de turnos y jugadas con coordenadas (`hitData.coordinates.coordX`, `coordY`), velocidad de salida y ángulo de lanzamiento.
- `linescore`: Marcador entrada por entrada, hits, errores y estado de bases.

### 2.3. Tabla de Posiciones (Standings)
```http
GET https://statsapi.mlb.com/api/v1/standings?leagueId=135&season=2025&hydrate=team
```

### 2.4. Rosters y Jugadores
```http
GET https://statsapi.mlb.com/api/v1/teams/{team_id}/roster?season=2025
```

---

## 3. Manejo de Headshots y Logos Oficiales

- **Headshots de Jugadores**:
  ```text
  https://img.mlbstatic.com/mlb-photos/image/upload/d_people:generic:headshot:67:current.png/w_213,q_auto:best/v1/people/{player_id}/headshot/67/current
  ```
- **Logos de Equipos Transparentes (MLB Midfield)**:
  ```text
  https://midfield.mlbstatic.com/v1/team/{team_id}/spots/72
  ```
