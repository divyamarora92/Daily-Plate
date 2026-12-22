import { DatabaseSync } from "node:sqlite";
import {
  scrypt,
  randomBytes,
  randomUUID,
  createHash,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";
import { createServer } from "node:http";
import { readFileSync, readdirSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { homedir } from "node:os";
import { pathToFileURL } from "node:url";
import { validate, blank } from "../src/snapshot.ts";
const derive = (password, salt) =>
  promisify(scrypt)(password, salt, 64, {
    N: 131072,
    r: 8,
    p: 1,
    maxmem: 192 * 1024 * 1024,
  });
const digest = (s) => createHash("sha256").update(s).digest("hex");
export function service(file, port) {
  const db = new DatabaseSync(file);
  db.exec(`PRAGMA foreign_keys=ON; PRAGMA secure_delete=ON;
CREATE TABLE IF NOT EXISTS account(id TEXT PRIMARY KEY,name TEXT UNIQUE,salt TEXT,hash BLOB,revision INTEGER DEFAULT 0,data TEXT,updated INTEGER);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,owner TEXT REFERENCES account ON DELETE CASCADE,expires INTEGER);
CREATE TABLE IF NOT EXISTS writes(owner TEXT REFERENCES account ON DELETE CASCADE,op TEXT,revision INTEGER,PRIMARY KEY(owner,op));`);
  const files = new Set(readdirSync("dist", { recursive: true }));
  const attempts = new Map();
  let running = 0;
  const server = createServer(async (req, res) => {
    const url = req.url;
    const host = "127.0.0.1:" + server.address().port;
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("X-Frame-Options", "DENY");
    function reply(status, data = {}) {
      res.writeHead(status, { "Content-Type": "application/json" });
      res.end(JSON.stringify(data));
    }
    try {
      if (req.headers.host !== host) return reply(403);
      if (!url.startsWith("/api/")) {
        const path = url === "/" ? "index.html" : url.slice(1).split("?")[0];
        const mime = {
          html: "text/html",
          js: "text/javascript",
          css: "text/css",
          ttf: "font/ttf",
          txt: "text/plain",
        }[path.split(".").pop()];
        if (
          req.method !== "GET" ||
          !files.has(path) ||
          typeof mime !== "string"
        )
          return reply(404);
        res.setHeader("Content-Type", mime);
        return res.end(readFileSync(join("dist", path)));
      }
      if (
        req.method !== "POST" ||
        req.headers.origin !== "http://" + host ||
        req.headers["content-type"] !== "application/json"
      )
        return reply(403);
      let bytes = 0;
      const parts = [];
      for await (const part of req) {
        bytes += part.length;
        if (bytes > 3000000) return reply(413);
        parts.push(part);
      }
      const b = JSON.parse(Buffer.concat(parts).toString());
      const now = Date.now();
      db.prepare("DELETE FROM sessions WHERE expires<=?").run(now);
      const token = digest(
        req.headers.cookie?.match(/(?:^|; )plate=([0-9a-f]{64})(?:;|$)/)?.[1] ??
          "",
      );
      const account = db
        .prepare(
          "SELECT a.* FROM account a JOIN sessions s ON s.owner=a.id WHERE token=?",
        )
        .get(token);
      const state = (a) => ({
        id: a.id,
        name: a.name,
        revision: a.revision,
        data: JSON.parse(a.data),
        updated: a.updated,
      });
      if (["/api/register", "/api/login", "/api/delete"].includes(url)) {
        const name = String(b.name).toLowerCase();
        if (
          !/^[a-z0-9_-]{3,32}$/.test(name) ||
          typeof b.password !== "string" ||
          b.password.length < 12 ||
          b.password.length > 128
        )
          return reply(422);
        const ip = req.socket.remoteAddress;
        const list = (attempts.get(ip) ?? []).filter((t) => now - t < 60000);
        if (list.length >= 20 || running >= 2) return reply(429);
        attempts.set(ip, [...list, now]);
        const found = db
          .prepare("SELECT * FROM account WHERE name=?")
          .get(name);
        const salt = found?.salt ?? randomBytes(16).toString("hex");
        let hash;
        running++;
        try {
          hash = await derive(b.password, salt);
        } finally {
          running--;
        }
        if (url === "/api/register") {
          if (found) return reply(409);
          db.prepare(
            "INSERT INTO account(id,name,salt,hash,data,updated) VALUES(?,?,?,?,?,?)",
          ).run(randomUUID(), name, salt, hash, JSON.stringify(blank()), now);
        } else if (!found || !timingSafeEqual(found.hash, hash))
          return reply(401);
        if (url === "/api/delete") {
          if (
            !account ||
            account.id !== found.id ||
            !b.confirm ||
            !db.prepare("SELECT 1 FROM sessions WHERE token=?").get(token)
          )
            return reply(403);
          db.prepare("DELETE FROM account WHERE id=?").run(account.id);
          res.setHeader(
            "Set-Cookie",
            "plate=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0",
          );
          return reply(200);
        }
        const user = db.prepare("SELECT * FROM account WHERE name=?").get(name);
        if (!user || !timingSafeEqual(user.hash, hash)) return reply(401);
        const session = randomBytes(32).toString("hex");
        db.prepare("DELETE FROM sessions WHERE token=?").run(token);
        db.prepare("INSERT INTO sessions VALUES(?,?,?)").run(
          digest(session),
          user.id,
          now + 86400000,
        );
        res.setHeader(
          "Set-Cookie",
          "plate=" +
            session +
            "; HttpOnly; SameSite=Strict; Path=/; Max-Age=86400",
        );
        return reply(200, state(user));
      }
      if (!account || b.id !== account.id) return reply(401);
      if (url === "/api/logout") {
        db.prepare("DELETE FROM sessions WHERE token=?").run(token);
        res.setHeader(
          "Set-Cookie",
          "plate=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0",
        );
        return reply(200);
      }
      if (url === "/api/state") return reply(200, state(account));
      if (url !== "/api/save") return reply(404);
      if (typeof b.op !== "string" || !/^[a-f0-9-]{36}$/.test(b.op))
        return reply(422);
      if (
        db
          .prepare("SELECT 1 FROM writes WHERE owner=? AND op=?")
          .get(account.id, b.op)
      )
        return reply(200, state(account));
      if (b.revision !== account.revision) return reply(409, state(account));
      const data = validate(b.data);
      db.exec("BEGIN IMMEDIATE");
      try {
        const r = db
          .prepare(
            "UPDATE account SET data=?,revision=revision+1,updated=? WHERE id=? AND revision=?",
          )
          .run(JSON.stringify(data), now, account.id, b.revision);
        if (!r.changes) throw Error();
        db.prepare("INSERT INTO writes VALUES(?,?,?)").run(
          account.id,
          b.op,
          b.revision + 1,
        );
        db.exec("COMMIT");
      } catch {
        db.exec("ROLLBACK");
        return reply(409);
      }
      return reply(
        200,
        state(db.prepare("SELECT * FROM account WHERE id=?").get(account.id)),
      );
    } catch {
      return reply(400);
    }
  });
  server.on("close", () => db.close());
  return server.listen(port, "127.0.0.1");
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dir = join(homedir(), ".daily-plate");
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const port = Number(process.env.PORT || 4190);
  service(join(dir, "journal.sqlite"), port).once("listening", () =>
    console.log("Daily Plate at http://127.0.0.1:" + port),
  );
}
