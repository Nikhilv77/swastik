import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import {
  createPublishedContentReader,
  defaultSiteSettings,
  defaultContactPage,
  parseSiteSettings,
  parseContactPage,
} from "../src/lib/site-content.ts";
import { verifyContentPreview } from "../src/lib/content-preview.ts";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { seedContent, editorialReadPermissions } = require("../cms/scripts/seed-content.cjs");

const config = {
  SWASTIK_CMS_URL: "https://cms.example.test",
  SWASTIK_CMS_READ_TOKEN: "fixture-only",
};
const read = (key) => config[key];

test("baseline content preserves existing copy and fixed navigation routes", () => {
  assert.equal(defaultContactPage.heading, "Let’s discuss");
  assert.equal(defaultSiteSettings.navigation.length, 6);
  assert.deepEqual(
    defaultSiteSettings.serviceAreas.map((area) => area.name),
    ["Mumbai", "Thane", "Navi Mumbai"],
  );
  assert.throws(() =>
    parseSiteSettings({
      ...defaultSiteSettings,
      navigation: Array(6).fill(defaultSiteSettings.navigation[0]),
    }),
  );
  assert.throws(() =>
    parseSiteSettings({ ...defaultSiteSettings, email: "invalid" }),
  );
});

test("CMS media retains dimensions and responsive variants within the configured origin", () => {
  const result = parseContactPage(
    {
      ...defaultContactPage,
      image: {
        url: "/uploads/full.webp",
        width: 1200,
        height: 800,
        formats: {
          small: { url: "/uploads/small.webp", width: 500 },
          unrelated: {
            url: "https://unrelated.example.test/file.webp",
            width: 700,
          },
        },
      },
    },
    config.SWASTIK_CMS_URL,
  );
  assert.equal(result.image.src, "https://cms.example.test/uploads/full.webp");
  assert.equal(result.image.width, 1200);
  assert.equal(
    result.image.srcset,
    "https://cms.example.test/uploads/small.webp 500w, https://cms.example.test/uploads/full.webp 1200w",
  );
  assert.throws(() =>
    parseContactPage(
      {
        ...defaultContactPage,
        image: {
          url: "https://elsewhere.example.test/x",
          width: 12,
          height: 12,
        },
      },
      config.SWASTIK_CMS_URL,
    ),
  );
});

test("published reads authenticate, request only published content and coalesce concurrent requests", async () => {
  let count = 0;
  let time = 0;
  const get = createPublishedContentReader({
    path: "/api/site-setting",
    populate: ["navigation"],
    read,
    now: () => time,
    parse: parseSiteSettings,
    fetcher: async (url, options) => {
      count++;
      assert.equal(url.searchParams.get("status"), "published");
      assert.equal(url.searchParams.get("populate[0]"), "navigation");
      assert.equal(options.headers.Authorization, "Bearer fixture-only");
      assert.equal(options.redirect, "error");
      return Response.json({ data: defaultSiteSettings });
    },
  });
  await Promise.all([get(), get(), get()]);
  assert.equal(count, 1);
  await get();
  assert.equal(count, 1);
  time += 3001;
  await get();
  assert.equal(count, 2);
});

test("unpublished content returns no override and provider errors are not treated as content", async () => {
  assert.equal(
    await createPublishedContentReader({
      path: "/",
      read: () => undefined,
      parse: parseSiteSettings,
    })(),
    null,
  );
  assert.equal(
    await createPublishedContentReader({
      path: "/",
      read,
      parse: parseSiteSettings,
      fetcher: async () => new Response("", { status: 404 }),
    })(),
    null,
  );
  for (const fetcher of [
    async () => new Response("", { status: 503 }),
    async () => Response.json({ data: { broken: true } }),
  ]) {
    await assert.rejects(
      createPublishedContentReader({
        path: "/",
        read,
        parse: parseSiteSettings,
        fetcher,
      })(),
    );
  }
});

test("content preview links select the signed model and expire after their configured lifetime", () => {
  const now = 1800000000000,
    expires = String(now + 60000),
    secret = "fixture-preview-secret";
  const params = new URLSearchParams({
    cmsPreview: "contact-page",
    id: "fixture",
    expires,
    signature: createHmac("sha256", secret)
      .update(`contact-page.fixture.${expires}`)
      .digest("hex"),
  });
  assert.deepEqual(verifyContentPreview(params, secret, now), {
    kind: "contact-page",
    id: "fixture",
  });
  assert.equal(verifyContentPreview(params, secret, now + 60001), null);
  assert.equal(verifyContentPreview(params, undefined, now), null);
  params.set("cmsPreview", "site-setting");
  assert.equal(verifyContentPreview(params, secret, now), null);
});

test("seeding preserves owner edits, stays draft by default and only imports public contact fields", async () => {
  const records = new Map();
  let published = 0;
  const app = {
    documents: (uid) => ({
      findFirst: async () => records.get(uid),
      create: async ({ data }) => {
        const record = { ...data, documentId: uid };
        records.set(uid, record);
        return record;
      },
      publish: async () => {
        published++;
      },
    }),
  };
  assert.equal(
    (
      await seedContent(app, {
        publicSettings: {
          phone: "+919999999999",
          SWASTIK_SMTP_PASSWORD: "not-content",
        },
      })
    ).created.length,
    2 + editorialReadPermissions.length,
  );
  const settings = records.get("api::site-setting.site-setting");
  assert.equal(settings.phone, "+919999999999");
  assert.equal("SWASTIK_SMTP_PASSWORD" in settings, false);
  settings.footerDescription = "Owner edit";
  assert.equal((await seedContent(app, { publish: true })).skipped.length, 2 + editorialReadPermissions.length);
  assert.equal(settings.footerDescription, "Owner edit");
  assert.equal(published, 0);
});
