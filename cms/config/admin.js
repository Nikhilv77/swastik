const { createHmac } = require('node:crypto');
const { attributes } = require('../src/api/portfolio-project/content-types/portfolio-project/schema.json');

const projectType = 'api::portfolio-project.portfolio-project';
const projectFields = Object.keys(attributes);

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
          if (uid !== projectType || !/^[a-z0-9]{1,64}$/.test(documentId ?? '')) return null;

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

          if (status === 'published') return new URL(`/projects/${encodeURIComponent(project.slug)}/`, siteUrl).href;

          // The website renders the whole project, so require read access to each field.
          if (projectFields.some(field => permissions.cannot.read(project, field))) return null;

          const expires = String(Date.now() + 10 * 60 * 1000);
          const signature = createHmac('sha256', secret).update(`${documentId}.${expires}`).digest('hex');
          const preview = new URL('/preview/project/', siteUrl);
          preview.search = new URLSearchParams({ id: documentId, expires, signature }).toString();
          return preview.href;
        },
      },
    },
  };
};
