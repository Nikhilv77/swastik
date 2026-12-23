import test from 'node:test';
import assert from 'node:assert/strict';
import { createEnquiryLimiter } from '../src/server/enquiry-rate-limit.ts';

const config = { UPSTASH_REDIS_REST_URL: 'https://redis.example.test', UPSTASH_REDIS_REST_TOKEN: 'fixture-only' };
const read = key => config[key];

test('two server instances share one counter, with an atomic increment and expiry', async () => {
  let count = 0;
  const fetcher = async (url, options) => {
    assert.equal(url.origin, config.UPSTASH_REDIS_REST_URL);
    assert.equal(options.headers.Authorization, 'Bearer fixture-only');
    assert.equal(options.redirect, 'error');
    const [command, script, keyCount, key, ttl] = JSON.parse(options.body);
    assert.equal(command, 'EVAL');
    assert.match(script, /PEXPIRE/);
    assert.equal(keyCount, '1');
    assert.equal(key, 'swastik:enquiries:v1:192.0.2.1');
    assert.equal(ttl, '600000');
    return Response.json({ result: [++count, 456789] });
  };
  const first = createEnquiryLimiter({ read, allowMemory: false, fetcher });
  const second = createEnquiryLimiter({ read, allowMemory: false, fetcher });
  for (let i = 0; i < 5; i++) assert.equal((await (i % 2 ? first : second)('192.0.2.1')).allowed, true);
  assert.deepEqual(await second('192.0.2.1'), { allowed: false, retryAfter: 457 });
});

test('basic counters work without Redis, expire per address and do not affect another address', async () => {
  let time = 1000;
  const limit = createEnquiryLimiter({ read: () => undefined, allowMemory: true, now: () => time });
  for (let i = 0; i < 5; i++) assert.equal((await limit('a')).allowed, true);
  assert.equal((await limit('a')).allowed, false);
  assert.equal((await limit('b')).allowed, true);
  time += 600000;
  assert.equal((await limit('a')).allowed, true);
});

test('strict callers can still require shared configuration', async () => {
  for (const values of [{}, { UPSTASH_REDIS_REST_URL: config.UPSTASH_REDIS_REST_URL },
    { ...config, UPSTASH_REDIS_REST_URL: 'http://redis.example.test' },
    { ...config, UPSTASH_REDIS_REST_URL: 'https://user:pass@redis.example.test' }]) {
    await assert.rejects(createEnquiryLimiter({ read: key => values[key], allowMemory: false })('a'));
  }
});

test('configured Redis errors do not silently downgrade to basic protection', async () => {
  await assert.rejects(createEnquiryLimiter({
    read: key => key === 'UPSTASH_REDIS_REST_URL' ? config.UPSTASH_REDIS_REST_URL : undefined,
    allowMemory: true,
  })('a'), /Incomplete/);
});

test('provider failures and malformed counters fail closed', async () => {
  for (const fetcher of [
    async () => new Response('', { status: 503 }),
    async () => Response.json({ error: 'Redis error' }),
    async () => Response.json({ result: [1, -1] }),
    async () => Response.json({ result: [0, 600000] }),
    async () => Response.json({ result: ['1', 600000] }),
    async () => { throw new Error('Network failure'); },
  ]) await assert.rejects(createEnquiryLimiter({ read, allowMemory: true, fetcher })('a'));
});

test('provider requests are aborted when their deadline expires', async () => {
  // Keep the test alive: AbortSignal.timeout uses an unreferenced timer in Node.
  const keepAlive = setInterval(() => {}, 1000);
  try {
    await assert.rejects(createEnquiryLimiter({ read, allowMemory: false, timeoutMs: 15,
      fetcher: async (_, { signal }) => new Promise((_, reject) => {
        signal.addEventListener('abort', () => reject(signal.reason), { once: true });
      }),
    })('a'), { name: 'TimeoutError' });
  } finally { clearInterval(keepAlive); }
});
