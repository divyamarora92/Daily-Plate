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
- JSON export contains journal entries and completion flags. Store exports privately. Import, account sync, legacy migration, measured recipe creation, goals and offline app loading remain future work. The prototype has no production nutrition source.

## Design and release checks

Shared tokens and bundled fonts come from the design directory. Keep both OFL notices with the build. Before replacing the original tracker, test migration on copies, compare totals and rehearse recovery. Validate the key journeys on real phones and with assistive technology.
