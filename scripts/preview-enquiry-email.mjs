import { mkdir, writeFile } from 'node:fs/promises';
import { createEnquiryEmail } from '../src/server/enquiry-email.ts';

const directory = '.local/email-previews';
await mkdir(directory, { recursive: true });
const project = {
  audience: 'contact', name: 'Aditi Shah', email: 'aditi@example.test', phone: '+919876543210',
  role: 'Architect', studio: 'Studio Example', type: 'Residential', location: 'Mumbai',
  stage: 'Ready for quotation',
  vision: 'We’re looking for an execution partner for a three-bedroom apartment.\n\nThe interior drawings and material palette are ready. The scope includes civil alterations, MEP coordination, custom joinery and final finishes.\n\nPlease get in touch to discuss a site visit and the information needed for a quotation.',
};
for (const [name, enquiry] of [
  ['project', project],
  ['studio', { ...project, audience: 'architects', phone: undefined }],
  ['phone-only', { ...project, email: '', studio: '', role: 'Homeowner' }],
]) {
  const email = createEnquiryEmail(enquiry, { id: 'preview-2026-12-20', receivedAt: new Date() });
  await writeFile(`${directory}/${name}.html`, email.html, { mode: 0o600 });
  await writeFile(`${directory}/${name}.txt`, `Subject: ${email.subject}\n\n${email.text}`, { mode: 0o600 });
  console.log(`Created ${directory}/${name}.html and .txt`);
}
