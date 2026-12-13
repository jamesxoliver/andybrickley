#!/usr/bin/env python3
"""Mine Brickley's exact NHL linemate connections, goalies beaten, and day-of-week splits from NHL API."""
import datetime
import json
import time
import urllib.request
from collections import defaultdict
from pathlib import Path

OUT_PATH = Path(__file__).parent / "nhl_deepcuts_exact.json"
HEADERS = {
    "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
    "Accept": "application/json",
}
PID = 8445683


def fetch_json(url: str):
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=15) as resp:
        return json.loads(resp.read().decode("utf-8"))


def main():
    games = []
    for yr in range(1982, 1994):
        sid = f"{yr}{yr+1}"
        try:
            d = fetch_json(f"https://api-web.nhle.com/v1/player/{PID}/game-log/{sid}/2")
            for g in d.get("gameLog", []):
                g["_season"] = f"{yr}–{str(yr+1)[2:]}"
                games.append(g)
        except Exception:
            pass
        time.sleep(0.04)

    games.sort(key=lambda x: x.get("gameDate", ""))

    # Day of week, Month, Opponent
    days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
    by_day = {d: {"day": d, "gp": 0, "g": 0, "a": 0, "pts": 0, "shots": 0} for d in days}
    by_month = defaultdict(lambda: {"gp": 0, "g": 0, "a": 0, "pts": 0, "shots": 0})
    by_opp = defaultdict(lambda: {"gp": 0, "g": 0, "a": 0, "pts": 0, "shots": 0})

    for g in games:
        dt = datetime.date.fromisoformat(g["gameDate"])
        dname = days[dt.weekday()]
        mname = dt.strftime("%b")
        o = g.get("opponentAbbrev", "")
        gg, ga, gp, gs = g.get("goals", 0), g.get("assists", 0), g.get("points", 0), g.get("shots", 0)
        for bucket in (by_day[dname], by_month[mname], by_opp[o]):
            bucket["gp"] += 1
            bucket["g"] += gg
            bucket["a"] += ga
            bucket["pts"] += gp
            bucket["shots"] += gs

    # Linemate connections & Goalies beaten (only need to fetch games where points > 0)
    pt_games = [g for g in games if g.get("points", 0) > 0]
    linemates = defaultdict(lambda: {"name": "", "shared": 0, "brickAssisted": 0, "assistedBrick": 0, "bothAssisted": 0})
    goalies = defaultdict(lambda: {"name": "", "goals": 0, "games": 0})
    ambiguous_goals = 0
    verified_goals = 0

    for g in pt_games:
        gid = g["gameId"]
        try:
            land = fetch_json(f"https://api-web.nhle.com/v1/gamecenter/{gid}/landing")
        except Exception:
            continue

        # Process scoring summary for linemate connections
        scoring = (land.get("summary") or {}).get("scoring", [])
        brick_scored_this_game = 0
        for p in scoring:
            for goal in p.get("goals", []):
                scorer_id = goal.get("playerId")
                scorer_name = (goal.get("name") or {}).get("default", "")
                assists = goal.get("assists") or []
                assist_ids = [a.get("playerId") for a in assists]

                if scorer_id == PID:
                    brick_scored_this_game += 1
                    for a in assists:
                        aid = a.get("playerId")
                        aname = (a.get("name") or {}).get("default", "")
                        if aid and aid != PID:
                            linemates[aid]["name"] = aname
                            linemates[aid]["shared"] += 1
                            linemates[aid]["assistedBrick"] += 1
                elif PID in assist_ids:
                    if scorer_id:
                        linemates[scorer_id]["name"] = scorer_name
                        linemates[scorer_id]["shared"] += 1
                        linemates[scorer_id]["brickAssisted"] += 1
                    for a in assists:
                        aid = a.get("playerId")
                        aname = (a.get("name") or {}).get("default", "")
                        if aid and aid != PID:
                            linemates[aid]["name"] = aname
                            linemates[aid]["shared"] += 1
                            linemates[aid]["bothAssisted"] += 1

        # If Brickley scored in this game, fetch boxscore to identify opposing goalie(s)
        if brick_scored_this_game > 0:
            try:
                box = fetch_json(f"https://api-web.nhle.com/v1/gamecenter/{gid}/boxscore")
                opp_side = "awayTeam" if g.get("homeRoadFlag") == "H" else "homeTeam"
                opp_gs = ((box.get("playerByGameStats") or {}).get(opp_side) or {}).get("goalies") or []
                played = [x for x in opp_gs if x.get("toi") and x.get("toi") != "00:00"]
                if len(played) == 1:
                    gl_obj = played[0]
                    gl_id = gl_obj.get("playerId")
                    gl_name = (gl_obj.get("name") or {}).get("default", "")
                    goalies[gl_id]["name"] = gl_name
                    goalies[gl_id]["goals"] += brick_scored_this_game
                    goalies[gl_id]["games"] += 1
                    verified_goals += brick_scored_this_game
                else:
                    ambiguous_goals += brick_scored_this_game
            except Exception:
                ambiguous_goals += brick_scored_this_game
        time.sleep(0.03)

    def fin(b):
        b["ppg"] = round(b["pts"] / b["gp"], 3) if b["gp"] else 0.0
        b["sPct"] = round((b["g"] / b["shots"]) * 100, 1) if b["shots"] else 0.0
        return b

    out = {
        "byDay": [fin(by_day[d]) for d in days],
        "byMonth": [fin({"month": m, **by_month[m]}) for m in ["Oct", "Nov", "Dec", "Jan", "Feb", "Mar", "Apr"] if m in by_month],
        "topOpponents": [
            fin({"opp": k, **v})
            for k, v in sorted(by_opp.items(), key=lambda kv: (-kv[1]["pts"], -kv[1]["g"]))[:10]
        ],
        "topLinemates": sorted(linemates.values(), key=lambda x: (-x["shared"], -x["brickAssisted"]))[:15],
        "topGoalies": sorted(goalies.values(), key=lambda x: (-x["goals"], -x["games"]))[:15],
        "goalieAudit": {"verifiedGoals": verified_goals, "multiGoalieGamesGoals": ambiguous_goals, "totalGoals": verified_goals + ambiguous_goals},
    }
    OUT_PATH.write_text(json.dumps(out, indent=2), encoding="utf-8")
    print(json.dumps(out, indent=2))


if __name__ == "__main__":
    main()
