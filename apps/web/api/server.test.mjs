import { test } from "node:test";
import assert from "node:assert/strict";
import { service } from "./server.mjs";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
test("account boundaries, replay, conflict, sign out and deletion", async (t) => {
  const server = service(":memory:", 0);
  t.after(() => server.close());
  await once(server, "listening");
  const origin = "http://127.0.0.1:" + server.address().port;
  const post = async (path, body, cookie = "", code = 200) => {
    const r = await fetch(origin + "/api/" + path, {
      method: "POST",
      headers: { origin, cookie, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    assert.equal(r.status, code, path);
    return {
      cookie: r.headers.get("set-cookie")?.split(";")[0],
      ...(await r.json()),
    };
  };
  const password = randomUUID(),
    name = "test_a";
  const a = await post("register", { name, password });
  const b = await post("register", { name: "test_b", password });
  const id = a.id;
  await post("state", { id }, b.cookie, 401);
  const body = { id, op: randomUUID(), revision: 0, data: a.data };
  body.data.tracking.weights["2026-12-21"] = 72;
  await post("save", body, b.cookie, 401);
  assert.equal((await post("save", body, a.cookie)).revision, 1);
  assert.equal((await post("save", body, a.cookie)).revision, 1);
  await post("save", { ...body, op: randomUUID() }, a.cookie, 409);
  const other = await post("login", { name, password });
  assert.equal(other.data.tracking.weights["2026-12-21"], 72);
  await post("logout", { id }, a.cookie);
  await post("state", { id }, a.cookie, 401);
  await post(
    "delete",
    { name, password: randomUUID(), confirm: true },
    other.cookie,
    401,
  );
  await post("delete", { name, password, confirm: true }, other.cookie);
  await post("state", { id }, other.cookie, 401);
  await post("login", { name, password }, "", 401);
});
