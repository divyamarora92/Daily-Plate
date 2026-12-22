import { useState } from "react";
import type { Profile } from "./Tracking";
import { history } from "./tracking.ts";
import { number, format } from "./journal.ts";
export function Weight({
  date,
  profile,
  go,
}: {
  date: string;
  profile: Profile;
  go: (date: string) => void;
}) {
  const [range, choose] = useState(30),
    [edit, open] = useState(false),
    [error, warn] = useState("");
  const { weights } = profile.data;
  const { points, delta, average } = history(weights, date, range);
  const min = Math.min(...points.map((p) => p.kg)),
    max = Math.max(...points.map((p) => p.kg));
  const coords = points.map((p) => ({
    x: 8 + (p.x * 264) / (range - 1),
    y: max === min ? 44 : 78 - (68 * (p.kg - min)) / (max - min),
  }));
  function save(kg?: number) {
    const next = { ...weights };
    if (kg === undefined) delete next[date];
    else next[date] = kg;
    const msg = profile.write({ ...profile.data, weights: next });
    warn(msg);
    if (!msg) open(false);
  }
  if (profile.blocked) return null;
  return (
    <section className="card tracking">
      <div className="row">
        <h2>Weight</h2>
        <button className="link" onClick={() => open(!edit)}>
          {edit ? "Cancel" : weights[date] ? "Edit weight" : "Log weight"}
        </button>
      </div>
      {edit ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            save(Number(new FormData(e.currentTarget).get("kg")));
          }}
        >
          <label>
            Weight (kg)
            <input
              name="kg"
              type="number"
              min="0.01"
              step="0.01"
              required
              defaultValue={weights[date]}
            />
          </label>
          <small>{date} · One reading per date</small>
          {error && <small role="alert">{error}</small>}
          <button className="primary">Save weight</button>
          {weights[date] && (
            <button
              type="button"
              className="danger"
              onClick={() => {
                if (confirm("Delete this weigh-in?")) save();
              }}
            >
              Delete weigh-in
            </button>
          )}
        </form>
      ) : (
        <>
          <small>
            {weights[date] ? number(weights[date], 2) + " kg" : "No weigh-in"} ·{" "}
            {format(date)}
          </small>
          <div className="ranges">
            {[7, 30, 90].map((n) => (
              <button
                key={n}
                onClick={() => choose(n)}
                aria-pressed={range === n}
              >
                {n} days
              </button>
            ))}
          </div>
          {points.length ? (
            <>
              <svg
                viewBox="0 0 280 88"
                role="img"
                aria-label={
                  "Recorded weights in kg, " +
                  points.map((p) => p.date + " " + p.kg).join(", ")
                }
                width="100%"
              >
                {[10, 44, 78].map((y) => (
                  <path key={y} d={"M0 " + y + "H280"} stroke="var(--border)" />
                ))}
                <polyline
                  points={coords.map((p) => p.x + "," + p.y).join(" ")}
                  fill="none"
                  strokeWidth="2.5"
                  stroke="var(--primary)"
                />
                {coords.map((p, i) => (
                  <circle
                    key={i}
                    cx={p.x}
                    cy={p.y}
                    r="3.5"
                    fill="var(--primary)"
                  >
                    <title>
                      {points[i].date} · {points[i].kg} kg
                    </title>
                  </circle>
                ))}
              </svg>
              <b>
                {delta === null
                  ? "One reading"
                  : (delta > 0 ? "+" : "") + number(delta, 2) + " kg change"}
              </b>
              <small>
                Average {number(average!, 2)} kg · {points.length} readings
              </small>
              <details>
                <summary>View weigh-ins</summary>
                {points
                  .slice()
                  .reverse()
                  .map((p) => (
                    <button
                      className="food"
                      onClick={() => go(p.date)}
                      key={p.date}
                    >
                      {p.date} · {number(p.kg, 2)} kg
                    </button>
                  ))}
              </details>
            </>
          ) : (
            <small>No readings in this period.</small>
          )}
        </>
      )}
    </section>
  );
}
