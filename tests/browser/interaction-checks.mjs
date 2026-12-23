// Run through npm run browser:check, against its isolated localhost preview server.
if (
  new URL(process.env.BROWSER_QA_ORIGIN ?? "http://127.0.0.1:4394").hostname !==
  "127.0.0.1"
)
  throw new Error("Browser checks require localhost");
import { chromium, webkit, devices } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
const origin = process.env.BROWSER_QA_ORIGIN ?? "http://127.0.0.1:4394";
const results = [];
const out = ".local/browser-results";
await fs.mkdir(out, { recursive: true });
for (const engine of ["chromium", "webkit"])
  for (const width of [390, 1280]) {
    const browser = await { chromium, webkit }[engine].launch({
      headless: true,
    });
    const ctx = await browser.newContext({
      ...(width < 768 ? devices["iPhone 13"] : {}),
      viewport: { width, height: 844 },
      deviceScaleFactor: 1,
      reducedMotion: "reduce",
      acceptDownloads: true,
    });
    const page = await ctx.newPage();
    page.setDefaultTimeout(7000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const check = async (name, fn) => {
      try {
        await fn();
        results.push({ engine, width, name, passed: true });
      } catch (e) {
        results.push({ engine, width, name, passed: false, error: e.message });
        await page
          .screenshot({
            path: `${out}/failure-${engine}-${width}-${name.replaceAll(/[^a-z0-9]/gi, "-")}.png`,
          })
          .catch(() => {});
      }
      await fs.writeFile(
        `${out}/interaction-report.json`,
        JSON.stringify(results, null, 2),
      );
      console.log(JSON.stringify(results.at(-1)));
    };
    const go = async (route) => {
      await page.goto(origin + route, { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);
    };
    await go("/");
    if (width < 768)
      await check(
        "mobile menu focus loop, Escape, navigation and desktop resize",
        async () => {
          const menu = page.locator("[data-mobile-menu]");
          const summary = menu.locator("summary");
          await summary.click();
          await page.waitForFunction(() =>
            document.body.classList.contains("menu-open"),
          );
          assert.equal(
            await page.locator(".whatsapp-floating").isVisible(),
            false,
          );
          await summary.focus();
          await page.keyboard.press("Shift+Tab");
          assert.equal(
            await page.evaluate(
              () =>
                document.activeElement?.closest(".mobile-navigation-panel") !==
                null,
            ),
            true,
          );
          await page.keyboard.press("Tab");
          assert.equal(
            await summary.evaluate((e) => e === document.activeElement),
            true,
          );
          await page.keyboard.press("Escape");
          assert.equal(await menu.getAttribute("open"), null);
          assert.equal(
            await summary.evaluate((e) => e === document.activeElement),
            true,
          );
          await summary.click();
          await page.setViewportSize({ width: 1280, height: 844 });
          await page.waitForFunction(
            () => !document.querySelector("[data-mobile-menu]").open,
          );
          await page.setViewportSize({ width, height: 844 });
          await summary.click();
          await page
            .locator('.mobile-navigation-panel a[href="/about/"]')
            .click();
          await page.waitForURL("**/about/");
          assert.equal(
            await page.locator("[data-mobile-menu]").getAttribute("open"),
            null,
          );
          await go("/");
        },
      );
    await check(
      "brief modal bounds, focus trap, scrolling and focus return",
      async () => {
        const trigger = page.locator("[data-open-brief]").first();
        await trigger.click();
        const dialog = page.locator("#brief-dialog");
        await dialog.waitFor({ state: "visible" });
        const box = await dialog.boundingBox();
        assert.ok(
          box.x >= 0 &&
            box.x + box.width <= width + 1 &&
            box.y >= 0 &&
            box.y + box.height <= 845,
        );
        for (let i = 0; i < 20; i++) {
          await page.keyboard.press("Tab");
          assert.equal(
            await page.evaluate(
              () =>
                !document.hasFocus() ||
                !!document.activeElement?.closest("#brief-dialog"),
            ),
            true,
          );
        }
        const scroll = dialog.locator(".dialog-content");
        const before = await page.evaluate(() => scrollY);
        await scroll.evaluate((e) => (e.scrollTop = e.scrollHeight));
        assert.ok(await scroll.evaluate((e) => e.scrollTop > 0));
        assert.equal(await page.evaluate(() => scrollY), before);
        await page.keyboard.press("Escape");
        await dialog.waitFor({ state: "hidden" });
        assert.equal(
          await trigger.evaluate((e) => e === document.activeElement),
          true,
        );
      },
    );
    const fill = async () => {
      await page.locator('[name="name"]').fill("Quality Fixture");
      if (await page.locator('[name="phone"]').count())
        await page.locator('[name="phone"]').fill("9999999999");
      await page.locator('[name="email"]').fill("quality@example.test");
      await page.locator('[name="role"]').selectOption("Architect");
      await page.locator('[name="type"]').selectOption("Residential");
      await page.locator('[name="stage"]').selectOption("Early design");
      await page.locator('[name="location"]').fill("Local fixture");
      await page
        .locator('[name="vision"]')
        .fill("Browser QA fixture; do not email.");
    };
    await check("home enquiry preview success and reset", async () => {
      await page.locator("[data-open-brief]").first().click();
      await fill();
      const response = page.waitForResponse((r) =>
        r.url().endsWith("/api/enquiries/"),
      );
      await page
        .getByRole("button", { name: "Send enquiry", exact: true })
        .click();
      const r = await response;
      assert.equal(r.status(), 201);
      await page.waitForFunction(() =>
        document
          .querySelector("#brief-message")
          .textContent.includes("Test enquiry saved"),
      );
      assert.equal(await page.locator('[name="name"]').inputValue(), "");
      await page.keyboard.press("Escape");
    });
    await go("/projects/");
    await check(
      "all project modal images keep their aspect ratio and close correctly",
      async () => {
        const triggers = page.locator("[data-open-project]");
        for (let i = 0; i < (await triggers.count()); i++) {
          const t = triggers.nth(i);
          await t.click();
          const d = page.locator("#project-dialog");
          await page.waitForFunction(() => {
            const i = document.querySelector("[data-project-photo]");
            return i?.complete && i.naturalWidth > 0;
          });
          const m = await d.evaluate((e) => {
            const i = e.querySelector("img"),
              r = i.getBoundingClientRect(),
              b = e.getBoundingClientRect();
            return {
              natural: i.naturalWidth / i.naturalHeight,
              display: r.width / r.height,
              width: b.width,
              left: b.left,
              right: b.right,
              overflow: e.scrollWidth - e.clientWidth,
            };
          });
          assert.ok(Math.abs(m.natural - m.display) < 0.02);
          assert.ok(m.left >= 0 && m.right <= width + 1 && m.overflow <= 1);
          await page.keyboard.press("Escape");
          await d.waitFor({ state: "hidden" });
          assert.equal(
            await t.evaluate((e) => e === document.activeElement),
            true,
          );
        }
      },
    );
    await go("/services/");
    await check(
      "service disclosures open, close and remain exclusive",
      async () => {
        const cards = page.locator(".services-accordion details");
        assert.equal(await cards.count(), 4);
        await cards.nth(1).locator("summary").click();
        await page.waitForTimeout(350);
        assert.equal(
          await page.locator(".services-accordion details[open]").count(),
          1,
        );
        assert.equal(await cards.nth(1).getAttribute("open"), "");
        await cards.nth(1).locator("summary").press("Enter");
        await page.waitForTimeout(350);
        assert.equal(
          await page.locator(".services-accordion details[open]").count(),
          0,
        );
      },
    );
    for (const route of ["/contact/", "/for-architects/"]) {
      await go(route);
      await check(
        `${route} empty submission shows inline validation`,
        async () => {
          await page
            .getByRole("button", { name: "Send enquiry", exact: true })
            .click();
          assert.ok((await page.locator('[aria-invalid="true"]').count()) > 0);
          assert.equal(
            await page
              .locator('[name="name"]')
              .evaluate((e) => e === document.activeElement),
            true,
          );
        },
      );
      await check(
        `${route} keyboard select and stable touch/focus styling`,
        async () => {
          const select = page.locator('[name="role"]');
          await select.scrollIntoViewIfNeeded();
          const before = await select.evaluate(
            (e) => getComputedStyle(e).backgroundColor,
          );
          await select.focus();
          await page.keyboard.press("ArrowDown");
          await page.keyboard.press("Enter");
          await select.selectOption("Architect");
          const style = await select.evaluate((e) => {
            const s = getComputedStyle(e);
            return {
              bg: s.backgroundColor,
              outline: s.outlineStyle,
              shadow: s.boxShadow,
              tap: s.webkitTapHighlightColor,
            };
          });
          assert.equal(style.bg, before);
          assert.equal(style.outline, "none");
          assert.ok(!style.shadow.includes("0px 0px 0px 3px"));
          await page.screenshot({
            path: `${out}/${engine}-${width}-${route.replaceAll("/", "")}-select.png`,
          });
        },
      );
      await check(
        `${route} download brief preserves form entries`,
        async () => {
          await fill();
          const download = page.waitForEvent("download");
          await page
            .getByRole("button", { name: "Download brief", exact: true })
            .click();
          const d = await download;
          assert.equal(d.suggestedFilename(), "swastik-project-brief.txt");
          assert.equal(
            await page.locator('[name="name"]').inputValue(),
            "Quality Fixture",
          );
        },
      );
      await check(
        `${route} network failure and server rejection keep details and restore button`,
        async () => {
          await page.route("**/api/enquiries/", (r) =>
            r.fulfill({
              status: 503,
              contentType: "application/json",
              body: JSON.stringify({ message: "Fixture unavailable" }),
            }),
          );
          await page
            .getByRole("button", { name: "Send enquiry", exact: true })
            .click();
          await page.waitForFunction(
            () =>
              document.querySelector("#brief-message").textContent ===
              "Fixture unavailable",
          );
          assert.equal(
            await page.locator('[name="name"]').inputValue(),
            "Quality Fixture",
          );
          assert.equal(
            await page
              .getByRole("button", { name: "Send enquiry", exact: true })
              .isEnabled(),
            true,
          );
          await page.unroute("**/api/enquiries/");
        },
      );
    }
    await go("/process/");
    await check(
      "process phase controls update selection and scroll without header clipping",
      async () => {
        const phases = page.locator("[data-phase-switch]");
        assert.ok((await phases.count()) > 1);
        await phases.last().click();
        await page.waitForTimeout(300);
        assert.equal(await phases.last().getAttribute("aria-current"), "step");
        const rect = await page.locator(".stage-row.is-active").boundingBox();
        const h = await page.locator("[data-header]").boundingBox();
        assert.ok(rect.y >= h.height - 2);
      },
    );
    await check("no unexpected runtime exceptions", async () =>
      assert.deepEqual(errors, []),
    );
    await browser.close();
  }

process.exitCode = results.some((r) => !r.passed) ? 1 : 0;
