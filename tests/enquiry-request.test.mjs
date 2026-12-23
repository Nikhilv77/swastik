import test from 'node:test';
import assert from 'node:assert/strict';
import { EnquiryTimeoutError, sendEnquiry } from '../src/lib/enquiry-request.ts';

test('successful and rejected submissions preserve the server message', async () => {
  for (const status of [201, 429, 503]) {
    let calls = 0;
    const result = await sendEnquiry({ name: 'Fixture' }, { fetcher: async (url, options) => {
      calls++;
      assert.equal(url, '/api/enquiries/');
      assert.equal(options.method, 'POST');
      assert.deepEqual(JSON.parse(options.body), { name: 'Fixture' });
      return Response.json({ message: `Status ${status}` }, { status });
    } });
    assert.deepEqual(result, { ok: status === 201, message: `Status ${status}` });
    assert.equal(calls, 1);
  }
});

test('a stalled connection times out, aborts and never automatically retries', async () => {
  let signal;
  let calls = 0;
  await assert.rejects(sendEnquiry({}, { timeoutMs: 15, fetcher: async (_, options) => {
    calls++;
    signal = options.signal;
    return new Promise(() => {});
  } }), EnquiryTimeoutError);
  assert.equal(signal.aborted, true);
  assert.equal(calls, 1);
});

test('the deadline also covers a stalled response body', async () => {
  await assert.rejects(sendEnquiry({}, { timeoutMs: 15, fetcher: async () => ({
    ok: true, json: () => new Promise(() => {}),
  }) }), EnquiryTimeoutError);
});

test('malformed responses and network failures are errors, not false successes', async () => {
  await assert.rejects(sendEnquiry({}, { fetcher: async () => Response.json({}) }), /Unexpected/);
  await assert.rejects(sendEnquiry({}, { fetcher: async () => new Response('<html>Unavailable</html>') }));
  await assert.rejects(sendEnquiry({}, { fetcher: async () => { throw new Error('Offline'); } }), /Offline/);
});

test('successful requests clear their deadline rather than aborting later', async () => {
  let signal;
  await sendEnquiry({}, { timeoutMs: 15, fetcher: async (_, options) => {
    signal = options.signal;
    return Response.json({ message: 'Sent' });
  } });
  await new Promise(resolve => setTimeout(resolve, 25));
  assert.equal(signal.aborted, false);
});
