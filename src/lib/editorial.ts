import pages from '../../cms/src/editorial-pages.json' with { type: 'json' };
import { parseCmsImage, type CmsImage } from './site-content.ts';

export { pages as editorialPages };
export type EditorialKind = keyof typeof pages;
export type EditorialPage<K extends EditorialKind> = {
  copy: (typeof pages)[K]['copy'];
  images: Partial<Record<string, CmsImage>>;
};

export function isEditorialKind(kind: unknown): kind is EditorialKind {
  return typeof kind === 'string' && Object.hasOwn(pages, kind);
}

export function parseEditorialPage<K extends EditorialKind>(
  kind: K, input: unknown, origin: string,
): EditorialPage<K> {
  const model = pages[kind];
  const fields = input && typeof input === 'object' ? input as Record<string, unknown> : {};
  const copy = { ...model.copy };
  for (const key of Object.keys(copy) as (keyof typeof copy)[]) {
    const value = fields[String(key)];
    if (typeof value === 'string' && value.trim() && value.length <= 600) {
      Object.assign(copy, { [key]: value.trim() });
    }
  }

  const images: EditorialPage<K>['images'] = {};
  for (const key of model.images) {
    try {
      const image = parseCmsImage(fields[key], origin);
      if (image) images[key] = image;
    } catch {
      // An invalid replacement preserves the original image for this slot.
    }
  }
  return { copy, images };
}
