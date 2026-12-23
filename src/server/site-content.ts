import { getSecret } from "astro:env/server";
import {
  createPublishedContentReader,
  defaultContactPage,
  defaultSiteSettings,
  parseContactPage,
  parseSiteSettings,
} from "../lib/site-content";

const readSettings = createPublishedContentReader({
  path: "/api/site-setting",
  populate: ["serviceAreas", "navigation"],
  parse: parseSiteSettings,
  read: getSecret,
});
const readContact = createPublishedContentReader({
  path: "/api/contact-page",
  populate: ["image"],
  parse: parseContactPage,
  read: getSecret,
});

export async function getSiteSettings() {
  try {
    const published = await readSettings();
    if (published) return published;
  } catch {
    /* Retain the approved baseline during outages. */
  }
  return {
    ...defaultSiteSettings,
    phone: import.meta.env.PUBLIC_SWASTIK_PHONE?.trim() ?? "",
    email: import.meta.env.PUBLIC_SWASTIK_EMAIL?.trim() ?? "",
    whatsappNumber:
      import.meta.env.PUBLIC_SWASTIK_WHATSAPP_NUMBER?.trim() ?? "",
    instagramHandle:
      import.meta.env.PUBLIC_SWASTIK_INSTAGRAM_HANDLE?.trim() ?? "",
  };
}

export async function getContactPage() {
  try {
    return (await readContact()) ?? defaultContactPage;
  } catch {
    return defaultContactPage;
  }
}
