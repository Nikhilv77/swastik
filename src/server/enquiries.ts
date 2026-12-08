import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { getSecret } from 'astro:env/server';
import { z } from 'astro/zod';
import nodemailer from 'nodemailer';
import { briefFields, projectStages, projectTypes, roles } from '../data/enquiries';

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

type Enquiry = z.infer<typeof enquirySchema>;

export function getEnquiryMode() {
  return getSecret('SWASTIK_ENQUIRY_MODE') ?? (import.meta.env.DEV ? 'preview' : 'disabled');
}

export async function deliverEnquiry(enquiry: Enquiry, mode: 'preview' | 'smtp') {
  const id = randomUUID();
  const subject = enquiry.audience === 'architects' ? 'New studio enquiry' : 'New project enquiry';
  const lines = briefFields.flatMap(([field, label]) => {
    const value = field === 'phone'
      ? (enquiry.audience === 'contact' ? enquiry.phone : undefined)
      : enquiry[field];
    return value ? [`${label}: ${value}`] : [];
  });
  const text = ['Swastik project enquiry', `Reference: ${id}`, '', ...lines, '', 'Project brief', enquiry.vision].join('\n');

  if (mode === 'preview') {
    const directory = resolve('.local/enquiries');
    await mkdir(directory, { recursive: true, mode: 0o700 });
    await writeFile(resolve(directory, `${id}.txt`), `To: enquiries@example.test\nSubject: ${subject}\n\n${text}\n`, { flag: 'wx', mode: 0o600 });
    return;
  }

  const url = getSecret('SWASTIK_SMTP_URL');
  const from = getSecret('SWASTIK_ENQUIRY_FROM');
  const to = getSecret('SWASTIK_ENQUIRY_TO');
  if (!url || !/^smtps?:\/\//.test(url) || !from || !to) {
    throw new Error('Enquiry email configuration is incomplete.');
  }
  const transport = nodemailer.createTransport({
    url,
    requireTLS: true,
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 12000,
  });
  const result = await transport.sendMail({ from, to, replyTo: enquiry.email || undefined, subject, text });
  if (!result.accepted.length) throw new Error('SMTP server did not accept the enquiry.');
}
