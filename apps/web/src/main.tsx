import { Weight } from "./Weight";
import { Targets, useTracking } from "./Tracking";
import { Kitchen, useKitchen } from "./Kitchen";
import { calculate } from "./recipes.ts";
import { useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  foods,
  empty,
  format,
  number,
  shift,
  today,
  week,
  total,
  nutrients,
  read,
  change,
  slots,
  type Food,
  type Entry,
  type Book,
} from "./journal.ts";
import { Editor, Dish } from "./Editor";
import "../../../design/fonts.css";
import "../../../design/tokens.css";
import "./styles.css";

const key = "dailyplate.web.v1";
function load() {
  try {
    const raw = localStorage.getItem(key);
    return { raw, book: read(raw) };
  } catch {
    return null;
  }
}
function Summary({ entries }: { entries: Entry[] }) {
  const energy = total(entries).value;
  return (
    <section className="hero">
      <div className="energy">
        <small>ENERGY LOGGED</small>
        <strong>
          {number(energy, 0)} <em>kcal</em>
        </strong>
        <span>
          {entries.length
            ? entries.length +
              " item" +
              (entries.length === 1 ? "" : "s") +
              " logged"
            : "Start with your first meal"}
        </span>
      </div>
      <div className="macros">
        {nutrients.slice(1).map((n, i) => {
          const { value, missing } = total(entries, i + 1);
          return (
            <div key={n}>
              <small>{n}</small>
              <b>{entries.length === missing ? "—" : number(value) + " g"}</b>
              {missing > 0 && <small>{missing} unknown</small>}
            </div>
          );
        })}
      </div>
    </section>
  );
}
function Weekly({
  book,
  date,
  go,
}: {
  book: Book;
  date: string;
  go: (d: string) => void;
}) {
  const { dates, count, average } = week(book, date);
  const amounts = dates.map((d) => total(book[d]?.entries ?? []).value);
  return (
    <section className="card">
      <h2>Last 7 days</h2>
      <small>
        {format(dates[0])} – {format(date)}
      </small>
      <div className="week">
        {dates.map((d, i) => (
          <button
            key={d}
            aria-label={
              format(d) +
              " " +
              (book[d]?.entries.length
                ? number(amounts[i], 0) + " kcal"
                : "empty")
            }
            title={format(d) + " · " + number(amounts[i], 0) + " kcal"}
            onClick={() => go(d)}
            aria-current={d === date ? "date" : undefined}
          >
            <span>
              <i
                className={book[d]?.complete ? "full" : ""}
                style={{
                  height: (100 * amounts[i]) / Math.max(1, ...amounts) + "%",
                }}
              />
            </span>
            {format(d, { weekday: "narrow" })}
          </button>
        ))}
      </div>
      <b>
        {average === null
          ? "No completed days"
          : number(average, 0) + " kcal / day"}
      </b>
      <small>
        Average across {count} complete days. Stripes show open days.
      </small>
    </section>
  );
}
function App() {
  const [init] = useState(load);
  const kitchen = useKitchen();
  const profile = useTracking();
  const savedFoods = kitchen.recipes.map((r) => calculate(r)!.food);
  const raw = useRef(init?.raw);
  const [book, set] = useState<Book>(init?.book ?? {});
  const [date, select] = useState(today);
  const [edit, open] = useState<{
    entry?: Entry;
    initial?: Food;
    meal: string;
  }>();
  const [undo, remember] = useState<Book>();
  const [error, warn] = useState("");
  const [dark, theme] = useState(() => {
    try {
      return localStorage.getItem("plate.theme") === "dark";
    } catch {
      return false;
    }
  });
  if (!init)
    return (
      <main role="alert">
        Unable to read the journal. Check browser storage access and reload.
        Existing data has been left untouched.
      </main>
    );
  const day = book[date] ?? empty;
  function commit(next: Book, reverting = false) {
    try {
      if (localStorage.getItem(key) !== raw.current) {
        warn("Journal changed in another tab. Reload before editing.");
        return;
      }
      const data = JSON.stringify(next);
      localStorage.setItem(key, data);
      raw.current = data;
    } catch {
      warn("Could not save. Check device storage and retry.");
      return;
    }
    remember(reverting ? undefined : book);
    set(next);
    warn("");
    open(undefined);
  }
  function go(d: string) {
    if (d >= "1900-01-07" && d <= today() && d.length === 10) {
      select(d);
      remember(undefined);
    }
  }
  function log(meal = "Lunch", initial?: Food) {
    open({ meal, initial });
  }
  const recent = [
    ...new Map(
      Object.keys(book)
        .sort()
        .reverse()
        .flatMap((d) => book[d].entries.slice().reverse())
        .map((e) =>
          e.food.recipe
            ? savedFoods.find((f) => f.recipe?.id === e.food.recipe?.id)
            : e.food,
        )
        .filter((f): f is Food => !!f)
        .map((f) => [JSON.stringify(f), f]),
    ).values(),
  ];
  const quick = recent.length ? recent.slice(0, 3) : foods.slice(0, 3);
  return (
    <div className={dark ? "dark" : ""}>
      <header>
        <div className="row">
          <h2>
            <svg aria-hidden="true" width="38" height="38" viewBox="0 0 48 48">
              <rect width="48" height="48" rx="16" fill="#103f36" />
              <path
                fill="#c9ef8d"
                d="M7 22h34c-2 18-31 18-34 0M24 20C24 11 30 7 38 9c-2 8-6 11-14 11M21 19C14 20 10 16 10 10c7-1 11-3 11 9"
              />
            </svg>
            Daily Plate
          </h2>
          <div className="row">
            <button
              aria-label="Switch theme"
              onClick={() => {
                theme(!dark);
                try {
                  localStorage.setItem("plate.theme", dark ? "light" : "dark");
                } catch {}
              }}
            >
              {dark ? "☀" : "☾"}
            </button>
            <a
              download="daily-plate.json"
              href={
                "data:application/json;charset=utf-8," +
                encodeURIComponent(
                  JSON.stringify({
                    journal: book,
                    recipes: kitchen.recipes,
                    tracking: profile.data,
                  }),
                )
              }
            >
              Export
            </a>
          </div>
        </div>
      </header>
      <main>
        <div className="row title">
          <div>
            <small>FOOD JOURNAL · IST</small>
            <h1>{date === today() ? "Today" : format(date)}</h1>
          </div>
          <div className="row picker">
            <button
              aria-label="Previous day"
              disabled={date === "1900-01-07"}
              onClick={() => go(shift(date, -1))}
            >
              ‹
            </button>
            <input
              aria-label="Journal date"
              type="date"
              min="1900-01-07"
              max={today()}
              value={date}
              onChange={(e) => go(e.target.value)}
            />
            <button
              disabled={date === today()}
              aria-label="Next day"
              onClick={() => go(shift(date, 1))}
            >
              ›
            </button>
          </div>
        </div>
        <Summary entries={day.entries} />
        {error && !edit && <p role="alert">{error}</p>}
        <div className="grid">
          <div>
            <section className="card quick">
              <div className="row">
                <h2>{recent.length ? "Log again" : "Quick picks"}</h2>
                <button className="primary" onClick={() => log()}>
                  ＋ Log food
                </button>
              </div>
              <div className="choices">
                {quick.map((f, i) => (
                  <button key={i} onClick={() => log("Lunch", f)}>
                    <Dish food={f} />
                    <span>
                      {f.name}
                      <small>{number(f.values[0]!, 0)} kcal</small>
                    </span>
                  </button>
                ))}
              </div>
            </section>
            <Kitchen kitchen={kitchen} log={(food) => log("Lunch", food)} />
            <section className="card">
              <div className="row">
                <h2>Meals</h2>
                <small>{day.complete ? "✓ Complete" : "Open day"}</small>
              </div>
              {slots.map((slot) => {
                const rows = day.entries.filter((e) => e.slot === slot);
                return (
                  <div key={slot} className="meal">
                    <div className="row">
                      <b>{slot}</b>
                      <div className="row">
                        {rows.length > 0 && (
                          <small>{number(total(rows).value, 0)} kcal</small>
                        )}
                        {rows.length > 0 && (
                          <button
                            aria-label={"Copy " + slot + " to today"}
                            title="Copy to today"
                            onClick={() => {
                              const target = today(),
                                dest = book[target] ?? empty;
                              if (
                                confirm(
                                  "Copy " +
                                    slot +
                                    " to today, keeping original portions?",
                                )
                              )
                                commit({
                                  ...book,
                                  [target]: {
                                    complete: false,
                                    entries: [
                                      ...dest.entries,
                                      ...rows.map((e) => ({
                                        ...e,
                                        id: crypto.randomUUID(),
                                      })),
                                    ],
                                  },
                                });
                            }}
                          >
                            ⧉
                          </button>
                        )}
                        <button
                          aria-label={"Add to " + slot}
                          onClick={() => log(slot)}
                        >
                          ＋
                        </button>
                      </div>
                    </div>
                    {rows.map((e) => (
                      <button
                        key={e.id}
                        className="food"
                        onClick={() => open({ entry: e, meal: slot })}
                      >
                        <Dish food={e.food} />
                        <span>
                          {e.food.name}
                          <small>
                            {number(e.amount, 3)} × {e.food.unit} ·{" "}
                            {number(e.amount * e.food.grams, 2)}{" "}
                            {e.food.volume ? "ml" : "g"}
                          </small>
                        </span>
                        <b>{number(e.amount * e.food.values[0]!, 0)} kcal ›</b>
                      </button>
                    ))}
                  </div>
                );
              })}
              <button
                className="finish"
                disabled={!day.entries.length}
                onClick={() =>
                  commit({
                    ...book,
                    [date]: { ...day, complete: !day.complete },
                  })
                }
              >
                {day.complete ? "Reopen day" : "Mark day complete"}
              </button>
            </section>
          </div>
          <aside>
            <Targets
              key={date}
              profile={profile}
              date={date}
              entries={day.entries}
            />
            <Weekly book={book} date={date} go={go} />
            <Weight key={"wt" + date} profile={profile} date={date} go={go} />
            <section className="card help">
              <h2>About your journal</h2>
              <p>
                Meals stay in this browser. Export a copy before clearing site
                data.
              </p>
              <p>
                Quick picks use sample estimates. Check the portion or create a
                food from its label. Totals round after adding all entries.
              </p>
            </section>
          </aside>
        </div>
      </main>
      {undo && !edit && (
        <div role="status" className="toast">
          Saved on this device{" "}
          <button onClick={() => commit(undo, true)}>Undo</button>
          <button aria-label="Dismiss" onClick={() => remember(undefined)}>
            ×
          </button>
        </div>
      )}
      {edit && (
        <Editor
          date={date}
          batch={(items) =>
            commit({
              ...book,
              [date]: { entries: [...day.entries, ...items], complete: false },
            })
          }
          {...edit}
          choices={[...savedFoods, ...recent]}
          error={error}
          close={() => {
            open(undefined);
            warn("");
          }}
          save={(item) =>
            commit({
              ...book,
              [date]: change(day, item?.id ?? edit.entry!.id, item),
            })
          }
        />
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
