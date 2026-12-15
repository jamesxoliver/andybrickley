#!/usr/bin/env python3
"""Mine Brickley's Broadcast Booth Lore (1996-2026): Most-Witnessed Bruins Scorers, Top Visiting Villains, Coach Era Records, and Playoff/Game 7 Drama."""
import json
import urllib.parse
import urllib.request
from pathlib import Path

OUT_PATH = Path(__file__).parent / "bruins_broadcast_lore.json"
HEADERS = {
    "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
    "Accept": "application/json",
}


def fetch_json(url: str):
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=25) as resp:
        return json.loads(resp.read().decode("utf-8"))


def main():
    # 1. Top Bruins Goal Scorers & Point Producers during Brickley's 30 Seasons (1996-97 to 2025-26, Reg Season)
    exp = urllib.parse.quote("franchiseId=6 and gameTypeId=2 and seasonId>=19961997 and seasonId<=20252026")
    sort_g = urllib.parse.quote('[{"property":"goals","direction":"DESC"}]')
    sort_p = urllib.parse.quote('[{"property":"points","direction":"DESC"}]')
    url_g = f"https://api.nhle.com/stats/rest/en/skater/summary?isAggregate=true&isGame=false&start=0&limit=15&cayenneExp={exp}&sort={sort_g}"
    url_p = f"https://api.nhle.com/stats/rest/en/skater/summary?isAggregate=true&isGame=false&start=0&limit=15&cayenneExp={exp}&sort={sort_p}"

    top_bruins_goals = [
        {
            "name": x["skaterFullName"],
            "gp": x["gamesPlayed"],
            "g": x["goals"],
            "a": x["assists"],
            "pts": x["points"],
            "gwg": x.get("gameWinningGoals", 0),
        }
        for x in fetch_json(url_g).get("data", [])
    ]
    top_bruins_pts = [
        {
            "name": x["skaterFullName"],
            "gp": x["gamesPlayed"],
            "g": x["goals"],
            "a": x["assists"],
            "pts": x["points"],
        }
        for x in fetch_json(url_p).get("data", [])
    ]

    # 2. Top Bruins Goalies in the Brickley Booth Era (1996-2026, Reg Season)
    sort_w = urllib.parse.quote('[{"property":"wins","direction":"DESC"}]')
    url_gl = f"https://api.nhle.com/stats/rest/en/goalie/summary?isAggregate=true&isGame=false&start=0&limit=10&cayenneExp={exp}&sort={sort_w}"
    top_bruins_goalies = [
        {
            "name": x["goalieFullName"],
            "gp": x["gamesPlayed"],
            "w": x["wins"],
            "l": x["losses"],
            "so": x["shutouts"],
            "svPct": round(x.get("savePct", 0) * 100),
            "gaa": round(x.get("goalsAgainstAverage", 0), 2),
        }
        for x in fetch_json(url_gl).get("data", [])
    ]

    # 3. Bruins Head Coaches Record (1996-2026) from official Bruins regular-season game logs by exact tenure date
    reg_exp = urllib.parse.quote("franchiseId=6 and gameTypeId=2 and seasonId>=19961997 and seasonId<=20252026")
    reg_sort = urllib.parse.quote('[{"property":"gameDate","direction":"ASC"}]')
    reg_games = []
    for start in range(0, 2600, 100):
        url_reg = f"https://api.nhle.com/stats/rest/en/team/summary?isAggregate=false&isGame=true&start={start}&limit=100&cayenneExp={reg_exp}&sort={reg_sort}"
        chunk = fetch_json(url_reg).get("data", [])
        reg_games.extend(chunk)
        if len(chunk) < 100:
            break

    coach_tenures = [
        ("Steve Kasper", "1996-10-01", "1997-04-30"),
        ("Pat Burns", "1997-10-01", "2000-10-25"),
        ("Mike Keenan", "2000-10-26", "2001-04-30"),
        ("Robbie Ftorek", "2001-10-01", "2003-03-19"),
        ("Mike O'Connell", "2003-03-20", "2003-04-30"),
        ("Mike Sullivan", "2003-10-01", "2006-04-30"),
        ("Dave Lewis", "2006-10-01", "2007-04-30"),
        ("Claude Julien", "2007-10-01", "2017-02-06"),
        ("Bruce Cassidy", "2017-02-07", "2022-05-31"),
        ("Jim Montgomery", "2022-10-01", "2024-11-18"),
        ("Joe Sacco", "2024-11-19", "2025-04-30"),
        ("Marco Sturm", "2025-10-01", "2026-06-30"),
    ]
    coaches = []
    for cname, sdate, edate in coach_tenures:
        cg = [g for g in reg_games if sdate <= g["gameDate"][:10] <= edate]
        if not cg:
            continue
        w = sum(g.get("wins", 0) for g in cg)
        l = sum(g.get("losses", 0) for g in cg)
        t = sum(g.get("ties", 0) or 0 for g in cg)
        otl = sum(g.get("otLosses", 0) or 0 for g in cg)
        gp = len(cg)
        pts = w * 2 + t + otl
        coaches.append({
            "name": cname,
            "years": f"{sdate[:4]}–{edate[:4]}" if sdate[:4] != edate[:4] else sdate[:4],
            "gp": gp,
            "w": w,
            "l": l,
            "t": t,
            "otl": otl,
            "ptsPct": round(pts / (gp * 2), 3) if gp else 0,
        })

    # 4. Playoff Game 7s & Elimination Drama (1996-2026) from Bruins playoff game logs
    po_exp = urllib.parse.quote("franchiseId=6 and gameTypeId=3 and seasonId>=19961997 and seasonId<=20252026")
    po_sort = urllib.parse.quote('[{"property":"gameDate","direction":"ASC"}]')
    po_games = []
    for start in (0, 100, 200):
        url_po = f"https://api.nhle.com/stats/rest/en/team/summary?isAggregate=false&isGame=true&start={start}&limit=100&cayenneExp={po_exp}&sort={po_sort}"
        chunk = fetch_json(url_po).get("data", [])
        po_games.extend(chunk)
        if len(chunk) < 100:
            break

    series_map = {}
    for g in po_games:
        gid = str(g["gameId"])
        gnum = int(gid[-1])
        key = gid[:-1]
        series_map.setdefault(key, []).append((gnum, g))

    game7s = []
    for key, gl in sorted(series_map.items()):
        gl.sort(key=lambda x: x[0])
        for gnum, g in gl:
            if gnum == 7:
                yr = int(str(g["gameId"])[:4])
                game7s.append({
                    "date": g["gameDate"][:10],
                    "season": f"{yr}-{str(yr+1)[2:]}",
                    "opp": g.get("opponentTeamAbbrev", ""),
                    "homeRoad": g.get("homeRoad", ""),
                    "gf": g.get("goalsFor", 0),
                    "ga": g.get("goalsAgainst", 0),
                    "win": g.get("wins", 0) == 1,
                })

    g7_w = sum(1 for x in game7s if x["win"])
    g7_l = len(game7s) - g7_w

    out = {
        "topBruinsGoals": top_bruins_goals[:12],
        "topBruinsPoints": top_bruins_pts[:12],
        "topBruinsGoalies": top_bruins_goalies[:8],
        "coaches": coaches,
        "playoffGame7s": {
            "total": len(game7s),
            "wins": g7_w,
            "losses": g7_l,
            "games": game7s,
        },
        "playoffTotalGames": len(po_games),
    }

    OUT_PATH.write_text(json.dumps(out, indent=2))
    print(json.dumps(out, indent=2))


if __name__ == "__main__":
    main()
