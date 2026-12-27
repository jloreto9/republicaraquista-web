#!/usr/bin/env python3
"""
Sincronización Permanente de Fotos de Peloteros y Staff Técnico (LVBP)
======================================================================
Descarga, valida y optimiza retratos reales en `public/assets/players/{id}.png`
y `public/assets/staff/{slug}.png`, eliminando placeholders conocidos (lockout
MLB de 11,820B, siluetas genéricas, no_picture.png y placeholder histórico) y
regenerando `src/lib/player-photos-data.ts`.

Cascada de fuentes por pelotero (id, full_name):
  1. MLB Headshot 67/current (rechazando X-Image-Modified: 1 y MD5 placeholder)
  2. MLB Headshot milb/current (MiLB / ligas internacionales)
  3. LVBP_HISTORY_API_URL (búsqueda por apellido + match normalizado)
  4. ESPN Search API + a.espncdn.com (con fallback combiner/i)

Uso:
  python scripts/sync_player_photos.py
"""

from __future__ import annotations

import hashlib
import io
import json
import logging
import os
import re
import socket
import sys
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

from PIL import Image

socket.setdefaulttimeout(30.0)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)
logger = logging.getLogger("sync_player_photos")

BASE_DIR = Path(__file__).resolve().parent.parent
PLAYERS_DIR = BASE_DIR / "public" / "assets" / "players"
STAFF_DIR = BASE_DIR / "public" / "assets" / "staff"
PHOTOS_DATA_TS = BASE_DIR / "src" / "lib" / "player-photos-data.ts"
ENV_FILE = BASE_DIR / ".env.local"

USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
    "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
)

# MD5 de placeholders conocidos (lockout MLB, siluetas genéricas, TuJonrón, histórico)
PLACEHOLDER_MD5S = {
    "e8d4e61171c4724c1f8fce158c4e379b",  # MLB lockout home-plate (11,820B)
    "0b1ff24ce8e6b899e1ce22d1520154a5",  # MLB generic silhouette (5,318B)
    "4b0a38bb6f2a21ea545b6d0aa4304f82",  # MLB generic silhouette (2,546B)
    "711358a0c8ff33b6614b1c1bd2018000",  # MLB lockout silo (6,730B)
    "a656b48f611fef66f66467eacd9dcf1c",  # MLB lockout jpg (21,338B)
    "3be12c5f085612c65d28ca990dab6fa3",  # TuJonrón no_picture.png (12,012B)
    "17e8674b46d1b7cdf4eb109cd58a3970",  # LVBP History API placeholder (6,684B)
    "18215695ecda16dd6dc7dbb92825321e",  # MLB lockout 83/current (10,020B)
    "0abd9f981008a1f5722ec96bb6769f1a",  # MLB generic silo (6,452B)
}

LOCKOUT_MD5 = "e8d4e61171c4724c1f8fce158c4e379b"
MIN_VALID_BYTES = 3500
NAME_CONNECTORS = {"de", "del", "la", "las", "los", "san", "jr", "sr", "ii", "iii", "iv"}

STAFF_SOURCES = [
    {"slug": "lipso-nava", "name": "Lipso Nava", "history_ids": ["navalip001"], "search": "Lipso Nava"},
    {"slug": "ramon-castro", "name": "Ramón Castro", "history_ids": ["castram002"], "search": "Ramon Castro"},
    {"slug": "willie-romero", "name": "Willie Romero", "history_ids": ["romewil001"], "search": "Wilfredo Romero"},
    {"slug": "roger-cedeno", "name": "Roger Cedeño", "history_ids": ["cederog001"], "search": "Roger Cedeno"},
    {"slug": "franklin-font", "name": "Franklin Font", "history_ids": ["fontfra001"], "search": "Franklin Font"},
    {"slug": "levi-romero", "name": "Levi Romero", "history_ids": ["romelev001"], "search": "Levi Romero"},
    {"slug": "alfredo-gonzalez", "name": "Alfredo González", "history_ids": ["gonzalf002"], "search": "Alfredo Gonzalez"},
    {"slug": "ligmer-morales", "name": "Ligmer Morales", "history_ids": [], "search": "Ligmer Morales"},
    {"slug": "robinson-chirinos", "name": "Robinson Chirinos", "history_ids": ["chirrob001"], "search": "Robinson Chirinos"},
]


def load_env() -> dict[str, str]:
    env: dict[str, str] = {}
    if ENV_FILE.exists():
        for line in ENV_FILE.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            env[k.strip()] = v.strip().strip('"').strip("'")
    for key in ("NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "LVBP_HISTORY_API_URL", "LVBP_HISTORY_API_KEY"):
        if os.environ.get(key):
            env[key] = os.environ[key]
    return env


def normalize_name(name: str) -> str:
    nfkd = unicodedata.normalize("NFKD", name or "")
    ascii_only = nfkd.encode("ascii", "ignore").decode("ascii")
    cleaned = re.sub(r"[^a-zA-Z0-9\s]", " ", ascii_only).lower()
    return " ".join(cleaned.split())


def name_tokens(name: str) -> list[str]:
    return [t for t in normalize_name(name).split() if t and t not in NAME_CONNECTORS]


def is_confident_name_match(target_name: str, candidate_name: str) -> bool:
    t_tokens = name_tokens(target_name)
    c_tokens = name_tokens(candidate_name)
    if len(t_tokens) < 2 or len(c_tokens) < 2:
        return False
    # Exigir primer nombre y apellido (primer y último token significativo, o incluido como token exacto)
    first_match = t_tokens[0] == c_tokens[0]
    last_target = t_tokens[-1]
    last_match = last_target in c_tokens[1:]
    if first_match and last_match:
        return True
    # Permitir segundo nombre + apellido cuando target tiene >= 2 tokens
    t_set = set(t_tokens)
    c_set = set(c_tokens)
    if len(t_set & c_set) >= 2 and last_target in c_set and t_tokens[0] in c_set:
        return True
    return False


def http_get_bytes(url: str, headers: dict[str, str] | None = None, timeout: int = 12) -> tuple[bytes | None, dict[str, str]]:
    req_headers = {"User-Agent": USER_AGENT}
    if headers:
        req_headers.update(headers)
    req = urllib.request.Request(url, headers=req_headers)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            if resp.status != 200:
                return None, {}
            data = resp.read()
            resp_headers = {k.lower(): v for k, v in resp.headers.items()}
            return data, resp_headers
    except Exception:
        return None, {}


def is_valid_image_bytes(data: bytes | None, headers: dict[str, str] | None = None, check_modified_header: bool = False) -> bool:
    if not data or len(data) < MIN_VALID_BYTES:
        return False
    if check_modified_header and headers and headers.get("x-image-modified") == "1":
        return False
    md5 = hashlib.md5(data).hexdigest()
    if md5 in PLACEHOLDER_MD5S:
        return False
    try:
        with Image.open(io.BytesIO(data)) as img:
            w, h = img.size
            if w < 50 or h < 50:
                return False
            img.verify()
        return True
    except Exception:
        return False


def save_optimized_png(data: bytes, target_path: Path, max_size: tuple[int, int] = (213, 320)) -> bool:
    try:
        with Image.open(io.BytesIO(data)) as img:
            if img.mode not in ("RGB", "RGBA"):
                img = img.convert("RGBA")
            img.thumbnail(max_size, Image.Resampling.LANCZOS)
            target_path.parent.mkdir(parents=True, exist_ok=True)
            img.save(target_path, format="PNG", optimize=True)
        return True
    except Exception as e:
        logger.warning(f"No se pudo optimizar imagen hacia {target_path}: {e}")
        return False


def try_mlb_headshot(pid: int, variant: str) -> bytes | None:
    url = f"https://img.mlbstatic.com/mlb-photos/image/upload/w_213,q_auto:best/v1/people/{pid}/headshot/{variant}/current"
    data, headers = http_get_bytes(url, timeout=10)
    if is_valid_image_bytes(data, headers, check_modified_header=True):
        return data
    return None


def try_history_api(full_name: str, hist_url: str, hist_key: str, explicit_ids: list[str] | None = None) -> bytes | None:
    if not hist_url or not hist_key:
        return None
    auth_headers = {"X-API-Key": hist_key}

    candidate_ids: list[str] = list(explicit_ids or [])
    if not candidate_ids:
        tokens = name_tokens(full_name)
        if len(tokens) < 2:
            return None
        last_name = tokens[-1]
        qs = urllib.parse.urlencode({"q": last_name, "limit": 40})
        raw, _ = http_get_bytes(f"{hist_url}/v1/players?{qs}", headers=auth_headers, timeout=10)
        if not raw:
            return None
        try:
            items = json.loads(raw.decode("utf-8")).get("items") or []
        except Exception:
            return None
        matched = [
            it for it in items
            if it.get("player_id") and is_confident_name_match(full_name, it.get("full_name") or "")
        ]
        # Evitar elegir al azar si hay demasiados homónimos ambiguos sin match exacto
        if len(matched) > 1:
            exact = [it for it in matched if normalize_name(it.get("full_name") or "") == normalize_name(full_name)]
            if len(exact) == 1:
                matched = exact
            else:
                # Preferir el más reciente (2020+) si uno es claramente actual
                recent = [it for it in matched if str(it.get("last_season") or "") >= "2018"]
                matched = recent[:1] if len(recent) == 1 else []
        candidate_ids = [str(it["player_id"]) for it in matched]

    for hid in candidate_ids:
        data, _ = http_get_bytes(
            f"{hist_url}/v1/players/{urllib.parse.quote(hid, safe='')}/photo",
            headers=auth_headers,
            timeout=10,
        )
        if is_valid_image_bytes(data):
            return data
    return None


def try_espn_headshot(full_name: str) -> bytes | None:
    if len(name_tokens(full_name)) < 2:
        return None
    qs = urllib.parse.urlencode({
        "query": normalize_name(full_name),
        "limit": 5,
        "type": "player",
        "sport": "baseball",
    })
    raw, _ = http_get_bytes(f"https://site.web.api.espn.com/apis/common/v3/search?{qs}", timeout=10)
    if not raw:
        return None
    try:
        items = json.loads(raw.decode("utf-8")).get("items") or []
    except Exception:
        return None

    matched = [
        it for it in items
        if it.get("id") and is_confident_name_match(full_name, it.get("displayName") or "")
    ]
    if not matched:
        return None
    espn_id = str(matched[0]["id"]).strip()
    if not espn_id.isdigit():
        return None

    for url in (
        f"https://a.espncdn.com/i/headshots/mlb/players/full/{espn_id}.png",
        f"https://a.espncdn.com/combiner/i?img=/i/headshots/mlb/players/full/{espn_id}.png&w=213&h=155",
    ):
        data, _ = http_get_bytes(url, timeout=12)
        if is_valid_image_bytes(data):
            return data
    return None


def fetch_player_photo_cascade(pid: int, full_name: str, hist_url: str, hist_key: str) -> tuple[int, str, bytes | None]:
    # 1. MLB 67/current (sin X-Image-Modified: 1)
    data = try_mlb_headshot(pid, "67")
    if data:
        return pid, "mlb-67", data

    # 2. MLB milb/current
    data = try_mlb_headshot(pid, "milb")
    if data:
        return pid, "mlb-milb", data

    # 3. LVBP History API
    data = try_history_api(full_name, hist_url, hist_key)
    if data:
        return pid, "lvbp-history", data

    # 4. ESPN MLB headshots
    data = try_espn_headshot(full_name)
    if data:
        return pid, "espn", data

    return pid, "none", None


def sb_fetch_all(sb_url: str, sb_key: str, table: str, cols: str, filt: str = "") -> list[dict]:
    rows: list[dict] = []
    offset = 0
    headers = {"apikey": sb_key, "Authorization": f"Bearer {sb_key}"}
    while True:
        sep = "&" if filt else ""
        url = f"{sb_url}/rest/v1/{table}?select={cols}{sep}{filt}&order=id.asc&limit=1000&offset={offset}"
        raw, _ = http_get_bytes(url, headers=headers, timeout=25)
        if not raw:
            break
        chunk = json.loads(raw.decode("utf-8"))
        rows.extend(chunk)
        if len(chunk) < 1000:
            break
        offset += 1000
    return rows


def regenerate_player_photos_data_ts() -> int:
    valid_ids: list[int] = []
    for p in sorted(PLAYERS_DIR.glob("*.png"), key=lambda f: int(f.stem) if f.stem.isdigit() else 0):
        if not p.stem.isdigit():
            continue
        data = p.read_bytes()
        if hashlib.md5(data).hexdigest() in PLACEHOLDER_MD5S or len(data) < 2000:
            logger.warning(f"Omitiendo placeholder residual en TS: {p.name}")
            continue
        valid_ids.append(int(p.stem))

    valid_ids.sort()
    ids_line = ", ".join(str(i) for i in valid_ids)
    content = (
        "// Generado automáticamente - Registro de Fotos Oficiales LVBP / TuJonrón / MLB / ESPN\n"
        f"// Total de fotos locales disponibles en /assets/players/: {len(valid_ids)}\n\n"
        "export const LOCAL_PLAYER_IDS = new Set<number>([\n"
        f"{ids_line}\n"
        "]);\n\n"
        "export function hasLocalPlayerPhoto(playerId: number | string): boolean {\n"
        "  const idNum = Number(playerId);\n"
        "  return !isNaN(idNum) && LOCAL_PLAYER_IDS.has(idNum);\n"
        "}\n"
    )
    PHOTOS_DATA_TS.write_text(content, encoding="utf-8")
    return len(valid_ids)


def sync_staff(hist_url: str, hist_key: str) -> dict[str, str]:
    STAFF_DIR.mkdir(parents=True, exist_ok=True)
    results: dict[str, str] = {}
    for member in STAFF_SOURCES:
        slug = member["slug"]
        search_name = member["search"]
        target = STAFF_DIR / f"{slug}.png"
        data = try_history_api(search_name, hist_url, hist_key, explicit_ids=member["history_ids"])
        source = "lvbp-history"
        if not data:
            data = try_espn_headshot(search_name)
            source = "espn"
        if data and save_optimized_png(data, target, max_size=(213, 320)):
            results[slug] = source
            logger.info(f"Staff OK: {member['name']} -> {target.name} ({source}, {target.stat().st_size}B)")
        else:
            if target.exists():
                target.unlink()
            results[slug] = "none"
            logger.info(f"Staff sin foto real: {member['name']}")
    return results


def main() -> None:
    env = load_env()
    sb_url = env.get("NEXT_PUBLIC_SUPABASE_URL", "").rstrip("/")
    sb_key = env.get("SUPABASE_SERVICE_ROLE_KEY") or env.get("NEXT_PUBLIC_SUPABASE_ANON_KEY", "")
    hist_url = env.get("LVBP_HISTORY_API_URL", "").rstrip("/")
    hist_key = env.get("LVBP_HISTORY_API_KEY", "")

    if not sb_url or not sb_key:
        logger.error("Faltan credenciales de Supabase en .env.local o entorno.")
        sys.exit(1)

    PLAYERS_DIR.mkdir(parents=True, exist_ok=True)

    # 1. Auditar placeholders locales existentes
    local_placeholders: set[int] = set()
    existing_good: set[int] = set()
    for p in PLAYERS_DIR.glob("*.png"):
        if not p.stem.isdigit():
            continue
        pid = int(p.stem)
        data = p.read_bytes()
        if hashlib.md5(data).hexdigest() in PLACEHOLDER_MD5S or len(data) < 2000:
            local_placeholders.add(pid)
        else:
            existing_good.add(pid)

    logger.info(f"Locales válidos: {len(existing_good)}, placeholders detectados: {len(local_placeholders)}")

    # 2. Obtener jugadores de Supabase y priorizar activos 2026
    players_rows = sb_fetch_all(sb_url, sb_key, "players", "id,full_name,team_id")
    players_map = {int(r["id"]): str(r.get("full_name") or "").strip() for r in players_rows if r.get("id")}
    logger.info(f"Total jugadores en Supabase `players`: {len(players_map)}")

    games_2026 = sb_fetch_all(sb_url, sb_key, "games", "id", "season=eq.2026")
    gids_2026 = {int(g["id"]) for g in games_2026}
    bat_rows = sb_fetch_all(sb_url, sb_key, "batting_stats", "id,game_id,player_id,team_id")
    pit_rows = sb_fetch_all(sb_url, sb_key, "pitching_stats", "id,game_id,player_id,team_id")

    active_2026: set[int] = set()
    leones_2026: set[int] = set()
    for r in bat_rows + pit_rows:
        if int(r["game_id"]) in gids_2026 and r.get("player_id"):
            pid = int(r["player_id"])
            active_2026.add(pid)
            if r.get("team_id") == 695:
                leones_2026.add(pid)

    # Cola: todos los placeholders locales + faltantes 2026 + resto de tabla players
    missing_2026 = sorted(active_2026 - existing_good)
    missing_other = sorted((set(players_map) - existing_good) - set(missing_2026))
    queue_ids = list(dict.fromkeys(sorted(local_placeholders) + missing_2026 + missing_other))
    logger.info(
        f"Cola de sincronización: {len(queue_ids)} jugadores "
        f"(placeholders={len(local_placeholders)}, faltantes_2026={len(missing_2026)}, otros={len(missing_other)})"
    )

    # 3. Ejecutar descargas en paralelo
    counts: dict[str, int] = {"mlb-67": 0, "mlb-milb": 0, "lvbp-history": 0, "espn": 0, "none": 0}
    replaced_placeholders = 0
    removed_placeholders = 0
    still_missing_2026: list[tuple[int, str]] = []
    still_missing_leones_2026: list[tuple[int, str]] = []

    with ThreadPoolExecutor(max_workers=10) as ex:
        futures = {
            ex.submit(fetch_player_photo_cascade, pid, players_map.get(pid, ""), hist_url, hist_key): pid
            for pid in queue_ids
        }
        for fut in as_completed(futures):
            pid, source, img_bytes = fut.result()
            counts[source] = counts.get(source, 0) + 1
            target = PLAYERS_DIR / f"{pid}.png"
            if img_bytes and save_optimized_png(img_bytes, target):
                if pid in local_placeholders:
                    replaced_placeholders += 1
                    logger.info(f"Placeholder reemplazado: {pid} ({players_map.get(pid, '')}) vía {source}")
            else:
                if pid in local_placeholders and target.exists():
                    target.unlink()
                    removed_placeholders += 1
                    logger.info(f"Placeholder eliminado (sin reemplazo real): {pid} ({players_map.get(pid, '')})")
                if pid in active_2026:
                    still_missing_2026.append((pid, players_map.get(pid, "")))
                if pid in leones_2026:
                    still_missing_leones_2026.append((pid, players_map.get(pid, "")))

    # 4. Sincronizar Coaching Staff
    logger.info("=== Sincronizando Coaching Staff ===")
    staff_results = sync_staff(hist_url, hist_key)

    # 5. Regenerar src/lib/player-photos-data.ts
    total_local = regenerate_player_photos_data_ts()

    logger.info("=== RESUMEN FINAL ===")
    logger.info(f"Fuentes resueltas: {counts}")
    logger.info(f"Placeholders reemplazados: {replaced_placeholders}, eliminados: {removed_placeholders}")
    logger.info(f"Total fotos locales válidas en player-photos-data.ts: {total_local}")
    logger.info(f"Activos 2026 aún sin foto ({len(still_missing_2026)}/{len(active_2026)}): {sorted(still_missing_2026)[:30]}")
    logger.info(f"Leones 2026 aún sin foto ({len(still_missing_leones_2026)}/{len(leones_2026)}): {sorted(still_missing_leones_2026)}")
    logger.info(f"Coaching staff: {staff_results}")


if __name__ == "__main__":
    main()
