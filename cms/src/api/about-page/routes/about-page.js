const { factories } = require('@strapi/strapi');
module.exports = factories.createCoreRouter('api::about-page.about-page', { only: ['find'] });
