import type SMTPTransport from 'nodemailer/lib/smtp-transport';

type ReadSetting = (name: string) => string | undefined;

export function getEnquiryMailSettings(read: ReadSetting): {
  from: string;
  to: string;
  transport: SMTPTransport.Options;
} {
  const from = read('SWASTIK_ENQUIRY_FROM')?.trim();
  const to = read('SWASTIK_ENQUIRY_TO')?.trim();
  if (!from || !to) throw new Error('Set the enquiry sender and recipient.');

  const transport: SMTPTransport.Options = {
    requireTLS: true,
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 12000,
  };
  const url = read('SWASTIK_SMTP_URL')?.trim();
  if (url) {
    if (!/^smtps?:\/\//.test(url)) throw new Error('The SMTP URL must use smtp:// or smtps://.');
    return { from, to, transport: { ...transport, url } };
  }

  const host = read('SWASTIK_SMTP_HOST')?.trim();
  const port = Number(read('SWASTIK_SMTP_PORT')?.trim() || '465');
  const user = read('SWASTIK_SMTP_USER')?.trim();
  let pass = read('SWASTIK_SMTP_PASSWORD');
  // Google displays app passwords in spaced groups; the spaces are not part of the password.
  if (host === 'smtp.gmail.com') pass = pass?.replace(/\s/g, '');
  if (!host || !user || !pass?.trim()) throw new Error('Set the SMTP host, username and app password.');
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Set a valid SMTP port.');

  return { from, to, transport: { ...transport, host, port, secure: port === 465, auth: { user, pass } } };
}
