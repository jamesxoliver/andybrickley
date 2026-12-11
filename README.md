# Andy Brickley — Lifetime Hockey & Broadcasting Statistical Archive

Complete career statistical archive and normalized SQLite 3 database for Andy Brickley (1974–2026), covering Melrose High School, the University of New Hampshire (NCAA), Team USA, AHL, NHL, IHL, and 30 seasons in the Boston Bruins broadcast booth.

## Files
- `index.html`, `styles.css`, `app.js` — Static Hockey-Reference-style web archive & 8 SVG visualizations
- `build_db.py` — Reproducible Python ETL script with statistical integrity assertions
- `andybrickley.db` — Normalized SQLite 3 database (8 tables, 4 analytical views)
- `schema.sql` — Full SQL DDL and analytical views
- `database.json` & `data.js` — Structured JSON exports

## Rebuild Database
```bash
python3 build_db.py
```
