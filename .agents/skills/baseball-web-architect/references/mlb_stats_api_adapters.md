# Guía de Adaptadores Multi-Liga para MLB Stats API

> Esta referencia documenta la arquitectura de integración con la **MLB Stats API** oficial para ligas invernales del Caribe, ligas de verano asociadas y Major League Baseball (MLB). Provee los identificadores canónicos, parámetros de consulta, endpoints clave y patrones de resiliencia necesarios para garantizar cero fallos en producción.

---

## 1. Matriz de Identificadores por Liga

La API oficial de MLB (`https://statsapi.mlb.com/api/v1`) organiza las competiciones mediante pares de `sportId` y `leagueId`. Conocer y configurar estos identificadores correctamente es el primer paso para cualquier plataforma:

| Liga / Competición | `sportId` | `leagueId` | Temporada Canónica | Estructura de Fases (`gameType`) |
| :--- | :---: | :---: | :---: | :--- |
| **LVBP** (Venezuela) | `17` | `135` | Año de inicio (ej. `2025` para 2025-26) | `R` (Regular), `L` (Round Robin), `F` (Serie Final) |
| **LIDOM** (Rep. Dominicana) | `17` | `131` | Año de inicio (ej. `2025` para 2025-26) | `R` (Regular), `L` (Round Robin), `F` (Serie Final) |
| **LBPRC** (Puerto Rico - Roberto Clemente) | `17` | `133` | Año de inicio (ej. `2025` para 2025-26) | `R` (Regular), `S` (Semifinales), `F` (Serie Final) |
| **LMP** (Liga Mexicana del Pacífico) | `17` | `132` | Año de inicio (ej. `2025` para 2025-26) | `R` (Regular), `P` (Playoffs), `F` (Serie Final) |
| **Serie del Caribe** (CS) | `17` | `162` | Año del torneo (ej. `2026`) | `R` (Clasificatoria / Round Robin), `S` (Semis), `F` (Final) |
| **WBC** (World Baseball Classic) | `51` | `160` (WBC), `159` (WBCQ) | Año del torneo (ej. `2023`, `2026`) | `R` (Grupos), `D` (Cuartos), `L` (Semifinales), `F` (Final) |
| **AFL** (Arizona Fall League) | `17` | `119` | Año calendario (ej. `2025`) | `R` (Regular), `F` (Championship Game) |
| **DSL** (Dominican Summer League - Rookie) | `16` | `130` | Año calendario (ej. `2025`) | `R` (Regular), `P` (Playoffs) |
| **FCL** (Florida Complex League - Rookie) | `16` | `124` | Año calendario (ej. `2025`) | `R` (Regular), `P` (Playoffs) |
| **ACL** (Arizona Complex League - Rookie) | `16` | `121` | Año calendario (ej. `2025`) | `R` (Regular), `P` (Playoffs) |
| **Triple-A** (MiLB) | `11` | `112` (IL), `113` (PCL) | Año calendario (ej. `2025`) | `R` (Regular), `P` (Playoffs) |
| **Double-A** (MiLB) | `12` | `116` (Eastern), `115` (Southern), `109` (Texas) | Año calendario (ej. `2025`) | `R` (Regular), `P` (Playoffs) |
| **High-A** (Clase A Fuerte - MiLB) | `13` | `116` (SAL), `118` (MID), `126` (NWL) | Año calendario (ej. `2025`) | `R` (Regular), `P` (Playoffs) |
| **Single-A** (Clase A Baja - MiLB) | `14` | `122` (CAR), `123` (FSL), `110` (CAL) | Año calendario (ej. `2025`) | `R` (Regular), `P` (Playoffs) |
| **ABL** (Australian Baseball League) | `17` | `595` | Año de inicio (ej. `2025`) | `R` (Regular), `P` (Playoffs), `F` (Championship) |
| **NPB** (Nippon Professional Baseball - Japón) | `31` | `545` (Central), `546` (Pacific) | Año calendario (ej. `2025`) | `R` (Regular), `P` (Climax Series), `F` (Japan Series) |
| **KBO** (Korean Baseball Organization - Corea) | `32` | `161` | Año calendario (ej. `2025`) | `R` (Regular), `P` (Postseason), `F` (Korean Series) |
| **CPBL** (Chinese Professional Baseball - Taiwán) | `51` | `552` | Año calendario (ej. `2025`) | `R` (Regular), `P` (Playoffs), `F` (Taiwan Series) |
| **LMB** (Liga Mexicana de Béisbol) | `17` | `125` | Año calendario (ej. `2025`) | `R` (Regular), `P` (Playoffs), `F` (Serie del Rey) |
| **MLB** (Major League Baseball) | `1` | `103` (AL), `104` (NL) | Año calendario (ej. `2025`) | `S` (Spring), `R` (Regular), `F` / `D` / `L` / `W` (Postseason) |

> [!IMPORTANT]
> **Convención Sagrada de Temporada Invernal**: Las temporadas de invierno que transcurren entre dos años calendario (octubre a enero/febrero) **siempre** se consultan y guardan con el año en que inicia el torneo. Por ejemplo, la temporada 2025-2026 es invariablemente `season=2025`.

---

### 1.1. Catálogo Canónico de Franquicias y Códigos Oficiales

#### A. Liga de Béisbol Profesional Roberto Clemente — LBPRC (`leagueId=133`, `sportId=17`)
- **Criollos de Caguas**: `id: 686`, abbr: `CAG`, code: `cag`
- **Cangrejeros de Santurce**: `id: 685`, abbr: `SAN`, code: `snt`
- **Indios de Mayagüez**: `id: 688`, abbr: `MAY`, code: `may`
- **Leones de Ponce**: `id: 689`, abbr: `PON`, code: `pon`
- **Gigantes de Carolina**: `id: 687`, abbr: `CAR`, code: `car`
- **Senadores de San Juan**: `id: 4087`, abbr: `SJU`, code: `sju`

#### B. Liga Mexicana del Pacífico — LMP (`leagueId=132`, `sportId=17`)
- **Tomateros de Culiacán**: `id: 678`, abbr: `CUL`, code: `cul`
- **Naranjeros de Hermosillo**: `id: 677`, abbr: `HER`, code: `her`
- **Venados de Mazatlán**: `id: 679`, abbr: `MAZ`, code: `maz`
- **Yaquis de Obregón**: `id: 680`, abbr: `OBR`, code: `obr`
- **Águilas de Mexicali**: `id: 673`, abbr: `MXC`, code: `mxl`
- **Cañeros de Los Mochis**: `id: 675`, abbr: `MOC`, code: `moc`
- **Charros de Jalisco**: `id: 674`, abbr: `JAL`, code: `jal`
- **Mayos de Navojoa**: `id: 676`, abbr: `NAV`, code: `nav`
- **Algodoneros de Guasave**: `id: 5482`, abbr: `GSV`, code: `gsv`
- **Sultanes de Monterrey**: `id: 5483`, abbr: `MTY`, code: `mrr`

#### C. Liga de Béisbol Profesional de la República Dominicana — LIDOM (`leagueId=131`, `sportId=17`)
- **Tigres del Licey**: `id: 686`, abbr: `LIC`, code: `lic`
- **Leones del Escogido**: `id: 687`, abbr: `ESC`, code: `esc`
- **Águilas Cibaeñas**: `id: 685`, abbr: `AGU`, code: `agu`
- **Gigantes del Cibao**: `id: 684`, abbr: `GIG`, code: `gig`
- **Toros del Este**: `id: 683`, abbr: `TOR`, code: `tor`
- **Estrellas Orientales**: `id: 682`, abbr: `EO`, code: `est`

#### D. Liga Venezolana de Béisbol Profesional — LVBP (`leagueId=135`, `sportId=17`)
- **Leones del Caracas**: `id: 695`, abbr: `CAR`, code: `car`
- **Navegantes del Magallanes**: `id: 696`, abbr: `MAG`, code: `mag`
- **Tiburones de La Guaira**: `id: 697`, abbr: `LAG`, code: `lag`
- **Cardenales de Lara**: `id: 693`, abbr: `LAR`, code: `lar`
- **Tigres de Aragua**: `id: 692`, abbr: `ARA`, code: `ara`
- **Águilas del Zulia**: `id: 698`, abbr: `ZUL`, code: `zul`
- **Caribes de Anzoátegui**: `id: 694`, abbr: `ANZ`, code: `anz`
- **Bravos de Margarita**: `id: 699`, abbr: `MAR`, code: `mar`

#### E. Serie del Caribe — CS (`leagueId=162`, `sportId=17`)
- **República Dominicana**: `id: 1191`, abbr: `DOM` / `DR`
- **Venezuela**: `id: 1193`, abbr: `VEN`
- **Puerto Rico**: `id: 690`, abbr: `PUR`
- **México**: `id: 1192`, abbr: `MEX`
- **Invitados frecuentes**: Panamá (`id: 890`), Curazao, Nicaragua (`id: 881`), Colombia (`id: 792`), Japón (`id: 6334`)

#### F. Clásico Mundial de Béisbol — WBC (`leagueId=160`, `sportId=51`)
- **República Dominicana**: `id: 805`, abbr: `DOM`
- **Venezuela**: `id: 944`, abbr: `VEN`
- **Puerto Rico**: `id: 897`, abbr: `PUR`
- **Estados Unidos**: `id: 940`, abbr: `USA`
- **Japón**: `id: 843`, abbr: `JPN`
- **México**: `id: 867`, abbr: `MEX`
- **Cuba**: `id: 798`, abbr: `CUB`
- **Corea del Sur**: `id: 1171`, abbr: `KOR`
- **Países Bajos**: `id: 878`, abbr: `NED`
- **Italia**: `id: 841`, abbr: `ITA`
- **Colombia**: `id: 792`, abbr: `COL`
- **Panamá**: `id: 890`, abbr: `PAN`
- **Nicaragua**: `id: 881`, abbr: `NCA`
- **Gran Bretaña**: `id: 821`, abbr: `GBR`
- **Canadá**: `id: 784`, abbr: `CAN`
- **Australia**: `id: 760`, abbr: `AUS`

#### G. Arizona Fall League — AFL (`leagueId=119`, `sportId=17`)
- **Scottsdale Scorpions**: `id: 544`, abbr: `SCO`
- **Glendale Desert Dogs**: `id: 454`, abbr: `GDD`
- **Peoria Javelinas**: `id: 490`, abbr: `PEJ`
- **Mesa Solar Sox**: `id: 555`, abbr: `MSS`
- **Surprise Saguaros**: `id: 542`, abbr: `SUR`
- **Salt River Rafters**: `id: 527`, abbr: `SRR`

#### H. Ligas de Novatos (Rookie Leagues — `sportId=16`)

##### 1. Dominican Summer League — DSL (`leagueId=130`)
- **Sede**: Complejos y academias de desarrollo en República Dominicana (Boca Chica, Guerra, El Toro, San Cristóbal).
- **Equipos**: 51 filiales de novatos internacionales. Es el punto de inicio profesional de la inmensa mayoría de los talentos latinoamericanos previo a su asignación en EE.UU.

##### 2. Florida Complex League — FCL (`leagueId=124`)
- **Sede**: Complejos de entrenamiento primaveral en Florida (Grapefruit League).
- **Equipos**: 15 filiales de novatos (Braves, Orioles, Red Sox, Rays, Twins, Pirates, Marlins, Mets, Cardinals, Astros, Nationals, Tigers, Phillies, Blue Jays).
- **Statcast**: Dispone de telemetría Hawk-Eye en los campos principales de Spring Training.

##### 3. Arizona Complex League — ACL (`leagueId=121`)
- **Sede**: Complejos de entrenamiento primaveral en Arizona (Cactus League).
- **Equipos**: 15 filiales de novatos (D-backs, Cubs, White Sox, Reds, Guardians, Rockies, Royals, Angels, Dodgers, Brewers, Athletics, Padres, Giants, Mariners, Rangers).
- **Statcast**: Dispone de telemetría Hawk-Eye en los campos principales de Spring Training.

##### 4. Venezuelan Summer League — VSL (`leagueId=134` — Histórica)
- **Sede**: Históricamente en Aguirre y Guacara (Estado Carabobo, Venezuela).
- **Datos**: Registros históricos en MLB Stats API de prospectos venezolanos que debutaron entre finales de los 90 y 2015.

#### I. Australian Baseball League — ABL (`leagueId=595`, `sportId=17`)
- **¡SÍ EXISTE 100% OFICIAL!** en la API bajo `sportId=17` (Winter Leagues).
- Se disputa de noviembre a febrero. Es destino preferencial para prospectos de organizaciones de Grandes Ligas que buscan sumar entradas y turnos en invierno boreal.
- **Franquicias oficiales**:
  - **Adelaide Giants**: `id: 4064`, abbr: `ADE`
  - **Brisbane Bandits**: `id: 4065`, abbr: `BRI`
  - **Canberra Cavalry**: `id: 4066`, abbr: `CAN`
  - **Melbourne Aces**: `id: 4067`, abbr: `MEL`
  - **Perth Heat**: `id: 4068`, abbr: `PER`
  - **Sydney Blue Sox**: `id: 4069`, abbr: `SYD`

#### J. Realidad de Colombia (LPB) y Nicaragua (LBPN)
- **Ligas Domésticas Regulares de Clubes**: La **Liga Profesional de Béisbol Colombiano (LPB)** y la **Liga de Béisbol Profesional Nacional de Nicaragua (LBPN)** **NO** poseen un `leagueId` doméstico para su calendario regular en MLB Stats API (a diferencia de LVBP, LIDOM, LBPRC y LMP, que tienen convenios oficiales directos de scoring en vivo con MLBAM).
- **Cobertura SÍ disponible en MLB Stats API**:
  1. **Serie del Caribe (`leagueId=162`)**: Equipos campeones que participan como invitados (ej. *Caimanes de Barranquilla*, *Vaqueros de Montería*, *Gigantes de Rivas*) tienen boxscores completos pitcheo a pitcheo en la API.
  2. **Clásico Mundial WBC (`leagueId=160`) y Clasificatorios (`leagueId=159`)**:
     - **Selección de Colombia**: `teamId: 792`, abbr: `COL`
     - **Selección de Nicaragua**: `teamId: 881`, abbr: `NCA`
  3. **Seguimiento Individual de Jugadores**: Los peloteros colombianos y nicaragüenses cuentan con perfiles unívocos (`person.id`) con seguimiento en MLB, MiLB (Triple-A a Clase A) y ligas invernales asociadas.
- **Estrategia de Integración Recomendada**: Para construir vistas de la temporada doméstica de Colombia o Nicaragua, se utiliza una **arquitectura híbrida**: el ingestor captura los boxscores de sus federaciones (FCB / FENIBA) hacia tablas en **Supabase** (`colombia_games`, `nicaragua_games`), aplicando exactamente los mismos motores matemáticos (`wpa_engine`, `elo`, `situacional`, Canvas Nestico) de la skill.

#### K. Ligas Asiáticas (NPB Japón, KBO Corea del Sur, CPBL Taiwán)

##### 1. Nippon Professional Baseball — NPB Japón (`sportId=31`)
- **Central League (`leagueId=545`)**:
  - **Tokyo Yomiuri Giants**: `id: 241`, abbr: `YOM`
  - **Hanshin Tigers**: `id: 341`, abbr: `HAN`
  - **Yokohama DeNA BayStars**: `id: 2800`, abbr: `YOK`
  - **Hiroshima Toyo Carp**: `id: 2805`, abbr: `HIR`
  - **Tokyo Yakult Swallows**: `id: 2673`, abbr: `YAK`
  - **Chunichi Dragons**: `id: 2798`, abbr: `CHU`
- **Pacific League (`leagueId=546`)**:
  - **Fukuoka SoftBank Hawks**: `id: 242`, abbr: `FUK`
  - **Orix Buffaloes**: `id: 2797`, abbr: `ORI`
  - **Chiba Lotte Marines**: `id: 2670`, abbr: `LOT`
  - **Tohoku Rakuten Golden Eagles**: `id: 2674`, abbr: `RAK`
  - **Saitama Seibu Lions**: `id: 240`, abbr: `SEI`
  - **Hokkaido Nippon-Ham Fighters**: `id: 2671`, abbr: `NHF`

##### 2. Korean Baseball Organization — KBO Corea del Sur (`sportId=32`, `leagueId=161`)
- **Doosan Bears**: `id: 2911`, abbr: `DSN`, code: `don`
- **LG Twins**: `id: 2913`, abbr: `LGT`, code: `lgt`
- **Kia Tigers**: `id: 1190`, abbr: `KIA`, code: `kia`
- **Samsung Lions**: `id: 2914`, abbr: `LIO`, code: `lio`
- **SSG Landers**: `id: 2915`, abbr: `SSG`, code: `ssg`
- **KT Wiz**: `id: 5050`, abbr: `KTW`, code: `ktw`
- **Hanwha Eagles**: `id: 2912`, abbr: `HAN`, code: `hnw`
- **Lotte Giants**: `id: 2672`, abbr: `LOT`, code: `ltt`
- **NC Dinos**: `id: 5051`, abbr: `NCD`, code: `ncd`
- **Kiwoom Heroes**: `id: 2916`, abbr: `KIW`, code: `kiw`

##### 3. Chinese Professional Baseball League — CPBL Taiwán (`sportId=51`, `leagueId=552`)
- **Competiciones oficiales y selección nacional**:
  - **Chinese Taipei (Selección Nacional)**: `teamId: 791` (y `2474`), abbr: `TPE` (participación en WBC, Premier12 y World Baseball Classic Qualifiers).
  - **Franquicias de CPBL**: CTBC Brothers, Rakuten Monkeys, Uni-President 7-Eleven Lions, Fubon Guardians, Wei Chuan Dragons y TSG Hawks.

#### L. Realidad de las Ligas Europeas
- **Ligas Europeas de Clubes**:
  - Las competiciones domésticas europeas (**Honkbal Hoofdklasse** en Países Bajos, **Serie A** en Italia, **Baseball-Bundesliga** en Alemania, **División de Honor** en España) **NO** están ingestadas a nivel de clubes en MLB Stats API. Operan bajo los sistemas de anotación de **WBSC Europe** (*MyBallClub* / CEB).
  - **Presencia Europea SÍ disponible en MLB Stats API**:
    1. **Haarlem Baseball Week (Países Bajos)**: Torneo bianual oficial registrado bajo `leagueId: 519`, `sportId: 51`.
    2. **Selecciones Nacionales Europeas en WBC / WBSC (`sportId=51`)**:
       - **Reino de los Países Bajos / Holanda**: `teamId: 878`, abbr: `NED` (y `2484`)
       - **Italia**: `teamId: 841`, abbr: `ITA`
       - **Gran Bretaña**: `teamId: 821`, abbr: `GBR`
       - **República Checa / Chequia**: `teamId: 800`, abbr: `CZE` (y `2477`)
       - **Alemania**: `teamId: 819`, abbr: `GER` (y `2479`)
       - **España**: `teamId: 920`, abbr: `ESP`
       - **Francia**: `teamId: 815`, abbr: `FRA`
    3. **Israel Baseball League (IBL)**: Registrada históricamente como `leagueId: 445`.

#### M. Ligas Menores Clase A (High-A y Single-A)

##### 1. High-A (Clase A Fuerte / Avanzada — `sportId=13`)
- **Ligas Oficiales**:
  - **South Atlantic League (`SAL`)**: `leagueId: 116` (12 equipos: Aberdeen, Brooklyn, Jersey Shore, Wilmington, Greensboro, Hudson Valley, etc.)
  - **Midwest League (`MID`)**: `leagueId: 118` (12 equipos: Great Lakes, Lake County, West Michigan, Dayton, Fort Wayne, Lansing, etc.)
  - **Northwest League (`NWL`)**: `leagueId: 126` (6 equipos: Eugene, Everett, Hillsboro, Spokane, Tri-City, Vancouver)
- **Total de Equipos**: 30 franquicias (exactamente una filial por cada organización de MLB).
- **Cobertura**: Boxscores completos en vivo, play-by-play, game logs y seguimiento de pitcheo/bateo.

##### 2. Single-A (Clase A Baja / Full Season — `sportId=14`)
- **Ligas Oficiales**:
  - **Carolina League (`CAR`)**: `leagueId: 122` (12 equipos: Carolina, Down East, Fredericksburg, Lynchburg, Salem, Delmarva, etc.)
  - **Florida State League (`FSL`)**: `leagueId: 123` (10 equipos: Bradenton, Clearwater, Daytona, Dunedin, Fort Myers, Jupiter, Lakeland, Palm Beach, St. Lucie, Tampa)
  - **California League (`CAL`)**: `leagueId: 110` (8 equipos: Fresno, Modesto, San Jose, Stockton, Inland Empire, Lake Elsinore, Rancho Cucamonga, Visalia)
- **Total de Equipos**: 30 franquicias (una filial por cada organización de MLB).
- **Particularidad Sabermétrica (Hawk-Eye en FSL)**: Dado que los 10 clubes de la **Florida State League** disputan sus encuentros en los complejos oficiales de Spring Training de sus organizaciones matrices de MLB, una gran parte de estos estadios cuenta con la infraestructura de cámaras **Hawk-Eye instalada y calibrada**, permitiendo extraer datos de telemetría **Statcast** (Exit Velocity, Launch Angle, Barrels y Spin Rate) incluso en nivel Single-A.

---

## 2. Endpoints Canónicos y Parámetros Esenciales

Todos los llamados a la API deben utilizar la base canónica:
```http
https://statsapi.mlb.com/api/v1
```
(O `https://statsapi.mlb.com/api/v1.1` para endpoints de juego en vivo detallados).

### 2.1. Calendario y Resultados de Juegos (`schedule`)

Permite obtener todos los encuentros de un rango de fechas o de una temporada completa, incluyendo equipos, marcadores, estado y el `gamePk`.

```http
GET /schedule?sportId={sportId}&leagueId={leagueId}&season={season}&hydrate=team,linescore,probablePitcher,decisions
```

**Parámetros clave:**
- `sportId`: Identificador del deporte (`17` para invernales/caribe, `1` para MLB).
- `leagueId`: Identificador de la liga (`135` LVBP, `131` LIDOM, etc.).
- `season`: Año canónico de la temporada (`2025`).
- `hydrate`: Enriquece la respuesta en un solo llamado. Se recomienda incluir `linescore,team,decisions,probablePitcher`.

**Ejemplo de respuesta condensada:**
```json
{
  "dates": [
    {
      "date": "2025-11-15",
      "games": [
        {
          "gamePk": 782410,
          "gameType": "R",
          "season": "2025",
          "status": { "abstractGameState": "Final", "detailedState": "Final" },
          "teams": {
            "away": { "team": { "id": 695, "name": "Leones del Caracas" }, "score": 6 },
            "home": { "team": { "id": 696, "name": "Navegantes del Magallanes" }, "score": 4 }
          }
        }
      ]
    }
  ]
}
```

---

### 2.2. Boxscore y Play-by-Play en Vivo (`game/{gamePk}/feed/live`)

El endpoint más exhaustivo de un juego específico. Contiene toda la información de alineaciones, reemplazos, conteos pitcheo a pitcheo, jugadas (`allPlays`) y estadísticas consolidadas.

```http
GET /game/{gamePk}/feed/live
```

**Secciones críticas del JSON:**
- `gameData.teams`: Información biográfica y colores de ambos clubes.
- `gameData.players`: Catálogo de todos los jugadores que participaron con su `id`, `fullName`, `primaryNumber`, `batSide`, `pitchHand`.
- `liveData.plays.allPlays`: Lista cronológica de todas las jugadas del encuentro.
  - Cada jugada incluye: `about` (entrada, mitad, out inicial y final), `count` (bolas, strikes, outs), `matchup` (bateador y lanzador involucrados, lado del bateo/lanzamiento), `playEvents` (cada lanzamiento individual con velocidad, tipo y resultado), y `playEndTime`.
- `liveData.boxscore.teams.away.players` / `home.players`: Estadísticas del juego desglosadas por jugador (`person.id`, `stats.batting`, `stats.pitching`).

---

### 2.3. Registro de Salidas de un Lanzador (`people/{playerId}/stats?stats=gameLog`)

Crucial para construir la tarjeta de Thomas Nestico y la vista de **Pitching Summary**:

```http
GET /people/{playerId}/stats?stats=gameLog&group=pitching&season={season}&sportId={sportId}
```

**Parámetros esenciales:**
- `group=pitching`: Filtra estadísticas exclusivas de lanzador.
- `stats=gameLog`: Retorna el arreglo de juegos individuales en lugar del acumulado general.
- `season={season}`: Filtra por la temporada especificada.
- `sportId={sportId}`: Si se omite, la API por defecto busca solo en MLB (`sportId=1`), ignorando los juegos invernales del jugador. Debe enviarse explícitamente `sportId=17` para ligas como LVBP o LIDOM.

**Campos extraídos por juego (`split.stat`):**
```typescript
interface RawGameLogStat {
  gamesStarted: number;   // 1 si fue abridor, 0 si fue relevista
  inningsPitched: string; // ej: "5.2" o "1.0"
  runs: number;
  earnedRuns: number;
  strikeOuts: number;
  baseOnBalls: number;
  hits: number;
  homeRuns: number;
  numberOfPitches?: number;
  strikes?: number;
  wins?: number;
  losses?: number;
  saves?: number;
  holds?: number;
}
```

---

### 2.4. Tabla de Posiciones (`standings`)

```http
GET /standings?leagueId={leagueId}&season={season}&standingsTypes=regularSeason
```

Devuelve la lista de equipos con:
- `wins`, `losses`, `pct`
- `runsScored`, `runsAllowed`, `runDifferential`
- `streak` (racha actual, ej. `W3`)
- `gamesBack` (juegos de diferencia)

---

### 2.5. Rosters y Equipos (`teams/{teamId}/roster`)

```http
GET /teams/{teamId}/roster?season={season}&rosterType=fullRoster
```

Permite mapear el plantel completo con fotos oficiales, números de camisa y posiciones primarias (`primaryPosition.abbreviation`).

---

## 3. Manejo de Fases de Campeonato y Refuerzos

En el béisbol invernal del Caribe, los campeonatos se dividen en fases muy delimitadas:
1. **Temporada Regular (`gameType = 'R'`)**
2. **Round Robin / Todos contra Todos (`gameType = 'L'`)**
3. **Serie Final (`gameType = 'F'`)**

### 3.1. El Problema del Refuerzo (Franquicia Canónica)
En el Round Robin y Serie Final, los equipos eliminados ceden jugadores como "refuerzos" a los clasificados (ej. Leandro Cedeño reforzando a Navegantes del Magallanes perteneciendo originalmente a Leones del Caracas).

**Regla de Oro de Asignación de Equipo:**
Para evitar que un jugador aparezca con el escudo del rival en las tablas generales o en su perfil histórico:
1. La franquicia canónica se determina por el equipo con el que jugó en **Temporada Regular (`gameType == 'R'`)**.
2. Si solo jugó en postemporada o como refuerzo, se adopta el equipo de postemporada como fallback.
3. Al consultar con `phase='all'`, las estadísticas se suman, pero la etiqueta del jugador preserva su equipo canónico regular.

---

## 4. Estrategia de Fallback Multi-Temporada

Es muy común que un usuario seleccione un lanzador que lanzó en 2024 pero aún no debuta en 2025, o viceversa. Un error 404 rompe la experiencia de usuario.

### 4.1. Algoritmo de Auto-Descubrimiento de Temporada Activa
Al consultar los datos de temporada de un lanzador:

```typescript
export async function fetchPitcherSeasonWithFallback(
  playerId: number,
  requestedSeason: number,
  sportId: number = 17
) {
  // Lista de temporadas históricas a explorar en orden decreciente
  const seasonsToTry = [requestedSeason, 2025, 2024, 2023, 2022].filter(
    (v, i, a) => a.indexOf(v) === i
  );

  for (const season of seasonsToTry) {
    const url = `https://statsapi.mlb.com/api/v1/people/${playerId}/stats?stats=gameLog&group=pitching&season=${season}&sportId=${sportId}`;
    try {
      const res = await fetch(url, { next: { revalidate: 3600 } });
      if (!res.ok) continue;

      const data = await res.json();
      const splits = data.stats?.[0]?.splits || [];

      if (splits.length > 0) {
        return {
          season,
          splits,
          found: true
        };
      }
    } catch {
      continue;
    }
  }

  // Si no lanzó en ninguna, retornar objeto vacío controlado (HTTP 200)
  return {
    season: requestedSeason,
    splits: [],
    found: false
  };
}
```

---

## 5. Resiliencia de Red y Prevención de Bloqueos

MLB Stats API es un servicio público de alta disponibilidad pero susceptible a estrangulamiento (*rate-limiting*) si se realizan ráfagas sin control.

### Reglas Obligatorias:
1. **Siempre incluir un User-Agent y cabeceras informativas:**
   ```typescript
   const headers = {
     "User-Agent": "Mozilla/5.0 (compatible; BaseballWebPlatform/2.0; +https://republicaraquista.com)",
     "Accept": "application/json",
   };
   ```
2. **Timeouts Explícitos:** Toda petición fetch debe estar resguardada por un `AbortSignal.timeout(10000)` (10 segundos máximo).
3. **Caché en el Borde / Memoria:**
   - Temporadas finalizadas (2024, 2023, 2022): Caché permanente (`Cache-Control: public, max-age=86400, s-maxage=604800`).
   - Temporada en curso: Caché de 5 a 15 minutos en Next.js (`{ next: { revalidate: 600 } }`).
   - Boxscore de juegos en vivo: Polling cada 30-45 segundos máximo.
