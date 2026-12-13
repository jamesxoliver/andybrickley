#!/usr/bin/env python3
"""Pull exact 1996-2026 Boston Bruins splits from the official NHL Stats API."""
import datetime
import json
import time
import urllib.request
from collections import defaultdict
from pathlib import Path

OUT_PATH = Path(__file__).parent / "bruins_broadcast_splits.json"
HEADERS = {
    "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
    "Accept": "application/json",
}


def fetch_json(url: str):
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=15) as resp:
        return json.loads(resp.read().decode("utf-8"))


def new_bucket():
    return {"gp": 0, "w": 0, "l": 0, "t": 0, "otl": 0, "pts": 0, "gf": 0, "ga": 0}


def record_game(b, res, gf, ga):
    b["gp"] += 1
    b["gf"] += gf
    b["ga"] += ga
    if res == "W":
        b["w"] += 1
        b["pts"] += 2
    elif res == "L":
        b["l"] += 1
    elif res == "T":
        b["t"] += 1
        b["pts"] += 1
    elif res == "OTL":
        b["otl"] += 1
        b["pts"] += 1


def finalize(b):
    b["ptsPct"] = round(b["pts"] / (b["gp"] * 2), 3) if b["gp"] else 0.0
    b["diff"] = b["gf"] - b["ga"]
    return b


def main():
    home = new_bucket()
    road = new_bucket()
    by_opp = defaultdict(new_bucket)
    by_dow = defaultdict(new_bucket)
    by_month = defaultdict(new_bucket)
    drama = {
        "totalRegGames": 0,
        "totalPoGames": 0,
        "totalGoalsWitnessed": 0,
        "bruinsGoals": 0,
        "oppGoals": 0,
        "oneGoalW": 0,
        "oneGoalL": 0,
        "otGames": 0,
        "soGames": 0,
        "bruinsShutouts": 0,
        "oppShutouts": 0,
    }
    days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
    months = {10: "Oct", 11: "Nov", 12: "Dec", 1: "Jan", 2: "Feb", 3: "Mar", 4: "Apr"}

    for yr in range(1996, 2026):
        if yr == 2004:
            continue
        sid = f"{yr}{yr+1}"
        data = fetch_json(f"https://api-web.nhle.com/v1/club-schedule-season/BOS/{sid}")
        for g in data.get("games", []):
            if g.get("gameState") not in ("OFF", "FINAL"):
                continue
            gtype = g.get("gameType")
            if gtype not in (2, 3):
                continue
            ht = g.get("homeTeam") or {}
            at = g.get("awayTeam") or {}
            is_home = ht.get("abbrev") == "BOS"
            opp = at.get("abbrev") if is_home else ht.get("abbrev")
            # Normalize franchise abbrevs
            opp_map = {"PHX": "ARI", "ATL": "WPG", "HFD": "CAR"}
            opp = opp_map.get(opp, opp)

            gf = ht.get("score", 0) if is_home else at.get("score", 0)
            ga = at.get("score", 0) if is_home else ht.get("score", 0)
            period_type = (g.get("gameOutcome") or {}).get("lastPeriodType", "REG")

            drama["totalGoalsWitnessed"] += gf + ga
            drama["bruinsGoals"] += gf
            drama["oppGoals"] += ga

            if gtype == 3:
                drama["totalPoGames"] += 1
                continue

            drama["totalRegGames"] += 1
            if gf > ga:
                res = "W"
            elif gf == ga:
                res = "T"
            elif period_type in ("OT", "SO"):
                res = "OTL"
            else:
                res = "L"

            if abs(gf - ga) == 1:
                if gf > ga:
                    drama["oneGoalW"] += 1
                else:
                    drama["oneGoalL"] += 1
            if period_type == "OT":
                drama["otGames"] += 1
            elif period_type == "SO":
                drama["soGames"] += 1
            if ga == 0 and gf > 0:
                drama["bruinsShutouts"] += 1
            if gf == 0 and ga > 0:
                drama["oppShutouts"] += 1

            record_game(home if is_home else road, res, gf, ga)
            record_game(by_opp[opp], res, gf, ga)

            gd = g.get("gameDate", "")
            if gd:
                dt = datetime.date.fromisoformat(gd)
                record_game(by_dow[days[dt.weekday()]], res, gf, ga)
                if dt.month in months:
                    record_game(by_month[months[dt.month]], res, gf, ga)
        time.sleep(0.06)

    out = {
        "home": finalize(home),
        "road": finalize(road),
        "drama": drama,
        "byDay": [{"day": d, **finalize(by_dow[d])} for d in days],
        "byMonth": [{"month": m, **finalize(by_month[m])} for m in ["Oct", "Nov", "Dec", "Jan", "Feb", "Mar", "Apr"]],
        "topRivals": [
            {"opp": k, **finalize(v)}
            for k, v in sorted(by_opp.items(), key=lambda kv: kv[1]["gp"], reverse=True)[:12]
        ],
    }
    OUT_PATH.write_text(json.dumps(out, indent=2), encoding="utf-8")
    print(json.dumps(out, indent=2))


if __name__ == "__main__":
    main()
