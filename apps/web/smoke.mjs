import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
});
try {
  for (const width of [390, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    page.setDefaultTimeout(3000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("http://127.0.0.1:4189/");
    const click = (name) =>
      page
        .getByRole("button", { name, exact: typeof name === "string" })
        .click();
    const verify = async (value) =>
      assert.equal(
        (await page.locator(".energy strong").innerText()).trim(),
        value + " kcal",
      );
    await verify(0);
    await click(/^Home dal/);
    await page.getByLabel("Portion", { exact: true }).fill("1.5");
    await page.getByText("225 g · 245 kcal").waitFor();
    await click("Add to journal");
    await page.reload();
    await verify(245);
    await click("Mark day complete");
    await page.getByText("245 kcal / day").waitFor();
    await click(/Home dal.*1.5/);
    await page.getByRole("combobox", { name: "Unit" }).selectOption("g");
    assert.equal(
      await page.getByLabel("Portion", { exact: true }).inputValue(),
      "225",
    );
    await page.getByLabel("Portion", { exact: true }).fill("150");
    await click("Save changes");
    await verify(164);
    await page.getByText("No completed days").waitFor();
    await click("Undo");
    await verify(245);
    await click("Previous day");
    await verify(0);
    await click("Add to Breakfast");
    await click(/Create custom food/);
    await page.getByLabel("Food name").fill("Dosa");
    await page.getByLabel("Serving (g)").fill("120");
    await page.getByLabel("Energy (kcal)").fill("168");
    await click("Review portion");
    await click("Add to journal");
    await verify(168);
    await click("Switch theme");
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await click("Next day");
    await verify(245);
    await page.evaluate(() => {
      Storage.prototype.setItem = () => {
        throw Error("storage full");
      };
    });
    await click(/Home dal.*1.5/);
    await click("Delete entry");
    await page.getByRole("alert").waitFor();
    await click("Close");
    await verify(245);
    assert.deepEqual(errors, []);
    console.log("Passed at " + width + "px");
    await page.close();
  }
} finally {
  await browser.close();
}
