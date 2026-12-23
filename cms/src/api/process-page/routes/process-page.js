const { factories } = require('@strapi/strapi');
module.exports = factories.createCoreRouter('api::process-page.process-page', { only: ['find'] });
