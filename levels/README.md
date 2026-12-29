# Levels

Campaign chamber definitions are stored in [`../js/levels.js`](../js/levels.js) so they load cleanly both over HTTP and directly from `file://` without browser CORS restrictions.

[`manifest.json`](manifest.json) provides a clean JSON summary of all 18 verified chambers grouped across three ocean depth zones:
- **Zone I — Sunlit Shallows** (Chambers I–VI)
- **Zone II — Prismatic Lagoon** (Chambers VII–XII)
- **Zone III — Twilight Abyss** (Chambers XIII–XVIII)

Run `python tests/run_tests.py` to verify every chamber's bounds, starting state, and exact solution.
