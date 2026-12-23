import { getSiteSettings } from './site-content';
import { getSecret } from 'astro:env/server';
import {
  editorialPages, parseEditorialPage, type EditorialKind, type EditorialPage,
} from '../lib/editorial';
import { createPublishedContentReader } from '../lib/site-content';

const readers = new Map<EditorialKind, () => Promise<EditorialPage<EditorialKind> | null>>();

export async function getEditorialPage<K extends EditorialKind>(kind: K, locals: App.Locals) {
  const [content, settings] = await Promise.all([
    readEditorialPage(kind, locals),
    locals.siteSettings ?? getSiteSettings(),
  ]);
  locals.siteSettings = settings;
  return { ...content, settings };
}

async function readEditorialPage<K extends EditorialKind>(
  kind: K, locals: App.Locals,
): Promise<EditorialPage<K>> {
  if (locals.editorialDraft?.kind === kind) {
    return locals.editorialDraft.content as EditorialPage<K>;
  }
  let read = readers.get(kind);
  if (!read) {
    read = createPublishedContentReader({
      path: `/api/${kind}`,
      populate: editorialPages[kind].images,
      parse: (input, origin) => parseEditorialPage(kind, input, origin),
      read: getSecret,
    });
    readers.set(kind, read);
  }
  try {
    const content = await read();
    if (content) return content as EditorialPage<K>;
  } catch {
    // The approved baseline remains available during CMS outages.
  }
  return parseEditorialPage(kind, undefined, '');
}
