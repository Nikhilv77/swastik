type Decision = { allowed: boolean; retryAfter: number };
type Options = {
  read: (key: string) => string | undefined;
  allowMemory: boolean;
  fetcher?: typeof fetch;
  now?: () => number;
  timeoutMs?: number;
};

const windowMs = 10 * 60 * 1000;
const maxAttempts = 5;
// The first increment and expiry are atomic across all server instances.
const increment = `local count = redis.call('INCR', KEYS[1])
if count == 1 then redis.call('PEXPIRE', KEYS[1], ARGV[1]) end
return {count, redis.call('PTTL', KEYS[1])}`;

export function createEnquiryLimiter({ read, allowMemory, fetcher = fetch, now = Date.now, timeoutMs = 2500 }: Options) {
  const attempts = new Map<string, { count: number; expires: number }>();
  return async (address: string): Promise<Decision> => {
    const endpoint = read('UPSTASH_REDIS_REST_URL');
    const token = read('UPSTASH_REDIS_REST_TOKEN');
    if (endpoint || token) {
      if (!endpoint || !token) throw new Error('Incomplete enquiry limiter configuration');
      const url = new URL(endpoint);
      if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash || url.pathname !== '/') {
        throw new Error('Invalid enquiry limiter endpoint');
      }
      const response = await fetcher(url, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(['EVAL', increment, '1', `swastik:enquiries:v1:${address}`, String(windowMs)]),
        signal: AbortSignal.timeout(timeoutMs),
        redirect: 'error',
      });
      if (!response.ok) throw new Error('Enquiry limiter unavailable');
      const { result, error } = await response.json();
      if (error || !Array.isArray(result) || result.length !== 2
        || !Number.isSafeInteger(result[0]) || result[0] < 1
        || !Number.isSafeInteger(result[1]) || result[1] < 0 || result[1] > windowMs) {
        throw new Error('Unexpected enquiry limiter response');
      }
      return { allowed: result[0] <= maxAttempts, retryAfter: Math.max(1, Math.ceil(result[1] / 1000)) };
    }
    // The caller explicitly chooses whether basic process-local limiting is
    // acceptable. These counters reset on restarts and are not shared by hosts.
    if (!allowMemory) throw new Error('Configure shared enquiry rate limiting');
    const time = now();
    for (const [key, entry] of attempts) if (entry.expires <= time) attempts.delete(key);
    const entry = attempts.get(address) ?? { count: 0, expires: time + windowMs };
    if (!attempts.has(address) && attempts.size >= 10_000) throw new Error('Enquiry limiter capacity exceeded');
    entry.count += 1;
    attempts.set(address, entry);
    return { allowed: entry.count <= maxAttempts, retryAfter: Math.max(1, Math.ceil((entry.expires - time) / 1000)) };
  };
}
