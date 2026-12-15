#!/usr/bin/env python3
"""Mine Brickley's unmined NHL super-cuts (#1-#6) from the official NHL Stats API."""
import concurrent.futures
import datetime
import json
import urllib.request
from collections import defaultdict
from pathlib import Path

OUT_PATH = Path(__file__).parent / "nhl_supercuts_exact.json"
HEADERS = {
    "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
    "Accept": "application/json",
}
PID = 8445683


def fetch_json(url: str):
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=20) as resp:
        return json.loads(resp.read().decode("utf-8"))


def fetch_landing(gid: int):
    try:
        return gid, fetch_json(f"https://api-web.nhle.com/v1/gamecenter/{gid}/landing")
    except Exception:
        return gid, None


def main():
    games = []
    for yr in range(1982, 1994):
        sid = f"{yr}{yr+1}"
        try:
            d = fetch_json(f"https://api-web.nhle.com/v1/player/{PID}/game-log/{sid}/2")
            for g in d.get("gameLog", []):
                g["_season"] = f"{yr}-{str(yr+1)[2:]}"
                games.append(g)
        except Exception:
            pass

    games.sort(key=lambda x: x.get("gameDate", ""))
    print(f"Fetched {len(games)} regular-season NHL game logs.")

    # Fetch all 385 game landings concurrently
    landings = {}
    with concurrent.futures.ThreadPoolExecutor(max_workers=10) as ex:
        futs = [ex.submit(fetch_landing, g["gameId"]) for g in games]
        for f in concurrent.futures.as_completed(futs):
            gid, data = f.result()
            if data:
                landings[gid] = data

    print(f"Fetched {len(landings)} / {len(games)} gamecenter landings.")

    # 1. Team Record when Brickley Scored / Recorded Point / Pointless
    rec_scored = {"w": 0, "l": 0, "t": 0, "gp": 0}
    rec_point = {"w": 0, "l": 0, "t": 0, "gp": 0}
    rec_zero = {"w": 0, "l": 0, "t": 0, "gp": 0}
    rec_multipt = {"w": 0, "l": 0, "t": 0, "gp": 0}
    rec_all = {"w": 0, "l": 0, "t": 0, "gp": 0}

    # 2. Clutch & Score-State Scoring
    periods = defaultdict(lambda: {"goals": 0, "assists": 0, "pts": 0})
    strengths = defaultdict(int)
    clutch = {
        "totalGoals": 0,
        "gameOpening": 0,
        "gameTying": 0,
        "goAhead": 0,
        "gwg": 0,
        "emptyNet": 0,
        "overtimeGoals": 0,
        "unassisted": 0,
    }

    # 3. Primary vs. Secondary Assists
    assist_split = {"primary": 0, "secondary": 0, "total": 0}

    # 4. Historic Barns / Arenas
    venues = defaultdict(lambda: {"venue": "", "gp": 0, "g": 0, "a": 0, "pts": 0, "shots": 0, "w": 0, "l": 0, "t": 0})

    # 5. Legends Connection
    legend_names = {
        "Mario Lemieux", "Ray Bourque", "Cam Neely", "Adam Oates", "Rick Middleton",
        "Craig Janney", "Bobby Clarke", "Darryl Sittler", "Bill Barber", "Paul Coffey",
        "Pat Verbeek", "Kirk Muller", "Joe Juneau", "Brian Propp", "Kevin Dineen",
    }
    legends = defaultdict(lambda: {"name": "", "brickAssistedLegend": 0, "legendAssistedBrick": 0, "bothAssisted": 0, "total": 0})

    # 6. First Game Back From Injury (14+ calendar days gap within same season)
    comeback_games = []
    prev_by_season = {}

    for g in games:
        gid = g["gameId"]
        land = landings.get(gid)
        if not land:
            continue

        is_home = g.get("homeRoadFlag") == "H"
        ht = land.get("homeTeam") or {}
        at = land.get("awayTeam") or {}
        hs, aws = ht.get("score", 0), at.get("score", 0)
        my_s, opp_s = (hs, aws) if is_home else (aws, hs)
        outcome = "w" if my_s > opp_s else ("l" if my_s < opp_s else "t")

        gg = g.get("goals", 0)
        ga = g.get("assists", 0)
        gp_pts = g.get("points", 0)
        shots = g.get("shots", 0)
        clutch["gwg"] += g.get("gameWinningGoals", 0)

        for bucket in [rec_all]:
            bucket[outcome] += 1
            bucket["gp"] += 1
        if gg > 0:
            rec_scored[outcome] += 1
            rec_scored["gp"] += 1
        if gp_pts > 0:
            rec_point[outcome] += 1
            rec_point["gp"] += 1
        else:
            rec_zero[outcome] += 1
            rec_zero["gp"] += 1
        if gp_pts >= 2:
            rec_multipt[outcome] += 1
            rec_multipt["gp"] += 1

        # Venue
        vname = (land.get("venue") or {}).get("default", "Unknown")
        vb = venues[vname]
        vb["venue"] = vname
        vb["gp"] += 1
        vb["g"] += gg
        vb["a"] += ga
        vb["pts"] += gp_pts
        vb["shots"] += shots
        vb[outcome] += 1

        # Injury comeback check (gap >= 14 days within same NHL season)
        seas = g["_season"]
        dt = datetime.date.fromisoformat(g["gameDate"])
        if seas in prev_by_season:
            gap = (dt - prev_by_season[seas]).days
            if gap >= 14:
                comeback_games.append({
                    "date": g["gameDate"],
                    "season": seas,
                    "team": g.get("teamAbbrev", ""),
                    "opp": g.get("opponentAbbrev", ""),
                    "gapDays": gap,
                    "g": gg,
                    "a": ga,
                    "pts": gp_pts,
                    "shots": shots,
                })
        prev_by_season[seas] = dt

        # Scoring events
        scoring = (land.get("summary") or {}).get("scoring", [])
        for p in scoring:
            pnum = (p.get("periodDescriptor") or {}).get("number", 0)
            ptype = (p.get("periodDescriptor") or {}).get("periodType", "REG")
            plabel = "OT" if ptype == "OT" or pnum >= 4 else f"P{pnum}"

            for goal in p.get("goals", []):
                scorer_id = goal.get("playerId")
                scorer_name = (goal.get("name") or {}).get("default", "")
                # Also get full name if available
                first = (goal.get("firstName") or {}).get("default", "")
                last = (goal.get("lastName") or {}).get("default", "")
                full_scorer = f"{first} {last}".strip() or scorer_name

                assists = goal.get("assists") or []
                assist_entries = []
                for idx, a in enumerate(assists):
                    aid = a.get("playerId")
                    af = (a.get("firstName") or {}).get("default", "")
                    al = (a.get("lastName") or {}).get("default", "")
                    afull = f"{af} {al}".strip() or (a.get("name") or {}).get("default", "")
                    assist_entries.append((idx, aid, afull))

                if scorer_id == PID:
                    clutch["totalGoals"] += 1
                    periods[plabel]["goals"] += 1
                    periods[plabel]["pts"] += 1
                    if plabel == "OT":
                        clutch["overtimeGoals"] += 1
                    strengths[goal.get("strength", "ev")] += 1
                    if goal.get("goalModifier") == "empty-net":
                        clutch["emptyNet"] += 1
                    if len(assists) == 0:
                        clutch["unassisted"] += 1

                    # Score state after this goal
                    gh = goal.get("homeScore", 0)
                    ga_s = goal.get("awayScore", 0)
                    team_is_home = goal.get("isHome", is_home)
                    m_after = gh if team_is_home else ga_s
                    o_after = ga_s if team_is_home else gh
                    if m_after + o_after == 1:
                        clutch["gameOpening"] += 1
                    if m_after == o_after:
                        clutch["gameTying"] += 1
                    if m_after - o_after == 1:
                        clutch["goAhead"] += 1

                    # Legends who assisted Brickley
                    for _, aid, afull in assist_entries:
                        if afull in legend_names:
                            legends[afull]["name"] = afull
                            legends[afull]["legendAssistedBrick"] += 1
                            legends[afull]["total"] += 1

                else:
                    for idx, aid, afull in assist_entries:
                        if aid == PID:
                            periods[plabel]["assists"] += 1
                            periods[plabel]["pts"] += 1
                            assist_split["total"] += 1
                            if idx == 0:
                                assist_split["primary"] += 1
                            else:
                                assist_split["secondary"] += 1

                            if full_scorer in legend_names:
                                legends[full_scorer]["name"] = full_scorer
                                legends[full_scorer]["brickAssistedLegend"] += 1
                                legends[full_scorer]["total"] += 1
                            for _, oaid, oafull in assist_entries:
                                if oaid != PID and oafull in legend_names:
                                    legends[oafull]["name"] = oafull
                                    legends[oafull]["bothAssisted"] += 1
                                    legends[oafull]["total"] += 1

    def finalize_rec(r):
        pts_pct = round((r["w"] * 2 + r["t"]) / (r["gp"] * 2), 3) if r["gp"] else 0
        return {**r, "ptsPct": pts_pct}

    venue_list = []
    for v in venues.values():
        if v["gp"] >= 4:
            venue_list.append({
                **v,
                "ppg": round(v["pts"] / v["gp"], 3),
                "sPct": round(v["g"] / v["shots"] * 100, 1) if v["shots"] else 0,
            })
    venue_list.sort(key=lambda x: (-x["pts"], -x["ppg"]))

    cb_gp = len(comeback_games)
    cb_pts = sum(x["pts"] for x in comeback_games)
    cb_g = sum(x["g"] for x in comeback_games)
    cb_a = sum(x["a"] for x in comeback_games)
    cb_shots = sum(x["shots"] for x in comeback_games)

    out = {
        "teamRecords": {
            "allGames": finalize_rec(rec_all),
            "whenScoredGoal": finalize_rec(rec_scored),
            "whenRecordedPoint": finalize_rec(rec_point),
            "whenMultiPoint": finalize_rec(rec_multipt),
            "whenPointless": finalize_rec(rec_zero),
        },
        "clutchScoring": clutch,
        "periods": dict(periods),
        "strengths": dict(strengths),
        "assistSplit": {
            **assist_split,
            "primaryPct": round(assist_split["primary"] / assist_split["total"] * 100, 1) if assist_split["total"] else 0,
        },
        "topVenuesByPts": venue_list[:15],
        "topVisitingVenuesByPpg": sorted(
            [v for v in venue_list if v["gp"] >= 5 and "Boston" not in v["venue"] and "Civic" not in v["venue"] and "Meadowlands" not in v["venue"] and "Brendan Byrne" not in v["venue"] and "Winnipeg" not in v["venue"]],
            key=lambda x: (-x["ppg"], -x["pts"])
        )[:10],
        "legends": sorted(legends.values(), key=lambda x: -x["total"]),
        "injuryComebacks": {
            "gp": cb_gp,
            "g": cb_g,
            "a": cb_a,
            "pts": cb_pts,
            "shots": cb_shots,
            "ppg": round(cb_pts / cb_gp, 3) if cb_gp else 0,
            "sPct": round(cb_g / cb_shots * 100, 1) if cb_shots else 0,
            "games": comeback_games,
        },
    }

    OUT_PATH.write_text(json.dumps(out, indent=2))
    print(json.dumps({k: v for k, v in out.items() if k != "injuryComebacks"}, indent=2))
    print("\nINJURY COMEBACKS SUMMARY:", {k: v for k, v in out["injuryComebacks"].items() if k != "games"})


if __name__ == "__main__":
    main()
