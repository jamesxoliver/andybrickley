#!/usr/bin/env python3
"""Fetch exact NHL game-by-game schedules & Brickley's NHL game logs to compute Haversine travel miles."""
import json
import math
import time
import urllib.request
from pathlib import Path

OUT_PATH = Path(__file__).parent / "nhl_travel_exact.json"

# Exact city/arena coordinates (lat, lon) for every NHL franchise (current + historical)
TEAM_COORDS = {
    "ANA": (33.8078, -117.8765),  # Anaheim
    "ARI": (33.5319, -112.2611),  # Phoenix / Glendale / Tempe
    "PHX": (33.5319, -112.2611),  # Phoenix
    "ATL": (33.7573, -84.3963),   # Atlanta Thrashers
    "BOS": (42.3662, -71.0621),   # Boston
    "BUF": (42.8750, -78.8764),   # Buffalo
    "CAR": (35.8033, -78.7219),   # Raleigh / Greensboro
    "CBJ": (39.9693, -83.0061),   # Columbus
    "CGY": (51.0374, -114.0519),  # Calgary
    "CHI": (41.8807, -87.6742),   # Chicago
    "COL": (39.7487, -105.0077),  # Denver
    "DAL": (32.7905, -96.8103),   # Dallas
    "DET": (42.3411, -83.0553),   # Detroit
    "EDM": (53.5470, -113.4978),  # Edmonton
    "FLA": (26.1584, -80.3256),   # Sunrise / Miami
    "HFD": (41.7683, -72.6770),   # Hartford Whalers
    "LAK": (34.0430, -118.2673),  # Los Angeles
    "MIN": (44.9447, -93.1011),   # St. Paul
    "MNS": (44.8548, -93.2422),   # Minnesota North Stars (Bloomington)
    "MTL": (45.4961, -73.5693),   # Montreal
    "NJD": (40.7336, -74.1711),   # Newark / East Rutherford
    "NSH": (36.1592, -86.7785),   # Nashville
    "NYI": (40.7118, -73.7260),   # Long Island / Uniondale / Elmont
    "NYR": (40.7505, -73.9934),   # New York (MSG)
    "OTT": (45.2969, -75.9272),   # Ottawa
    "PHI": (39.9012, -75.1720),   # Philadelphia
    "PIT": (40.4396, -79.9893),   # Pittsburgh
    "QUE": (46.8297, -71.2464),   # Quebec Nordiques
    "SEA": (47.6221, -122.3540),  # Seattle
    "SJS": (37.3328, -121.9012),  # San Jose
    "STL": (38.6268, -90.2027),   # St. Louis
    "TBL": (27.9427, -82.4518),   # Tampa Bay
    "TOR": (43.6435, -79.3791),   # Toronto
    "UTA": (40.7683, -111.9011),  # Salt Lake City (Utah)
    "VAN": (49.2778, -123.1089),  # Vancouver
    "VGK": (36.1029, -115.1784),  # Las Vegas
    "WIN": (49.8928, -97.1436),   # Winnipeg (original Jets)
    "WPG": (49.8928, -97.1436),   # Winnipeg
    "WSH": (38.8981, -77.0209),   # Washington, DC
    # Neutral / International sites
    "PRG": (50.1048, 14.4935),    # Prague, Czech Republic (O2 Arena)
    "TOR_BUB": (43.6435, -79.3791),
}

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
    "Accept": "application/json",
}


def fetch_json(url: str):
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=15) as resp:
        return json.loads(resp.read().decode("utf-8"))


def haversine_miles(c1, c2) -> float:
    if c1 == c2:
        return 0.0
    lat1, lon1 = map(math.radians, c1)
    lat2, lon2 = map(math.radians, c2)
    dlat = lat2 - lat1
    dlon = lon2 - lon1
    a = math.sin(dlat / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon / 2) ** 2
    return 3958.7613 * 2 * math.asin(math.sqrt(a))


def venue_city_coord(game, home_abbrev: str):
    venue = (game.get("venue") or {}).get("default", "")
    if "O2 Arena" in venue or "Prague" in venue:
        return TEAM_COORDS["PRG"]
    return TEAM_COORDS.get(home_abbrev, TEAM_COORDS["BOS"])


def compute_bruins_broadcast_travel():
    seasons = []
    for yr in range(1996, 2026):
        if yr == 2004:
            continue  # 2004-05 lockout
        season_id = f"{yr}{yr+1}"
        url = f"https://api-web.nhle.com/v1/club-schedule-season/BOS/{season_id}"
        data = fetch_json(url)
        games = data.get("games", [])
        # Filter to regular season (2) and playoffs (3), only played/final games
        reg_games = [g for g in games if g.get("gameType") == 2 and g.get("gameState") in ("OFF", "FINAL")]
        po_games = [g for g in games if g.get("gameType") == 3 and g.get("gameState") in ("OFF", "FINAL")]

        def trace_legs(game_list, is_covid_remote_fn):
            cur_coord = TEAM_COORDS["BOS"]
            miles = 0.0
            road_games = 0
            home_games = 0
            legs = 0
            for g in sorted(game_list, key=lambda x: x.get("gameDate", "")):
                h_ab = (g.get("homeTeam") or {}).get("abbrev", "")
                a_ab = (g.get("awayTeam") or {}).get("abbrev", "")
                g_date = g.get("gameDate", "")
                is_home = (h_ab == "BOS")
                if is_home:
                    home_games += 1
                    target = venue_city_coord(g, "BOS")
                else:
                    road_games += 1
                    target = venue_city_coord(g, h_ab)

                # If COVID remote broadcast, crew stayed in Boston studio
                if is_covid_remote_fn(yr, g_date, g.get("gameType")):
                    target = TEAM_COORDS["BOS"]

                d = haversine_miles(cur_coord, target)
                if d > 1.0:
                    miles += d
                    legs += 1
                cur_coord = target

            # Return home to Boston after final road game
            d_ret = haversine_miles(cur_coord, TEAM_COORDS["BOS"])
            if d_ret > 1.0:
                miles += d_ret
                legs += 1
            return round(miles), home_games, road_games, legs

        def covid_remote(y, g_date, g_type):
            if y == 2019 and g_type == 3:
                return True  # 2020 Toronto Bubble playoffs called remotely
            if y == 2020:
                return True  # Entire 2020-21 season called remotely from Watertown
            if y == 2021 and g_date < "2022-03-01":
                return True  # NESN resumed road travel March 2022
            return False

        reg_mi, reg_h, reg_a, reg_legs = trace_legs(reg_games, covid_remote)
        po_mi, po_h, po_a, po_legs = trace_legs(po_games, covid_remote)
        seasons.append({
            "season": f"{yr}–{str(yr+1)[2:]}",
            "seasonId": season_id,
            "regHome": reg_h,
            "regAway": reg_a,
            "regMiles": reg_mi,
            "regLegs": reg_legs,
            "poHome": po_h,
            "poAway": po_a,
            "poMiles": po_mi,
            "poLegs": po_legs,
            "totalMiles": reg_mi + po_mi,
        })
        time.sleep(0.08)
    return seasons


def compute_brickley_playing_nhl_travel():
    # Andy Brickley NHL player ID = 8445683
    pid = 8445683
    seasons = []
    for yr in range(1982, 1994):
        season_id = f"{yr}{yr+1}"
        all_games = []
        for gtype in (2, 3):
            url = f"https://api-web.nhle.com/v1/player/{pid}/game-log/{season_id}/{gtype}"
            try:
                data = fetch_json(url)
                gl = data.get("gameLog", [])
                for g in gl:
                    g["_gameType"] = gtype
                all_games.extend(gl)
            except Exception:
                pass
            time.sleep(0.06)

        if not all_games:
            continue

        all_games.sort(key=lambda x: x.get("gameDate", ""))
        reg_miles = 0.0
        po_miles = 0.0
        reg_home = reg_away = po_home = po_away = 0
        cur_coord = None
        last_team = None

        for g in all_games:
            team = g.get("teamAbbrev", "")
            opp = g.get("opponentAbbrev", "")
            hr = g.get("homeRoadFlag", "H")
            gtype = g["_gameType"]
            home_coord = TEAM_COORDS.get(team, TEAM_COORDS["BOS"])
            if cur_coord is None or team != last_team:
                if cur_coord is not None and last_team is not None:
                    # Traded/moved to new home city
                    reg_miles += haversine_miles(cur_coord, home_coord)
                cur_coord = home_coord
                last_team = team

            if hr == "H":
                if gtype == 2:
                    reg_home += 1
                else:
                    po_home += 1
                target = home_coord
            else:
                if gtype == 2:
                    reg_away += 1
                else:
                    po_away += 1
                target = TEAM_COORDS.get(opp, home_coord)

            d = haversine_miles(cur_coord, target)
            if gtype == 2:
                reg_miles += d
            else:
                po_miles += d
            cur_coord = target

        # Return to team's home city
        if cur_coord is not None and last_team is not None:
            reg_miles += haversine_miles(cur_coord, TEAM_COORDS.get(last_team, TEAM_COORDS["BOS"]))

        seasons.append({
            "season": f"{yr}–{str(yr+1)[2:]}",
            "seasonId": season_id,
            "regHome": reg_home,
            "regAway": reg_away,
            "regMiles": round(reg_miles),
            "poHome": po_home,
            "poAway": po_away,
            "poMiles": round(po_miles),
            "totalMiles": round(reg_miles + po_miles),
        })
    return seasons


def main():
    print("Fetching Andy Brickley NHL career game logs (1982–94)...")
    playing_nhl = compute_brickley_playing_nhl_travel()
    print(f"  Playing NHL: {len(playing_nhl)} seasons, {sum(s['regHome']+s['regAway'] for s in playing_nhl)} reg GP, {sum(s['poHome']+s['poAway'] for s in playing_nhl)} PO GP, {sum(s['totalMiles'] for s in playing_nhl):,} exact Haversine miles")

    print("Fetching Boston Bruins schedules (1996–2026)...")
    bruins_bc = compute_bruins_broadcast_travel()
    print(f"  Bruins Broadcast: {len(bruins_bc)} seasons, {sum(s['regMiles'] for s in bruins_bc):,} reg miles + {sum(s['poMiles'] for s in bruins_bc):,} PO miles = {sum(s['totalMiles'] for s in bruins_bc):,} exact Haversine miles")

    out = {
        "playingNhlExact": playing_nhl,
        "bruinsBroadcastExact": bruins_bc,
        "totals": {
            "playingNhlRegGp": sum(s["regHome"] + s["regAway"] for s in playing_nhl),
            "playingNhlPoGp": sum(s["poHome"] + s["poAway"] for s in playing_nhl),
            "playingNhlRegHome": sum(s["regHome"] for s in playing_nhl),
            "playingNhlRegAway": sum(s["regAway"] for s in playing_nhl),
            "playingNhlMiles": sum(s["totalMiles"] for s in playing_nhl),
            "bruinsRegMiles": sum(s["regMiles"] for s in bruins_bc),
            "bruinsPoMiles": sum(s["poMiles"] for s in bruins_bc),
            "bruinsTotalMiles": sum(s["totalMiles"] for s in bruins_bc),
            "bruinsRegAwayGames": sum(s["regAway"] for s in bruins_bc),
            "bruinsPoAwayGames": sum(s["poAway"] for s in bruins_bc),
        },
    }
    OUT_PATH.write_text(json.dumps(out, indent=2), encoding="utf-8")
    print(f"Wrote {OUT_PATH}")


if __name__ == "__main__":
    main()
