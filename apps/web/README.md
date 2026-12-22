# Phase 07 · Daily Plate web dashboard

This first React and TypeScript implementation combines Overview with Kitchen shortcuts and journal editing. Vite builds a static client. The original journal and prototype remain separate. Clone the entire repository so that the shared design directory is present.

## Run locally

From apps/web with Node 24 and npm, run the following commands.

```sh
npm ci
npm run dev
```

Use the local URL printed by Vite. Use HTTPS or localhost for secure-context browser APIs.

## Test and preview

```sh
npm test
npm run build
npm run preview -- --host 127.0.0.1 --port 4189 --strictPort
```

In another terminal in apps/web run `npx playwright install chromium` and `npm run smoke`. To use an existing compatible Chromium, set CHROMIUM_PATH to its executable. The smoke test opens fresh browser contexts at 390 and 1280 pixels. It checks serving conversion, reload, completion, reopening, undo, custom food, day navigation, overflow and failed writes.

## Data contract

- Each browser origin starts empty. Dates follow India time. Use the same port to revisit data. Browser storage is device-local and clearing it removes entries.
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
