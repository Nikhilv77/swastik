// Run through npm run browser:check, against its isolated localhost preview server.
if (
  new URL(process.env.BROWSER_QA_ORIGIN ?? "http://127.0.0.1:4394").hostname !==
  "127.0.0.1"
)
  throw new Error("Browser checks require localhost");
import { chromium, webkit } from "playwright";
import AxeBuilder from "@axe-core/playwright";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
const results = [],
  base = process.env.BROWSER_QA_ORIGIN ?? "http://127.0.0.1:4394",
  out = ".local/browser-results";
for (const engine of [chromium, webkit]) {
  const b = await engine.launch();
  const c = await b.newContext({
    viewport: { width: 844, height: 390 },
    reducedMotion: "reduce",
    deviceScaleFactor: 1,
  });
  const p = await c.newPage();
  p.setDefaultTimeout(6000);
  const check = async (name, fn) => {
    try {
      await fn();
      results.push({ engine: engine.name(), name, passed: true });
    } catch (e) {
      results.push({
        engine: engine.name(),
        name,
        passed: false,
        error: e.message,
      });
    }
    console.log(JSON.stringify(results.at(-1)));
    await fs.writeFile(
      `${out}/extra-report.json`,
      JSON.stringify(results, null, 2),
    );
  };
  for (const route of [
    "/",
    "/for-architects/",
    "/services/",
    "/process/",
    "/projects/",
    "/about/",
    "/contact/",
  ])
    await check(`landscape ${route} fits viewport`, async () => {
      await p.goto(base + route, { waitUntil: "networkidle" });
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
    });
  await check(
    "landscape home modal stays inside screen with reachable close and submit",
    async () => {
      await p.goto(base + "/");
      await p.locator("[data-open-brief]").first().click();
      const d = p.locator("#brief-dialog");
      const r = await d.boundingBox();
      assert.ok(r.y >= 0 && r.y + r.height <= 391);
      await d.locator("[data-close-dialog]").click();
      await d.waitFor({ state: "hidden" });
    },
  );
  await p.setViewportSize({ width: 390, height: 844 });
  await check(
    "project modal accessibility scan and outside-click closing",
    async () => {
      await p.goto(base + "/projects/");
      await p.locator("[data-open-project]").first().click();
      const violations = (
        await new AxeBuilder({ page: p })
          .include("#project-dialog")
          .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
          .analyze()
      ).violations;
      assert.deepEqual(
        violations.map((v) => v.id),
        [],
      );
      await p.mouse.click(3, 3);
      await p.locator("#project-dialog").waitFor({ state: "hidden" });
    },
  );
  await check("brief modal accessibility scan", async () => {
    await p.goto(base + "/");
    await p.locator("[data-open-brief]").first().click();
    const v = (
      await new AxeBuilder({ page: p })
        .include("#brief-dialog")
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze()
    ).violations;
    assert.deepEqual(
      v.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target) })),
      [],
    );
    await p.keyboard.press("Escape");
  });
  for (const route of [
    "/contact/",
    "/for-architects/",
    "/services/",
    "/process/",
    "/projects/",
    "/about/",
  ])
    await check(`200 percent text ${route} reflows`, async () => {
      await p.setViewportSize({ width: 1280, height: 900 });
      await p.goto(base + route, { waitUntil: "networkidle" });
      await p.evaluate(
        () => (document.documentElement.style.fontSize = "200%"),
      );
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
    });
  await check(
    "offline form submission preserves entries and clears busy state",
    async () => {
      await p.goto(base + "/contact/");
      for (const [k, v] of Object.entries({
        name: "Offline fixture",
        phone: "9999999999",
        email: "quality@example.test",
        location: "Local only",
        vision: "No external email",
      }))
        await p.locator(`[name="${k}"]`).fill(v);
      for (const [k, v] of Object.entries({
        role: "Architect",
        type: "Residential",
        stage: "Early design",
      }))
        await p.locator(`[name="${k}"]`).selectOption(v);
      await c.setOffline(true);
      await p
        .getByRole("button", { name: "Send enquiry", exact: true })
        .click();
      await p.waitForFunction(() =>
        document
          .querySelector("#brief-message")
          .textContent.includes("couldn’t confirm delivery"),
      );
      assert.equal(
        await p.locator('[name="name"]').inputValue(),
        "Offline fixture",
      );
      assert.equal(await p.locator("form").getAttribute("aria-busy"), null);
      await c.setOffline(false);
    },
  );
  await check(
    "form timeout preserves entries without automatically retrying",
    async () => {
      await p.clock.install();
      let attempts = 0;
      await p.route("**/api/enquiries/", async () => {
        attempts++;
      });
      await p
        .getByRole("button", { name: "Send enquiry", exact: true })
        .click();
      await p.clock.fastForward(30100);
      assert.ok(
        (await p.locator("#brief-message").textContent()).includes(
          "may have reached us",
        ),
      );
      assert.equal(
        await p.locator('[name="name"]').inputValue(),
        "Offline fixture",
      );
      assert.equal(
        await p
          .getByRole("button", { name: "Send enquiry", exact: true })
          .isEnabled(),
        true,
      );
      assert.equal(attempts, 1);
    },
  );
  await b.close();
}

process.exitCode = results.some((r) => !r.passed) ? 1 : 0;
