# Browser and mobile-layout review — 20 December 2026

The owner authorized Playwright from the terminal after the interactive browser connection failed. These checks used a separate localhost production-build server in enquiry **preview** mode, without loading `.env`. They did not send external email, contact WhatsApp, publish changes or use the owner's Chrome profile.

## Results

| Check | Coverage and result |
| --- | --- |
| Layout and resources | All seven public pages at 320, 390, 768, 1280 and 1920 CSS pixels in Chromium; 390 and 1280 in WebKit. All 49 combinations passed: HTTP 200, no horizontal overflow, broken loaded images, failed resource requests or JavaScript exceptions. Full-page screenshots were captured; desktop and phone contact sheets were visually reviewed. |
| Accessibility scans | Zero violations in the selected WCAG A/AA axe rules after fixes: all seven pages at 390 and 1280 in Chromium, plus project and enquiry dialogs in Chromium and WebKit. This is automated coverage, not accessibility certification. |
| Interactions | All 58 checks passed across Chromium/WebKit at 390 and 1280: mobile navigation, menu focus loop/Escape, resizing, modal bounds, keyboard containment and focus return, all four project image aspect ratios, service disclosures, form validation, select styling, brief downloads and error recovery. Native browser-toolbar focus during dialog Tab navigation is allowed; focus never reaches the inert page behind the dialog. |
| Motion | All 28 checks passed: intro completion, Home pause/resume, preference changes, slideshow focus pause, independent modal scrolling, Process reduced-motion switching and phase-jump semantics. Mobile WebKit does not expose Playwright wheel input; its scroll-container check uses keyboard PageDown. Actual touch swipes remain a physical-device check. |
| Landscape and error states | All 36 checks passed: all seven pages at 844×390 in both engines; landscape modal bounds; dialog accessibility and outside-click closing; 200% root-font enlargement on the six inner pages; offline and timed-out submissions preserving entries and restoring the submit button without retrying automatically. Root-font enlargement is not a substitute for testing every browser's zoom or mobile text-size setting. |
| Slow connection | Chromium at 390px, empty cache, 150ms latency, 1.6Mbps download and 750Kbps upload: Home rendered, the enquiry dialog opened/closed, and there was no overflow or runtime exception. The local sample loaded in approximately 4.2 seconds; this is not a production Core Web Vitals or Lighthouse score. |
| Existing verification | All 26 email/SMTP, SEO, request and rate-limit tests still pass. Astro diagnostics report zero errors/warnings/hints; Node and Vercel builds pass. |

## Fixes made

1. Slightly darkened the warm accent and form hint text, and increased inactive Process-number opacity to meet the scanned contrast thresholds on the existing warm background. The background and page compositions were retained.
2. Matched the mobile menu's accessible name to its visible Menu/Close label.
3. Remembered the actual modal trigger and explicitly restored focus when closing, including pointer-opened dialogs in WebKit.
4. Changed Process phase controls from incomplete tab semantics to labelled navigation buttons with `aria-current="step"`; their existing scroll-jump behavior is unchanged.
5. Made Process respond to reduced-motion changes during the session, stopping Lenis, removing its ticker/lock observer and settling active image/note/record animations.
6. Added a shared scroll-lock binding so an in-flight Lenis animation stops while a dialog or mobile menu is open, then resumes normally after closing.

Some initial harness failures were corrected rather than changing the product: a native dialog can Tab into browser chrome; `outline-style: none` can still report a nonzero computed outline width; mobile WebKit does not support Playwright mouse-wheel input. Those were not treated as product defects.

## Repeat the checks

Use Node 24 or later:

```sh
npm ci
npx playwright install chromium webkit
npm run build
npm run browser:check
```

`browser:check` starts and stops its own preview-mode server on an available localhost port. It refuses non-local test origins and uses fictional enquiry details. Reports and screenshots are saved under ignored `.local/browser-results/`:

- `layout-report.json`
- `interaction-report.json`
- `motion-report.json`
- `extra-report.json`
- `network-report.json`

The browser tools are development dependencies. They are not imported into the website or its server bundle.

## Still requiring physical devices or a live deployment

- Real iPhone Safari and Android Chrome touch scrolling, native select pickers, on-screen keyboard, safe-area insets and browser toolbar resizing.
- VoiceOver/TalkBack and a complete manual screen-reader/focus/zoom review.
- WhatsApp app handoff to the supplied number.
- Live deployed enquiry delivery with hosted Redis/SMTP configured, plus production network/performance measurements.

No remaining layout or runtime defects were found within the tested cases. Remaining dependency, hosting, CMS, SEO activation and handover work is tracked separately in `project-status.md`.
