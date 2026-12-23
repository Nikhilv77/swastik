# Live enquiries and WhatsApp

Home now uses the same contact enquiry fields and submission endpoint as Contact. For Architects keeps its studio form. All three retain the brief download option. The floating WhatsApp button is enabled across the site and uses `PUBLIC_SWASTIK_WHATSAPP_NUMBER`; inline WhatsApp links use the same number.

## Finish the local Gmail connection

The ignored `.env` file contains the supplied business contact settings and the locally configured sender credential. To replace that credential, create a Google App Password for the sending account and paste it into `SWASTIK_SMTP_PASSWORD`; do not use the normal account password or commit credentials. Google requires 2-Step Verification for App Passwords: https://support.google.com/mail/answer/185833

Run `npm run enquiries:check` to verify SMTP authentication without sending email. Then run `npm run enquiries:check -- --send-test` to send one clearly labelled delivery test to the configured business inbox. Check the inbox and spam folder, then submit a dummy enquiry through Home, Contact and For Architects.

The local SMTP integration test uses a temporary localhost receiver and sends no external email: `node --test tests/enquiry-mail.test.mjs`.

## Enquiry email

Owner notifications include a branded HTML version and a full plain-text alternative. The subject identifies the enquiry category, location and studio or name. Contact information, project details and the unabridged brief appear in separate sections, followed by a reply-by-email action (or a phone action if no email was supplied), the time received in IST, form source and unique reference. The email's Reply-To remains the visitor's address when supplied.

`npm run enquiries:preview` creates fictional project, studio and phone-only examples under `.local/email-previews/`; it sends no email. Run `node --test tests/enquiry-email.test.mjs tests/enquiry-mail.test.mjs` to check optional fields, escaping, timestamps and multipart SMTP delivery.

## Configure Vercel

Set these in the project's private environment settings for the intended Preview / Production environments, then redeploy:

- `SWASTIK_ENQUIRY_MODE=smtp`
- `SWASTIK_ENQUIRY_TO`: receiving business inbox
- `SWASTIK_ENQUIRY_FROM`: sending Gmail address, optionally with the Swastik display name
- `SWASTIK_SMTP_HOST=smtp.gmail.com`
- `SWASTIK_SMTP_PORT=465`
- `SWASTIK_SMTP_USER`: full sending Gmail address
- `SWASTIK_SMTP_PASSWORD`: Google App Password
- `PUBLIC_SWASTIK_PHONE`: public number with country code
- `PUBLIC_SWASTIK_EMAIL`: public business email
- `PUBLIC_SWASTIK_WHATSAPP_NUMBER`: country code and number, digits only
- `SWASTIK_SITE_HOST`: exact deployment hostname

`SWASTIK_SMTP_URL` remains supported as an alternative to the separate SMTP settings and takes precedence if present. Public contact settings are built into pages, so changing them needs a rebuild. The local `.env` is not uploaded by Git and does not configure Vercel.

## Spam protection and request deadlines

Redis is optional and has been postponed at the owner's request. Leave both `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` unset for now. Live SMTP submissions use the honeypot, validation/body-size checks and a basic limit of five attempts per client IP every ten minutes within each server process.

Basic counters reset on process restarts and are not shared across Vercel instances, so this is weaker than a site-wide limit. It does not block delivery just because Redis is absent. SMTP configuration is still required.

To add shared counters later, set both private Upstash REST values. The existing atomic Redis script and ten-minute expiry remain available. Once Redis is configured, incomplete settings, malformed responses or provider failures return 503 instead of silently downgrading protection. Provider requests time out after 2.5 seconds. See the [Upstash REST format](https://upstash.com/docs/redis/features/restapi).

The form stops waiting after 30 seconds, restores the submit button and keeps entered details. It does not automatically retry: the server might have accepted the email before a connection timed out. Visitors are told this before retrying.

`npm test` checks timeout, error, shared-counter and configuration behavior, in addition to the email and SEO tests. The optional `tests/enquiry-redis.integration.mjs` test exercises the atomic script against disposable localhost Redis. Do not run that integration against a production database.

## Current activation status

The supplied WhatsApp number and public contact details are configured locally. On 20 December 2026, Gmail SMTP authentication succeeded, a labelled delivery test was accepted by the mail server, and a dummy enquiry through the local website API returned HTTP 201 after SMTP submission. The owner still needs to confirm receipt in the inbox or spam folder. Vercel environment settings and deployment have not been configured in this task.

Shared Redis protection was implemented and tested, then made optional when the owner chose to postpone it. No hosted Redis database is required for the current setup. A production-mode endpoint check without Redis confirms that requests reach validation and the basic counter returns 429 after five attempts. No external enquiry email was sent by this follow-up check.
