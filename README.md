# Daily Plate

Meal and portion tracking for everyday food, including Indian household measures. The pre-React baseline is preserved in commit 87bf2ea.

## Run the full app

Use Node 24 from the repository root.

```sh
cd apps/web
npm ci
npm start
```

Open [Daily Plate](http://127.0.0.1:4190). Start as a guest, or open **Guest → Account & data** for local accounts. Data stays in the browser until you choose an account. Account sync uses SQLite on this computer. The server binds to loopback only. The hosted database and deployment are deferred.

## Implemented phases

| Phase | Features |
| --- | --- |
| 07 | React and TypeScript dashboard with editable meals |
| 08 | Measured recipes and versioned snapshots |
| 09 | Search across USDA foods, aliases, recipes and personal labels. Quick meal review and unit conversions |
| 10 | Date-effective, optional calorie and macronutrient targets |
| 11 | Weight history with 7, 30 and 90 day windows |
| 12 | Local accounts, offline use, conflict handling, export and import |
| 13 | Nutrient coverage, food contributions, completed-day averages and period comparisons |

See the [implementation guide](apps/web/README.md) for source provenance, tests, limitations and data recovery. Use `npm run dev` for frontend work in guest mode.

## Run the original journal and design prototypes

Run `python3 -m http.server 8000 --bind 127.0.0.1` from this directory. Open the [journal](http://127.0.0.1:8000/apps/journal/dist/), [product strategy](http://127.0.0.1:8000/apps/journal/dist/strategy.html) or [dashboard concepts](http://127.0.0.1:8000/prototype/). The journal uses browser storage. The prototype uses illustrative data that resets on refresh.

## Project map

- [01 • Requirements](docs/Daily-Plate-01-PRD.pdf) and [editable version](docs/Daily-Plate-01-PRD.docx)
- [02 • Screen inventory](docs/Daily-Plate-02-Screen-Inventory.html)
- [03 • User journeys](docs/Daily-Plate-03-User-Journeys.html)
- [04 • Database](database/README.md) with SQL, demo seed and isolated tests
- [05 • Design system](design/Design-System.html) with [tokens, typography and licensing](design/README.md)
- [06 • Dashboard review](docs/Daily-Plate-06-Dashboard-Review.html) and [prototype source](prototype/src)

Open interactive HTML locally. The hosted review link in the worksheet requires owner access.

## Reproduce checks

Run `cd database && npm ci && node test.mjs` from the project root. The test uses an isolated PGlite instance. See the database README for limitations.

From the project root run `cd prototype && python3 build.py` to embed the design assets, styles and JavaScript in index.html. Compare the result with Git before committing.
