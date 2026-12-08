const { factories } = require('@strapi/strapi');

module.exports = factories.createCoreRouter('api::portfolio-project.portfolio-project', {
  only: ['find', 'findOne'],
});
