import { service } from "./api/server.mjs";
import { chromium } from "playwright";
import { once } from "node:events";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
const server = service(":memory:", 0);
await once(server, "listening");
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
});
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 820 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(6000);
  const origin = "http://127.0.0.1:" + server.address().port;
  await page.goto(origin);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  const click = (name) =>
    page.getByRole("button", { name, exact: typeof name === "string" }).click();
  const account = () => page.locator(".account").click();
  const password = randomUUID();
  const sign = async (action) => {
    await page.getByLabel("Username").fill("demo_user");
    await page.locator("[name=password]").fill(password);
    await click(action);
    await page.locator(".account").filter({ hasText: "demo_user" }).waitFor();
  };
  await click(/^Home dal/);
  await click("Add to journal");
  await account();
  await page.getByLabel("Action").selectOption("register");
  await sign("Register");
  await page.getByText("Start with your first meal").waitFor();
  await page.context().setOffline(true);
  await page.reload();
  await click(/^Home dal/);
  await click("Add to journal");
  await page.reload();
  await page.locator(".energy strong").filter({ hasText: "164" }).waitFor();
  await page.context().setOffline(false);
  await page.locator(".account").filter({ hasText: "Synced" }).waitFor();
  await account();
  await click("Sign out");
  await page.locator(".account").filter({ hasText: "Guest" }).waitFor();
  await account();
  await sign("Sign in");
  await page.locator(".energy strong").filter({ hasText: "164" }).waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "Account isolation, offline reload, reconnect, logout and sign-in passed",
  );
} finally {
  await browser.close();
  server.close();
}
