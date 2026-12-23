import { createHmac, timingSafeEqual } from 'node:crypto';
import { getSecret } from 'astro:env/server';
import { z } from 'astro/zod';

const projectSlug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const documentIdPattern = /^[a-z0-9]{1,64}$/;
const previewLifetime = 10 * 60 * 1000;
const projectImageSchema = z.object({
  url: z.string(),
  alternativeText: z.string().nullish(),
  caption: z.string().nullish(),
  width: z.number().int().positive().nullish(),
  height: z.number().int().positive().nullish(),
  formats: z.unknown().optional(),
});
const projectSchema = z.object({
  title: z.string().trim().min(1),
  slug: z.string().regex(projectSlug),
  summary: z.string().trim().min(1),
  projectStage: z.enum(['concept', 'in-progress', 'completed']),
  scope: z.string().nullish(),
  swastikRole: z.string().nullish(),
  coverCaption: z.string().nullish(),
  cover: projectImageSchema.nullish(),
  projectType: z.string().trim().nullish(),
  location: z.string().trim().nullish(),
  executionChallenges: z.string().trim().nullish(),
  gallery: z.array(projectImageSchema).nullish(),
});
const coverFormats = z.record(z.string(), z.unknown());
const coverVariant = z.object({
  url: z.string().min(1),
  width: z.number().int().positive(),
});

export type PortfolioProject = z.infer<typeof projectSchema>;
export const projectStageLabels = { concept: 'Architectural concept', 'in-progress': 'In progress', completed: 'Completed project' } as const;

export function projectCoverSrcset(cover: NonNullable<PortfolioProject['cover']>) {
  const formats = coverFormats.safeParse(cover.formats);
  if (!cover.width || !formats.success) return undefined;

  const original = new URL(cover.url);
  const sources = new Map<number, string>();
  for (const format of Object.values(formats.data)) {
    const variant = coverVariant.safeParse(format);
    if (!variant.success || variant.data.width >= cover.width) continue;

    const image = URL.parse(variant.data.url, original.origin);
    if (image?.origin === original.origin && !image.username && !image.password) {
      sources.set(variant.data.width, image.href);
    }
  }
  if (!sources.size) return undefined;

  sources.set(cover.width, original.href);
  return [...sources].sort(([a], [b]) => a - b).map(([width, url]) => `${url} ${width}w`).join(', ');
}

export function getCmsOrigin() {
  const value = getSecret('SWASTIK_CMS_URL');
  if (!value) return undefined;
  const url = new URL(value);
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) {
    throw new Error('SWASTIK_CMS_URL must be an HTTP or HTTPS origin.');
  }
  return url.origin;
}

async function readProjects(path: string, query: URLSearchParams, origin: string, includeGallery = false) {
  const token = getSecret('SWASTIK_CMS_READ_TOKEN');
  if (!token) throw new Error('SWASTIK_CMS_READ_TOKEN is required when the CMS is enabled.');
  query.set('populate[0]', 'cover');
  if (includeGallery) query.set('populate[1]', 'gallery');
  const url = new URL(path, origin);
  url.search = query.toString();
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(5000),
    redirect: 'error',
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Project CMS returned HTTP ${response.status}.`);
  return response.json() as Promise<unknown>;
}

function parseProject(input: unknown, origin: string): PortfolioProject {
  const project = projectSchema.parse(input);
  if (project.cover) {
    const image = new URL(project.cover.url, origin);
    if (image.origin !== origin || image.username || image.password) {
      throw new Error('Project images must come from the configured CMS.');
    }
    project.cover.url = image.href;
  }
  if (project.gallery) {
    project.gallery = project.gallery.flatMap(photo => {
      const image = URL.parse(photo.url, origin);
      if (!image || image.origin !== origin || image.username || image.password) return [];
      return [{ ...photo, url: image.href }];
    });
  }
  return project;
}

const projectListSchema = z.object({
  data: z.array(z.unknown()),
  meta: z.object({ pagination: z.object({ pageCount: z.number().int().nonnegative() }) }),
});

export async function listPublishedProjects() {
  const origin = getCmsOrigin();
  if (!origin) return [];
  const projects: PortfolioProject[] = [];
  const query = new URLSearchParams({ status: 'published', sort: 'publishedAt:desc,slug:asc', 'pagination[pageSize]': '50' });
  let page = 1;
  let pageCount = 1;
  while (page <= pageCount) {
    query.set('pagination[page]', String(page));
    const result = projectListSchema.parse(await readProjects('/api/portfolio-projects', query, origin));
    projects.push(...result.data.map(project => parseProject(project, origin)));
    pageCount = result.meta.pagination.pageCount;
    page += 1;
  }
  return projects;
}

export async function findPublishedProject(slug: string) {
  const origin = getCmsOrigin();
  if (!origin || !projectSlug.test(slug)) return null;
  const query = new URLSearchParams({ status: 'published', 'filters[slug][$eq]': slug, 'pagination[pageSize]': '1' });
  const result = projectListSchema.parse(await readProjects('/api/portfolio-projects', query, origin, true));
  return result.data.length ? parseProject(result.data[0], origin) : null;
}

export function verifyProjectPreview(query: URLSearchParams) {
  const secret = getSecret('SWASTIK_CMS_PREVIEW_SECRET');
  const id = query.get('id') ?? '';
  const expires = query.get('expires') ?? '';
  const signature = query.get('signature') ?? '';
  if (!secret || !documentIdPattern.test(id) || !/^\d{13}$/.test(expires) || !/^[a-f0-9]{64}$/.test(signature)) return null;
  const remaining = Number(expires) - Date.now();
  if (remaining <= 0 || remaining > previewLifetime) return null;
  const expected = createHmac('sha256', secret).update(`${id}.${expires}`).digest();
  return timingSafeEqual(expected, Buffer.from(signature, 'hex')) ? id : null;
}

export async function findDraftProject(id: string, origin: string) {
  const query = new URLSearchParams({ status: 'draft' });
  const result = await readProjects(`/api/portfolio-projects/${id}`, query, origin, true);
  if (result === null) return null;
  return parseProject(z.object({ data: z.unknown() }).parse(result).data, origin);
}
