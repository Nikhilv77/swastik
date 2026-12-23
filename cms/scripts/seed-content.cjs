const baseline = require("../../src/data/cms-baseline.json");
const editorialPages = require("../src/editorial-pages.json");
const editorialEntries = Object.entries(editorialPages).map(([kind, page]) => [
  `api::${kind}.${kind}`, page.copy,
]);
const editorialReadPermissions = editorialEntries.map(([uid]) => `${uid}.find`);

// Create missing records only. Re-running this never overwrites owner edits or
// publishes existing drafts. Publishing new baseline records is opt-in.
async function seedContent(
  strapi,
  { publicSettings = {}, publish = false } = {},
) {
  const created = [];
  const skipped = [];
  const settings = structuredClone(baseline.siteSettings);
  for (const key of ["phone", "email", "whatsappNumber", "instagramHandle"]) {
    if (typeof publicSettings[key] === "string")
      settings[key] = publicSettings[key].trim();
    if (!settings[key]) delete settings[key];
  }
  for (const [uid, data] of [
    ["api::site-setting.site-setting", settings],
    ["api::contact-page.contact-page", structuredClone(baseline.contactPage)],
    ...editorialEntries.map(([uid, copy]) => [uid, structuredClone(copy)]),
  ]) {
    const service = strapi.documents(uid);
    const existing = await service.findFirst({ status: "draft" });
    if (existing) {
      skipped.push(uid);
      continue;
    }
    const record = await service.create({ data });
    if (publish) await service.publish({ documentId: record.documentId });
    created.push(uid);
  }
  return { created, skipped };
}

module.exports = { seedContent, editorialReadPermissions };
