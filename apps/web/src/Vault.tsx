import { useState, useRef, useEffect, type ReactNode } from "react";
import { merge, same, blank, validate, type Snapshot } from "./snapshot.ts";
import { backup, csv } from "./backup.ts";
import { recipeKey } from "./recipes.ts";
import { trackingKey } from "./tracking.ts";
import { read } from "./journal.ts";

type Remote = {
  id: string;
  name: string;
  data: Snapshot;
  revision: number;
  updated: number;
};
type Cache = { data: Snapshot; base?: Remote; op?: string; modified: number };
const prefix = "dp.cache.",
  active = "dp.active";
function guest(): Snapshot {
  const cached = localStorage.getItem(prefix + "guest");
  return cached
    ? validate(JSON.parse(cached).data)
    : validate({
        journal: read(localStorage.getItem("dailyplate.web.v1")),
        recipes: JSON.parse(localStorage.getItem(recipeKey) ?? "[]"),
        tracking:
          JSON.parse(localStorage.getItem(trackingKey) ?? "null") ??
          blank().tracking,
      });
}
async function api(path: string, body: object) {
  const response = await fetch("/api/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok)
    throw Error(
      response.status === 401
        ? "Sign in again to sync."
        : response.status === 409
          ? "Account name taken or another device saved first. Retry."
          : response.status === 429
            ? "Too many attempts. Try later."
            : response.status === 413
              ? "Journal too large. Export a copy."
              : "Account service unavailable. Use the local account server.",
    );
  return (await response.json()) as Remote;
}
function initial() {
  try {
    const owner = sessionStorage.getItem(active) ?? "guest",
      key = prefix + owner,
      raw = localStorage.getItem(key);
    const cache: Cache = raw ? JSON.parse(raw) : { data: guest(), modified: 0 };
    if (owner !== "guest" && owner !== cache.base?.id) {
      sessionStorage.removeItem(active);
      return null;
    }
    validate(cache.data);
    return { cache, key, raw };
  } catch {
    return null;
  }
}
export function Vault({
  children,
}: {
  children: (
    s: Snapshot,
    write: (s: Snapshot) => string,
    controls: ReactNode,
  ) => ReactNode;
}) {
  const [init] = useState(initial);
  const [cache, set] = useState(init?.cache);
  const current = useRef(init?.cache),
    raw = useRef(init?.raw);
  const [status, tell] = useState(""),
    [busy, wait] = useState(false);
  const lock = useRef(false);
  const [remote, conflict] = useState<Remote>();
  const [choices, choose] = useState<Record<string, "local" | "remote">>({});
  const [incoming, stage] = useState<Snapshot>();
  const [mode, show] = useState("login");
  const panel = useRef<HTMLDialogElement>(null);
  const base = cache?.base;
  function persist(c: Cache) {
    if (!init || localStorage.getItem(init.key) !== raw.current)
      throw Error("Another tab changed this journal. Reload before saving.");
    const next = JSON.stringify(c);
    localStorage.setItem(init.key, next);
    raw.current = next;
    current.current = c;
    set(c);
  }
  function write(data: Snapshot) {
    try {
      if (lock.current || remote) return "Finish sync before saving.";
      persist({
        data: validate(data),
        base,
        modified: Date.now(),
        op: base ? crypto.randomUUID() : undefined,
      });
      tell("");
      return "";
    } catch {
      return "Could not save. Check storage or changes in another tab. Export a backup and retry.";
    }
  }
  async function run(action: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    wait(true);
    tell("");
    try {
      await action();
    } catch (e) {
      tell(e instanceof Error ? e.message : "Could not connect. Retry.");
    } finally {
      wait(false);
      lock.current = false;
    }
  }
  function sync() {
    return run(async () => {
      const c = current.current;
      if (!c?.base) return;
      const server = await api("state", { id: c.base.id });
      if (!c.op && c.base.revision === server.revision) {
        tell("Synced");
        return;
      }
      const stale = remote && remote.revision !== server.revision;
      if (stale) choose({});
      const merged = merge(
        c.base.data,
        c.data,
        server.data,
        stale ? {} : choices,
      );
      if (merged.conflicts.length) {
        conflict(server);
        tell("Choose which changes to keep.");
        return;
      }
      const result = same(merged.result, server.data)
        ? server
        : await api("save", {
            id: server.id,
            op: c.op ?? crypto.randomUUID(),
            data: merged.result,
            revision: server.revision,
          });
      persist({ base: result, data: result.data, modified: result.updated });
      conflict(undefined);
      choose({});
      tell("Synced");
    });
  }
  useEffect(() => {
    const changed = (event: StorageEvent) => {
      if (event.key === init?.key && base && !event.newValue) {
        sessionStorage.removeItem(active);
        location.reload();
      }
    };
    window.addEventListener("storage", changed);
    const retry = () => {
      if (current.current?.op && !remote && navigator.onLine) void sync();
    };
    window.addEventListener("online", retry);
    const timer =
      base && cache?.op && !remote ? setTimeout(retry, 1300) : undefined;
    return () => {
      clearTimeout(timer);
      window.removeEventListener("storage", changed);
      window.removeEventListener("online", retry);
    };
  }, [cache, remote]);
  if (!cache || !init)
    return (
      <main role="alert">
        Journal unavailable. Reload to return to guest mode or check browser
        storage. Existing data has been preserved.
      </main>
    );
  const data = cache.data;
  const conflicts =
    remote && base ? merge(base.data, data, remote.data).conflicts : [];
  function sign(form: HTMLFormElement) {
    const fields = new FormData(form);
    const name = String(fields.get("name")).trim().toLowerCase();
    const password = String(fields.get("password"));
    void run(async () => {
      if (
        mode === "delete" &&
        !confirm(
          "Permanently delete this account and server data? Export first. Unsynced changes will be lost.",
        )
      )
        return;
      const result = await api(mode, {
        name,
        password,
        confirm: mode === "delete",
      });
      if (mode === "delete") {
        clear();
        return;
      }
      if (base && result.id !== base.id) {
        tell(
          "The previous account no longer matches. Export local changes before continuing.",
        );
        return;
      }
      const key = prefix + result.id;
      const stored = localStorage.getItem(key);
      if (!stored || !JSON.parse(stored).op)
        localStorage.setItem(
          key,
          JSON.stringify({
            base: result,
            data: result.data,
            modified: result.updated,
          }),
        );
      sessionStorage.setItem(active, result.id);
      location.reload();
    });
  }
  function clear() {
    localStorage.removeItem(init!.key);
    sessionStorage.removeItem(active);
    location.reload();
  }
  function importText(text: string) {
    try {
      stage(backup(text));
      tell("");
    } catch {
      stage(undefined);
      tell(
        "Invalid or unsupported backup. Check dates, IDs, units and recipe weights. Nothing imported.",
      );
    }
  }
  const preview = incoming ? merge(blank(), data, incoming) : undefined;
  const label = base
    ? base.name +
      " · " +
      (remote ? "Conflict" : busy ? "Syncing" : cache.op ? "Pending" : "Synced")
    : "Guest · Local only";
  const controls = (
    <>
      <button className="account" onClick={() => panel.current?.showModal()}>
        {label} ›
      </button>
      {base && status && status !== "Synced" && (
        <small role="status">{status}</small>
      )}
      <dialog
        ref={panel}
        aria-labelledby="vault-title"
        onClose={() => {
          stage(undefined);
          show("login");
          panel.current?.querySelector("form")?.reset();
        }}
      >
        <div className="row">
          <h2 id="vault-title">Account & data</h2>
          <button
            aria-label="Close account"
            onClick={() => panel.current?.close()}
          >
            ×
          </button>
        </div>
        <b>{label}</b>
        {base && (
          <>
            <small>
              Last server change {new Date(base.updated).toLocaleString()}.
              Changes queue locally. Sync to fetch updates from other devices.
            </small>
            {conflicts.map((c) => (
              <fieldset key={c.key}>
                <legend>{c.key}</legend>
                {(["local", "remote"] as const).map((k) => (
                  <label key={k}>
                    <input
                      type="radio"
                      checked={choices[c.key] === k}
                      onChange={() => choose({ ...choices, [c.key]: k })}
                      name={c.key}
                    />
                    {k} ·{" "}
                    {new Date(
                      k === "local" ? cache.modified : remote!.updated,
                    ).toLocaleString()}
                    <small>{describe(c[k])}</small>
                  </label>
                ))}
              </fieldset>
            ))}
            <button
              className="primary"
              disabled={busy || conflicts.some((c) => !choices[c.key])}
              onClick={() => void sync()}
            >
              Sync now
            </button>
            <button
              disabled={busy}
              onClick={() => {
                if (
                  !cache.op ||
                  confirm(
                    "Signing out removes pending edits on this device. Export first. Continue?",
                  )
                )
                  void run(async () => {
                    await api("logout", { id: base.id });
                    clear();
                  });
              }}
            >
              Sign out
            </button>
          </>
        )}
        {status && <p role="status">{status}</p>}
        <details open={!base}>
          <summary>
            {base ? "Reauthenticate or delete account" : "Sign in or register"}
          </summary>
          <small>
            Local API only. Use a private device. Signing in does not upload
            guest meals.
          </small>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sign(e.currentTarget);
            }}
          >
            <label>
              Action
              <select value={mode} onChange={(e) => show(e.target.value)}>
                <option value="login">Sign in</option>
                {base ? (
                  <option value="delete">Delete account</option>
                ) : (
                  <option value="register">Create account</option>
                )}
              </select>
            </label>
            <label>
              Username
              <input
                name="name"
                defaultValue={base?.name}
                readOnly={!!base}
                autoComplete="username"
                required
                pattern={"[a-zA-Z0-9_\\-]{3,32}"}
              />
            </label>
            <label>
              Password (12–128 characters)
              <input
                name="password"
                type="password"
                minLength={12}
                maxLength={128}
                required
                autoComplete={
                  mode === "register" ? "new-password" : "current-password"
                }
              />
            </label>
            <button className="primary" disabled={busy}>
              {mode === "register"
                ? "Register"
                : mode === "login"
                  ? "Sign in"
                  : "Delete permanently"}
            </button>
          </form>
        </details>
        <h3>Backups</h3>
        <small>
          These files contain private health data. Keep them somewhere safe.
        </small>
        <a
          download="daily-plate.json"
          href={
            "data:application/json;charset=utf-8," +
            encodeURIComponent(JSON.stringify({ version: 1, ...data }))
          }
        >
          Backup JSON
        </a>
        <a
          download="meals.csv"
          href={"data:text/csv;charset=utf-8," + encodeURIComponent(csv(data))}
        >
          Meals CSV
        </a>
        <label>
          Import JSON
          <input
            type="file"
            accept=".json"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (f)
                importText(
                  f.size <= 2500000 && /\.json$/i.test(f.name)
                    ? await f.text()
                    : "",
                );
            }}
          />
        </label>
        {base && (
          <button onClick={() => importText(JSON.stringify(guest()))}>
            Preview guest import
          </button>
        )}
        <button
          onClick={() =>
            importText(
              localStorage.getItem("dailyPlateJournal2") ??
                localStorage.getItem("dailyPlateDec21v1") ??
                "",
            )
          }
        >
          Read original journal
        </button>
        {incoming && preview && (
          <section>
            <b>Import into {base?.name ?? "guest"}</b>
            <p>
              {Object.values(incoming.journal).flatMap((d) => d.entries).length}{" "}
              foods · {incoming.recipes.length} recipes ·{" "}
              {Object.keys(incoming.tracking.weights).length} weights ·{" "}
              {Object.keys(incoming.tracking.targets).length} goals
            </p>
            <small>
              {Object.keys(incoming.journal).sort().at(0)} –{" "}
              {Object.keys(incoming.journal).sort().at(-1)} ·{" "}
              {preview.conflicts.length} conflicts. Existing records win ties.
            </small>
            <button
              className="primary"
              disabled={busy}
              onClick={() => {
                const msg = write(preview.result);
                tell(msg || "Imported");
                if (!msg) stage(undefined);
              }}
            >
              Confirm import
            </button>
          </section>
        )}
      </dialog>
    </>
  );
  return children(data, write, controls);
}
function describe(v: unknown) {
  if (v == null) return "Deleted";
  if (typeof v === "object" && "food" in v) {
    const e = v as import("./journal.ts").Entry;
    return (
      e.slot + " · " + e.food.name + " · " + e.amount + " × " + e.food.unit
    );
  }
  return JSON.stringify(v);
}
