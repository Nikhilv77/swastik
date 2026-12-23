export { verifyContentPreview } from "../lib/content-preview";
import { getSecret } from "astro:env/server";
import { parseContactPage, parseSiteSettings } from "../lib/site-content";
import { editorialPages, parseEditorialPage, type EditorialKind } from "../lib/editorial";

export async function readContentDraft(
  kind: "site-setting" | "contact-page" | EditorialKind,
  id: string,
) {
  const value = getSecret("SWASTIK_CMS_URL");
  const token = getSecret("SWASTIK_CMS_READ_TOKEN");
  if (!value || !token) throw new Error("Configure the CMS connection");
  const origin = new URL(value);
  if (
    !["http:", "https:"].includes(origin.protocol) ||
    origin.username ||
    origin.password
  )
    throw new Error("Invalid CMS origin");
  const url = new URL(`/api/${kind}`, origin.origin);
  url.searchParams.set("status", "draft");
  const populate = kind === "site-setting" ? ["navigation", "serviceAreas"]
    : kind === "contact-page" ? ["image"] : editorialPages[kind].images;
  populate.forEach((field, index) =>
    url.searchParams.set(`populate[${index}]`, field),
  );
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
    redirect: "error",
    signal: AbortSignal.timeout(3000),
  });
  if (!response.ok) throw new Error("Draft unavailable");
  const result = await response.json();
  if (result?.data?.documentId !== id) throw new Error("Draft unavailable");
  if (kind === "site-setting") return { settings: parseSiteSettings(result.data) };
  if (kind === "contact-page") return { contact: parseContactPage(result.data, origin.origin) };
  return { editorial: { kind, content: parseEditorialPage(kind, result.data, origin.origin) } };
}
