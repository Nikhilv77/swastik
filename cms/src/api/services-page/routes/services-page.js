const { factories } = require('@strapi/strapi');
module.exports = factories.createCoreRouter('api::services-page.services-page', { only: ['find'] });
