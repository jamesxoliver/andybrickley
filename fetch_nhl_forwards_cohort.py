#!/usr/bin/env python3
"""Fetch all NHL forwards with >=400 career regular-season shots from the official NHL Stats API."""
import concurrent.futures
import json
import urllib.parse
import urllib.request
from pathlib import Path

OUT_PATH = Path(__file__).parent / "nhl_forwards_cohort.json"
HEADERS = {
    "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
    "Accept": "application/json",
}


def fetch_page(start: int, limit: int = 100):
    exp = urllib.parse.quote("gameTypeId=2 and seasonId<=20252026 and seasonId>=19591960")
    fexp = urllib.parse.quote("gamesPlayed>=1")
    sort = urllib.parse.quote('[{"property":"goals","direction":"DESC"},{"property":"playerId","direction":"ASC"}]')
    url = f"https://api.nhle.com/stats/rest/en/skater/summary?isAggregate=true&isGame=false&sort={sort}&start={start}&limit={limit}&factCayenneExp={fexp}&cayenneExp={exp}"
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=25) as r:
        return json.loads(r.read().decode("utf-8"))


def main():
    # Top 3,600 goal scorers since 1959-60 covers 100% of forwards with >=400 SOG
    starts = list(range(0, 3600, 100))
    rows = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex:
        for res in ex.map(fetch_page, starts):
            rows.extend(res.get("data", []))
    print(f"Fetched {len(rows)} total skater rows")

    seen = set()
    clean = []
    for r in rows:
        if r.get("positionCode") == "D":
            continue
        pid = r.get("playerId")
        if pid in seen:
            continue
        seen.add(pid)
        g = r.get("goals", 0) or 0
        sh = r.get("shots", 0) or 0
        if sh < 400:
            continue
        sp = g / sh * 100.0
        clean.append({
            "n": r.get("skaterFullName", ""),
            "g": g,
            "s": sh,
            "p": round(sp, 2),
        })

    clean.sort(key=lambda x: (-x["p"], -x["g"]))
    n_tot = len(clean)
    compact = []
    for idx, x in enumerate(clean, start=1):
        pct = round((n_tot - idx) / n_tot * 100)
        # Compact tuple: [name, goals, shots, round(sPct), rank, percentile]
        compact.append([x["n"], x["g"], x["s"], round(x["p"]), idx, pct])

    OUT_PATH.write_text(json.dumps(compact, separators=(",", ":")))
    brick = [c for c in compact if c[0] == "Andy Brickley"]
    print(f"Saved {n_tot} forwards ({OUT_PATH.stat().st_size // 1024} KB). Brickley: {brick}")


if __name__ == "__main__":
    main()
