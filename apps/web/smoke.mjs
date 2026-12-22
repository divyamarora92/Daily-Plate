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
    await click("Set targets");
    await page.getByLabel("Calories (kcal)").fill("2000");
    await click("Save targets");
    await page.getByText("2,000 kcal remaining").waitFor();
    await click("Previous day");
    assert.equal(await page.locator("progress").count(), 0);
    await click("Next day");
    await click(/Log food/);
    await click("Quick log list");
    await page.locator("textarea").fill("2 roti, 150 g dal, curd");
    await click("Review list");
    assert.ok(
      await page.getByRole("button", { name: "Save meal" }).isDisabled(),
    );
    await click("Remove item 3");
    await click("Save meal");
    await verify(378);
    await click("Undo");
    await verify(0);
    await click(/^Home dal/);
    await page.getByLabel("Portion", { exact: true }).fill("1.5");
    await page.getByText("225 g · 245 kcal").waitFor();
    await click("Add to journal");
    await page.reload();
    await verify(245);
    await click("Mark day complete");
    await click("Log weight");
    await page.getByLabel("Weight (kg)").fill("72.5");
    await click("Save weight");
    await page.reload();
    await page.getByText("Average 72.5 kg", { exact: false }).waitFor();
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
    await page
      .getByLabel("Nutrient", { exact: true })
      .selectOption({ label: "Iron" });
    await page.getByText("Food breakdown").click();
    await page.locator(".source").filter({ hasText: "Unknown" }).waitFor();
    await click("Switch theme");
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await click("Next day");
    await verify(245);
    await click("Previous day");
    await click("Previous day");
    await click("＋ Recipe");
    await click("Try the sample dal recipe");
    const bowl = page.getByLabel("One katori (g)");
    await bowl.fill("601");
    assert.ok(
      await page
        .getByRole("button", { name: "Save and review portion" })
        .isDisabled(),
    );
    await bowl.fill("150");
    assert.ok(
      await page
        .locator(".builder")
        .evaluate((el) => el.scrollWidth <= el.clientWidth),
    );
    await click("Save and review portion");
    await page.getByLabel("Portion", { exact: true }).fill("1.5");
    await click("Add to journal");
    await verify(245);
    await page.reload();
    await click("Previous day");
    await click("Previous day");
    await click("Edit recipe");
    await page.getByLabel("Edible grams").nth(1).fill("20");
    await click("Save recipe only");
    await verify(245);
    await page.locator(".kitchen .food").click();
    await page.getByText(/Recipe v2/).waitFor();
    await click("Add to journal");
    await verify(432);
    await click("Delete");
    await click("Remove");
    await verify(432);
    await page.locator(".meal .food").first().click();
    await page.getByText(/Recipe v1/).waitFor();
    await page.getByText("View recipe snapshot").click();
    await page.getByText(/Oil .*10 g/).waitFor();
    await click("Close");
    await click("Next day");
    await click("Next day");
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
