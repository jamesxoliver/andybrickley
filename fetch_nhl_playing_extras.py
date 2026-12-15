#!/usr/bin/env python3
"""Mine Brickley's remaining playing deep-cuts: Revenge Games, Rest/B2B, New-Sweater Debuts, Healthy Stretches, and Ice-to-Booth Crossover."""
import concurrent.futures
import datetime
import json
import urllib.request
from collections import defaultdict
from pathlib import Path

OUT_PATH = Path(__file__).parent / "nhl_playing_extras.json"
HEADERS = {
    "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
    "Accept": "application/json",
}
PID = 8445683


def fetch_json(url: str):
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=20) as resp:
        return json.loads(resp.read().decode("utf-8"))


def main():
    games = []
    for yr in range(1982, 1994):
        sid = f"{yr}{yr+1}"
        try:
            d = fetch_json(f"https://api-web.nhle.com/v1/player/{PID}/game-log/{sid}/2")
            for g in d.get("gameLog", []):
                g["_season"] = f"{yr}-{str(yr+1)[2:]}"
                g["_startYear"] = yr
                games.append(g)
        except Exception:
            pass

    games.sort(key=lambda x: x.get("gameDate", ""))

    # 1. Revenge Games (playing AGAINST a former NHL team he already played for)
    former_teams = set()
    team_first_date = {}
    revenge_by_team = defaultdict(lambda: {"team": "", "gp": 0, "g": 0, "a": 0, "pts": 0, "shots": 0})
    revenge_all = {"gp": 0, "g": 0, "a": 0, "pts": 0, "shots": 0}
    non_revenge = {"gp": 0, "g": 0, "a": 0, "pts": 0, "shots": 0}

    # 2. Rest / Back-to-Back Splits (within same season)
    rest_buckets = {
        "Back-to-Back (0 days)": {"gp": 0, "g": 0, "a": 0, "pts": 0, "shots": 0},
        "1 Day Rest": {"gp": 0, "g": 0, "a": 0, "pts": 0, "shots": 0},
        "2 Days Rest": {"gp": 0, "g": 0, "a": 0, "pts": 0, "shots": 0},
        "3+ Days Rest": {"gp": 0, "g": 0, "a": 0, "pts": 0, "shots": 0},
    }

    # 3. First 5 Games with Each Franchise
    team_game_count = defaultdict(int)
    debut5_by_team = defaultdict(lambda: {"team": "", "gp": 0, "g": 0, "a": 0, "pts": 0, "shots": 0})
    debut5_all = {"gp": 0, "g": 0, "a": 0, "pts": 0, "shots": 0}

    # 4. Healthy Stretches (consecutive games with <=7 day gap; compare streaks >= 15 GP vs shorter)
    streaks = []
    cur_streak = []
    prev_dt = None
    prev_seas = None

    for g in games:
        t = g.get("teamAbbrev", "")
        opp = g.get("opponentAbbrev", "")
        dt = datetime.date.fromisoformat(g["gameDate"])
        seas = g["_season"]
        gg, ga, gp_pts, shots = g.get("goals", 0), g.get("assists", 0), g.get("points", 0), g.get("shots", 0)

        # Revenge check: did he previously play for `opp`?
        if opp in former_teams and opp != t:
            b = revenge_by_team[opp]
            b["team"] = opp
            for k, v in [("gp", 1), ("g", gg), ("a", ga), ("pts", gp_pts), ("shots", shots)]:
                b[k] += v
                revenge_all[k] += v
        else:
            for k, v in [("gp", 1), ("g", gg), ("a", ga), ("pts", gp_pts), ("shots", shots)]:
                non_revenge[k] += v

        if t not in team_first_date:
            team_first_date[t] = dt
        former_teams.add(t)

        # Rest check
        if prev_dt and prev_seas == seas:
            diff = (dt - prev_dt).days
            if diff == 1:
                rb = rest_buckets["Back-to-Back (0 days)"]
            elif diff == 2:
                rb = rest_buckets["1 Day Rest"]
            elif diff == 3:
                rb = rest_buckets["2 Days Rest"]
            else:
                rb = rest_buckets["3+ Days Rest"]
            for k, v in [("gp", 1), ("g", gg), ("a", ga), ("pts", gp_pts), ("shots", shots)]:
                rb[k] += v

        # Streak tracking
        if prev_dt and prev_seas == seas and (dt - prev_dt).days <= 8:
            cur_streak.append(g)
        else:
            if cur_streak:
                streaks.append(cur_streak)
            cur_streak = [g]

        prev_dt = dt
        prev_seas = seas

        # First 5 games with franchise
        team_game_count[t] += 1
        if team_game_count[t] <= 5:
            db = debut5_by_team[t]
            db["team"] = t
            for k, v in [("gp", 1), ("g", gg), ("a", ga), ("pts", gp_pts), ("shots", shots)]:
                db[k] += v
                debut5_all[k] += v

    if cur_streak:
        streaks.append(cur_streak)

    # Healthy stretches (>=15 consecutive games)
    healthy = {"gp": 0, "g": 0, "a": 0, "pts": 0, "shots": 0, "stretches": 0}
    short_stints = {"gp": 0, "g": 0, "a": 0, "pts": 0, "shots": 0, "stretches": 0}
    longest_streak = max(streaks, key=len) if streaks else []
    for st in streaks:
        target = healthy if len(st) >= 15 else short_stints
        target["stretches"] += 1
        for g in st:
            target["gp"] += 1
            target["g"] += g.get("goals", 0)
            target["a"] += g.get("assists", 0)
            target["pts"] += g.get("points", 0)
            target["shots"] += g.get("shots", 0)

    def add_rates(d):
        gp = d["gp"]
        shots = d["shots"]
        return {
            **d,
            "ppg": round(d["pts"] / gp, 3) if gp else 0,
            "pace82": round(d["pts"] / gp * 82, 1) if gp else 0,
            "sPct": round(d["g"] / shots * 100) if shots else 0,
        }

    # 5. Ice-to-Booth Crossover: Bruins teammates Brickley played with (1988-92) who also played for BOS in 1996-97+
    # Check Bruins 1996-97 through 2005-06 rosters vs Brickley's 1988-92 BOS teammates via NHL stats API
    crossover_bruins = []
    try:
        # All Bruins skaters 1988-92
        q1 = "https://api.nhle.com/stats/rest/en/skater/summary?isAggregate=true&isGame=false&start=0&limit=100&cayenneExp=franchiseId=6%20and%20gameTypeId=2%20and%20seasonId>=19881989%20and%20seasonId<=19911992"
        q2 = "https://api.nhle.com/stats/rest/en/skater/summary?isAggregate=true&isGame=false&start=0&limit=100&cayenneExp=franchiseId=6%20and%20gameTypeId=2%20and%20seasonId>=19961997%20and%20seasonId<=20252026&sort=%5B%7B%22property%22:%22gamesPlayed%22,%22direction%22:%22DESC%22%7D%5D"
        r1 = {x["playerId"]: x for x in fetch_json(q1).get("data", [])}
        # Fetch up to 300 Bruins skaters from 1996-2026
        r2 = {}
        for start in (0, 100, 200):
            url = f"https://api.nhle.com/stats/rest/en/skater/summary?isAggregate=true&isGame=false&start={start}&limit=100&cayenneExp=franchiseId=6%20and%20gameTypeId=2%20and%20seasonId>=19961997%20and%20seasonId<=20252026&sort=%5B%7B%22property%22:%22gamesPlayed%22,%22direction%22:%22DESC%22%7D%5D"
            for x in fetch_json(url).get("data", []):
                r2[x["playerId"]] = x
        for pid, p1 in r1.items():
            if pid in r2 and pid != PID:
                p2 = r2[pid]
                crossover_bruins.append({
                    "name": p1["skaterFullName"],
                    "gpWithBrick": p1["gamesPlayed"],
                    "gpCalledByBrick": p2["gamesPlayed"],
                    "ptsCalledByBrick": p2["points"],
                })
        crossover_bruins.sort(key=lambda x: -x["gpCalledByBrick"])
    except Exception as e:
        print("Crossover fetch warning:", e)

    out = {
        "revengeGames": {
            "overall": add_rates(revenge_all),
            "nonRevenge": add_rates(non_revenge),
            "byTeam": [add_rates(v) for v in sorted(revenge_by_team.values(), key=lambda x: -x["pts"])],
        },
        "restSplits": [
            {"label": k, **add_rates(v)} for k, v in rest_buckets.items()
        ],
        "newSweaterDebut5": {
            "overall": add_rates(debut5_all),
            "byTeam": [add_rates(v) for v in debut5_by_team.values()],
        },
        "healthyStretches": {
            "healthy15Plus": add_rates(healthy),
            "shortStints": add_rates(short_stints),
            "longestStreakGp": len(longest_streak),
            "longestStreakSeason": longest_streak[0]["_season"] if longest_streak else "",
            "longestStreakTeam": longest_streak[0]["teamAbbrev"] if longest_streak else "",
            "longestStreakPts": sum(g.get("points", 0) for g in longest_streak),
        },
        "iceToBoothBruins": crossover_bruins,
    }

    OUT_PATH.write_text(json.dumps(out, indent=2))
    print(json.dumps(out, indent=2))


if __name__ == "__main__":
    main()
