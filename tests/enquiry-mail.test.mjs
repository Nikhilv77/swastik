import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:tls';
import nodemailer from 'nodemailer';
import { getEnquiryMailSettings } from '../src/server/mail-config.ts';
import { createEnquiryEmail } from '../src/server/enquiry-email.ts';

const base = {
  SWASTIK_ENQUIRY_FROM: 'Swastik <sender@example.test>',
  SWASTIK_ENQUIRY_TO: 'inbox@example.test',
  SWASTIK_SMTP_HOST: 'smtp.gmail.com',
  SWASTIK_SMTP_USER: 'sender@example.test',
};
const settings = values => getEnquiryMailSettings(name => ({ ...base, ...values })[name]);

test('missing credentials stop delivery setup', () => {
  assert.throws(() => settings({}), /app password/);
});

test('a pasted Google app password works with implicit TLS', () => {
  const config = settings({ SWASTIK_SMTP_PASSWORD: 'abcd efgh ijkl mnop' });
  assert.equal(config.transport.auth.pass, 'abcdefghijklmnop');
  assert.equal(config.transport.port, 465);
  assert.equal(config.transport.secure, true);
  assert.equal(config.transport.requireTLS, true);
});

test('port 587 still requires TLS and invalid ports are rejected', () => {
  const config = settings({ SWASTIK_SMTP_PORT: '587', SWASTIK_SMTP_PASSWORD: 'test-only' });
  assert.equal(config.transport.secure, false);
  assert.equal(config.transport.requireTLS, true);
  assert.throws(() => settings({ SWASTIK_SMTP_PORT: '0', SWASTIK_SMTP_PASSWORD: 'test-only' }), /port/);
});

test('legacy SMTP URLs remain supported', () => {
  const config = settings({ SWASTIK_SMTP_URL: 'smtps://user:pass@localhost:465' });
  assert.equal(config.transport.url, 'smtps://user:pass@localhost:465');
  assert.equal(config.transport.requireTLS, true);
});

test('mail authenticates and arrives intact at a local TLS SMTP receiver', async t => {
  const directory = mkdtempSync(join(tmpdir(), 'swastik-mail-test-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const keyPath = join(directory, 'key.pem');
  const certPath = join(directory, 'cert.pem');
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '1',
    '-subj', '/CN=localhost', '-addext', 'subjectAltName=DNS:localhost',
    '-keyout', keyPath, '-out', certPath], { stdio: 'ignore' });
  const cert = readFileSync(certPath);
  const messages = [];
  const sockets = new Set();
  let authenticated = 0;
  const server = createServer({ key: readFileSync(keyPath), cert }, socket => {
    sockets.add(socket);
    socket.on('close', () => sockets.delete(socket));
    socket.on('error', () => {});
    socket.setEncoding('utf8');
    socket.write('220 localhost test SMTP\r\n');
    let buffer = '';
    let data = null;
    socket.on('data', chunk => {
      buffer += chunk;
      let end;
      while ((end = buffer.indexOf('\r\n')) !== -1) {
        const line = buffer.slice(0, end);
        buffer = buffer.slice(end + 2);
        if (data !== null) {
          if (line === '.') {
            messages.push(data.join('\r\n'));
            data = null;
            socket.write('250 Message accepted\r\n');
          } else data.push(line.replace(/^\.\./, '.'));
        } else if (/^EHLO/.test(line)) socket.write('250-localhost\r\n250 AUTH PLAIN\r\n');
        else if (/^AUTH PLAIN /.test(line)) {
          assert.equal(Buffer.from(line.slice(11), 'base64').toString(), '\0test-user\0test-pass');
          authenticated++;
          socket.write('235 Authenticated\r\n');
        } else if (/^(MAIL FROM|RCPT TO|RSET)/.test(line)) socket.write('250 OK\r\n');
        else if (line === 'DATA') { data = []; socket.write('354 End with a dot\r\n'); }
        else if (line === 'QUIT') socket.end('221 Bye\r\n');
        else socket.write('500 Unsupported test command\r\n');
      }
    });
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => {
    for (const socket of sockets) socket.destroy();
    await new Promise(resolve => server.close(resolve));
  });
  const config = settings({ SWASTIK_SMTP_URL: `smtps://test-user:test-pass@localhost:${server.address().port}` });
  const transport = nodemailer.createTransport({ ...config.transport, tls: { ca: cert } });
  t.after(() => transport.close());
  await transport.verify();
  const content = createEnquiryEmail({ audience: 'contact', name: 'Local test',
    email: 'visitor@example.test', phone: '+919876543210', role: 'Architect',
    type: 'Residential', location: 'Mumbai', stage: 'Ready for quotation',
    vision: 'Testing drawing-led interiors.',
  }, { id: 'local-mail-test', receivedAt: new Date() });
  const result = await transport.sendMail({ from: config.from, to: config.to,
    replyTo: 'visitor@example.test', ...content });
  assert.equal(result.accepted.length, 1);
  assert.ok(authenticated >= 2);
  assert.equal(messages.length, 1);
  assert.match(messages[0], /Reply-To: visitor@example.test/);
  assert.match(messages[0], /drawing-led interiors/);
  assert.match(messages[0], /multipart\/alternative/);
  assert.match(messages[0], /Content-Type: text\/plain/);
  assert.match(messages[0], /Content-Type: text\/html/);
});
