// Optional integration: start a disposable localhost Redis, then run with
// SWASTIK_TEST_REDIS_PORT=<port> node --test tests/enquiry-redis.integration.mjs
// Never point this test at a production database.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createEnquiryLimiter } from '../src/server/enquiry-rate-limit.ts';

const port = process.env.SWASTIK_TEST_REDIS_PORT;
const run = promisify(execFile);
const redis = async (...args) => {
  const { stdout } = await run('redis-cli', ['-h', '127.0.0.1', '-p', port, '--json', ...args]);
  return JSON.parse(stdout);
};
const read = key => ({ UPSTASH_REDIS_REST_URL: 'https://redis.example.test', UPSTASH_REDIS_REST_TOKEN: 'fixture' })[key];
const fetcher = async (_, options) => Response.json({ result: await redis(...JSON.parse(options.body)) });

test('actual Redis shares the atomic five-attempt limit across concurrent server instances', { skip: !port }, async () => {
  const address = `fixture-${process.pid}`;
  const key = `swastik:enquiries:v1:${address}`;
  const a = createEnquiryLimiter({ read, allowMemory: false, fetcher });
  const b = createEnquiryLimiter({ read, allowMemory: false, fetcher });
  try {
    const decisions = await Promise.all(Array.from({ length: 20 }, (_, i) => (i % 2 ? a : b)(address)));
    assert.equal(decisions.filter(result => result.allowed).length, 5);
    assert.equal(decisions.filter(result => !result.allowed).length, 15);
    assert.equal(await redis('GET', key), '20');
    const ttl = await redis('PTTL', key);
    assert.ok(ttl > 590000 && ttl <= 600000);
    await redis('PEXPIRE', key, '1');
    await new Promise(resolve => setTimeout(resolve, 25));
    assert.equal((await a(address)).allowed, true);
    assert.equal(await redis('GET', key), '1');
  } finally {
    await redis('DEL', key);
  }
});
