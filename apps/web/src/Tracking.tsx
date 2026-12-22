import { useRef, useState } from "react";
import { type Entry, total, number, nutrients } from "./journal.ts";
import {
  effective,
  trackingKey,
  readTracking,
  type Tracking,
} from "./tracking.ts";
export function useTracking() {
  const [initial] = useState(() => {
    try {
      const raw = localStorage.getItem(trackingKey);
      return { raw, data: readTracking(raw) };
    } catch {
      return null;
    }
  });
  const saved = useRef(initial?.raw);
  const [data, set] = useState(initial?.data ?? readTracking(null));
  function write(next: Tracking) {
    try {
      if (!initial || saved.current !== localStorage.getItem(trackingKey))
        return "Tracking data changed or is unavailable. Reload before editing.";
      const raw = JSON.stringify(next);
      readTracking(raw);
      localStorage.setItem(trackingKey, raw);
      saved.current = raw;
      set(next);
      return "";
    } catch {
      return "Check the values and available storage. Changes were not saved.";
    }
  }
  return { data, write, blocked: !initial };
}
export type Profile = ReturnType<typeof useTracking>;
export function Targets({
  profile,
  date,
  entries,
}: {
  profile: Profile;
  date: string;
  entries: Entry[];
}) {
  const { data, write, blocked } = profile;
  const { since, goals } = effective(data.targets, date);
  const [editing, toggle] = useState(false),
    [error, warn] = useState("");
  if (blocked)
    return <section role="alert">Tracking data could not be read.</section>;
  return (
    <section className="card tracking">
      <div className="row">
        <h2>Daily targets</h2>
        <button
          className="link"
          onClick={() => {
            toggle(!editing);
            warn("");
          }}
        >
          {editing ? "Cancel" : since ? "Edit targets" : "Set targets"}
        </button>
      </div>
      {editing ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const fields = new FormData(e.currentTarget);
            const values = nutrients.map((n) =>
              fields.get(n) === "" ? null : Number(fields.get(n)),
            );
            const msg = write({
              ...data,
              targets: { ...data.targets, [date]: values },
            });
            warn(msg);
            if (!msg) toggle(false);
          }}
        >
          <small>
            Effective from {date} until your next change. Leave a field blank to
            remove its target.
          </small>
          <div className="pair">
            {nutrients.map((n, i) => (
              <label key={n}>
                {n} ({i ? "g" : "kcal"})
                <input
                  type="number"
                  name={n}
                  min="0.01"
                  step="any"
                  defaultValue={goals[i] ?? ""}
                />
              </label>
            ))}
          </div>
          {error && <small role="alert">{error}</small>}
          <button className="primary">Save targets</button>
        </form>
      ) : (
        <>
          {goals.every((n) => n == null) ? (
            <small>
              Choose your own calorie or nutrient goals. All are optional.
            </small>
          ) : (
            <small>Effective since {since}</small>
          )}
          {goals.map((goal, i) => {
            if (!goal) return null;
            const { value, missing } = total(entries, i);
            return (
              <div key={i} className="meter">
                <div className="row">
                  <b>{nutrients[i]}</b>
                  <small>
                    {missing && missing === entries.length
                      ? "—"
                      : number(value, i ? 1 : 0)}{" "}
                    / {number(goal, 2)} {i ? "g" : "kcal"}
                  </small>
                </div>
                {missing ? (
                  <small>Partial · {missing} missing</small>
                ) : (
                  <>
                    <progress
                      aria-label={nutrients[i]}
                      value={Math.min(goal, value)}
                      max={goal}
                    />
                    <small>
                      {number(Math.abs(goal - value), 2)} {i ? "g" : "kcal"}{" "}
                      {value > goal ? "above target" : "remaining"}
                    </small>
                  </>
                )}
              </div>
            );
          })}
        </>
      )}
    </section>
  );
}
