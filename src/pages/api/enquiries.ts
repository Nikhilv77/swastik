import type { APIRoute } from 'astro';
import { getSecret } from 'astro:env/server';
import { deliverEnquiry, enquirySchema, getEnquiryMode } from '../../server/enquiries';
import { createEnquiryLimiter } from '../../server/enquiry-rate-limit';

export const prerender = false;

const maxBytes = 16 * 1024;
// Redis is optional for the initial launch. Without it, retain the five-attempt
// process-local limit; its counters are not shared across Vercel instances.
const limitEnquiry = createEnquiryLimiter({ read: getSecret, allowMemory: true });
const limitLocalPreview = createEnquiryLimiter({ read: () => undefined, allowMemory: true });

function reply(status: number, message: string, headers?: Record<string, string>) {
  return Response.json({ message }, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
}

export const POST: APIRoute = async ({ request, url, clientAddress }) => {
  if (request.headers.get('Origin') !== url.origin) {
    return reply(403, 'Open the enquiry form on the Swastik website and try again.');
  }
  if (request.headers.get('Content-Type')?.split(';')[0]?.trim().toLowerCase() !== 'application/json') {
    return reply(415, 'Use the enquiry form to submit your project details.');
  }
  const mode = getEnquiryMode();
  if (mode !== 'preview' && mode !== 'smtp') {
    return reply(503, 'Online submission is currently unavailable. You can download a copy of your brief.');
  }
  if (mode === 'preview' && !['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(clientAddress)) {
    return reply(503, 'Test enquiries are available on localhost.');
  }

  try {
    const decision = await (mode === 'preview' ? limitLocalPreview : limitEnquiry)(clientAddress);
    if (!decision.allowed) {
      return reply(429, 'Too many attempts. Please wait a few minutes or download your brief.', {
        'Retry-After': String(decision.retryAfter),
      });
    }
  } catch {
    return reply(503, 'Online submission is temporarily unavailable. Please contact us on WhatsApp or download your brief.');
  }

  if (Number(request.headers.get('Content-Length')) > maxBytes) {
    return reply(413, 'Please shorten the project brief and try again.');
  }
  const reader = request.body?.getReader();
  if (!reader) return reply(400, 'The enquiry was empty. Please complete the form.');
  const buffer = new Uint8Array(maxBytes);
  let size = 0;
  let input: unknown;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (size + value.length > maxBytes) {
        await reader.cancel();
        return reply(413, 'Please shorten the project brief and try again.');
      }
      buffer.set(value, size);
      size += value.length;
    }
    input = JSON.parse(new TextDecoder().decode(buffer.subarray(0, size)));
  } catch {
    return reply(400, 'The enquiry could not be read. Please check your details and try again.');
  } finally {
    reader.releaseLock();
  }

  const result = enquirySchema.safeParse(input);
  if (!result.success) return reply(400, 'Please check your contact details and complete the required fields.');

  try {
    await deliverEnquiry(result.data, mode);
    return reply(201, mode === 'preview'
      ? 'Test enquiry saved to the local inbox. No email was sent.'
      : 'Your enquiry has been sent. Thank you for sharing your project with us.');
  } catch {
    return reply(503, 'We couldn’t deliver your enquiry. Please try again or download your brief.');
  }
};
