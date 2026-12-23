// Real Strapi integration using a disposable SQLite database and upload folder.
// No owner accounts, production data or SMTP delivery are used.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import path from "node:path";
import fs from "node:fs/promises";
import { randomBytes, createHmac } from "node:crypto";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:net";
import { chromium } from "playwright";

const root = fileURLToPath(new URL("../", import.meta.url));
const cmsDir = path.join(root, "cms");
const require = createRequire(path.join(cmsDir, "package.json"));
const { createStrapi, compileStrapi } = require("@strapi/strapi");
const { seedContent, editorialReadPermissions } = require(path.join(cmsDir, "scripts/seed-content.cjs"));
const fixture = path.join(root, ".local", `cms-foundation-${Date.now()}`);
await fs.mkdir(path.join(fixture, "public/uploads"), {
  recursive: true,
  mode: 0o700,
});
const freePort = async () => {
  const server = createServer();
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const port = server.address().port;
  await new Promise((resolve) => server.close(resolve));
  return port;
};
const cmsPort = await freePort(),
  webPort = await freePort();
const cmsOrigin = `http://127.0.0.1:${cmsPort}`,
  webOrigin = `http://127.0.0.1:${webPort}`;
const secret = randomBytes(32).toString("hex");
Object.assign(process.env, {
  NODE_ENV: "production",
  HOST: "127.0.0.1",
  PORT: String(cmsPort),
  DATABASE_CLIENT: "sqlite",
  DATABASE_FILENAME: path.join(fixture, "data.db"),
  CMS_PUBLIC_DIR: path.join(fixture, "public"),
  STRAPI_TELEMETRY_DISABLED: "true",
  SWASTIK_CMS_PREVIEW_SECRET: secret,
  SWASTIK_PREVIEW_SITE_URL: webOrigin,
  APP_KEYS: [1, 2].map(() => randomBytes(32).toString("hex")).join(","),
});
for (const key of [
  "ADMIN_JWT_SECRET",
  "API_TOKEN_SALT",
  "TRANSFER_TOKEN_SALT",
  "ENCRYPTION_KEY",
  "JWT_SECRET",
])
  process.env[key] = randomBytes(32).toString("hex");
process.chdir(cmsDir);
let app, web;
const results = [];
const record = (name) => {
  results.push(name);
  console.log(`PASS ${name}`);
};
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const contactUid = "api::contact-page.contact-page",
  settingsUid = "api::site-setting.site-setting";
try {
  app = createStrapi({ ...(await compileStrapi()), open: false });
  await app.load();
  assert.equal((await seedContent(app)).created.length, 2 + editorialReadPermissions.length);
  assert.equal((await seedContent(app)).skipped.length, 2 + editorialReadPermissions.length);
  record("baseline import is idempotent and creates drafts");
  const contact = await app
    .documents(contactUid)
    .findFirst({ status: "draft" });
  const settings = await app
    .documents(settingsUid)
    .findFirst({ status: "draft" });
  const fixturePassword = `Fixture1!${randomBytes(20).toString("hex")}`;
  await app
    .service("admin::user")
    .createFirstAdmin({
      firstname: "Fixture",
      lastname: "Owner",
      email: "cms-owner@example.test",
      password: fixturePassword,
    });
  const token = await app
    .service("admin::api-token")
    .create({
      kind: "content-api",
      name: "Disposable website reader",
      description: "CMS foundation fixture only",
      type: "custom",
      lifespan: null,
      permissions: [
        `${contactUid}.find`,
        `${settingsUid}.find`,
        ...editorialReadPermissions,
        "api::portfolio-project.portfolio-project.find",
        "api::portfolio-project.portfolio-project.findOne",
      ],
    });
  await app.start();
  assert.equal((await fetch(`${cmsOrigin}/api/contact-page`)).status, 401);
  record("CMS content API is not public");
  web = spawn(process.execPath, [path.join(root, "dist/server/entry.mjs")], {
    cwd: root,
    env: {
      ...process.env,
      PORT: String(webPort),
      SWASTIK_CMS_URL: cmsOrigin,
      SWASTIK_CMS_READ_TOKEN: token.accessKey,
      SWASTIK_ENQUIRY_MODE: "preview",
    },
    stdio: ["ignore", "ignore", "pipe"],
  });
  let ready = false;
  for (let i = 0; i < 60; i++) {
    try {
      ready = (await fetch(webOrigin, { signal: AbortSignal.timeout(1000) }))
        .ok;
    } catch {}
    if (ready) break;
    await pause(100);
  }
  assert.ok(ready, "website fixture starts");
  const html = async (route = "/contact/") => {
    const response = await fetch(webOrigin + route);
    assert.equal(response.status, 200);
    return response.text();
  };
  const eventually = async (text, route = "/contact/") => {
    for (let i = 0; i < 50; i++) {
      const body = await html(route);
      if (body.includes(text)) return body;
      await pause(100);
    }
    assert.fail(`Published content did not appear: ${text}`);
  };
  await app
    .documents(contactUid)
    .update({
      documentId: contact.documentId,
      data: {
        heading: "Private contact fixture",
        seoTitle: "Contact fixture SEO",
      },
    });
  assert.ok(!(await html()).includes("Private contact fixture"));
  record("unpublished Contact copy does not appear publicly");
  const preview = (kind, id, route = "/contact/") => {
    const expires = String(Date.now() + 60000);
    const signature = createHmac("sha256", secret)
      .update(`${kind}.${id}.${expires}`)
      .digest("hex");
    return (
      route + "?" +
      new URLSearchParams({ cmsPreview: kind, id, expires, signature })
    );
  };
  let response = await fetch(
    webOrigin + preview("contact-page", contact.documentId),
  );
  let body = await response.text();
  assert.equal(response.status, 200);
  assert.ok(body.includes("Private contact fixture"));
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.ok(response.headers.get("x-robots-tag").includes("noindex"));
  assert.ok(body.includes('data-cms-preview="true"'));
  assert.ok(!body.includes('rel="canonical"'));
  assert.equal(
    (await fetch(webOrigin + "/contact/?cmsPreview=contact-page")).status,
    403,
  );
  record(
    "draft preview is private, uncached, noindex and disables form delivery",
  );
  await app.documents(contactUid).publish({ documentId: contact.documentId });
  body = await eventually("Private contact fixture");
  assert.ok(body.includes("<title>Contact fixture SEO</title>"));
  record("published Contact text and SEO update without a website rebuild");
  const imageFile = path.join(fixture, "fixture.webp");
  await fs.copyFile(
    path.join(root, "public/images/contact-v2-640.webp"),
    imageFile,
  );
  const files = await app
    .plugin("upload")
    .service("upload")
    .upload({
      data: {
        fileInfo: {
          name: "Foundation fixture",
          alternativeText: "Fixture image",
        },
      },
      files: {
        filepath: imageFile,
        originalFilename: "fixture.webp",
        mimetype: "image/webp",
        size: (await fs.stat(imageFile)).size,
      },
    });
  await app
    .documents(contactUid)
    .update({
      documentId: contact.documentId,
      data: { image: files[0].id, imageAlt: "CMS fixture image" },
    });
  await app.documents(contactUid).publish({ documentId: contact.documentId });
  body = await eventually("CMS fixture image");
  assert.ok(body.includes(`${cmsOrigin}/uploads/`));
  assert.equal((await fetch(new URL(files[0].url, cmsOrigin))).status, 200);
  record(
    "uploaded Contact image and alt text appear with a reachable media URL",
  );
  const pages = require(path.join(root, "cms/src/editorial-pages.json"));
  for (const [kind, model] of Object.entries(pages)) {
    const documents = app.documents(`api::${kind}.${kind}`);
    const { documentId } = await documents.findFirst({ status: "draft" });
    const draftText = `Editorial fixture for ${model.label}`;
    const heading = kind === "home-page" ? "heroLineOne" : "heroHeading";
    await documents.update({ documentId, data: { [heading]: draftText, heroImage: files[0].id } });
    assert.ok(!(await html(model.route)).includes(draftText));
    const draft = await fetch(webOrigin + preview(kind, documentId, model.route));
    assert.equal(draft.status, 200);
    assert.equal(draft.headers.get("cache-control"), "no-store");
    assert.ok((await draft.text()).includes(draftText));
    assert.equal((await fetch(webOrigin + preview(kind, documentId))).status, 403);
    await documents.publish({ documentId });
    const published = await eventually(draftText, model.route);
    assert.ok(published.includes(`${cmsOrigin}/uploads/`));
    record(`${model.label} supports published copy, image replacement and isolated draft preview`);
  }
  const portfolio = app.documents("api::portfolio-project.portfolio-project");
  const projectDraft = await portfolio.create({ data: {
    title: "Portfolio expansion fixture", slug: "portfolio-expansion-fixture",
    summary: "Approved fixture description", projectStage: "completed", projectType: "Residential",
    location: "Fixture location", executionChallenges: "Fixture execution challenge", gallery: [files[0].id],
  } });
  await portfolio.publish({ documentId: projectDraft.documentId });
  const projectPage = await html("/projects/portfolio-expansion-fixture/");
  assert.ok(projectPage.includes("Fixture location"));
  assert.ok(projectPage.includes("Fixture execution challenge"));
  assert.ok(projectPage.includes("Project photos") && projectPage.includes(`${cmsOrigin}/uploads/`));
  record("portfolio entries render the additional project information and gallery");
  await app.documents(settingsUid).update({
    documentId: settings.documentId,
    data: {
      footerDescription: "Published shared footer fixture",
      phone: "+919999999999",
      email: "cms-fixture@example.test",
      whatsappNumber: "919999999999",
      serviceAreas: [{ name: "Fixture city" }],
    },
  });
  await app.documents(settingsUid).publish({ documentId: settings.documentId });
  await eventually("Published shared footer fixture");
  for (const route of [
    "/",
    "/for-architects/",
    "/services/",
    "/process/",
    "/projects/",
    "/about/",
    "/contact/",
  ]) {
    assert.ok((await html(route)).includes("Published shared footer fixture"));
  }
  body = await html();
  assert.ok(body.includes("cms-fixture@example.test"));
  assert.ok(body.includes("Fixture city"));
  assert.ok(body.includes("https://wa.me/919999999999"));
  record(
    "shared footer, contacts, areas and WhatsApp update across all seven routes",
  );
  await app
    .documents(settingsUid)
    .update({
      documentId: settings.documentId,
      data: { brandName: "Private brand fixture" },
    });
  body = await (
    await fetch(webOrigin + preview("site-setting", settings.documentId))
  ).text();
  assert.ok(body.includes("Private brand fixture"));
  assert.ok(!(await html()).includes("Private brand fixture"));
  record(
    "settings drafts preview independently without changing the public brand",
  );
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(`${cmsOrigin}/admin/auth/login`);
    await page.locator('input[name="email"]').fill("cms-owner@example.test");
    await page.locator('input[name="password"]').fill(fixturePassword);
    await page.getByRole("button", { name: "Login", exact: true }).click();
    await page.waitForURL((url) => !url.pathname.includes("/auth/"), {
      timeout: 15000,
    });
    await page.goto(
      `${cmsOrigin}/admin/content-manager/single-types/${contactUid}?status=draft`,
    );
    const draftTab = page.getByRole("tab", { name: "Draft", exact: true });
    if (await draftTab.count()) await draftTab.click();
    const heading = page.locator('input[name="heading"]');
    await heading.waitFor();
    const skipTour = page.getByRole("button", { name: "Skip", exact: true });
    try {
      await skipTour.waitFor({ state: "visible", timeout: 2000 });
      await skipTour.click();
    } catch {
      /* The first-login tour is not shown on every Strapi setup. */
    }
    await page.screenshot({
      path: path.join(root, ".local/cms-fixture-editor.png"),
      fullPage: true,
    });
    assert.equal(await heading.inputValue(), "Private contact fixture");
    await heading.fill("Saved from CMS editor fixture");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    let saved = false;
    for (let i = 0; i < 50; i++) {
      saved =
        (await app.documents(contactUid).findFirst({ status: "draft" }))
          .heading === "Saved from CMS editor fixture";
      if (saved) break;
      await pause(100);
    }
    await page.screenshot({
      path: path.join(root, ".local/cms-fixture-editor.png"),
      fullPage: true,
    });
    assert.ok(saved, "the CMS editor saved the draft");
    assert.ok(!(await html()).includes("Saved from CMS editor fixture"));
    record(
      "owner can log in and save a Contact draft through the real CMS editor",
    );
    await page.getByText("Open preview", { exact: true }).click();
    // Strapi can show the preview in an embedded frame or a separate tab.
    let previewTarget;
    for (let i = 0; i < 100; i++) {
      previewTarget =
        context
          .pages()
          .find((candidate) => candidate.url().startsWith(webOrigin)) ??
        page.frames().find((frame) => frame.url().startsWith(webOrigin));
      if (previewTarget) break;
      await pause(100);
    }
    assert.ok(previewTarget, "CMS opens the website draft preview");
    await previewTarget.waitForLoadState("networkidle");
    assert.ok(
      (await previewTarget.locator("body").innerText()).includes(
        "Saved from CMS editor fixture",
      ),
    );
    assert.equal(
      await previewTarget
        .getByRole("button", { name: "Send enquiry", exact: true })
        .isDisabled(),
      true,
    );
    record(
      "CMS Open preview renders the saved draft and keeps enquiry submission disabled",
    );
    const editor = await context.newPage();
    for (const [kind, model] of Object.entries(pages)) {
      await editor.goto(`${cmsOrigin}/admin/content-manager/single-types/api::${kind}.${kind}?status=draft`);
      const name = kind === "home-page" ? "heroLineOne" : "heroHeading";
      const input = editor.locator(`input[name="${name}"]`);
      await input.waitFor();
      assert.equal(await input.inputValue(), `Editorial fixture for ${model.label}`);
    }
    record("all six migrated page editors display their populated content fields");
    await editor.getByRole("link", { name: "Media Library", exact: true }).click();
    await editor.waitForURL("**/admin/plugins/upload**");
    await editor.getByText("Foundation fixture", { exact: true }).first().waitFor();
    assert.match(await editor.title(), /Media Library/);
    record("the Media Library opens from the sidebar and displays uploaded assets");
  } finally {
    await browser.close();
  }
  await app
    .documents(contactUid)
    .update({
      documentId: contact.documentId,
      data: { heading: "Private contact fixture" },
    });
  assert.equal((await seedContent(app)).skipped.length, 2 + editorialReadPermissions.length);
  assert.equal(
    (await app.documents(contactUid).findFirst({ status: "draft" })).heading,
    "Private contact fixture",
  );
  record("rerunning the import preserves edited content");
  await app.documents(contactUid).unpublish({ documentId: contact.documentId });
  await eventually("Let’s discuss");
  assert.ok(!(await html()).includes("Private contact fixture"));
  record("unpublishing Contact restores the approved baseline");
  await app.destroy();
  app = undefined;
  await eventually("Interior execution for architects and designers.");
  record(
    "CMS outage retains a working Contact page and baseline shared content",
  );
  await fs.writeFile(
    path.join(root, ".local/cms-foundation-integration.json"),
    JSON.stringify({ passed: true, checks: results }, null, 2),
  );
} finally {
  if (web && web.exitCode === null) {
    const stopped = once(web, "exit");
    web.kill("SIGTERM");
    await stopped;
  }
  if (app) await app.destroy();
}
