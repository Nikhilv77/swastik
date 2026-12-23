import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { getSecret } from 'astro:env/server';
import { z } from 'astro/zod';
import nodemailer from 'nodemailer';
import { projectStages, projectTypes, roles } from '../data/enquiries';
import { getEnquiryMailSettings } from './mail-config';
import { createEnquiryEmail } from './enquiry-email';

const name = z.string().trim().min(1).max(100);
const email = z.string().trim().max(254).pipe(z.email());
const phone = z.string().trim().max(40).regex(/^[+\d().\s-]+$/).refine(value => value.replace(/\D/g, '').length >= 7);
const project = z.object({
  name,
  studio: z.string().trim().max(120).optional(),
  role: z.enum(roles),
  type: z.enum(projectTypes),
  stage: z.enum(projectStages),
  location: z.string().trim().min(1).max(150),
  vision: z.string().trim().min(1).max(3000),
  website: z.literal('').optional(),
});

export const enquirySchema = z.discriminatedUnion('audience', [
  project.extend({ audience: z.literal('architects'), email }),
  project.extend({ audience: z.literal('contact'), email: z.union([z.literal(''), email]).optional(), phone }),
]);

export type Enquiry = z.infer<typeof enquirySchema>;

export function getEnquiryMode() {
  return getSecret('SWASTIK_ENQUIRY_MODE') ?? (import.meta.env.DEV ? 'preview' : 'disabled');
}

export async function deliverEnquiry(enquiry: Enquiry, mode: 'preview' | 'smtp') {
  const id = randomUUID();
  const emailContent = createEnquiryEmail(enquiry, { id, receivedAt: new Date() });

  if (mode === 'preview') {
    const directory = resolve('.local/enquiries');
    await mkdir(directory, { recursive: true, mode: 0o700 });
    await writeFile(resolve(directory, `${id}.txt`), `To: enquiries@example.test\nSubject: ${emailContent.subject}\n\n${emailContent.text}\n`, { flag: 'wx', mode: 0o600 });
    await writeFile(resolve(directory, `${id}.html`), emailContent.html, { flag: 'wx', mode: 0o600 });
    return;
  }

  const settings = getEnquiryMailSettings(getSecret);
  const transport = nodemailer.createTransport(settings.transport);
  try {
    const result = await transport.sendMail({ from: settings.from, to: settings.to, replyTo: enquiry.email || undefined, ...emailContent });
    if (!result.accepted.length) throw new Error('SMTP server did not accept the enquiry.');
  } finally {
    transport.close();
  }
}
