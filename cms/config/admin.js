const { createHmac } = require('node:crypto');
const { attributes } = require('../src/api/portfolio-project/content-types/portfolio-project/schema.json');
const editorialPages = require('../src/editorial-pages.json');

const projectType = 'api::portfolio-project.portfolio-project';
const projectFields = Object.keys(attributes);
const contentModels = {
  'api::site-setting.site-setting': 'site-setting',
  'api::contact-page.contact-page': 'contact-page',
  ...Object.fromEntries(Object.keys(editorialPages).map(kind => [`api::${kind}.${kind}`, kind])),
};
const contentFields = Object.fromEntries(Object.keys(contentModels).map(uid => {
  const name = uid.split('::')[1].split('.')[0];
  return [uid, Object.keys(require(`../src/api/${name}/content-types/${name}/schema.json`).attributes)];
}));

module.exports = ({ env }) => {
  const siteUrl = env('SWASTIK_PREVIEW_SITE_URL');
  const secret = env('SWASTIK_CMS_PREVIEW_SECRET');

  return {
    auth: { secret: env('ADMIN_JWT_SECRET') },
    apiToken: { salt: env('API_TOKEN_SALT') },
    transfer: { token: { salt: env('TRANSFER_TOKEN_SALT') } },
    secrets: { encryptionKey: env('ENCRYPTION_KEY') },
    flags: { nps: false, promoteEE: false },
    preview: {
      enabled: Boolean(siteUrl && secret),
      config: {
        allowedOrigins: siteUrl,
        async handler(uid, { documentId, status }) {
          if ((uid !== projectType && !contentModels[uid]) || !/^[a-z0-9]{1,64}$/.test(documentId ?? '')) return null;

          const userAbility = strapi.requestContext.get()?.state.userAbility;
          if (!userAbility) return null;
          const contentManager = strapi.plugin('content-manager');
          const permissions = contentManager.service('permission-checker').create({ userAbility, model: uid });
          if (permissions.cannot.read()) return null;
          const project = await contentManager.service('document-manager').findOne(documentId, uid, {
            status,
            populate: { createdBy: true },
          });
          if (!project || permissions.cannot.read(project)) return null;

          const kind = contentModels[uid];
          const pageRoute = editorialPages[kind]?.route ?? '/contact/';
          if (status === 'published') return new URL(uid === projectType ? `/projects/${encodeURIComponent(project.slug)}/` : pageRoute, siteUrl).href;

          // The website renders the whole project, so require read access to each field.
          if ((uid === projectType ? projectFields : contentFields[uid]).some(field => permissions.cannot.read(project, field))) return null;

          const expires = String(Date.now() + 10 * 60 * 1000);
          const signature = createHmac('sha256', secret).update(kind ? `${kind}.${documentId}.${expires}` : `${documentId}.${expires}`).digest('hex');
          const preview = new URL(kind ? pageRoute : '/preview/project/', siteUrl);
          preview.search = new URLSearchParams({ id: documentId, expires, signature }).toString();
          if (kind) preview.searchParams.set('cmsPreview', kind);
          return preview.href;
        },
      },
    },
  };
};
