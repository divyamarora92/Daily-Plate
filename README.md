# Daily Plate

Meal and portion tracking for everyday food, including Indian household measures. This baseline captures the project through Phase 06, before the React implementation.

## Run locally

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

## Proposed next milestone

Combine the Overview dashboard with Kitchen shortcuts and Journal portion editing. Validate the combined layout on mobile, keyboard navigation, missing nutrient data, failed saves and duplicate submissions. Keep the original journal available until migration is tested.
