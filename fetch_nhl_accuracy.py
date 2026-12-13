#!/usr/bin/env python3
"""Fetch Andy Brickley's exact NHL shooting & accuracy stats from the official NHL Stats API."""
import json
import time
import urllib.request
from collections import defaultdict
from pathlib import Path

OUT_PATH = Path(__file__).parent / "nhl_accuracy_exact.json"
HEADERS = {
    "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
    "Accept": "application/json",
}


def fetch_json(url: str):
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=15) as resp:
        return json.loads(resp.read().decode("utf-8"))


def main():
    pid = 8445683
    landing = fetch_json(f"https://api-web.nhle.com/v1/player/{pid}/landing")
    career_reg = (landing.get("careerTotals") or {}).get("regularSeason") or {}
    career_po = (landing.get("careerTotals") or {}).get("playoffs") or {}

    by_season = []
    by_team = defaultdict(lambda: {"gp": 0, "g": 0, "a": 0, "pts": 0, "shots": 0, "ppg": 0, "gwg": 0})
    by_hr = {"H": {"gp": 0, "g": 0, "a": 0, "pts": 0, "shots": 0}, "R": {"gp": 0, "g": 0, "a": 0, "pts": 0, "shots": 0}}
    multi_goal_games = 0
    multi_pt_games = 0
    best_shot_games = []

    for yr in range(1982, 1994):
        sid = f"{yr}{yr+1}"
        try:
            data = fetch_json(f"https://api-web.nhle.com/v1/player/{pid}/game-log/{sid}/2")
            gl = data.get("gameLog", [])
        except Exception:
            gl = []
        time.sleep(0.06)
        if not gl:
            continue

        s_gp = len(gl)
        s_g = sum(g.get("goals", 0) for g in gl)
        s_a = sum(g.get("assists", 0) for g in gl)
        s_pts = sum(g.get("points", 0) for g in gl)
        s_shots = sum(g.get("shots", 0) for g in gl)
        s_ppg = sum(g.get("powerPlayGoals", 0) for g in gl)
        s_gwg = sum(g.get("gameWinningGoals", 0) for g in gl)
        teams = sorted(set(g.get("teamAbbrev", "") for g in gl))

        by_season.append({
            "season": f"{yr}–{str(yr+1)[2:]}",
            "team": "/".join(teams),
            "gp": s_gp,
            "g": s_g,
            "a": s_a,
            "pts": s_pts,
            "shots": s_shots,
            "sPct": round((s_g / s_shots) * 100, 2) if s_shots else 0.0,
            "ppg": s_ppg,
            "gwg": s_gwg,
        })

        for g in gl:
            t = g.get("teamAbbrev", "")
            hr = "H" if g.get("homeRoadFlag") == "H" else "R"
            gg = g.get("goals", 0)
            ga = g.get("assists", 0)
            gp = g.get("points", 0)
            gs = g.get("shots", 0)
            by_team[t]["gp"] += 1
            by_team[t]["g"] += gg
            by_team[t]["a"] += ga
            by_team[t]["pts"] += gp
            by_team[t]["shots"] += gs
            by_team[t]["ppg"] += g.get("powerPlayGoals", 0)
            by_team[t]["gwg"] += g.get("gameWinningGoals", 0)
            by_hr[hr]["gp"] += 1
            by_hr[hr]["g"] += gg
            by_hr[hr]["a"] += ga
            by_hr[hr]["pts"] += gp
            by_hr[hr]["shots"] += gs
            if gg >= 2:
                multi_goal_games += 1
                best_shot_games.append({
                    "date": g.get("gameDate"),
                    "team": t,
                    "opp": g.get("opponentAbbrev"),
                    "hr": hr,
                    "g": gg,
                    "a": ga,
                    "pts": gp,
                    "shots": gs,
                })
            if gp >= 2:
                multi_pt_games += 1

    # Also playoff shots from game logs
    po_shots = 0
    po_goals = 0
    po_gp = 0
    for yr in range(1982, 1994):
        sid = f"{yr}{yr+1}"
        try:
            data = fetch_json(f"https://api-web.nhle.com/v1/player/{pid}/game-log/{sid}/3")
            gl = data.get("gameLog", [])
            po_gp += len(gl)
            po_goals += sum(g.get("goals", 0) for g in gl)
            po_shots += sum(g.get("shots", 0) for g in gl)
        except Exception:
            pass
        time.sleep(0.05)

    team_list = []
    for t, v in sorted(by_team.items(), key=lambda kv: kv[1]["shots"], reverse=True):
        team_list.append({
            "team": t,
            **v,
            "sPct": round((v["g"] / v["shots"]) * 100, 2) if v["shots"] else 0.0,
            "shotsPerGoal": round(v["shots"] / v["g"], 2) if v["g"] else None,
        })

    for hr in ("H", "R"):
        v = by_hr[hr]
        v["sPct"] = round((v["g"] / v["shots"]) * 100, 2) if v["shots"] else 0.0
        v["ppg"] = round(v["pts"] / v["gp"], 3) if v["gp"] else 0.0

    # Games with 100% shooting (1G on 1 SOG or 2G on 2 SOG)
    perfect_games = 0
    zero_miss_2g = 0
    for yr in range(1982, 1994):
        sid = f"{yr}{yr+1}"
        try:
            data = fetch_json(f"https://api-web.nhle.com/v1/player/{pid}/game-log/{sid}/2")
            for g in data.get("gameLog", []):
                if g.get("goals", 0) > 0 and g.get("goals", 0) == g.get("shots", 0):
                    perfect_games += 1
                    if g.get("goals", 0) >= 2:
                        zero_miss_2g += 1
        except Exception:
            pass
        time.sleep(0.04)

    out = {
        "careerReg": {
            "gp": career_reg.get("gamesPlayed"),
            "g": career_reg.get("goals"),
            "a": career_reg.get("assists"),
            "pts": career_reg.get("points"),
            "shots": career_reg.get("shots"),
            "sPct": round((career_reg.get("shootingPctg") or 0) * 100, 2),
            "ppg": career_reg.get("powerPlayGoals"),
            "gwg": career_reg.get("gameWinningGoals"),
            "otg": career_reg.get("otGoals"),
        },
        "careerPlayoffs": {
            "gp": po_gp,
            "g": po_goals,
            "shots": po_shots,
            "sPct": round((po_goals / po_shots) * 100, 2) if po_shots else 0.0,
        },
        "bySeason": by_season,
        "byTeam": team_list,
        "homeRoad": by_hr,
        "multiGoalGames": multi_goal_games,
        "multiPointGames": multi_pt_games,
        "perfectShootingGames": perfect_games,
        "perfectMultiGoalGames": zero_miss_2g,
        "multiGoalList": best_shot_games,
    }
    OUT_PATH.write_text(json.dumps(out, indent=2), encoding="utf-8")
    print(json.dumps(out, indent=2))


if __name__ == "__main__":
    main()
