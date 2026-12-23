// Run through npm run browser:check, against its isolated localhost preview server.
if (
  new URL(process.env.BROWSER_QA_ORIGIN ?? "http://127.0.0.1:4394").hostname !==
  "127.0.0.1"
)
  throw new Error("Browser checks require localhost");
import { chromium, webkit, devices } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
const out = ".local/browser-results",
  results = [];
for (const engine of [chromium, webkit])
  for (const width of [390, 1280]) {
    const b = await engine.launch();
    const c = await b.newContext({
      ...(width < 768 ? devices["iPhone 13"] : {}),
      viewport: { width, height: 844 },
      deviceScaleFactor: 1,
      reducedMotion: "no-preference",
    });
    const p = await c.newPage();
    p.setDefaultTimeout(8000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const check = async (name, fn) => {
      try {
        await fn();
        results.push({ engine: engine.name(), width, name, passed: true });
      } catch (e) {
        results.push({
          engine: engine.name(),
          width,
          name,
          passed: false,
          error: e.message,
        });
      }
      console.log(JSON.stringify(results.at(-1)));
      await fs.writeFile(
        `${out}/motion-report.json`,
        JSON.stringify(results, null, 2),
      );
    };
    const go = async (route) => {
      await p.goto(
        (process.env.BROWSER_QA_ORIGIN ?? "http://127.0.0.1:4394") + route,
        { waitUntil: "networkidle" },
      );
      await p.waitForFunction(() => !document.documentElement.dataset.intro);
      await p.evaluate(() => document.fonts.ready);
    };
    await go("/");
    await check("intro completes and releases page inert state", async () =>
      assert.equal(await p.locator("main").evaluate((e) => e.inert), false),
    );
    await check(
      "home motion starts, pauses, resumes and obeys live reduced-motion changes",
      async () => {
        const toggle = p.locator("[data-motion-toggle]");
        await toggle.waitFor();
        assert.equal(await toggle.textContent(), "Pause motion");
        const showcase = p.locator("[data-projects-swiper]");
        assert.equal(await showcase.evaluate(e => !!e.swiper?.autoplay.running), false);
        await p.locator(".rd-showcase").evaluate(section =>
          section.scrollIntoView({ behavior: "instant", block: "start" }));
        await p.waitForFunction(() =>
          document.querySelector("[data-projects-swiper]").swiper?.autoplay.running);
        await p.waitForFunction(() =>
          document.querySelector(".rd-projects-slide img").naturalWidth > 1);
        await toggle.click();
        assert.equal(await toggle.textContent(), "Resume motion");
        assert.equal(
          await p
            .locator("[data-projects-swiper]")
            .evaluate((e) => e.swiper.autoplay.running),
          false,
        );
        assert.equal(await p.locator(".lenis").count(), 0);
        assert.equal(await p.locator("#hero-title .word").count(), 0);
        await toggle.click();
        assert.equal(await toggle.textContent(), "Pause motion");
        assert.ok((await p.locator("#hero-title .word").count()) > 0);
        await p.emulateMedia({ reducedMotion: "reduce" });
        await p.waitForFunction(
          () => document.querySelector("[data-motion-toggle]").disabled,
        );
        assert.equal(
          await p
            .locator("[data-projects-swiper]")
            .evaluate((e) => e.swiper.autoplay.running),
          false,
        );
        assert.equal(await p.locator(".lenis").count(), 0);
        assert.equal(await p.locator("#hero-title .word").count(), 0);
        await p.emulateMedia({ reducedMotion: "no-preference" });
        await p.waitForFunction(
          () => !document.querySelector("[data-motion-toggle]").disabled,
        );
        assert.equal(await toggle.textContent(), "Pause motion");
      },
    );
    await check(
      "home slideshow pauses for keyboard focus in the showcase",
      async () => {
        const a = p.locator(".rd-showcase a").first();
        await a.focus();
        assert.equal(
          await p
            .locator("[data-projects-swiper]")
            .evaluate((e) => e.swiper.autoplay.running),
          false,
        );
        await p.locator("[data-motion-toggle]").focus();
      },
    );
    await check(
      "home modal scroll is independent from smooth page scrolling",
      async () => {
        await p.locator("[data-open-brief]").first().click();
        await p.waitForTimeout(350);
        const d = p.locator("#brief-dialog"),
          content = d.locator(".dialog-content");
        const before = await p.evaluate(() => scrollY);
        const canScroll = await content.evaluate(e => e.scrollHeight > e.clientHeight + 1);
        const box = await content.boundingBox();
        if (engine.name() === "webkit" && width < 768) {
          await content.focus();
          await p.keyboard.press("PageDown");
        } else {
          await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
          await p.mouse.wheel(0, 450);
        }
        await p.waitForTimeout(200);
        const after = await content.evaluate(e => ({ top: e.scrollTop, height: e.clientHeight,
          scrollHeight: e.scrollHeight, pageY: window.scrollY }));
        if (canScroll) assert.ok(after.top > 0, JSON.stringify(after));
        assert.ok(Math.abs(after.pageY - before) < 2, JSON.stringify({ before, ...after }));
        await p.keyboard.press("Escape");
        await d.waitFor({ state: "hidden" });
      },
    );
    await go("/process/");
    await check(
      "process honours reduced motion switched on after page load",
      async () => {
        assert.ok((await p.locator(".lenis").count()) > 0);
        await p.emulateMedia({ reducedMotion: "reduce" });
        await p.waitForTimeout(150);
        assert.equal(await p.locator(".lenis").count(), 0);
      },
    );
    await check(
      "process phase jump semantics match keyboard behaviour",
      async () => {
        const btn = p.locator("[data-phase-switch]").first();
        await btn.focus();
        const role = await btn.getAttribute("role");
        if (role === "tab") {
          await p.keyboard.press("ArrowRight");
          assert.equal(
            await p
              .locator("[data-phase-switch]")
              .nth(1)
              .evaluate((e) => e === document.activeElement),
            true,
          );
        } else assert.equal(await btn.evaluate((e) => e.tagName), "BUTTON");
      },
    );
    await check("motion runs without runtime errors", async () =>
      assert.deepEqual(errors, []),
    );
    await b.close();
  }

process.exitCode = results.some((r) => !r.passed) ? 1 : 0;
