// Run through npm run browser:check, against its isolated localhost preview server.
if (
  new URL(process.env.BROWSER_QA_ORIGIN ?? "http://127.0.0.1:4394").hostname !==
  "127.0.0.1"
)
  throw new Error("Browser checks require localhost");
import { chromium, webkit, devices } from "playwright";
import AxeBuilder from "@axe-core/playwright";
import fs from "node:fs/promises";
import path from "node:path";
const origin = process.env.BROWSER_QA_ORIGIN ?? "http://127.0.0.1:4394";
const out = path.resolve(".local/browser-results");
await fs.mkdir(out, { recursive: true });
const routes = [
  "/",
  "/for-architects/",
  "/services/",
  "/process/",
  "/projects/",
  "/about/",
  "/contact/",
];
const configurations = [
  ...[320, 390, 768, 1280, 1920].map((width) => ({
    engine: "chromium",
    width,
    height: width < 768 ? 844 : width === 1920 ? 1080 : 900,
  })),
  ...[390, 1280].map((width) => ({
    engine: "webkit",
    width,
    height: width === 390 ? 844 : 900,
  })),
];
const report = [];
for (const config of configurations) {
  const browser = await { chromium, webkit }[config.engine].launch({
    headless: true,
  });
  const context = await browser.newContext({
    ...(config.width < 768 ? devices["iPhone 13"] : {}),
    viewport: { width: config.width, height: config.height },
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
  });
  for (const route of routes) {
    const page = await context.newPage();
    const errors = [];
    const failed = [];
    const onError = (e) => errors.push(e.message);
    const onFailed = (r) =>
      failed.push({ url: r.url(), failure: r.failure()?.errorText });
    page.on("pageerror", onError);
    page.on("requestfailed", onFailed);
    const response = await page.goto(origin + route, {
      waitUntil: "networkidle",
    });
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(async () => {
      for (let y = 0; y < document.documentElement.scrollHeight; y += 700) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 25));
      }
      window.scrollTo(0, 0);
    });
    await page.waitForLoadState('networkidle');
    const metrics = await page.evaluate(() => ({
      width: innerWidth,
      client: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
      pageHeight: document.documentElement.scrollHeight,
      h1: document.querySelectorAll("h1").length,
      brokenImages: [...document.images]
        .filter((i) => i.currentSrc && i.complete && !i.naturalWidth)
        .map((i) => i.currentSrc),
      smallText: [...document.querySelectorAll("h1,h2,h3,p,label,button,a")]
        .filter((e) => {
          const r = e.getBoundingClientRect();
          return (
            r.width > 0 &&
            r.height > 0 &&
            parseFloat(getComputedStyle(e).fontSize) < 12
          );
        })
        .map((e) => ({
          tag: e.tagName,
          text: e.textContent.trim().slice(0, 60),
          size: getComputedStyle(e).fontSize,
        }))
        .slice(0, 15),
    }));
    let violations = [];
    if (config.engine === "chromium" && [390, 1280].includes(config.width)) {
      const axe = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      violations = axe.violations.map((v) => ({
        id: v.id,
        impact: v.impact,
        description: v.description,
        help: v.help,
        nodes: v.nodes
          .map((n) => ({ target: n.target, summary: n.failureSummary }))
          .slice(0, 15),
      }));
    }
    const name = `${config.engine}-${config.width}-${route === "/" ? "home" : route.replaceAll("/", "")}`;
    await page.screenshot({
      path: path.join(out, name + ".png"),
      fullPage: true,
      animations: "disabled",
    });
    report.push({
      name,
      ...config,
      route,
      status: response.status(),
      metrics,
      errors,
      failed,
      violations,
    });
    await fs.writeFile(
      path.join(out, "layout-report.json"),
      JSON.stringify(report, null, 2),
    );
    console.log(
      JSON.stringify({
        name,
        status: response.status(),
        overflow: metrics.scrollWidth - metrics.client,
        errors: errors.length,
        brokenImages: metrics.brokenImages.length,
        axe: violations.map((v) => v.id),
      }),
    );
    page.off("pageerror", onError);
    page.off("requestfailed", onFailed);
    await page.close();
  }
  await browser.close();
}

process.exitCode = report.some(
  (r) =>
    r.status !== 200 ||
    r.errors.length ||
    r.failed.length ||
    r.violations.length ||
    r.metrics.brokenImages.length ||
    r.metrics.scrollWidth > r.metrics.client + 1,
)
  ? 1
  : 0;
