# Daily Plate web dashboard · Phases 07–13

This first React and TypeScript implementation combines Overview with Kitchen shortcuts and journal editing. Vite builds a static client. The original journal and prototype remain separate. Clone the entire repository so that the shared design directory is present.

## Run locally

From apps/web with Node 24 and npm, run the following commands.

```sh
npm ci
npm start
```

Open http://127.0.0.1:4190 for the full local app. Use npm run dev for guest-only development. Use HTTPS or localhost for secure-context browser APIs.

## Test and preview

```sh
npm test
npm run build
npm run preview -- --host 127.0.0.1 --port 4189 --strictPort
```

In another terminal in apps/web run `npx playwright install chromium` and `npm run smoke`. To use an existing compatible Chromium, set CHROMIUM_PATH to its executable. The smoke test opens fresh browser contexts at 390 and 1280 pixels. It checks serving conversion, reload, completion, reopening, undo, custom food, day navigation, overflow and failed writes.

## Data contract

- Each browser origin starts empty. Dates default to India time. Changing the device preference selects today in the chosen zone and keeps saved dates unchanged. Use the same port to revisit data. Browser storage is device-local and clearing it removes entries.
- The browser stores one versioned journal under dailyplate.web.v1. Each item records its own serving weight, source note and values per serving, with missing nutrients represented by null. Entries remain independent of future catalogue edits.
- Save writes first, then updates the visible journal. A storage error keeps the form open. If another tab changed the journal, reload before editing. This check cannot resolve simultaneous writes.
- The day total sums unrounded values. A partial macro shows its known subtotal and how many entries lack data. Weekly averages include only complete, non-empty days. Any meal mutation reopens its day.
- The ten quick foods use illustrative Phase 06 data. Check them against a label or measured recipe. Custom food creation accepts calories and optional protein, carbohydrate, fat and fibre per serving.
- JSON export contains a journal object with entries and completion flags plus a recipes array. Store exports privately. Import, account sync, legacy migration, goals and offline app loading remain future work. The prototype has no production nutrition source.

## Design and release checks

Shared tokens and bundled fonts come from the design directory. Keep both OFL notices with the build. Before replacing the original tracker, test migration on copies, compare totals and rehearse recovery. Validate the key journeys on real phones and with assistive technology.

## Phase 08 · My kitchen

Open **My kitchen → ＋ Recipe**. Enter each edible ingredient in grams, pick its preparation state and enter nutrition per 100 g in that state. Include oil as an ingredient. Enter the measured cooked weight and the weight of one katori without the vessel. The recipe preview assumes an even mixture. If that assumption is poor, record the solids and gravy separately.

For each nutrient the app sums grams × nutrient per 100 g ÷ 100. It multiplies that total by katori grams ÷ cooked grams. For the illustrative dal, 654.4 kcal × 150 ÷ 600 gives 163.6 kcal per katori. A 1.5 katori entry counts 245.4 kcal before display rounding. Unknown ingredient nutrients stay unknown.

Recipe definitions live in dailyplate.recipes.v1. Saving a recipe alone never logs a meal. Save and review opens a separate confirmation for the journal, so cancelling that step keeps the recipe. Edits increment the recipe version. Older journal entries retain an independent snapshot with ingredients and nutrition. Removing a recipe removes its shortcut and leaves logged meals intact. Undo applies to journal changes only.

## Phase 09 · Food search

The offline catalogue includes 3,706 records from [USDA Agricultural Research Service, FoodData Central](https://fdc.nal.usda.gov/), SR Legacy April 2018, CC0. Run `python3 scripts/usda.py PATH_TO_ZIP` with the [pinned archive](https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip). The generator checks its digest, selects relevant categories, excludes duplicate descriptions and validates energy and non-negative amounts. Rows carry FDC ID, original description and nutrient IDs in script order. The Amul paneer entry uses only the manufacturer's stated figures linked in the editor. Other original examples remain sample estimates. Automated data checks on 22 December 2026 do not constitute dietitian review. Confirm the actual package, preparation and edible weight.

Quick log parses comma or newline separated rows locally. Review the proposed match, unit and amount before saving together. For a packaged liquid, enter the label's volume and its corresponding nutrients. The internal legacy field grams holds the basis quantity in ml only when volume is true. No automatic mass to volume substitution occurs.

## Phases 10 and 11 · Personal tracking

Optional energy, protein, carbohydrate, fat and fibre goals take effect on the selected date. A subsequent goal supersedes the earlier one from its own date onward. Clear a field to stop tracking that target. A partial nutrient shows its known amount without a progress bar. No personal target or weight is prefilled.

Weigh-ins are stored separately from meal completion in dailyplate.tracking.v1. The graph uses calendar spacing over 7, 30 or 90 days ending on the selected date. Change means last minus first, with no interpolation for the average. JSON export includes both tracking series.

## Phase 12 · Local accounts and backups

Use **Node 24**. From apps/web run `npm ci` then `npm start`. Open **http://127.0.0.1:4190**. This runs the built app with the local account API. The Vite development and preview servers support guest mode only. Browser storage is per origin. If moving from another port, export there first, then import on the new origin.

- Use Guest → Account & data to register or sign in with a local username and a unique password of 12–128 characters. No email or password recovery service is connected.
- The loopback server uses SQLite at ~/.daily-plate/journal.sqlite, outside the source and static roots. It is a separate development adapter, independent of the Phase 04 Supabase design. Passwords use salted scrypt. Session tokens are stored hashed on the server. Sessions expire after 24 hours. Cookies are HTTP-only, same-site and local HTTP only. Do not expose this development server to a network.
- Account changes queue in a single per-account browser snapshot with an operation ID. An acknowledged revision is the merge base. Sync retries after reconnect or via Sync now. Independent entries merge by ID. Edit/delete conflicts require a decision. Signing out removes the current device's account cache. Guest data stays separate. Explicitly preview an import to copy it.
- After the first successful build load, a service worker caches the application assets, never account responses. Use the same tab when offline. Account data stays on the device in browser storage, accessible to anyone with device access. Use a private browser profile and sign out on shared computers. Closing the tab alone does not erase data. Account deletion requires the password, removes live server records and sessions, and cannot erase separate exports or other devices' offline copies.
- JSON version 1 carries the three stores. Import checks IDs, dates, numeric values, bounds, snapshots and duplicates before one local write. Existing records win conflicts. CSV is for spreadsheet review only. The original journal reader prioritises dailyPlateJournal2, then dailyPlateDec21v1. It cannot infer mass for unnamed count units or liquid recipe ingredients. Original local keys are preserved. The importer does not recover unused custom label definitions from the legacy extra list.
- Run `npm test` after a build and `node account-smoke.mjs` with Playwright Chromium installed. Both account tests use disposable in-memory databases. The latter also simulates a disconnected reload, pending write and reconnection.

Before an external account rollout, complete a separate review of the hosting environment, HTTPS cookies, recovery, storage limits, multi-device revocation, retention, backup deletion and the intended PostgreSQL migrations. There is no hosted account service.

## Phase 13 · Nutrition insights

Choose calories, protein, carbs, fat, fibre, sodium, calcium, iron, potassium, vitamin C or total sugars. The daily breakdown shows contributors and identifies unknown foods. The 7, 14 and 30 day windows end on the selected date. Each nutrient average includes only completed days with all its values recorded. Empty and open days never count as zero. Target differences use the target effective on each eligible day. Compare the displayed sample sizes before interpreting a change.

Source data reflects the record or label selected at the time of logging. Editing a recipe preserves the old record. A missing ingredient nutrient leaves the corresponding recipe nutrient unknown. Additional micronutrient fields are optional. These reports describe logged intake and do not recommend a diet.
