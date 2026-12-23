import test from 'node:test';
import assert from 'node:assert/strict';
import { canIndex, canonicalUrl, isPrivatePath, jsonLd, robotsText, sitemapXml, structuredData } from '../src/lib/seo.ts';

const site = new URL('https://swastik.example.test');

test('canonicals use the configured domain and discard tracking parameters and fragments', () => {
  assert.equal(canonicalUrl('/about?utm_source=test#story', site), 'https://swastik.example.test/about/');
  assert.equal(canonicalUrl('/', site), 'https://swastik.example.test/');
  assert.equal(canonicalUrl('//elsewhere.example/path', site), 'https://swastik.example.test/elsewhere.example/path/');
});

test('indexing is enabled only for configured production builds', () => {
  assert.equal(canIndex({ site, development: false }), true);
  assert.equal(canIndex({ site, development: false, deploymentEnvironment: 'production' }), true);
  for (const configuration of [
    { development: false }, { site, development: true },
    { site, development: false, deploymentEnvironment: 'preview' },
    { site, development: false, deploymentEnvironment: 'development' },
    { site, development: false, forceNoindex: 'true' },
  ]) assert.equal(canIndex(configuration), false);
  assert.equal(isPrivatePath('/preview/project/'), true);
  assert.equal(isPrivatePath('/api/enquiries/'), true);
  assert.equal(isPrivatePath('/projects/courtyard-house/'), false);
});

test('sitemap contains the seven pages and unique valid published project paths', () => {
  const xml = sitemapXml(site, ['published-house', 'published-house', '../preview', 'bad?query']);
  assert.equal((xml.match(/<loc>/g) ?? []).length, 8);
  assert.match(xml, /https:\/\/swastik.example.test\/projects\/published-house\//);
  assert.ok(!xml.includes('preview'));
  assert.ok(!xml.includes('query'));
  assert.ok(!xml.includes('lastmod'));
});

test('robots advertises the sitemap only for an indexable domain', () => {
  assert.match(robotsText(site, true), /Sitemap: https:\/\/swastik.example.test\/sitemap.xml/);
  assert.ok(!robotsText(site, false).includes('Sitemap:'));
  assert.match(robotsText(site, false), /Allow: \//);
  assert.match(robotsText(undefined, false), /Disallow: \//);
});

const details = { site, pathname: '/contact/', title: 'Contact | Swastik', description: 'Discuss your project.',
  areas: ['Mumbai', 'Thane', 'Navi Mumbai'], business: { phone: '+91 98765 43210', email: 'office@example.test' } };

test('business data uses confirmed details without inventing an office, hours or reviews', () => {
  const graph = structuredData(details)['@graph'];
  const business = graph[0];
  assert.equal(business['@type'], 'Organization');
  assert.equal(business.telephone, '+919876543210');
  assert.equal(business.email, 'office@example.test');
  assert.deepEqual(business.areaServed.map(area => area.name), details.areas);
  for (const key of ['address', 'openingHours', 'aggregateRating', 'priceRange']) assert.ok(!(key in business));
  assert.equal(graph[2]['@type'], 'ContactPage');
  const renamed = structuredData({ ...details, business: { ...details.business, name: 'Configured business' } })['@graph'];
  assert.equal(renamed[0].name, 'Configured business');
  assert.equal(renamed[1].name, 'Configured business');
});

test('a complete public office address enables LocalBusiness data', () => {
  const business = structuredData({ ...details, business: { ...details.business,
    address: { street: 'Test office, Example Street', city: 'Mumbai', region: 'Maharashtra', postcode: '400001', country: 'IN' },
  } })['@graph'][0];
  assert.equal(business['@type'], 'LocalBusiness');
  assert.equal(business.address.addressCountry, 'IN');
});

test('published project breadcrumbs point to canonical parent pages and JSON-LD remains inert', () => {
  const schema = structuredData({ ...details, pathname: '/projects/published-house/', title: 'Published House — Swastik',
    description: 'A concept </script><script>alert(1)</script>', });
  const crumbs = schema['@graph'].find(item => item['@type'] === 'BreadcrumbList').itemListElement;
  assert.deepEqual(crumbs.map(item => item.name), ['Home', 'Projects', 'Published House']);
  assert.equal(crumbs[2].item, 'https://swastik.example.test/projects/published-house/');
  const serialized = jsonLd(schema);
  assert.ok(!serialized.includes('</script>'));
  assert.deepEqual(JSON.parse(serialized), schema);
});
