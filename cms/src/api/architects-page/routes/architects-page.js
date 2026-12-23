const { factories } = require('@strapi/strapi');
module.exports = factories.createCoreRouter('api::architects-page.architects-page', { only: ['find'] });
