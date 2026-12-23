import test from 'node:test';
import assert from 'node:assert/strict';
import { createEnquiryEmail } from '../src/server/enquiry-email.ts';

const context = { id: 'enquiry-test-reference', receivedAt: new Date('2026-12-20T10:30:00Z') };
const project = {
  audience: 'contact', name: 'Aditi Shah', email: 'aditi@example.test', phone: '+919876543210',
  role: 'Architect', studio: 'Studio Example', type: 'Residential', location: 'Mumbai',
  stage: 'Ready for quotation', vision: 'Interior execution for a three-bedroom apartment.\nDrawings are ready for review.',
};

test('owner receives the complete brief, contact information and IST timestamp in both formats', () => {
  const email = createEnquiryEmail(project, context);
  assert.equal(email.subject, 'Swastik | Residential enquiry — Mumbai | Studio Example');
  for (const value of [project.name, project.email, project.phone, project.studio, project.location, project.stage, context.id]) {
    assert.ok(email.text.includes(value));
    assert.ok(email.html.includes(value));
  }
  assert.ok(email.text.includes(project.vision));
  assert.match(email.text, /20 December 2026.*4:00 pm IST/);
  assert.match(email.html, /mailto:aditi@example.test\?subject=Re/);
  assert.match(email.html, /apartment\.<br>Drawings/);
});

test('studio enquiries use their own subject, source and execution-scope label', () => {
  const { phone, ...studio } = project;
  const email = createEnquiryEmail({ ...studio, audience: 'architects' }, context);
  assert.match(email.subject, /Studio enquiry/);
  assert.match(email.text, /For Architects form/);
  assert.match(email.text, /EXECUTION SCOPE/);
  assert.ok(!email.text.includes(phone));
});

test('a phone-only enquiry gets a call action, with no broken email action or empty optional rows', () => {
  const email = createEnquiryEmail({ ...project, email: '', studio: '' }, context);
  assert.ok(!email.html.includes('mailto:'));
  assert.match(email.html, /href="tel:\+919876543210"/);
  assert.match(email.text, /Follow up by phone/);
  assert.ok(!email.text.includes('Studio:'));
  assert.ok(!email.text.includes('Email:'));
});

test('visitor text remains text in HTML, and cannot introduce email headers', () => {
  const email = createEnquiryEmail({ ...project, name: '<img src=x onerror="alert(1)">',
    studio: '', location: 'Mumbai\r\nBcc: hidden@example.test',
    vision: '<script>alert("test")</script> & drawings\nSecond line',
  }, context);
  assert.ok(!email.html.includes('<img src=x'));
  assert.ok(!email.html.includes('<script>'));
  assert.match(email.html, /&lt;script&gt;/);
  assert.match(email.html, /&amp; drawings<br>Second line/);
  assert.ok(!/[\r\n]/.test(email.subject));
  assert.ok(email.text.includes('<script>alert("test")</script> & drawings'));
});
