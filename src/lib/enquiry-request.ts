export class EnquiryTimeoutError extends Error {
  constructor() {
    super('Enquiry request timed out');
    this.name = 'EnquiryTimeoutError';
  }
}

// Bound both the connection and response-body read. Never retry a POST automatically:
// the mail may already have been accepted even if its response did not reach us.
export async function sendEnquiry(
  details: Record<string, unknown>,
  { fetcher = fetch, timeoutMs = 30_000 } = {},
): Promise<{ ok: boolean; message: string }> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new EnquiryTimeoutError());
      controller.abort();
    }, timeoutMs);
  });
  const request = async () => {
    const response = await fetcher('/api/enquiries/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(details),
      signal: controller.signal,
    });
    const result = await response.json();
    if (typeof result.message !== 'string') throw new Error('Unexpected enquiry response');
    return { ok: response.ok, message: result.message };
  };
  try {
    return await Promise.race([request(), deadline]);
  } finally {
    clearTimeout(timer);
  }
}
