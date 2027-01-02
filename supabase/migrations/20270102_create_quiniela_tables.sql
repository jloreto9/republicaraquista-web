-- Spec 055: La Quiniela Caraquista — Tablas aisladas con RLS
-- No modifica ninguna tabla deportiva existente (games, batting_stats, pitching_stats, teams, players).

CREATE TABLE IF NOT EXISTS public.quiniela_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  alias text NOT NULL CHECK (char_length(alias) BETWEEN 3 AND 20),
  token_hash text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS quiniela_profiles_alias_lower_idx
  ON public.quiniela_profiles (lower(alias));

CREATE TABLE IF NOT EXISTS public.quiniela_season_stats (
  profile_id uuid NOT NULL REFERENCES public.quiniela_profiles(id) ON DELETE CASCADE,
  season integer NOT NULL,
  total_points integer NOT NULL DEFAULT 0,
  current_streak integer NOT NULL DEFAULT 0,
  best_streak integer NOT NULL DEFAULT 0,
  correct_picks integer NOT NULL DEFAULT 0,
  total_picks integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (profile_id, season)
);

CREATE INDEX IF NOT EXISTS quiniela_season_stats_ranking_idx
  ON public.quiniela_season_stats (season, total_points DESC, correct_picks DESC);

CREATE TABLE IF NOT EXISTS public.quiniela_game_lines (
  game_id bigint PRIMARY KEY,
  season integer NOT NULL,
  game_date date NOT NULL,
  home_win_prob numeric(4, 3) NOT NULL CHECK (home_win_prob BETWEEN 0.050 AND 0.950),
  away_win_prob numeric(4, 3) NOT NULL CHECK (away_win_prob BETWEEN 0.050 AND 0.950),
  leones_total_line numeric(4, 1),
  locked_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS quiniela_game_lines_date_idx
  ON public.quiniela_game_lines (season, game_date);

CREATE TABLE IF NOT EXISTS public.quiniela_picks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.quiniela_profiles(id) ON DELETE CASCADE,
  season integer NOT NULL,
  game_date date NOT NULL,
  game_id bigint NOT NULL,
  pick_type text NOT NULL CHECK (pick_type IN ('winner', 'leones_total', 'leones_hr')),
  selection text NOT NULL,
  locked_prob numeric(4, 3),
  locked_line numeric(4, 1),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'won', 'lost', 'void')),
  points_awarded integer NOT NULL DEFAULT 0,
  settled_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (profile_id, game_id, pick_type)
);

CREATE INDEX IF NOT EXISTS quiniela_picks_pending_game_idx
  ON public.quiniela_picks (game_id)
  WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS quiniela_picks_consensus_idx
  ON public.quiniela_picks (game_date, game_id, pick_type);

CREATE INDEX IF NOT EXISTS quiniela_picks_profile_season_idx
  ON public.quiniela_picks (profile_id, season, game_date DESC);

CREATE TABLE IF NOT EXISTS public.quiniela_daily_scores (
  profile_id uuid NOT NULL REFERENCES public.quiniela_profiles(id) ON DELETE CASCADE,
  season integer NOT NULL,
  game_date date NOT NULL,
  points integer NOT NULL DEFAULT 0,
  perfect_day_bonus integer NOT NULL DEFAULT 0,
  winners_correct integer NOT NULL DEFAULT 0,
  winners_total integer NOT NULL DEFAULT 0,
  scheduled_valid_games integer NOT NULL DEFAULT 0,
  leones_props_correct integer NOT NULL DEFAULT 0,
  leones_props_total integer NOT NULL DEFAULT 0,
  PRIMARY KEY (profile_id, season, game_date)
);

CREATE INDEX IF NOT EXISTS quiniela_daily_scores_weekly_idx
  ON public.quiniela_daily_scores (season, game_date DESC);

-- Row Level Security: escritura exclusivamente vía service_role (Route Handlers Next.js)
ALTER TABLE public.quiniela_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiniela_season_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiniela_game_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiniela_picks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiniela_daily_scores ENABLE ROW LEVEL SECURITY;

-- Lectura pública controlada solo para tablas agregadas/líneas (sin exponer token_hash ni picks privados)
DROP POLICY IF EXISTS "quiniela_season_stats_public_read" ON public.quiniela_season_stats;
CREATE POLICY "quiniela_season_stats_public_read"
  ON public.quiniela_season_stats
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "quiniela_game_lines_public_read" ON public.quiniela_game_lines;
CREATE POLICY "quiniela_game_lines_public_read"
  ON public.quiniela_game_lines
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "quiniela_daily_scores_public_read" ON public.quiniela_daily_scores;
CREATE POLICY "quiniela_daily_scores_public_read"
  ON public.quiniela_daily_scores
  FOR SELECT
  USING (true);
