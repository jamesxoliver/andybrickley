-- Andy Brickley Lifetime Career Database — Normalized Relational Schema (v3.0)
PRAGMA foreign_keys = ON;

DROP VIEW IF EXISTS v_franchise_splits;
DROP VIEW IF EXISTS v_league_splits;
DROP VIEW IF EXISTS v_bruins_hometown_alpha;
DROP VIEW IF EXISTS v_bruins_by_partner;
DROP TABLE IF EXISTS playing_seasons;
DROP TABLE IF EXISTS broadcast_seasons;
DROP TABLE IF EXISTS bruins_booth_record;
DROP TABLE IF EXISTS draft_210_cohort;
DROP TABLE IF EXISTS draft_210_all_time;
DROP TABLE IF EXISTS final_pick_all_time;
DROP TABLE IF EXISTS amateur_roots;
DROP TABLE IF EXISTS honors_registry;
DROP TABLE IF EXISTS quant_models;
DROP TABLE IF EXISTS notable_eras;
DROP TABLE IF EXISTS transactions;
DROP TABLE IF EXISTS jersey_numbers;
DROP TABLE IF EXISTS data_provenance;
DROP TABLE IF EXISTS media_credits;
DROP TABLE IF EXISTS on_course_guests;
DROP TABLE IF EXISTS family_lineage;
DROP TABLE IF EXISTS bruins_broadcasters;
DROP TABLE IF EXISTS broadcast_lexicon;

CREATE TABLE playing_seasons (
  id TEXT PRIMARY KEY,
  season TEXT NOT NULL,
  start_year INTEGER NOT NULL,
  age INTEGER NOT NULL,
  team TEXT NOT NULL,
  team_short TEXT NOT NULL,
  league TEXT NOT NULL,
  tier TEXT NOT NULL,
  competition TEXT NOT NULL,
  gp INTEGER,
  g INTEGER,
  a INTEGER,
  pts INTEGER,
  pim INTEGER,
  ppg REAL,
  gpg REAL,
  apg REAL,
  goal_share REAL,
  pace_82_pts REAL,
  era_adj_pts REAL,
  milestone TEXT
);

CREATE TABLE broadcast_seasons (
  id TEXT PRIMARY KEY,
  season TEXT NOT NULL,
  start_year INTEGER NOT NULL,
  network TEXT NOT NULL,
  medium TEXT NOT NULL,
  role TEXT NOT NULL,
  partner TEXT NOT NULL,
  est_games INTEGER NOT NULL,
  est_hours REAL NOT NULL,
  notes TEXT
);

CREATE TABLE bruins_booth_record (
  season TEXT PRIMARY KEY,
  start_year INTEGER NOT NULL,
  era_group TEXT NOT NULL,
  partner TEXT NOT NULL,
  gp INTEGER NOT NULL,
  w INTEGER NOT NULL,
  l INTEGER NOT NULL,
  t INTEGER NOT NULL,
  otl INTEGER NOT NULL,
  pts INTEGER NOT NULL,
  pts_pct REAL NOT NULL,
  made_playoffs INTEGER NOT NULL,
  note TEXT
);

CREATE TABLE draft_210_cohort (
  draft_year INTEGER PRIMARY KEY,
  round_num INTEGER NOT NULL,
  overall_pick INTEGER NOT NULL,
  player TEXT NOT NULL,
  position TEXT NOT NULL,
  team TEXT NOT NULL,
  nhl_gp INTEGER NOT NULL,
  note TEXT
);

CREATE TABLE draft_210_all_time (
  rank_pts INTEGER PRIMARY KEY,
  draft_year INTEGER NOT NULL,
  round_num INTEGER NOT NULL,
  final_pick_of_draft INTEGER NOT NULL,
  player TEXT NOT NULL,
  position TEXT NOT NULL,
  team TEXT NOT NULL,
  nhl_gp INTEGER NOT NULL,
  nhl_pts INTEGER NOT NULL,
  note TEXT
);

CREATE TABLE final_pick_all_time (
  rank_pts INTEGER PRIMARY KEY,
  draft_year INTEGER NOT NULL,
  overall_pick INTEGER NOT NULL,
  player TEXT NOT NULL,
  position TEXT NOT NULL,
  team TEXT NOT NULL,
  nhl_gp INTEGER NOT NULL,
  nhl_pts INTEGER NOT NULL,
  note TEXT
);

CREATE TABLE amateur_roots (
  id TEXT PRIMARY KEY,
  years TEXT NOT NULL,
  level TEXT NOT NULL,
  organization TEXT NOT NULL,
  location TEXT NOT NULL,
  details TEXT NOT NULL
);

CREATE TABLE honors_registry (
  id TEXT PRIMARY KEY,
  year TEXT NOT NULL,
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  organization TEXT NOT NULL,
  details TEXT NOT NULL
);

CREATE TABLE quant_models (
  model_id TEXT PRIMARY KEY,
  category TEXT NOT NULL,
  metric_name TEXT NOT NULL,
  observed_value TEXT NOT NULL,
  benchmark_value TEXT NOT NULL,
  delta_display TEXT NOT NULL,
  methodology TEXT NOT NULL
);

CREATE TABLE notable_eras (
  id TEXT PRIMARY KEY,
  years TEXT NOT NULL,
  team TEXT NOT NULL,
  headline TEXT NOT NULL,
  legends TEXT NOT NULL,
  context TEXT NOT NULL
);

CREATE TABLE transactions (
  id TEXT PRIMARY KEY,
  event_date TEXT NOT NULL,
  event_type TEXT NOT NULL,
  team TEXT NOT NULL,
  details TEXT NOT NULL
);

CREATE TABLE jersey_numbers (
  team TEXT NOT NULL,
  league TEXT NOT NULL,
  seasons TEXT NOT NULL,
  jersey_number TEXT NOT NULL,
  PRIMARY KEY (team, seasons)
);

CREATE TABLE data_provenance (
  table_name TEXT PRIMARY KEY,
  status TEXT NOT NULL,
  sources TEXT NOT NULL,
  methodology TEXT NOT NULL
);

CREATE TABLE media_credits (
  id TEXT PRIMARY KEY,
  years TEXT NOT NULL,
  program TEXT NOT NULL,
  network TEXT NOT NULL,
  role TEXT NOT NULL,
  recognition TEXT NOT NULL,
  details TEXT NOT NULL
);

CREATE TABLE on_course_guests (
  id TEXT PRIMARY KEY,
  guest TEXT NOT NULL,
  sport TEXT NOT NULL,
  affiliation TEXT NOT NULL,
  major_titles INTEGER NOT NULL,
  accolades TEXT NOT NULL
);

CREATE TABLE family_lineage (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  relation TEXT NOT NULL,
  sport TEXT NOT NULL,
  era TEXT NOT NULL,
  highlights TEXT NOT NULL
);

CREATE TABLE bruins_broadcasters (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  years TEXT NOT NULL,
  seasons INTEGER NOT NULL,
  bruins_nhl_gp INTEGER NOT NULL,
  note TEXT NOT NULL
);

CREATE TABLE broadcast_lexicon (
  id TEXT PRIMARY KEY,
  phrase TEXT NOT NULL,
  theme TEXT NOT NULL,
  situation TEXT NOT NULL,
  meaning TEXT NOT NULL
);

CREATE TABLE career_travel_log (
  id TEXT PRIMARY KEY,
  scope TEXT NOT NULL,
  era TEXT NOT NULL,
  years TEXT NOT NULL,
  mode TEXT NOT NULL,
  seasons_or_trips TEXT NOT NULL,
  est_miles INTEGER NOT NULL,
  methodology TEXT NOT NULL
);

CREATE VIEW v_league_splits AS
SELECT
  league, competition, COUNT(*) AS seasons,
  SUM(COALESCE(gp, 0)) AS gp, SUM(COALESCE(g, 0)) AS g,
  SUM(COALESCE(a, 0)) AS a, SUM(COALESCE(pts, 0)) AS pts,
  ROUND(CAST(SUM(COALESCE(pts, 0)) AS REAL) / NULLIF(SUM(COALESCE(gp, 0)), 0), 3) AS ppg,
  SUM(COALESCE(pim, 0)) AS pim
FROM playing_seasons
GROUP BY league, competition
ORDER BY pts DESC;

CREATE VIEW v_franchise_splits AS
SELECT
  team, team_short, league, COUNT(*) AS records,
  SUM(COALESCE(gp, 0)) AS gp, SUM(COALESCE(g, 0)) AS g,
  SUM(COALESCE(a, 0)) AS a, SUM(COALESCE(pts, 0)) AS pts,
  ROUND(CAST(SUM(COALESCE(pts, 0)) AS REAL) / NULLIF(SUM(COALESCE(gp, 0)), 0), 3) AS ppg
FROM playing_seasons
GROUP BY team, team_short, league
ORDER BY pts DESC;

CREATE VIEW v_bruins_hometown_alpha AS
SELECT
  CASE WHEN team_short = 'BOS' THEN 'Boston Bruins (Home)' ELSE 'Other NHL Franchises (4)' END AS cohort,
  SUM(gp) AS gp, SUM(g) AS g, SUM(a) AS a, SUM(pts) AS pts,
  ROUND(CAST(SUM(pts) AS REAL) / SUM(gp), 3) AS ppg
FROM playing_seasons
WHERE league = 'NHL' AND competition = 'Regular Season'
GROUP BY cohort;

CREATE VIEW v_bruins_by_partner AS
SELECT
  era_group,
  COUNT(*) AS seasons,
  SUM(gp) AS gp,
  SUM(w) AS w,
  SUM(l) AS l,
  SUM(t) AS t,
  SUM(otl) AS otl,
  SUM(pts) AS pts,
  ROUND(CAST(SUM(pts) AS REAL) / (SUM(gp) * 2.0), 3) AS pts_pct,
  SUM(made_playoffs) AS playoff_seasons
FROM bruins_booth_record
GROUP BY era_group;
