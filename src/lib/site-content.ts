import { z } from "astro/zod";
import baseline from "../data/cms-baseline.json" with { type: "json" };

const text = (max = 200) => z.string().trim().min(1).max(max);
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((value) => value ?? "");
const pages = [
  "home",
  "architects",
  "services",
  "process",
  "projects",
  "about",
] as const;
const settingsSchema = z.object({
  brandName: text(80),
  brandDescriptorFirst: text(80),
  brandDescriptorSecond: text(80),
  primaryCtaLabel: text(80),
  footerDescription: text(300),
  footerExploreLabel: text(60),
  footerWorkLabel: text(60),
  contactLabel: text(60),
  copyrightText: text(120),
  whatsappLabel: text(40),
  phone: optionalText(40).refine(
    (value) => !value || /^\+?[\d\s().-]{7,40}$/.test(value),
  ),
  email: optionalText(254).refine(
    (value) => !value || z.email().safeParse(value).success,
  ),
  whatsappNumber: optionalText(15).refine(
    (value) => !value || /^[1-9]\d{6,14}$/.test(value),
  ),
  instagramHandle: optionalText(30).refine(
    (value) => !value || /^[a-z0-9._]{1,30}$/i.test(value),
  ),
  serviceAreas: z
    .array(z.object({ name: text(100) }))
    .min(1)
    .max(20),
  navigation: z
    .array(z.object({ page: z.enum(pages), label: text(60) }))
    .length(6)
    .refine((items) => new Set(items.map((item) => item.page)).size === 6),
  defaultSeoTitle: text(120),
  defaultSeoDescription: text(320),
});
const mediaSchema = z.object({
  url: text(2000),
  width: z.number().positive(),
  height: z.number().positive(),
  alternativeText: z.string().nullish(),
  formats: z.record(z.string(), z.unknown()).nullish(),
});
const contactSchema = z.object({
  heading: text(100),
  headingEmphasis: text(100),
  introduction: text(600),
  serviceAreasPrefix: text(100),
  architectsLinkLabel: text(80),
  instagramLinkLabel: text(80),
  whatsappMessage: text(600),
  imageAlt: text(300),
  seoTitle: text(120),
  seoDescription: optionalText(320),
  image: mediaSchema.nullish(),
});

export type SiteSettings = z.infer<typeof settingsSchema>;
export type CmsImage = {
  src: string;
  width: number;
  height: number;
  srcset?: string;
  alt?: string;
};
export type ContactPageContent = Omit<
  z.infer<typeof contactSchema>,
  "image"
> & { image?: CmsImage };
export const defaultSiteSettings = settingsSchema.parse(baseline.siteSettings);
export const defaultContactPage: ContactPageContent = {
  ...contactSchema.parse(baseline.contactPage),
  image: undefined,
};

export function parseSiteSettings(value: unknown): SiteSettings {
  return settingsSchema.parse(value);
}

export function parseContactPage(
  value: unknown,
  origin: string,
): ContactPageContent {
  const { image, ...content } = contactSchema.parse(value);
  return { ...content, image: parseCmsImage(image, origin) };
}

export function parseCmsImage(value: unknown, origin: string): CmsImage | undefined {
  const image = mediaSchema.nullish().parse(value);
  if (!image) return undefined;
  const url = new URL(image.url, origin);
  if (
    url.origin !== new URL(origin).origin ||
    url.username ||
    url.password ||
    !/^https?:$/.test(url.protocol)
  ) {
    throw new Error("CMS image must use the configured media origin");
  }
  const sources = new Map<number, string>();
  for (const format of Object.values(image.formats ?? {})) {
    const result = z
      .object({ url: text(2000), width: z.number().positive() })
      .safeParse(format);
    if (!result.success || result.data.width >= image.width) continue;
    const variant = new URL(result.data.url, origin);
    if (variant.origin !== url.origin || variant.username || variant.password)
      continue;
    sources.set(result.data.width, variant.href);
  }
  sources.set(image.width, url.href);
  return {
    src: url.href,
    width: image.width,
    height: image.height,
    alt: image.alternativeText ?? undefined,
    srcset: [...sources].sort(([a], [b]) => a - b)
      .map(([width, src]) => `${src} ${width}w`).join(", "),
  };
}

// A separate reader per model coalesces concurrent requests and bounds caching.
// Failed reads are never cached as content; drafts never enter this reader.
export function createPublishedContentReader<T>({
  path,
  populate,
  parse,
  read,
  fetcher = fetch,
  now = Date.now,
  cacheMs = 3000,
  timeoutMs = 3000,
}: {
  path: string;
  populate?: string[];
  parse: (value: unknown, origin: string) => T;
  read: (key: string) => string | undefined;
  fetcher?: typeof fetch;
  now?: () => number;
  cacheMs?: number;
  timeoutMs?: number;
}) {
  let cached: { key: string; value: T | null; expires: number } | undefined;
  let pending: { key: string; value: Promise<T | null> } | undefined;
  return async (): Promise<T | null> => {
    const originValue = read("SWASTIK_CMS_URL");
    if (!originValue) return null;
    const origin = new URL(originValue);
    if (
      !["http:", "https:"].includes(origin.protocol) ||
      origin.username ||
      origin.password
    )
      throw new Error("Invalid CMS origin");
    const token = read("SWASTIK_CMS_READ_TOKEN");
    if (!token) throw new Error("Configure the private CMS read token");
    const key = `${origin.origin}:${token}`;
    if (cached?.key === key && cached.expires > now()) return cached.value;
    if (pending?.key === key) return pending.value;
    const request = async () => {
      const url = new URL(path, origin.origin);
      url.searchParams.set("status", "published");
      populate?.forEach((field, index) =>
        url.searchParams.set(`populate[${index}]`, field),
      );
      const response = await fetcher(url, {
        headers: { Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(timeoutMs),
        redirect: "error",
      });
      let value: T | null = null;
      if (response.status !== 404) {
        if (!response.ok)
          throw new Error("CMS content temporarily unavailable");
        const body = z
          .object({ data: z.unknown().nullable() })
          .parse(await response.json());
        if (body.data !== null) value = parse(body.data, origin.origin);
      }
      cached = { key, value, expires: now() + cacheMs };
      return value;
    };
    const promise = request();
    pending = { key, value: promise };
    try {
      return await promise;
    } finally {
      if (pending?.value === promise) pending = undefined;
    }
  };
}
