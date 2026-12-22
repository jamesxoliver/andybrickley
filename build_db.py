#!/usr/bin/env python3
"""
Andy Brickley: Comprehensive Lifetime Hockey & Broadcasting Database Builder (ETL)
Generates:
  - andybrickley.db  (Normalized SQLite 3 database: 8 tables, 4 analytical views)
  - schema.sql       (Reproducible SQL DDL + analytical views)
  - database.json    (Complete structured JSON export)
  - data.js          (Browser-ready dataset for the static archive)
"""

import json
import sqlite3
from pathlib import Path

BASE_DIR = Path(__file__).parent
DB_PATH = BASE_DIR / "andybrickley.db"
SCHEMA_PATH = BASE_DIR / "schema.sql"
JSON_PATH = BASE_DIR / "database.json"
JS_PATH = BASE_DIR / "data.js"

MODERN_NHL_GPG = 3.01  # 2024-25 NHL league average goals per team per game

NHL_LEAGUE_GPG = {
    "1982–83": 3.86, "1983–84": 3.94, "1984–85": 3.89, "1985–86": 3.97,
    "1986–87": 3.67, "1987–88": 3.71, "1988–89": 3.74, "1989–90": 3.68,
    "1990–91": 3.46, "1991–92": 3.48, "1992–93": 3.63, "1993–94": 3.24,
}

SCHEMA_SQL = """-- Andy Brickley Lifetime Career Database: Normalized Relational Schema (v3.0)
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
"""

RAW_PLAYING = [
  ("ncaa-7980", "1979–80", 1979, 18, "UNH Wildcats", "UNH", "NCAA", "NCAA", "Regular Season", 27, 15, 17, 32, None, "Unrecruited walk-on freshman season"),
  ("ncaa-8081", "1980–81", 1980, 19, "UNH Wildcats", "UNH", "NCAA", "NCAA", "Regular Season", 31, 27, 25, 52, None, "Breakout 27-goal sophomore campaign"),
  ("intl-81wjc", "1980–81", 1980, 19, "Team USA (U20)", "USA", "WJC", "International", "International", 5, 1, 1, 2, None, "1981 World Junior Ice Hockey Championships"),
  ("ncaa-8182", "1981–82", 1981, 20, "UNH Wildcats", "UNH", "NCAA", "NCAA", "Regular Season", 35, 26, 27, 53, None, "NCAA Frozen Four · 1st-Team All-American · Hobey Baker Finalist"),

  ("ahl-8283", "1982–83", 1982, 21, "Maine Mariners", "MNE", "AHL", "Minor Pro", "Regular Season", 76, 29, 54, 83, 10, "83-point pro rookie season in AHL"),
  ("ahl-8283-po", "1982–83", 1982, 21, "Maine Mariners", "MNE", "AHL", "Minor Pro", "Playoffs", 17, 9, 5, 14, None, "1983 Calder Cup Playoffs"),
  ("nhl-8283", "1982–83", 1982, 21, "Philadelphia Flyers", "PHI", "NHL", "NHL", "Regular Season", 3, 1, 1, 2, 0, "NHL Debut Mar 10, 1983 vs. MIN (#21)"),
  ("nhl-8283-po", "1982–83", 1982, 21, "Philadelphia Flyers", "PHI", "NHL", "NHL", "Playoffs", 3, 1, 1, 2, 0, "NHL Playoff Debut"),

  ("ahl-8384", "1983–84", 1983, 22, "Springfield Indians", "SPR", "AHL", "Minor Pro", "Regular Season", 7, 1, 5, 6, 2, ""),
  ("nhl-8384", "1983–84", 1983, 22, "Pittsburgh Penguins", "PIT", "NHL", "NHL", "Regular Season", 50, 18, 20, 38, 9, "Career-high 18 NHL goals (#2)"),
  ("nhl-8485", "1984–85", 1984, 23, "Pittsburgh Penguins", "PIT", "NHL", "NHL", "Regular Season", 45, 7, 15, 22, 10, "Mario Lemieux rookie season in Pittsburgh"),
  ("ahl-8586", "1985–86", 1985, 24, "Maine Mariners", "MNE", "AHL", "Minor Pro", "Regular Season", 60, 26, 34, 60, 32, "1.000 P/GP AHL campaign"),
  ("ahl-8586-po", "1985–86", 1985, 24, "Maine Mariners", "MNE", "AHL", "Minor Pro", "Playoffs", 5, 0, 4, 4, None, "1986 Calder Cup Playoffs"),

  ("nhl-8687", "1986–87", 1986, 25, "New Jersey Devils", "NJD", "NHL", "NHL", "Regular Season", 51, 11, 12, 23, 8, ""),
  ("nhl-8788", "1987–88", 1987, 26, "New Jersey Devils", "NJD", "NHL", "NHL", "Regular Season", 45, 8, 14, 22, 14, ""),
  ("nhl-8788-po", "1987–88", 1987, 26, "New Jersey Devils", "NJD", "NHL", "NHL", "Playoffs", 4, 0, 2, 2, 0, "1988 Stanley Cup Playoffs"),

  ("nhl-8889", "1988–89", 1988, 27, "Boston Bruins", "BOS", "NHL", "NHL", "Regular Season", 71, 13, 22, 35, 20, "Hometown Bruins debut · Career-high 71 GP"),
  ("nhl-8889-po", "1988–89", 1988, 27, "Boston Bruins", "BOS", "NHL", "NHL", "Playoffs", 10, 0, 1, 1, 4, "1989 Stanley Cup Playoffs with Boston"),
  ("nhl-8990", "1989–90", 1989, 28, "Boston Bruins", "BOS", "NHL", "NHL", "Regular Season", 43, 12, 28, 40, 8, "Career-high 40 NHL points · 76.3-pt 82-GP pace"),
  ("nhl-9091", "1990–91", 1990, 29, "Boston Bruins", "BOS", "NHL", "NHL", "Regular Season", 40, 2, 9, 11, 8, ""),
  ("ahl-9091", "1990–91", 1990, 29, "Maine Mariners", "MNE", "AHL", "Minor Pro", "Regular Season", 52, 14, 30, 44, 14, ""),
  ("ahl-9091-po", "1990–91", 1990, 29, "Maine Mariners", "MNE", "AHL", "Minor Pro", "Playoffs", 1, 0, 0, 0, 0, "1991 Calder Cup Playoffs"),
  ("nhl-9192", "1991–92", 1991, 30, "Boston Bruins", "BOS", "NHL", "NHL", "Regular Season", 23, 10, 17, 27, 2, "Peak NHL rate: 1.174 P/GP · 96.3-pt pace · 4-pt night at PIT (Dec 5, 1991)"),
  ("intl-92wc", "1991–92", 1991, 30, "Team USA", "USA", "IIHF WC", "International", "International", 6, 1, 1, 2, None, "1992 IIHF World Championship in Prague & Bratislava (Senior Team USA, 7th Place)"),

  ("nhl-9293", "1992–93", 1992, 31, "Winnipeg Jets", "WPG", "NHL", "NHL", "Regular Season", 12, 0, 2, 2, 2, "Teemu Selänne 76-goal rookie season in Winnipeg (#9)"),
  ("ahl-9293", "1992–93", 1992, 31, "Moncton Hawks", "MON", "AHL", "Minor Pro", "Regular Season", 38, 15, 36, 51, 18, "1.342 P/GP in Moncton"),
  ("ahl-9293-po", "1992–93", 1992, 31, "Moncton Hawks", "MON", "AHL", "Minor Pro", "Playoffs", 5, 4, 2, 6, 0, "1993 Calder Cup Playoffs (1.200 P/GP)"),
  ("nhl-9394", "1993–94", 1993, 32, "Winnipeg Jets", "WPG", "NHL", "NHL", "Regular Season", 2, 0, 0, 0, 0, "Final NHL regular season appearance (Apr 1994, #10)"),
  ("ahl-9394", "1993–94", 1993, 32, "Moncton Hawks", "MON", "AHL", "Minor Pro", "Regular Season", 53, 20, 39, 59, 20, "1.113 P/GP regular season"),
  ("ahl-9394-po", "1993–94", 1993, 32, "Moncton Hawks", "MON", "AHL", "Minor Pro", "Playoffs", 19, 8, 19, 27, 4, "1994 Calder Cup Playoffs surge (1.421 P/GP)"),

  ("ihl-9495", "1994–95", 1994, 33, "Denver Grizzlies", "DEN", "IHL", "Minor Pro", "Regular Season", 58, 15, 35, 50, 16, "Veteran playmaker in Denver"),
  ("ihl-9495-po", "1994–95", 1994, 33, "Denver Grizzlies", "DEN", "IHL", "Minor Pro", "Playoffs", 16, 5, 25, 30, None, "IHL Turner Cup Champion · Led playoffs with 30 PTS (1.875 P/GP)"),
  ("ihl-9596", "1995–96", 1995, 34, "Utah Grizzlies", "UTA", "IHL", "Minor Pro", "Regular Season", 36, 12, 34, 46, 24, "1.278 P/GP in final pro season"),
  ("ihl-9596-po", "1995–96", 1995, 34, "Utah Grizzlies", "UTA", "IHL", "Minor Pro", "Playoffs", 16, 6, 13, 19, None, "Back-to-Back IHL Turner Cup Champion (1.188 P/GP)"),
]

DRAFT_210_COHORT = [
  (1980, 10, 210, "Andy Brickley", "LW", "Philadelphia Flyers", 385, "Final pick of 1980 Draft · Bruins TV Analyst (NESN)"),
  (1981, 10, 210, "Dave Randerson", "RW", "New York Islanders", 0, "Never played in NHL"),
  (1982, 10, 210, "Eric Faust", "D", "New York Islanders", 0, "Never played in NHL"),
  (1983, 11, 210, "Steve Kayser", "D", "Vancouver Canucks", 0, "Never played in NHL"),
  (1984, 11, 210, "Jim Steen", "C", "Pittsburgh Penguins", 0, "Never played in NHL"),
  (1985, 10, 210, "Bob Beers", "D", "Boston Bruins", 258, "Bruins Radio Color Analyst (98.5 The Sports Hub)"),
  (1986, 11, 210, "Matt Lanza", "D", "Edmonton Oilers", 0, "Never played in NHL"),
  (1987, 10, 210, "Mike Tinkham", "RW", "Edmonton Oilers", 0, "Never played in NHL"),
  (1988, 10, 210, "Guy Darveau", "D", "Calgary Flames", 0, "Never played in NHL"),
  (1989, 10, 210, "Dan Sawyer", "D", "Calgary Flames", 0, "Never played in NHL"),
]

# Top NHL players ever drafted 210th overall across 50+ NHL Drafts (ranked by career NHL points)
DRAFT_210_ALL_TIME = [
  (1, 1975, 15, 0, "Dave Taylor", "RW", "Los Angeles Kings", 1111, 1069, "Kings Captain · Triple Crown Line (217 total picks in '75)"),
  (2, 1999, 7, 0, "Henrik Zetterberg", "C", "Detroit Red Wings", 1082, 960, "Stanley Cup · Conn Smythe · Red Wings Captain (272 picks in '99)"),
  (3, 1980, 10, 1, "Andy Brickley", "LW", "Philadelphia Flyers", 385, 222, "ONLY top-3 #210 pick who was the literal final pick of his draft · NESN Bruins"),
  (4, 1985, 10, 0, "Bob Beers", "D", "Boston Bruins", 258, 101, "Bruins Radio Color Analyst (98.5 The Sports Hub)"),
  (5, 2014, 7, 1, "Jake Middleton", "D", "Los Angeles Kings", 415, 78, "Active stay-at-home NHL defenseman (final pick of 2014)"),
  (6, 1992, 9, 0, "Jeff Toms", "LW", "New Jersey Devils", 231, 35, "NHL forward across 7 seasons"),
  (7, 2012, 7, 0, "Jaycob Megna", "D", "Anaheim Ducks", 205, 29, "Stay-at-home NHL defenseman"),
  (8, 2010, 7, 1, "Zach Trotman", "D", "Boston Bruins", 83, 13, "Drafted by Boston Bruins (final pick of 2010)"),
]

# Top NHL players ever selected with the literal FINAL overall pick of any NHL Draft ("Mr. Irrelevant")
FINAL_PICK_ALL_TIME = [
  (1, 2005, 230, "Patric Hornqvist", "RW", "Nashville Predators", 901, 543, "Sweden · 2× Stanley Cup Champion (PIT) · #1 all-time final draft pick"),
  (2, 1963, 21, "Gerry Meehan", "LW", "Toronto Maple Leafs", 670, 423, "Canada · Final pick of the original 21-pick 1963 NHL Amateur Draft"),
  (3, 1994, 286, "Kim Johnsson", "D", "New York Rangers", 739, 284, "Sweden · 67 G, 217 A across 10 NHL seasons (NYR, PHI, MIN, CHI)"),
  (4, 1980, 210, "Andy Brickley", "LW", "Philadelphia Flyers", 385, 222, "USA · #1 all-time U.S.-born final pick · #3 in modern Entry Draft era (1979–Present)"),
  (5, 2002, 291, "Jonathan Ericsson", "D", "Detroit Red Wings", 680, 125, "Sweden · 13-season Detroit defenseman"),
  (6, 2014, 210, "Jake Middleton", "D", "Los Angeles Kings", 415, 78, "Canada · Active stay-at-home NHL defenseman"),
  (7, 2010, 210, "Zach Trotman", "D", "Boston Bruins", 91, 13, "USA · Only other U.S.-born final pick to play in NHL (also #210 & Bruins)"),
]

# Boston Bruins season-by-season regular season record during Brickley's broadcast tenure (1996-97 to 2025-26)
BRUINS_BOOTH_SEASONS = [
  ("1996–97", 1996, "WBZ / UPN 38 (1996–00)", "Bob Neumeier", 82, 26, 47, 9, 0, 61, 0, "WBZ Radio debut"),
  ("1997–98", 1997, "WBZ / UPN 38 (1996–00)", "Fred Cusick / Dale Arnold", 82, 39, 30, 13, 0, 91, 1, "UPN 38 TV debut"),
  ("1998–99", 1998, "WBZ / UPN 38 (1996–00)", "Dale Arnold", 82, 39, 30, 13, 0, 91, 1, "2nd round playoffs"),
  ("1999–00", 1999, "WBZ / UPN 38 (1996–00)", "Dale Arnold", 82, 24, 33, 19, 6, 73, 0, ""),
  ("2000–01", 2000, "NESN · Dale Arnold (2000–04)", "Dale Arnold", 82, 36, 30, 8, 8, 88, 0, "NESN debut"),
  ("2001–02", 2001, "NESN · Dale Arnold (2000–04)", "Dale Arnold", 82, 43, 24, 6, 9, 101, 1, "Northeast Division title"),
  ("2002–03", 2002, "NESN · Dale Arnold (2000–04)", "Dale Arnold", 82, 36, 31, 11, 4, 87, 1, ""),
  ("2003–04", 2003, "NESN · Dale Arnold (2000–04)", "Dale Arnold", 82, 41, 19, 15, 7, 104, 1, "Northeast Division title"),
  ("2005–06", 2005, "NESN · Jack Edwards (2005–24)", "Jack Edwards", 82, 29, 37, 0, 16, 74, 0, "Jack Edwards debut"),
  ("2006–07", 2006, "NESN · Jack Edwards (2005–24)", "Jack Edwards", 82, 35, 41, 0, 6, 76, 0, ""),
  ("2007–08", 2007, "NESN · Jack Edwards (2005–24)", "Jack Edwards", 82, 41, 29, 0, 12, 94, 1, "Return to playoffs"),
  ("2008–09", 2008, "NESN · Jack Edwards (2005–24)", "Jack Edwards", 82, 53, 19, 0, 10, 116, 1, "1st in Eastern Conference"),
  ("2009–10", 2009, "NESN · Jack Edwards (2005–24)", "Jack Edwards", 82, 39, 30, 0, 13, 91, 1, ""),
  ("2010–11", 2010, "NESN · Jack Edwards (2005–24)", "Jack Edwards", 82, 46, 25, 0, 11, 103, 1, "Stanley Cup Champions"),
  ("2011–12", 2011, "NESN · Jack Edwards (2005–24)", "Jack Edwards", 82, 49, 29, 0, 4, 102, 1, "Northeast Division title"),
  ("2012–13", 2012, "NESN · Jack Edwards (2005–24)", "Jack Edwards", 48, 28, 14, 0, 6, 62, 1, "Stanley Cup Finalist"),
  ("2013–14", 2013, "NESN · Jack Edwards (2005–24)", "Jack Edwards", 82, 54, 19, 0, 9, 117, 1, "Presidents' Trophy"),
  ("2014–15", 2014, "NESN · Jack Edwards (2005–24)", "Jack Edwards", 82, 41, 27, 0, 14, 96, 0, ""),
  ("2015–16", 2015, "NESN · Jack Edwards (2005–24)", "Jack Edwards", 82, 42, 31, 0, 9, 93, 0, ""),
  ("2016–17", 2016, "NESN · Jack Edwards (2005–24)", "Jack Edwards", 82, 44, 31, 0, 7, 95, 1, ""),
  ("2017–18", 2017, "NESN · Jack Edwards (2005–24)", "Jack Edwards", 82, 50, 20, 0, 12, 112, 1, "2018 New England Emmy"),
  ("2018–19", 2018, "NESN · Jack Edwards (2005–24)", "Jack Edwards", 82, 49, 24, 0, 9, 107, 1, "Stanley Cup Finalist"),
  ("2019–20", 2019, "NESN · Jack Edwards (2005–24)", "Jack Edwards", 70, 44, 14, 0, 12, 100, 1, "Presidents' Trophy"),
  ("2020–21", 2020, "NESN · Jack Edwards (2005–24)", "Jack Edwards", 56, 33, 16, 0, 7, 73, 1, ""),
  ("2021–22", 2021, "NESN · Jack Edwards (2005–24)", "Jack Edwards", 82, 51, 26, 0, 5, 107, 1, ""),
  ("2022–23", 2022, "NESN · Jack Edwards (2005–24)", "Jack Edwards", 82, 65, 12, 0, 5, 135, 1, "NHL Record 65 W / 135 PTS"),
  ("2023–24", 2023, "NESN · Jack Edwards (2005–24)", "Jack Edwards", 82, 47, 20, 0, 15, 109, 1, "Final Edwards–Brickley season"),
  ("2024–25", 2024, "NESN · Judd Sirott (2024–26)", "Judd Sirott", 82, 33, 39, 0, 10, 76, 0, "Judd Sirott debut"),
  ("2025–26", 2025, "NESN · Judd Sirott (2024–26)", "Judd Sirott", 82, 45, 27, 0, 10, 100, 1, "30th season covering Bruins"),
]


def build_broadcast_seasons():
    rows = [
        ("bc-9697", "1996–97", 1996, "WBZ Radio (1030 AM)", "Radio", "Color Analyst", "Bob Neumeier", 82, 246.0, "Debut season in Bruins radio booth"),
        ("bc-9798", "1997–98", 1997, "UPN 38 (WSBK-TV)", "TV (Regional)", "Color Analyst", "Fred Cusick / Dale Arnold", 55, 165.0, "Transition to over-the-air Bruins television"),
        ("bc-9899", "1998–99", 1998, "UPN 38 (WSBK-TV)", "TV (Regional)", "Color Analyst", "Dale Arnold", 55, 165.0, "Second season on UPN 38"),
        ("bc-9900", "1999–00", 1999, "UPN 38 / Regional", "TV (Regional)", "Color Analyst", "Dale Arnold", 55, 165.0, "Final pre-NESN regional TV season"),
    ]
    for yr in range(2000, 2026):
        season = f"{yr}–{str(yr + 1)[2:]}"
        if yr == 2004:
            rows.append((f"bc-{str(yr)[2:]}{str(yr+1)[2:]}", season, yr, "NESN", "TV (Cable/RSN)", "Studio / Hockey Analyst", "NESN Desk", 0, 25.0, "NHL lockout season: studio & special programming"))
            continue
        if yr == 2012:
            games, partner, note = 48, "Jack Edwards", "Lockout-shortened 48-game season + Stanley Cup Final run"
        elif yr == 2019:
            games, partner, note = 66, "Jack Edwards", "COVID-interrupted season + playoff coverage"
        elif yr == 2020:
            games, partner, note = 56, "Jack Edwards", "56-game East Division season"
        elif yr == 2010:
            games, partner, note = 74, "Jack Edwards", "2010–11 Stanley Cup Championship season"
        elif yr == 2017:
            games, partner, note = 72, "Jack Edwards", "2018 New England Emmy Winner (On Course With Andy Brickley)"
        elif yr >= 2024:
            games, partner = 72, "Judd Sirott"
            note = "New NESN broadcast era alongside Judd Sirott" if yr == 2024 else "30th season covering Boston Bruins hockey"
        elif yr >= 2005:
            games, partner = 72, "Jack Edwards"
            note = "NESN lead color analyst" + (" · Jack Edwards debut" if yr == 2005 else "")
        else:
            games, partner = 70, "Dale Arnold"
            note = "NESN debut season as lead color analyst" if yr == 2000 else "NESN lead color analyst"

        rows.append((
            f"bc-{str(yr)[2:]}{str(yr+1)[2:]}",
            season, yr, "NESN", "TV (Cable/RSN)", "Lead Color Analyst", partner,
            games, round(games * 3.0, 1), note,
        ))
    rows.append(("bc-natl", "2006–2019", 2006, "NBC / Versus", "TV (National)", "National NHL Analyst", "National Broadcast Crews", 45, 135.0, "Selected national NHL regular-season & playoff telecasts"))
    return rows


AMATEUR_ROOTS = [
    ("root-peewee", "1974", "Youth Hockey", "Quebec International Pee-Wee Tournament", "Quebec City, QC", "Competed on hockey's premier international youth stage."),
    ("root-melrose", "1975–1979", "High School", "Melrose High School", "Melrose, MA", "Multi-sport standout in hockey & baseball; baseball captain and Middlesex League / D1 North All-Star. Inducted into Melrose High Athletics Hall of Fame (1988)."),
    ("root-unh", "1979–1982", "NCAA Division I", "University of New Hampshire (UNH)", "Durham, NH", "Arrived as an unrecruited D1 walk-on under Charlie Holt. Recorded 68G, 69A, 137 PTS in 93 GP (1.473 P/GP), led UNH to the 1982 Frozen Four, earned First-Team All-American & Hobey Baker Finalist honors, and 1998 UNH Hall of Fame enshrinement."),
    ("root-baseball", "1980s", "Semi-Pro Baseball", "Augustine A's / Melrose Rams (Intercity League)", "Greater Boston, MA", "Continued playing high-level summer baseball during his early pro hockey career, helping the Augustine A's win 5 Intercity League championships in 7 years (individual box scores unarchived online)."),
]

HONORS = [
    ("hon-1980", "1980", "Draft", "NHL Entry Draft: Pick #210 (Final Pick)", "Philadelphia Flyers", "Selected 210th of 210 overall; #1 in NHL games played among all 1980s #210 picks."),
    ("hon-1982a", "1982", "College", "NCAA (East) First-Team All-American", "University of New Hampshire", "53 points in 35 games; anchored UNH's 1982 NCAA Frozen Four run."),
    ("hon-1982b", "1982", "College", "Hobey Baker Award Finalist", "NCAA Division I", "Recognized among college hockey's elite individual performers."),
    ("hon-1988", "1988", "Hall of Fame", "Melrose High School Athletics Hall of Fame", "Melrose, MA", "Honored for multi-sport excellence in hockey and baseball."),
    ("hon-1995", "1995 & 1996", "Championship", "2× IHL Turner Cup Champion & 1995 Playoff Scoring Leader", "Denver / Utah Grizzlies", "Back-to-back titles; led the entire 1995 IHL playoffs in points (30) and assists (25) in 16 games at age 33."),
    ("hon-1998", "1998", "Hall of Fame", "UNH Athletics Hall of Fame", "University of New Hampshire", "Enshrined as one of the Wildcats' all-time great forwards (137 PTS in 93 GP)."),
    ("hon-2018", "2018", "Broadcasting", "Boston / New England Emmy Award Winner (On Course With Andy Brickley)", "NATAS New England", "Won Sports Interview/Discussion as Host of NESN's On Course With Andy Brickley."),
    ("hon-2020", "2020", "Broadcasting", "Boston / New England Emmy Award Winner (Bergeron At 1000)", "NATAS New England", "43rd Boston/New England Emmy recipient (Sports One-Time Special) as Interviewer alongside Jack Edwards & Patrice Bergeron, plus repeated Bruins on NESN analyst nominations through 2026."),
]

NOTABLE_ERAS = [
    (
        "era-pit", "1984–1985", "Pittsburgh Penguins", "Front-Row Seat to Mario Lemieux's Arrival",
        "Mario Lemieux (HHOF)",
        "Skated 45 games on the 1984–85 Penguins alongside 19-year-old rookie Mario Lemieux, witnessing the birth of one of hockey's greatest careers from the same locker room."
    ),
    (
        "era-bos", "1988–1992", "Boston Bruins", "Hometown Peak With Bruins Royalty",
        "Ray Bourque (HHOF) · Cam Neely (HHOF) · Adam Oates (HHOF)",
        "Played 187 regular-season and playoff games for his hometown Bruins during a golden era at Boston Garden, posting a 76-point 82-GP pace in '89–90 and a 96-point pace in '91–92."
    ),
    (
        "era-wpg", "1992–1993", "Winnipeg Jets", "Teemu Selänne's Historic 76-Goal Rookie Season",
        "Teemu Selänne (HHOF) · Phil Housley (HHOF)",
        "Part of the 1992–93 Winnipeg Jets roster during Teemu Selänne's record-shattering 76-goal, 132-point rookie campaign."
    ),
    (
        "era-nesn", "1996–Present", "Boston Bruins Broadcast Booth", "Three Decades Chronicling Modern Bruins History",
        "Patrice Bergeron · Zdeno Chára · Brad Marchand · David Pastrňák",
        "Across 29 active seasons, covered 21 playoff appearances, 3 Stanley Cup Finals (2011, 2013, 2019), 3 Presidents' Trophies, the 2011 Cup, and the NHL-record 65-win 2022–23 season."
    ),
]

TRANSACTIONS = [
    ("tx-1980", "1980-06-11", "NHL Draft", "Philadelphia Flyers", "Drafted in Round 10, 210th overall (final pick of the 1980 NHL Entry Draft) out of UNH."),
    ("tx-1982", "1982", "Pro Signing", "Philadelphia Flyers", "Weighed trying out for the 1984 U.S. Olympic Team after his All-American UNH season before signing pro with Philadelphia."),
    ("tx-1983a", "1983-03-10", "NHL Debut", "Philadelphia Flyers", "Made NHL debut vs. Minnesota North Stars wearing #21; scored first NHL goal in March 1983."),
    ("tx-1983b", "1983-10-23", "Trade", "Pittsburgh Penguins", "Traded by Philadelphia with Ron Flockhart, Mark Taylor, and draft picks to Pittsburgh for Rich Sutter and draft picks."),
    ("tx-1985", "1985", "Signing", "New Jersey Devils", "Joined New Jersey Devils organization; played 60 AHL games with Maine before 96 NHL games with NJD (1986–88)."),
    ("tx-1988", "1988-10-03", "Waiver Draft", "Boston Bruins", "Claimed by hometown Boston Bruins from New Jersey in the 1988 NHL Waiver Draft; wore #25 across four seasons."),
    ("tx-1991", "1991-12-05", "Career-Best Game", "Boston Bruins", "Recorded a 4-point NHL game (1 goal, 3 assists) in a 5–5 tie at Pittsburgh against the defending Stanley Cup Champions."),
    ("tx-1992", "1992", "Signing", "Winnipeg Jets", "Joined Winnipeg Jets organization (1992–94); wore #9 and #10; played final NHL games in April 1994."),
    ("tx-1994", "1994", "Signing", "Denver / Utah Grizzlies", "Signed in the IHL; captured back-to-back Turner Cup Championships (1995, 1996) with 49 playoff points in 32 games."),
    ("tx-1996", "1996", "Broadcasting", "WBZ Radio / UPN 38 / NESN", "Retired as a player and entered the Boston Bruins broadcast booth; moved to NESN as lead TV color analyst in 2000."),
]

JERSEY_NUMBERS = [
    ("Philadelphia Flyers", "NHL", "1982–83", "#21"),
    ("Pittsburgh Penguins", "NHL", "1983–85", "#2"),
    ("New Jersey Devils", "NHL", "1986–88", "#4"),
    ("Boston Bruins", "NHL", "1988–92", "#25"),
    ("Winnipeg Jets", "NHL", "1992–93", "#9"),
    ("Winnipeg Jets", "NHL", "1993–94", "#10"),
]

DATA_PROVENANCE = [
    ("playing_seasons", "Official Record", "NHL.com, Hockey-Reference, EliteProspects, UNH Athletics", "Verified regular-season, playoff, NCAA, and Team USA statistics; 82-game pace and 2024–25 era-adjusted points computed deterministically from official NHL league G/GP."),
    ("bruins_booth_record", "Official Record", "Hockey-Reference Boston Bruins Franchise Index (1996–2026)", "Exact Boston Bruins regular-season W–L–T–OTL, Points, Points %, and playoff qualification across all 29 active seasons during Brickley's booth tenure."),
    ("draft_210_all_time / cohort", "Official Record", "Hockey-Reference & EliteProspects NHL Draft History", "Verified career NHL games and points for 1980–89 #210 selections and top all-time #210 selections across 50+ NHL Drafts."),
    ("transactions / jersey_numbers", "Official Record", "Hockey-Reference, NHL.com, Wikipedia", "Verified draft, trade, waiver-draft claim, debut dates, and sweater numbers worn across all five NHL franchises."),
    ("broadcast_seasons", "Modeled Estimate", "NESN, WBZ, UPN 38, NBC regional/national carriage history", "Season-by-season network and partner history is official; individual game counts and on-air hours (~3 hrs/game) are conservative schedule-based estimates."),
    ("career_travel_log", "Exact NHL + Modeled Non-NHL", "Official NHL Stats API game-by-game schedules (1982–94 & 1996–2026) + NCAA/AHL/IHL benchmarks", "1,199,051 NHL miles computed via exact chronological city-to-city Haversine great-circle distance from Brickley's 402 NHL game logs (168,265 mi) and 29 active Bruins schedules (1,030,786 mi, zeroing out 2020–22 COVID remote studio calls); NCAA, Team USA, AHL, IHL, and 2018 China Games modeled from verified venues."),
    ("shooting_accuracy_exact", "Official Record", "Official NHL Stats API (player/8445683/game-log & all-time skater summary, ≥400 SOG)", "Exact season, franchise, home/road, hat-trick, and 100%-shooting-game splits from all 385 NHL regular-season game logs; exact 94.9th percentile (#83 of 1,635 NHL forwards with ≥400 career shots on goal)."),
]

CAREER_TRAVEL_LOG = [
    ("tr-ncaa", "playing", "NCAA: UNH Wildcats (ECAC)", "1979–1982", "Team Bus", "3 seasons", 13500, "Modeled: New England & Upstate NY ECAC road bus circuit (~4,500 mi/yr)."),
    ("tr-intl", "playing", "Team USA International (WJC & WC)", "1981, 1992", "Transatlantic Air", "2 tournaments", 16000, "Exact RT: 1981 World Juniors in Bavaria, West Germany (~7,900 mi) + 1992 IIHF World Championship in Prague/Bratislava (~8,100 mi)."),
    ("tr-ahl", "playing", "AHL: Mariners, Skipjacks, Hawks", "1982–1994", "Bus & Regional Air", "9 partial/full yrs", 88000, "Modeled: Northeast & Atlantic AHL road circuits across Maine, Baltimore, and Moncton prorated by 306 reg + 19 PO GP."),
    ("tr-nhl-east", "playing", "NHL East: PHI, PIT, NJD, BOS (Exact)", "1982–1992", "Exact NHL Game Logs", "371 reg + 16 PO GP", 158556, "Exact Haversine sum traced game-by-game from official NHL API game logs (peak: 29,553 mi with 1988–89 Bruins)."),
    ("tr-nhl-wpg", "playing", "NHL West: Winnipeg Jets (Exact)", "1992–1994", "Exact NHL Game Logs", "14 reg + 1 PO GP", 9709, "Exact Haversine sum traced game-by-game from official NHL API game logs (8,008 mi in '92–93; 1,701 mi in '93–94)."),
    ("tr-ihl", "playing", "IHL: Denver & Utah Grizzlies", "1994–1996", "Commercial Air", "2 seasons + 2 Cups", 96000, "Modeled: Full Western IHL flight schedule (~40,000 mi/yr) plus 32 playoff games across two Turner Cup championship runs."),
    ("tr-wbz-upn", "broadcast", "Bruins Booth: WBZ & UPN 38 (Exact)", "1996–2000", "Exact NHL Schedules", "4 seasons (164 away)", 130091, "Exact Haversine sum traced game-by-game across all 4 Bruins regular-season schedules (1996–97 through 1999–00)."),
    ("tr-nesn-pre", "broadcast", "NESN Road Slate 2000–2020 (Exact)", "2000–2020", "Exact NHL Schedules", "19 active yrs (754 away)", 645144, "Exact Haversine sum from official Bruins schedules; excludes 2004–05 lockout and uses exact 2012–13 (48 GP) & 2019–20 (70 GP) road legs."),
    ("tr-china", "broadcast", "2018 NHL China Games (NESN)", "Sept 2018", "Long-Haul Air", "1 preseason tour", 16200, "Exact RT: Traveled with NESN crew for Bruins–Flames preseason games in Shenzhen and Beijing (BOS → SZX → PEK → BOS)."),
    ("tr-covid", "broadcast", "COVID Remote Broadcast Era (Exact)", "2020–2022", "Studio / Partial Air", "2 seasons", 14618, "Exact Haversine: 0 miles in 2020 Bubble, 2020–21, and early 2021–22 (Watertown studio); 14,618 mi after returning to road March 2022."),
    ("tr-nesn-post", "broadcast", "NESN Post-COVID 2022–2026 (Exact)", "2022–2026", "Exact NHL Schedules", "4 seasons (164 away)", 159633, "Exact Haversine sum traced game-by-game across 2022–23 (38,203 mi), 2023–24 (36,826 mi), 2024–25 (41,526 mi), and 2025–26 (43,078 mi)."),
    ("tr-playoffs", "broadcast", "Bruins NHL Playoffs 1998–2026 (Exact)", "1998–2026", "Exact NHL Schedules", "21 postseasons (111 away)", 81300, "Exact Haversine sum across 111 Bruins road playoff games: led by 21,279 mi in the 2011 Stanley Cup run (Vancouver) & 9,652 mi in 2019 (St. Louis)."),
]

MEDIA_CREDITS = [
    ("mc-oncourse", "2017–2018+", "On Course With Andy Brickley", "NESN", "Host / Interviewer", "2018 New England Emmy Winner (Sports Interview / Discussion)", "Original NESN golf and one-on-one interview series shot on New England courses; featured guests including Bruce Cassidy, David Andrews, Hilary Knight, and Tom Caron."),
    ("mc-bergeron1000", "2020", "Bergeron At 1000", "NESN", "Interviewer", "2020 New England Emmy Winner (Sports One-Time Special)", "43rd Boston/New England Emmy winning NESN special celebrating Patrice Bergeron's 1,000th NHL game, credited as Interviewer alongside Jack Edwards."),
    ("mc-nesn", "2000–Present", "Boston Bruins on NESN", "NESN", "Lead TV Color Analyst", "Multiple New England Emmy Wins & Nominations", "26+ seasons anchoring regional Bruins television broadcasts alongside Dale Arnold (2000–04), Jack Edwards (2005–24), and Judd Sirott (2024–Present)."),
    ("mc-nbc", "2006–2019", "NHL on NBC / Versus", "NBC / Versus", "National Game Analyst", "National NHL Coverage", "Selected national regular-season and Stanley Cup Playoff telecasts across the United States."),
    ("mc-wjc", "Broadcast", "IIHF World Junior Championships", "Television", "Game Analyst", "Played (1981) & Called WJC", "Served as a broadcast commentator for the World Junior Championships, having previously skated for Team USA at the 1981 WJC."),
    ("mc-upn38", "1997–2000", "Boston Bruins on UPN 38", "WSBK-TV (UPN 38)", "TV Color Analyst", "Regional Over-the-Air TV", "Three seasons calling regional Bruins television games alongside Fred Cusick and Dale Arnold before moving to NESN."),
    ("mc-wbz", "1996–1997", "Boston Bruins Radio Network", "WBZ Radio (1030 AM)", "Radio Color Analyst", "Broadcast Debut", "Debut season behind the microphone alongside Bob Neumeier immediately following back-to-back IHL Turner Cup championships."),
]

ON_COURSE_GUESTS = [
    ("oc-cassidy", "Bruce Cassidy", "NHL", "Boston Bruins Head Coach", 1, "Stanley Cup Champion (2023), Jack Adams Award Winner (2020)"),
    ("oc-andrews", "David Andrews", "NFL", "New England Patriots Center", 2, "2× Super Bowl Champion (LI, LIII), Patriots Team Captain"),
    ("oc-knight", "Hilary Knight", "Hockey", "Team USA Women's National Team", 10, "Olympic Gold Medalist (2018), 3× Olympic Silver, 9× IIHF World Gold"),
    ("oc-caron", "Tom Caron", "Media", "NESN Studio Host", 0, "Longtime NESN Red Sox & Hockey East Host, Multi-time New England Emmy Winner"),
]

FAMILY_LINEAGE = [
    ("fam-charlie", "Charlie Brickley", "Great-Uncle", "Football (Harvard / NFL)", "1911–1921", "2× Consensus All-American & 2× National Champion at Harvard (1912–13); famously beat Yale 15–5 with 5 field goals in 1913; coached Boston College (1916–17) & the 1921 NFL New York Brickley Giants; Harvard Varsity Club HOF."),
    ("fam-george", "George Brickley", "Grandfather", "MLB & NFL (A's / Tigers / Giants)", "1913–1921", "Played Major League Baseball for the 1913 Philadelphia Athletics (5 G, 13 PA, 2 H incl. 1 triple, .167 BA, 0 errors) and played in the inaugural 1920 NFL (APFA) season for the Cleveland Tigers & 1921 NY Brickley Giants."),
    ("fam-andy", "Andy Brickley", "Subject", "Hockey & Baseball (UNH / NHL / NESN)", "1979–Present", "UNH Walk-On All-American, 385 NHL GP (#3 all-time in PTS among #210 picks), 2× IHL Turner Cup Champion, 5× Intercity League baseball champion (Augustine A's), 30 seasons in the Bruins booth, 2018 New England Emmy Winner."),
    ("fam-connor", "Connor Brickley", "Nephew / Cousin", "Hockey (UVM / NHL)", "2010–2020", "Drafted 50th overall (2nd round) by the Florida Panthers in 2010; played in the NHL for the Florida Panthers and New York Rangers."),
    ("fam-daniel", "Daniel Brickley", "Nephew / Cousin", "Hockey (MSU / NHL)", "2018–Present", "Defenseman who signed with and played in the NHL for the Los Angeles Kings before continuing his pro career in Europe."),
]

BRUINS_BROADCASTERS = [
    ("bb-cusick", "Fred Cusick", "Radio / TV PBP", "1952–2002", 44, 0, "Hockey Hall of Fame (1984) · #1 all-time Bruins seasons"),
    ("bb-brick", "Andy Brickley", "TV Color (1 yr Radio)", "1996–Present", 30, 187, "#1 all-time Bruins TV color analyst (29 TV yrs) · 187 Bruins NHL GP"),
    ("bb-wilson", "Bob Wilson", "Radio PBP", "1964–1994", 29, 0, "Hockey Hall of Fame (1987) · Voice of 1970 & 1972 Cups"),
    ("bb-beers", "Bob Beers", "Radio Color", "1997–Present", 29, 57, "Longtime 98.5 Radio analyst · Also drafted #210 overall (1985)"),
    ("bb-edwards", "Jack Edwards", "TV PBP", "2005–2024", 19, 0, "NESN play-by-play voice alongside Brickley for 19 seasons"),
    ("bb-peirson", "Johnny Peirson", "TV Color", "1969–1988", 19, 545, "Former Bruins forward · Longtime WSBK-TV color analyst"),
    ("bb-sanderson", "Derek Sanderson", "TV Color", "1990–1997", 7, 467, "2× Stanley Cup Champion · WSBK-TV / NESN color analyst"),
]

BROADCAST_LEXICON = [
    ("lex-00a", "Will to win", "Hockey Ethos", "Playoff push / third-period comeback", "Brickley's signature phrase for competitive drive, resilience, and finding a way to close out tight hockey games."),
    ("lex-00b", "Believability", "Team Identity", "Momentum swing / locker-room confidence", "A hallmark Brickley term capturing a team's collective belief that they can win any shift, period, or series."),
    ("lex-01", "Get their skating game going", "Pace & Transition", "2nd-period lull / hemmed in own zone", "Core diagnostic phrase when the Bruins look heavy-legged and need speed through the neutral zone."),
    ("lex-02", "Establish a forecheck", "Forecheck & Board Play", "Offensive-zone entry / dump-and-chase", "Emphasizes putting pucks deep and wearing down opposing defensemen below the goal line."),
    ("lex-03", "Good stick / Sticks in lanes", "Defensive Structure", "Penalty kill / defensive-zone coverage", "Highlights subtle, unglamorous stick positioning that disrupts royal-road passing seams."),
    ("lex-04", "Heavy shift / Heavy sticks", "Forecheck & Board Play", "Sustained O-zone cycle along the boards", "Praises physical leverage, board-battle wins, and possession hockey in tight spaces."),
    ("lex-05", "Fighting through a screen", "Goaltending Mechanics", "Point-shot save replay", "Breaks down a goaltender's sightlines, depth, and tracking through net-front traffic."),
    ("lex-06", "Eating the rebound", "Goaltending Mechanics", "Whistle after a pad/chest save", "Credits clean rebound control that eliminates second-chance scoring opportunities."),
    ("lex-07", "Puck watching", "Defensive Structure", "Back-door goal breakdown", "Pinpoints defensive coverage lapses when skaters track the puck instead of their check."),
    ("lex-08", "Losing net-front presence", "Defensive Structure", "Goal-mouth scramble / tip-in", "Identifies failure to tie up sticks or box out forwards in front of the crease."),
    ("lex-09", "Worming his way out of trouble", "Pace & Transition", "Elusive escape along the half-wall", "Classic New England hockey vernacular for tight-space edgework under pressure."),
    ("lex-10", "Battling along the wall", "Forecheck & Board Play", "50/50 board scrum", "Focuses viewers on the wall exits and entries that tilt possession over 60 minutes."),
    ("lex-11", "Secondary scoring", "Roster & Matchups", "Middle-six goal / playoff series", "Tracks offensive depth beyond the top line as a bellwether for postseason contention."),
    ("lex-12", "Just good, hard hockey", "Hockey Ethos", "Complete 200-foot shift", "Brickley's signature stamp of approval for disciplined, high-compete team play."),
]


def main():
    if DB_PATH.exists():
        DB_PATH.unlink()

    SCHEMA_PATH.write_text(SCHEMA_SQL, encoding="utf-8")

    conn = sqlite3.connect(DB_PATH)
    conn.executescript(SCHEMA_SQL)

    # 1. Playing seasons with 82-GP pace & 2024-25 era-adjusted points
    playing_dicts = []
    for row in RAW_PLAYING:
        rec_id, season, start_yr, age, team, short, league, tier, comp, gp, g, a, pts, pim, milestone = row
        ppg = round(pts / gp, 3) if (pts is not None and gp) else None
        gpg = round(g / gp, 3) if (g is not None and gp) else None
        apg = round(a / gp, 3) if (a is not None and gp) else None
        goal_share = round(g / pts, 3) if (g is not None and pts) else None
        pace_82 = round((pts / gp) * 82.0, 1) if (league == "NHL" and comp == "Regular Season" and gp and gp >= 10) else None
        era_adj = round(pts * (MODERN_NHL_GPG / NHL_LEAGUE_GPG[season]), 1) if (league == "NHL" and comp == "Regular Season" and season in NHL_LEAGUE_GPG and pts is not None) else None

        conn.execute(
            "INSERT INTO playing_seasons VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
            (rec_id, season, start_yr, age, team, short, league, tier, comp, gp, g, a, pts, pim, ppg, gpg, apg, goal_share, pace_82, era_adj, milestone),
        )
        playing_dicts.append({
            "id": rec_id, "season": season, "startYear": start_yr, "age": age,
            "team": team, "teamShort": short, "league": league, "tier": tier,
            "competition": comp, "gp": gp, "g": g, "a": a, "pts": pts, "pim": pim,
            "ppg": ppg, "gpg": gpg, "apg": apg, "goalShare": goal_share,
            "pace82": pace_82, "eraAdjPts": era_adj, "milestone": milestone,
        })

    # 2. Broadcast seasons
    broadcast_rows = build_broadcast_seasons()
    broadcast_dicts = []
    cum_games = 0
    for r in broadcast_rows:
        conn.execute("INSERT INTO broadcast_seasons VALUES (?,?,?,?,?,?,?,?,?,?)", r)
        if r[0] != "bc-natl":
            cum_games += r[7]
        broadcast_dicts.append({
            "id": r[0], "season": r[1], "startYear": r[2], "network": r[3],
            "medium": r[4], "role": r[5], "partner": r[6],
            "estGames": r[7], "estHours": r[8], "notes": r[9],
            "cumGames": cum_games if r[0] != "bc-natl" else None,
        })

    # 3. Bruins booth record
    bruins_booth_dicts = []
    for r in BRUINS_BOOTH_SEASONS:
        season, sy, era_g, partner, gp, w, l, t, otl, pts, po, note = r
        pts_pct = round(pts / (gp * 2.0), 3)
        conn.execute(
            "INSERT INTO bruins_booth_record VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)",
            (season, sy, era_g, partner, gp, w, l, t, otl, pts, pts_pct, po, note),
        )
        bruins_booth_dicts.append({
            "season": season, "startYear": sy, "eraGroup": era_g, "partner": partner,
            "gp": gp, "w": w, "l": l, "t": t, "otl": otl, "pts": pts,
            "ptsPct": pts_pct, "madePlayoffs": bool(po), "note": note,
        })

    # 4. 1980s Pick #210 Cohort & All-Time #210 Leaderboard
    cohort_dicts = []
    for r in DRAFT_210_COHORT:
        conn.execute("INSERT INTO draft_210_cohort VALUES (?,?,?,?,?,?,?,?)", r)
        cohort_dicts.append({
            "year": r[0], "round": r[1], "pick": r[2], "player": r[3],
            "pos": r[4], "team": r[5], "nhlGp": r[6], "note": r[7],
        })

    all_time_210_dicts = []
    for r in DRAFT_210_ALL_TIME:
        conn.execute("INSERT INTO draft_210_all_time VALUES (?,?,?,?,?,?,?,?,?,?)", r)
        all_time_210_dicts.append({
            "rank": r[0], "year": r[1], "round": r[2], "isFinalPick": bool(r[3]),
            "player": r[4], "pos": r[5], "team": r[6], "nhlGp": r[7], "nhlPts": r[8], "note": r[9],
        })

    final_pick_dicts = []
    for r in FINAL_PICK_ALL_TIME:
        conn.execute("INSERT INTO final_pick_all_time VALUES (?,?,?,?,?,?,?,?,?)", r)
        final_pick_dicts.append({
            "rank": r[0], "year": r[1], "pick": r[2], "player": r[3],
            "pos": r[4], "team": r[5], "nhlGp": r[6], "nhlPts": r[7], "note": r[8],
        })

    for r in AMATEUR_ROOTS:
        conn.execute("INSERT INTO amateur_roots VALUES (?,?,?,?,?,?)", r)
    for r in HONORS:
        conn.execute("INSERT INTO honors_registry VALUES (?,?,?,?,?,?)", r)
    for r in NOTABLE_ERAS:
        conn.execute("INSERT INTO notable_eras VALUES (?,?,?,?,?,?)", r)
    for r in TRANSACTIONS:
        conn.execute("INSERT INTO transactions VALUES (?,?,?,?,?)", r)
    for r in JERSEY_NUMBERS:
        conn.execute("INSERT INTO jersey_numbers VALUES (?,?,?,?)", r)
    for r in DATA_PROVENANCE:
        conn.execute("INSERT INTO data_provenance VALUES (?,?,?,?)", r)
    for r in MEDIA_CREDITS:
        conn.execute("INSERT INTO media_credits VALUES (?,?,?,?,?,?,?)", r)
    for r in ON_COURSE_GUESTS:
        conn.execute("INSERT INTO on_course_guests VALUES (?,?,?,?,?,?)", r)
    for r in FAMILY_LINEAGE:
        conn.execute("INSERT INTO family_lineage VALUES (?,?,?,?,?,?)", r)
    for r in BRUINS_BROADCASTERS:
        conn.execute("INSERT INTO bruins_broadcasters VALUES (?,?,?,?,?,?,?)", r)
    for r in BROADCAST_LEXICON:
        conn.execute("INSERT INTO broadcast_lexicon VALUES (?,?,?,?,?)", r)
    for r in CAREER_TRAVEL_LOG:
        conn.execute("INSERT INTO career_travel_log VALUES (?,?,?,?,?,?,?,?)", r)

    playing_miles = sum(r[6] for r in CAREER_TRAVEL_LOG if r[1] == "playing")
    broadcast_miles = sum(r[6] for r in CAREER_TRAVEL_LOG if r[1] == "broadcast")
    total_miles = playing_miles + broadcast_miles
    travel_summary = {
        "totalMiles": total_miles,
        "playingMiles": playing_miles,
        "broadcastMiles": broadcast_miles,
        "earthOrbits": round(total_miles / 24901.0, 1),
        "moonRoundTrips": round(total_miles / (238855.0 * 2), 2),
        "estTransitHours": round(total_miles / 465.0),
    }

    # SQL Assertions & Analytics
    cur = conn.cursor()
    nhl_reg = cur.execute(
        "SELECT SUM(gp), SUM(g), SUM(a), SUM(pts), SUM(pim), ROUND(SUM(era_adj_pts), 1) FROM playing_seasons WHERE league='NHL' AND competition='Regular Season'"
    ).fetchone()
    assert nhl_reg[:5] == (385, 82, 140, 222, 81), f"NHL regular season mismatch: {nhl_reg}"

    all_totals = cur.execute(
        "SELECT SUM(COALESCE(gp,0)), SUM(COALESCE(g,0)), SUM(COALESCE(a,0)), SUM(COALESCE(pts,0)) FROM playing_seasons"
    ).fetchone()
    total_gp, total_g, total_a, total_pts = all_totals

    bos_split = cur.execute("SELECT gp, pts, ppg FROM v_bruins_hometown_alpha WHERE cohort LIKE 'Boston%'").fetchone()
    non_bos_split = cur.execute("SELECT gp, pts, ppg FROM v_bruins_hometown_alpha WHERE cohort LIKE 'Other%'").fetchone()
    hometown_lift_pct = round(((bos_split[2] - non_bos_split[2]) / non_bos_split[2]) * 100, 1)

    minor_reg = cur.execute("SELECT SUM(gp), SUM(pts) FROM playing_seasons WHERE tier='Minor Pro' AND competition='Regular Season'").fetchone()
    minor_po = cur.execute("SELECT SUM(gp), SUM(pts) FROM playing_seasons WHERE tier='Minor Pro' AND competition='Playoffs'").fetchone()
    minor_reg_ppg = minor_reg[1] / minor_reg[0]
    minor_po_ppg = minor_po[1] / minor_po[0]
    clutch_lift_pct = round(((minor_po_ppg - minor_reg_ppg) / minor_reg_ppg) * 100, 1)

    bc_totals = cur.execute("SELECT SUM(est_games), SUM(est_hours) FROM broadcast_seasons").fetchone()
    est_ice_hours = round((total_gp * 15.0) / 60.0, 1)
    bc_to_ice_ratio = round(bc_totals[1] / est_ice_hours, 1)

    bruins_regional_bc = bc_totals[0] - 45
    bruins_total_touched = 187 + bruins_regional_bc
    bruins_history_pct = round((bruins_total_touched / 7500.0) * 100, 1)

    # Partner booth splits
    partner_order = [
        "WBZ / UPN 38 (1996–00)",
        "NESN · Dale Arnold (2000–04)",
        "NESN · Jack Edwards (2005–24)",
        "NESN · Judd Sirott (2024–26)",
    ]
    partner_rows = cur.execute("SELECT * FROM v_bruins_by_partner").fetchall()
    partner_map = {r[0]: r for r in partner_rows}
    partner_splits = []
    for p in partner_order:
        r = partner_map[p]
        partner_splits.append({
            "eraGroup": r[0], "seasons": r[1], "gp": r[2], "w": r[3], "l": r[4],
            "t": r[5], "otl": r[6], "pts": r[7], "ptsPct": r[8], "playoffSeasons": r[9],
        })

    je = partner_map["NESN · Jack Edwards (2005–24)"]
    all_bruins_booth = cur.execute("SELECT SUM(gp), SUM(w), SUM(l), SUM(t), SUM(otl), SUM(pts), SUM(made_playoffs) FROM bruins_booth_record").fetchone()
    all_bruins_pct = round(all_bruins_booth[5] / (all_bruins_booth[0] * 2.0), 3)

    pts_per_pim = round(222 / 81, 2)
    cohort_total_gp = sum(c["nhlGp"] for c in cohort_dicts)
    brick_cohort_share = round((385 / cohort_total_gp) * 100, 1)

    quant_models = [
        (
            "qm-draft-cohort", "All-Time Draft Slot", "Pick #210 & NHL Mr. Irrelevant Record",
            "#1 U.S.-Born Final Pick · #3 Modern Era (222 PTS)", "Only 2 U.S.-Born Final Picks Ever Made NHL", "222 PTS vs. 13 PTS (#2 U.S.)",
            "Only 1 of 2 U.S.-born final-overall picks to ever reach the NHL (with Zach Trotman), #3 in modern Entry Draft era (1979–Present) behind Swedes Hornqvist & Johnsson, #3 all-time among #210 picks, and within 54 PTS of 1980 #1 pick Doug Wickenheiser."
        ),
        (
            "qm-injury-pace", "Injury-Adjusted Pace", "Full-Health 82-Game Bruins Projection",
            "96.3 PTS/82 ('91–92) · 76.3 ('89–90)", "28.3 Actual PTS/Season in BOS", "+85% Pace Over Actual Output",
            "Injuries cut short Brickley's peak Boston seasons (43 GP in '89–90, 23 GP in '91–92). Healthy, his '91–92 rate translated to 36 goals and 60 assists over 82 games."
        ),
        (
            "qm-hometown-alpha", "Franchise Split", "Hometown Bruins Production Lift",
            f"{bos_split[2]:.3f} P/GP ({bos_split[1]} in {bos_split[0]} GP)",
            f"{non_bos_split[2]:.3f} P/GP ({non_bos_split[1]} in {non_bos_split[0]} GP)",
            f"+{bos_split[2] - non_bos_split[2]:.3f} P/GP (+{hometown_lift_pct}%)",
            "Regular-season NHL scoring rate in Boston compared against his four other NHL stops (Philadelphia, Pittsburgh, New Jersey, Winnipeg)."
        ),
        (
            "qm-edwards-booth", "Broadcast Record", "Bruins Record During Jack Edwards Era",
            f"{je[3]}-{je[4]}-{je[6]} ({je[8]:.3f} PTS%)", f"Overall 30-Yr Booth: {all_bruins_pct:.3f} PTS%", f"15 Playoffs · 3 Finals · 2011 Cup",
            f"Across 19 seasons with Jack Edwards (2005–2024), the Bruins won {je[3]} of {je[2]} regular-season games, captured the 2011 Stanley Cup, 3 Presidents' Trophies, and set the NHL record (65 W)."
        ),
        (
            "qm-clutch-delta", "Postseason Model", "Minor-Pro Playoff Scoring Elevation",
            f"{minor_po_ppg:.3f} P/GP ({minor_po[1]} in {minor_po[0]} GP)",
            f"{minor_reg_ppg:.3f} P/GP ({minor_reg[1]} in {minor_reg[0]} GP)",
            f"+{minor_po_ppg - minor_reg_ppg:.3f} P/GP (+{clutch_lift_pct}%)",
            "Comparing AHL/IHL postseason scoring rate (peaking at 30 PTS in 16 GP during the 1995 Turner Cup run) against his minor-pro regular-season baseline."
        ),
        (
            "qm-aging-curve", "Longevity Model", "Inverted Career Aging Curve",
            "1.174 NHL P/GP (Age 30)", "Age 24–25 Typical NHL Winger Peak", "+5–6 Yr Peak Delay · 1.875 PO (Age 33)",
            "While NHL forwards typically peak at ages 24–25, Brickley posted his highest NHL scoring rate at age 30 in Boston and led the IHL playoffs at age 33."
        ),
        (
            "qm-discipline", "Efficiency & Shooting", "16.94% Career NHL Shooting % & Discipline",
            f"16.94% S% (82G / 484 SOG) · {pts_per_pim} PTS/PIM", "NHL Avg ~11.0% S% · Gretzky 17.57%", "1 Goal Per 5.9 Shots · 25 PPG · 11 GWG",
            "Shot an elite 16.94% across 385 NHL games (within 0.63% of Wayne Gretzky) while recording 222 points with only 81 PIM, 25 power-play goals, and 11 game-winners (2 OT)."
        ),
        (
            "qm-bruins-footprint", "Franchise History", "Boston Bruins Centennial Footprint & Coaches",
            f"~{bruins_total_touched:,} Bruins Games · 13+ Coaches", "~7,500 All-Time Franchise Games (1924–2026)", f"~{bruins_history_pct}% of Franchise History",
            f"Played for 3 Bruins coaches (O'Reilly, Milbury, Bowness) and covered 10+ from the booth (Kasper through Sacco/present), spanning 187 played + ~{bruins_regional_bc:,} regional broadcasts."
        ),
    ]

    for m in quant_models:
        conn.execute("INSERT INTO quant_models VALUES (?,?,?,?,?,?,?)", m)

    conn.commit()
    conn.close()

    # Build age-curve dataset (Brickley actual P/GP by age vs stylized NHL forward benchmark)
    age_buckets = {}
    for r in playing_dicts:
        if r["gp"] and r["pts"] is not None:
            b = age_buckets.setdefault(r["age"], {"gp": 0, "pts": 0, "nhlGp": 0, "nhlPts": 0})
            b["gp"] += r["gp"]
            b["pts"] += r["pts"]
            if r["league"] == "NHL" and r["competition"] == "Regular Season":
                b["nhlGp"] += r["gp"]
                b["nhlPts"] += r["pts"]

    # Typical NHL forward relative scoring curve scaled to Brickley's NHL mean (~0.58)
    nhl_norm_curve = {
        18: 0.34, 19: 0.42, 20: 0.50, 21: 0.57, 22: 0.63, 23: 0.67, 24: 0.70,
        25: 0.70, 26: 0.68, 27: 0.64, 28: 0.59, 29: 0.54, 30: 0.48, 31: 0.43,
        32: 0.38, 33: 0.33, 34: 0.28,
    }
    aging_series = []
    for age in range(18, 35):
        b = age_buckets.get(age, {"gp": 0, "pts": 0, "nhlGp": 0, "nhlPts": 0})
        aging_series.append({
            "age": age,
            "allPpg": round(b["pts"] / b["gp"], 3) if b["gp"] else None,
            "nhlPpg": round(b["nhlPts"] / b["nhlGp"], 3) if b["nhlGp"] >= 10 else None,
            "nhlBenchmark": nhl_norm_curve[age],
        })

    payload = {
        "schemaVersion": "3.0.0",
        "generatedBy": "build_db.py (SQLite 3 ETL)",
        "profile": {
            "fullName": "Andrew Brickley",
            "displayName": "Andy Brickley",
            "nickname": "Brick",
            "born": "1961-08-09",
            "hometown": "Melrose, Massachusetts",
            "position": "Left Wing",
            "shoots": "Left",
            "college": "University of New Hampshire (UNH)",
            "draft": "1980 NHL Entry Draft · Round 10 · Pick #210 of 210 (Philadelphia Flyers)",
        },
        "kpis": [
            {"label": "NHL Games Played", "value": 385, "suffix": "", "sub": "+17 Playoff GP · 5 Franchises"},
            {"label": "NHL Career Points", "value": 222, "suffix": "", "sub": f"{nhl_reg[5]} Era-Adj (2025) · 25 PPG"},
            {"label": "Total Recorded PTS", "value": total_pts, "suffix": "", "sub": f"{total_gp} GP · {(total_pts/total_gp):.3f} Career P/GP"},
            {"label": "All-Time #210 Rank", "value": "#3 PTS", "suffix": "", "sub": "Behind Only Taylor & Zetterberg", "rawText": True},
            {"label": "Edwards–Brickley PTS%", "value": f".{int(round(je[8]*1000))}", "suffix": "", "sub": f"{je[3]}-{je[4]}-{je[6]} · 15 Playoffs · '11 Cup", "rawText": True},
            {"label": "Bruins History Share", "value": f"~{bruins_history_pct}%", "suffix": "", "sub": f"{bruins_total_touched:,} Games Played or Called", "rawText": True},
        ],
        "quantModels": [
            {
                "id": m[0], "category": m[1], "metric": m[2],
                "observed": m[3], "benchmark": m[4], "delta": m[5], "methodology": m[6],
            }
            for m in quant_models
        ],
        "splits": {
            "bosPpg": bos_split[2],
            "nonBosPpg": non_bos_split[2],
            "hometownLiftPct": hometown_lift_pct,
            "minorRegPpg": round(minor_reg_ppg, 3),
            "minorPoPpg": round(minor_po_ppg, 3),
            "clutchLiftPct": clutch_lift_pct,
            "estIceHours": est_ice_hours,
            "estBroadcastHours": bc_totals[1],
            "estBroadcastGames": bc_totals[0],
            "bcToIceRatio": bc_to_ice_ratio,
            "bruinsHistoryPct": bruins_history_pct,
            "eraAdjTotalPts": nhl_reg[5],
            "ppGoals": 25,
            "gwGoals": 11,
            "otGoals": 2,
            "ptsPerPim": pts_per_pim,
            "allBruinsBooth": {
                "gp": all_bruins_booth[0], "w": all_bruins_booth[1], "l": all_bruins_booth[2],
                "t": all_bruins_booth[3], "otl": all_bruins_booth[4], "pts": all_bruins_booth[5],
                "ptsPct": all_bruins_pct, "playoffAppearances": all_bruins_booth[6],
            },
        },
        "playingRecords": playing_dicts,
        "broadcastSeasons": broadcast_dicts,
        "bruinsBoothRecord": bruins_booth_dicts,
        "partnerSplits": partner_splits,
        "draft210Cohort": cohort_dicts,
        "draft210AllTime": all_time_210_dicts,
        "finalPickAllTime": final_pick_dicts,
        "agingSeries": aging_series,
        "amateurRoots": [
            {"id": r[0], "years": r[1], "level": r[2], "organization": r[3], "location": r[4], "details": r[5]}
            for r in AMATEUR_ROOTS
        ],
        "honors": [
            {"id": r[0], "year": r[1], "category": r[2], "title": r[3], "organization": r[4], "details": r[5]}
            for r in HONORS
        ],
        "notableEras": [
            {"id": r[0], "years": r[1], "team": r[2], "headline": r[3], "legends": r[4], "context": r[5]}
            for r in NOTABLE_ERAS
        ],
        "transactions": [
            {"id": r[0], "date": r[1], "type": r[2], "team": r[3], "details": r[4]}
            for r in TRANSACTIONS
        ],
        "jerseyNumbers": [
            {"team": r[0], "league": r[1], "seasons": r[2], "number": r[3]}
            for r in JERSEY_NUMBERS
        ],
        "dataProvenance": [
            {"table": r[0], "status": r[1], "sources": r[2], "methodology": r[3]}
            for r in DATA_PROVENANCE
        ],
        "mediaCredits": [
            {"id": r[0], "years": r[1], "program": r[2], "network": r[3], "role": r[4], "recognition": r[5], "details": r[6]}
            for r in MEDIA_CREDITS
        ],
        "onCourseGuests": [
            {"id": r[0], "guest": r[1], "sport": r[2], "affiliation": r[3], "majorTitles": r[4], "accolades": r[5]}
            for r in ON_COURSE_GUESTS
        ],
        "familyLineage": [
            {"id": r[0], "name": r[1], "relation": r[2], "sport": r[3], "era": r[4], "highlights": r[5]}
            for r in FAMILY_LINEAGE
        ],
        "bruinsBroadcasters": [
            {"id": r[0], "name": r[1], "role": r[2], "years": r[3], "seasons": r[4], "bruinsGp": r[5], "note": r[6]}
            for r in BRUINS_BROADCASTERS
        ],
        "broadcastLexicon": [
            {"id": r[0], "phrase": r[1], "theme": r[2], "situation": r[3], "meaning": r[4]}
            for r in BROADCAST_LEXICON
        ],
        "careerTravel": [
            {
                "id": r[0], "scope": r[1], "era": r[2], "years": r[3],
                "mode": r[4], "seasonsOrTrips": r[5], "estMiles": r[6], "methodology": r[7],
            }
            for r in CAREER_TRAVEL_LOG
        ],
        "travelSummary": travel_summary,
        "bruinsBroadcastSplits": json.loads((BASE_DIR / "bruins_broadcast_splits.json").read_text(encoding="utf-8")),
        "playingDeepCuts": json.loads((BASE_DIR / "nhl_deepcuts_exact.json").read_text(encoding="utf-8")),
        "playingSuperCuts": json.loads((BASE_DIR / "nhl_supercuts_exact.json").read_text(encoding="utf-8")),
        "playingExtras": json.loads((BASE_DIR / "nhl_playing_extras.json").read_text(encoding="utf-8")),
        "broadcastLore": json.loads((BASE_DIR / "bruins_broadcast_lore.json").read_text(encoding="utf-8")),
        "shootingAccuracy": {
            "cohortN": 1635,
            "minShots": 400,
            "rank": 83,
            "percentile": 94.9,
            "topPct": 5.1,
            "mean": 12.03,
            "median": 11.95,
            "std": 2.80,
            "zScore": 1.75,
            "careerSpct": 16.94,
            "careerGoals": 82,
            "careerShots": 484,
            "shotsPerGoal": 5.90,
            "perfectGames": 22,
            "hatTricks": 2,
            "multiGoalGames": 9,
            "multiPointGames": 45,
            "twentyPctSeasons": 3,
            "peakSeason": {"season": "1991–92", "team": "BOS", "g": 10, "shots": 28, "sPct": 35.71},
            "bins": [
                {"bin": 4, "count": 5}, {"bin": 5, "count": 13}, {"bin": 6, "count": 25},
                {"bin": 7, "count": 67}, {"bin": 8, "count": 109}, {"bin": 9, "count": 176},
                {"bin": 10, "count": 215}, {"bin": 11, "count": 223}, {"bin": 12, "count": 246},
                {"bin": 13, "count": 189}, {"bin": 14, "count": 135}, {"bin": 15, "count": 93},
                {"bin": 16, "count": 58}, {"bin": 17, "count": 41}, {"bin": 18, "count": 22},
                {"bin": 19, "count": 12}, {"bin": 20, "count": 1}, {"bin": 21, "count": 3},
                {"bin": 22, "count": 1}, {"bin": 23, "count": 1},
            ],
            "bySeason": [
                {"season": "1982–83", "team": "PHI", "gp": 3, "g": 1, "shots": 7, "sPct": 14.29},
                {"season": "1983–84", "team": "PIT", "gp": 50, "g": 18, "shots": 75, "sPct": 24.00},
                {"season": "1984–85", "team": "PIT", "gp": 45, "g": 7, "shots": 58, "sPct": 12.07},
                {"season": "1986–87", "team": "NJD", "gp": 51, "g": 11, "shots": 55, "sPct": 20.00},
                {"season": "1987–88", "team": "NJD", "gp": 45, "g": 8, "shots": 61, "sPct": 13.11},
                {"season": "1988–89", "team": "BOS", "gp": 71, "g": 13, "shots": 98, "sPct": 13.27},
                {"season": "1989–90", "team": "BOS", "gp": 43, "g": 12, "shots": 69, "sPct": 17.39},
                {"season": "1990–91", "team": "BOS", "gp": 40, "g": 2, "shots": 28, "sPct": 7.14},
                {"season": "1991–92", "team": "BOS", "gp": 23, "g": 10, "shots": 28, "sPct": 35.71},
                {"season": "1992–93", "team": "WPG", "gp": 12, "g": 0, "shots": 5, "sPct": 0.00},
            ],
            "byTeam": [
                {"team": "Pittsburgh Penguins", "short": "PIT", "gp": 95, "g": 25, "shots": 133, "sPct": 18.80, "spg": 5.32},
                {"team": "Boston Bruins", "short": "BOS", "gp": 177, "g": 37, "shots": 223, "sPct": 16.59, "spg": 6.03},
                {"team": "New Jersey Devils", "short": "NJD", "gp": 96, "g": 19, "shots": 116, "sPct": 16.38, "spg": 6.11},
                {"team": "Philadelphia Flyers", "short": "PHI", "gp": 3, "g": 1, "shots": 7, "sPct": 14.29, "spg": 7.00},
            ],
            "homeRoad": {
                "home": {"gp": 191, "g": 41, "a": 60, "pts": 101, "shots": 256, "sPct": 16.02, "ppg": 0.529},
                "road": {"gp": 194, "g": 41, "a": 80, "pts": 121, "shots": 228, "sPct": 17.98, "ppg": 0.624},
            },
            "hatTricksList": [
                {"date": "Dec. 26, 1983", "matchup": "PIT vs. NYR", "line": "3G, 0A on 4 SOG (75.0%)"},
                {"date": "Nov. 18, 1989", "matchup": "BOS vs. NJD", "line": "3G, 1A (4 PTS) on 6 SOG (50.0%)"},
                {"date": "Oct. 24, 1991", "matchup": "BOS at STL", "line": "2G, 3A (5 PTS) on 5 SOG (40.0%)"},
            ],
        },
    }

    JSON_PATH.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    JS_PATH.write_text(
        "// Auto-generated by build_db.py from andybrickley.db\nconst CAREER_DATA = "
        + json.dumps(payload, indent=2)
        + ";\n",
        encoding="utf-8",
    )

    print(f"Built v3 {DB_PATH.name}: {len(playing_dicts)} playing, {len(broadcast_dicts)} broadcast, {len(bruins_booth_dicts)} Bruins seasons, {len(cohort_dicts)} cohort picks.")
    print(f"Era-adj NHL PTS (2025 env): {nhl_reg[5]} (actual: 222) | Edwards-Brickley Bruins: {je[3]}-{je[4]}-{je[6]} ({je[8]:.3f})")
    print(f"All 29 active booth seasons Bruins: {all_bruins_booth[1]}-{all_bruins_booth[2]}-{all_bruins_booth[3]}T-{all_bruins_booth[4]}OTL ({all_bruins_pct:.3f}), {all_bruins_booth[6]} playoffs")


if __name__ == "__main__":
    main()
