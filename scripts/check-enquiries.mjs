import nodemailer from 'nodemailer';
import { getEnquiryMailSettings } from '../src/server/mail-config.ts';

let transport;
try {
  if (process.env.SWASTIK_ENQUIRY_MODE !== 'smtp') throw new Error('Set SWASTIK_ENQUIRY_MODE=smtp for live delivery.');
  const settings = getEnquiryMailSettings(name => process.env[name]);
  transport = nodemailer.createTransport(settings.transport);
  await transport.verify();
  console.log('SMTP connection and authentication succeeded.');
  if (process.argv.includes('--send-test')) {
    const result = await transport.sendMail({
      from: settings.from,
      to: settings.to,
      subject: 'Swastik website — enquiry delivery test',
      text: 'This is a delivery test for the Swastik website enquiry form. Please check that this message arrived in your inbox.',
    });
    if (!result.accepted.length) throw new Error('The mail server did not accept the test message.');
    console.log('Test email accepted by the mail server. Check the receiving inbox and spam folder.');
  } else {
    console.log('No email sent. Use npm run enquiries:check -- --send-test to send a delivery test.');
  }
} catch (error) {
  // Do not print connection objects or credentials returned by the mail server.
  const message = error instanceof Error && !('code' in error)
    ? error.message
    : 'SMTP verification failed. Check the private mail settings and app password.';
  console.error(message);
  process.exitCode = 1;
} finally {
  transport?.close();
}
