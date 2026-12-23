import type { Enquiry } from './enquiries';

type EmailContext = { id: string; receivedAt: Date };
type Detail = readonly [label: string, value: string | undefined];

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]!);
const subjectPart = (value: string, limit: number) => value.replace(/\s+/g, ' ').trim().slice(0, limit);

export function createEnquiryEmail(enquiry: Enquiry, { id, receivedAt }: EmailContext) {
  const studioEnquiry = enquiry.audience === 'architects';
  const phone = enquiry.audience === 'contact' ? enquiry.phone : undefined;
  const source = studioEnquiry ? 'For Architects form' : 'Website enquiry form';
  const briefTitle = studioEnquiry ? 'Execution scope' : 'Project brief';
  const projectKind = enquiry.type === 'Other' ? 'project' : `${enquiry.type.toLowerCase()} project`;
  const subject = `Swastik | ${studioEnquiry ? 'Studio enquiry' : `${enquiry.type === 'Other' ? 'Project' : enquiry.type} enquiry`} — ${subjectPart(enquiry.location, 50)} | ${subjectPart(enquiry.studio || enquiry.name, 50)}`;
  const received = new Intl.DateTimeFormat('en-IN', {
    day: '2-digit', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit',
    hour12: true, timeZone: 'Asia/Kolkata',
  }).format(receivedAt) + ' IST';
  const contact: Detail[] = [
    ['Name', enquiry.name], ['Role', enquiry.role], ['Studio', enquiry.studio],
    ['Email', enquiry.email], ['Phone', phone],
  ];
  const project: Detail[] = [
    ['Project type', enquiry.type], ['Location', enquiry.location], ['Project stage', enquiry.stage],
  ];
  const followUp = enquiry.email
    ? 'Reply to this email to contact the enquirer directly. Review the brief and discuss the scope and next steps.'
    : 'Follow up by phone using the number above to discuss the scope and next steps.';
  const plainDetails = (details: Detail[]) => details.flatMap(([label, value]) => value ? [`${label}: ${value}`] : []);
  const text = [
    'SWASTIK — EXECUTION PARTNER FOR ARCHITECTS', '',
    studioEnquiry ? 'New studio enquiry' : 'New project enquiry',
    'A new enquiry has arrived through the Swastik website.', '',
    'CONTACT DETAILS', ...plainDetails(contact), '',
    'PROJECT DETAILS', ...plainDetails(project), '',
    briefTitle.toUpperCase(), enquiry.vision, '',
    'FOLLOW UP', followUp, '',
    `Received: ${received}`, `Source: ${source}`, `Enquiry ID: ${id}`,
  ].join('\n');

  const rows = (details: Detail[]) => details.flatMap(([label, value]) => value ? [
    `<tr><td style="padding:7px 16px 7px 0;width:34%;vertical-align:top;color:#687065;font-size:13px;line-height:1.6;">${escapeHtml(label)}</td><td style="padding:7px 0;vertical-align:top;color:#292d29;font-size:14px;line-height:1.6;overflow-wrap:anywhere;word-break:break-word;">${escapeHtml(value)}</td></tr>`,
  ] : []).join('');
  const sectionTitle = (title: string) => `<h2 style="margin:0 0 12px;font-family:Arial,Helvetica,sans-serif;font-size:11px;font-weight:600;letter-spacing:1.5px;text-transform:uppercase;color:#86553b;">${title}</h2>`;
  const replyHref = enquiry.email
    ? `mailto:${enquiry.email}?subject=${encodeURIComponent(`Re: Your ${enquiry.type.toLowerCase()} project enquiry — Swastik`)}`
    : `tel:${phone?.replace(/[^+\d]/g, '')}`;
  const preheader = `${enquiry.name} · ${enquiry.type} · ${enquiry.location} · ${enquiry.stage}`;
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:0;background:#f1efe9;font-family:Arial,Helvetica,sans-serif;color:#292d29;">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${escapeHtml(preheader)}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f1efe9;"><tr><td align="center" style="padding:28px 12px;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#faf9f6;border-radius:20px;overflow:hidden;">
<tr><td style="padding:32px 28px 24px;">
  <p style="margin:0;font-family:Georgia,'Times New Roman',serif;font-style:italic;font-size:36px;line-height:1.1;color:#292d29;">Swastik</p>
  <p style="margin:9px 0 0;font-size:9px;line-height:1.6;letter-spacing:1.8px;color:#687065;">EXECUTION PARTNER FOR ARCHITECTS</p>
</td></tr>
<tr><td style="padding:4px 28px 28px;">
  <p style="margin:0 0 10px;font-size:11px;letter-spacing:1.4px;color:#86553b;text-transform:uppercase;">${studioEnquiry ? 'Studio enquiry' : 'Project enquiry'}</p>
  <h1 style="margin:0;font-family:Georgia,'Times New Roman',serif;font-weight:400;font-size:32px;line-height:1.15;">A new project conversation.</h1>
  <p style="margin:14px 0 0;font-size:14px;line-height:1.7;color:#555c54;"><strong style="font-weight:600;color:#292d29;">${escapeHtml(enquiry.name)}</strong>${enquiry.studio ? ` from ${escapeHtml(enquiry.studio)}` : ''} has shared details of a ${escapeHtml(projectKind)} in ${escapeHtml(enquiry.location)}.</p>
</td></tr>
<tr><td style="padding:0 28px 24px;">${sectionTitle('Contact details')}
  <table width="100%" cellspacing="0" cellpadding="0" aria-label="Contact details">${rows(contact)}</table>
</td></tr>
<tr><td style="padding:0 28px 24px;">${sectionTitle('Project details')}
  <table width="100%" cellspacing="0" cellpadding="0" aria-label="Project details">${rows(project)}</table>
</td></tr>
<tr><td style="padding:0 28px 24px;">${sectionTitle(briefTitle)}
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td style="padding:20px;background:#f1efe9;border-radius:12px;font-size:14px;line-height:1.8;color:#292d29;overflow-wrap:anywhere;word-break:break-word;">${escapeHtml(enquiry.vision).replace(/\r\n|\r|\n/g, '<br>')}</td></tr></table>
</td></tr>
<tr><td style="padding:0 28px 28px;">
  <table role="presentation" cellspacing="0" cellpadding="0"><tr><td style="background:#292d29;border-radius:24px;"><a href="${escapeHtml(replyHref)}" style="display:inline-block;padding:14px 24px;border-radius:24px;font-size:14px;line-height:1.3;text-decoration:none;background:#292d29;color:#faf9f6;">${enquiry.email ? 'Reply by email' : 'Call the enquirer'}</a></td></tr></table>
  <p style="margin:14px 0 0;font-size:12px;line-height:1.7;color:#687065;">${escapeHtml(followUp)}</p>
</td></tr>
<tr><td style="padding:20px 28px;background:#eeece5;font-size:11px;line-height:1.8;color:#687065;">
  Received ${escapeHtml(received)}<br>${escapeHtml(source)}<br><span style="overflow-wrap:anywhere;word-break:break-all;">Enquiry ID: ${escapeHtml(id)}</span>
</td></tr>
</table>
</td></tr></table>
</body></html>`;

  return { subject, text, html };
}
