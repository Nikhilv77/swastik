const { factories } = require('@strapi/strapi');
module.exports = factories.createCoreRouter('api::projects-page.projects-page', { only: ['find'] });
