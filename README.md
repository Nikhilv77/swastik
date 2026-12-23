# Swastik

A fresh, image-led Astro website based on the selected section concepts. The navbar, headings, service labels, process panels, buttons and footer links are real HTML. Architectural images contain no added text overlay or artificial dark fade.

## Develop

Use Node.js 24 and npm.

```sh
npm install
npm run dev
```

Open http://127.0.0.1:4321. Run `npm run check` and `npm run build` before delivery. `npm run preview` serves the production build.

## Design controls

All seven public pages share the off-white palette in `src/styles/home-light.css`, with dark text and warm brown accents. Keep photographs clear, using only small edge fades where needed on Home. The other light pages use contained photographs with clean edges and no fade. Navigation is centered, transparent at the top and backed by off-white after scrolling, with black links and no text shadows. Filled buttons keep their background on hover and have no contrasting border. Contact and For Architects use labels above borderless, softly filled fields and borderless dropdown menus, with a constant field background on hover and a visible keyboard focus indicator. Desktop section padding stays around 2.25–3rem per side so adjoining sections do not create oversized gaps. Services uses a borderless accordion with the same smooth opening and closing as the homepage cards. Process uses borderless phase groups and lighter stage headings. Projects uses borderless gallery cards and the same light design for published project details, draft previews and image dialogs. About uses a contained panorama and compact story and collaboration sections.

Unscrolled desktop navigation uses regular-weight black text without an underline, including on hover. Scrolled navigation retains its active-link underline. Tab, search and Apple touch icons use the black logo on off-white. Rebuild them with `node scripts/prepare-favicons.mjs` from the preserved logo mask in `assets/brand/favicon-master.png`; the main asset script also includes them in `brand` and `favicons` builds.

Brief, project-image and WhatsApp preview dialogs share `src/components/Modal.astro` and `src/styles/dialogs.css`: rounded borderless shells, a fixed close button, an independently scrolling body and soft borderless controls. `src/scripts/dialogs.ts` animates entry and dismissal, including Escape and outside clicks, while retaining native dialog focus management and reduced-motion support. `src/styles/scrollbars.css` supplies slim rounded scrollbars and a stable page gutter.

Project image dialogs fit their width to the photo’s aspect ratio and available viewport height, keeping rounded photo edges without side bars. Form controls suppress mobile tap highlights and outer focus rings, using a thin inset focus cue instead. Select backgrounds remain steady when pressed or opened.

`src/styles/tokens.css` controls the palette, typography, margins and dark overlay. Change `--overlay-color`, `--overlay-opacity`, `--overlay-mid-opacity` and `--overlay-width` to tune the fade. `--overlay-softness` defaults to `0px`. Phone-specific overlay rules live in `src/styles/mobile.css`.

The source images retain natural architectural shadows. Artificial shading is applied only by CSS. Set `--overlay-strength: 0` to disable the entire overlay without changing an image.

Sections and their backgrounds scroll together in normal document flow, with no fixed image stage or crossfade animation. The fixed navbar is 72px tall on desktop and 64px plus any device safe-area inset on mobile, with a compact logo lockup. Without JavaScript, navbar links still work. The mobile navbar uses a native disclosure, supports Escape and contains keyboard focus while open.

The hero and Why Swastik sections use two independent architectural photographs. A shallow transparent limestone/travertine foreground joins their edges, with no plants in this transition. Each section has its own CSS overlay. Phones load separate portrait compositions, rather than heavily cropping the desktop panoramas. The previous continuous-image implementation is archived under `assets/design-concepts/2026-12-03/retired-continuous-opening/`.

Each opening section stays compact at approximately 39vw tall, bounded between 480px and 688px; content can grow to accommodate text. On phones the opening sections have 576px and 480px minimum heights. Desktop photographs occupy the right 76% of each section and blend into the text area with a CSS edge mask, preserving more of the image height. The hero is anchored to the bottom to retain the swimming pool; the courtyard is anchored to the top to retain its ceiling and canopy. The rock is reduced to a thin foreground lip, with only a 4px desktop overlap. Phone photographs fill the width, with a smaller rock treatment.

High-quality AVIF and WebP exports stay within native source dimensions. `src/data/opening-scenes.json` records the exact sizes used by the picture elements and hero preload links. The restored approved desktop hero is 1672×941, the courtyard is 1817×866, and phone sources are 1122×1402. This is not native 4K imagery.

Phone-specific styling lives in `src/styles/mobile.css`. Copy uses a narrower reading width and slightly stronger text weight. The opening overlays leave more of the architecture visible. Services and process use compact two-column lists on phones. The material gallery sits behind the lower service controls; workflow steps sit over a darkened stair photograph. Mobile links and buttons have at least 44px touch targets, the header respects device safe areas, and the footer and dialogs use phone-friendly spacing. Desktop composition is unaffected by these phone-only rules.

Services shares the opening sections’ `--compact-section-height`, right-side 76% photograph, dark CSS overlay and text sizing. Its material gallery uses native 1672×941 exports at AVIF quality 82 / WebP quality 94, with labels aligned to the reframed panels. On phones the section has a 480px minimum height and a landscape material gallery behind the lower service controls.

The courtyard-to-services join uses a refined version of the original broad-leaf houseplant separator. `LandscapeBridge.astro` spans the boundary without adding page height. Services overlaps by 2px; the whole transparent plant asset is aligned at source row 430/724. It fills the original 100% page width without masks or vertical compression. The bulky left clump was made smaller, and both plant separators now use the same tree-free houseplant ribbon. `src/styles/transition.css` controls the join. This is a static foreground layer with no fade or parallax animation. The decorative image is hidden from assistive technology and cannot intercept pointer input.

## Files

- `src/components/Navbar.astro`: desktop and mobile navigation.
- `src/components/OpeningScene.astro`: independent hero and courtyard pictures, with mobile art direction.
- `src/components/LandscapeBridge.astro`: stone foreground at the hero/courtyard boundary and tree foreground at the courtyard/services boundary.
- `src/components/Brand.astro`: reusable logo and live Execution Partners subtitle.
- `src/pages/index.astro`: six sections and the local interaction dialogs.
- `src/data/site.ts`: navigation, services and process copy.
- `src/styles/`: separate tokens, navigation, layout and section styling.
- `src/scripts/site.ts`: active navigation, mobile menu and dialogs.
- `public/brand/swastik-wordmark.svg`: transparent ivory wordmark with an embedded image mask.
- `public/brand/swastik-wordmark.png`: transparent PNG version for reuse.
- `assets/brand/`: logo master and original monochrome source.
- `assets/site-images/`: full-resolution architectural sources with no artificial overlays.
- `public/images/`: responsive AVIF and WebP delivery assets.
- `assets/design-concepts/2026-12-03/`: original mockups and their revisions.
- `assets/generation.json`: built-in imagegen prompts and original generation paths.
- `assets/split-opening-generation.json` and `assets/split-opening-mobile-generation.json`: current opening image prompts and generation paths.
- `assets/foreground/transition.png`: transparent tree and planting master; its built-in imagegen prompt is in `assets/foreground-generation.json`.
- `assets/foreground/stone.png`: transparent rock threshold, with no plants.
- `scripts/prepare-opening-scenes.mjs`: prepares four independent opening source images and their delivery manifest.
- `scripts/prepare-transition.mjs`: prepares responsive tree and rock WebP delivery files and their size manifests.
- `scripts/prepare-assets.mjs`: reproducible delivery-image and logo preparation (`npm run assets`).

To prepare just the opening pictures and foreground joins, run `node scripts/prepare-assets.mjs opening transition`.

## Current behavior

The header and footer link all seven pages. The Projects page explains the execution methodology using the labelled Courtyard House concept. Home, Contact and For Architects offer enquiry submission and a brief download option. Floating WhatsApp is enabled across the site when its public number is configured.

Astro routes live in `src/pages/` and shared route paths in `src/data/routes.ts`. Dedicated pages share `Layout.astro`, `PageHero.astro` and `PageSection.astro`. See [client requirements](docs/client-requirements.md) and [project status](docs/project-status.md) for scope and next steps.

Projects can also load published entries from the optional [Swastik content editor](cms/README.md). The Projects index and detail routes read current content when requested. The original Courtyard House gallery works with or without a CMS connection.

## Browser quality checks

Run `npm run build`, install the test browsers with `npx playwright install chromium webkit`, then run `npm run browser:check`. The checks start their own localhost preview server and send no external enquiry emails. See the [browser/mobile review](docs/browser-quality-2026-12-20.md) for results, coverage and physical-device checks still needed.

## Deploy to Vercel

Technical SEO configuration and remaining domain / Search Console steps are documented in [SEO setup](docs/seo.md). Set the final `SWASTIK_SITE_HOST` before a public production build; unconfigured and preview builds remain `noindex`.

Import this repository with the project root set to the repository root, the Astro framework preset and Node.js 24.x. Use `npm run build` and leave the Output Directory override disabled. `vercel.json` selects Astro, and `astro.config.mjs` selects the Vercel adapter when Vercel sets `VERCEL=1`. The adapter writes static pages and server functions to `.vercel/output`; local builds retain the standalone Node adapter.

Push changes to `main` to deploy. Redeploying an older commit will not include local configuration changes. The Projects pages and enquiry API need server functions, so uploading only the static files is insufficient.

To verify the Vercel output locally, run `VERCEL=1 npm run build`. It should generate `.vercel/output/static/index.html`, `.vercel/output/config.json` and `.vercel/output/functions/`.

Set the contact and SMTP environment variables described below in Vercel before building if those features should be enabled. Without SMTP configuration, enquiry submission remains disabled. Set `SWASTIK_SITE_HOST` to the confirmed public hostname. The older `swastik-pied.vercel.app` hostname should only be used if it is still the intended production site. The optional CMS must have a deployed, reachable URL to serve published projects.

## Enquiries

- Without an explicit mode, `npm run dev` saves dummy enquiries in the ignored `.local/enquiries/` folder. If `SWASTIK_ENQUIRY_MODE=smtp` is set, development uses the real mail connection too. WhatsApp uses the configured public number, with a local preview only when no number is set.
- For live delivery, follow [live enquiry setup](docs/live-enquiries.md) and `.env.example`. Set `SWASTIK_ENQUIRY_MODE=smtp`, a business recipient, an authorised sender, and either separate SMTP host/port/user/password settings or a TLS-enabled SMTP URL. Store credentials in private environment variables. `npm run enquiries:check` verifies authentication without sending email. Set `PUBLIC_SWASTIK_WHATSAPP_NUMBER` before building to enable real WhatsApp links.
- Set `SWASTIK_SITE_HOST` in the build environment to the exact public or staging hostname. Run `npm run build` and `npm start` on a Node host. Astro prerenders the pages and serves the enquiry endpoint at runtime. Keep the Node server behind the HTTPS proxy and configure the proxy to replace incoming forwarded headers with trusted values. Keep preview mode on localhost.

## Previous project

The previous source, Blender assets, Python environment, media, build and configuration snapshots were moved to `../swastik-archive/2026-12-03-before-image-rebuild`. The current project no longer depends on Blender, video rendering or Three.js. Home and Process use GSAP/Lenis for motion. `docs/legacy-archive.json` records what was preserved.

Workflow uses the same shared compact section height and desktop image mask as Services. Four smaller cards follow the stair on wide screens; tablets use a two-column grid beside the copy and phones use a two-column grid below the heading. A thin stone foreground covers the Services / Process boundary.

Projects and Contact share the compact section height, right-side image mask and live CSS overlay. Their bottom-anchored photographs preserve the pool foreground. Phones use 480px minimum sections with landscape images at the bottom. The later photo joins use the same shallow transparent natural rock as the opening; the Process / Projects edge is mirrored for variation. The same tree-free houseplant ribbon joins both the courtyard/services boundary and Contact/footer boundary, retaining whole leaf outlines without cropping masks. These add no page height or animation. All four generic scene images use native-size, high-quality exports recorded in `src/data/scene-images.json`.

The rock fades now begin at 12% and reach full opacity at 36%, covering more of the text/image seam. The mirrored rock uses the matching reversed mask.

Sections use an explicit overlay element at z-index 2, above the underlay at 0 and main photograph at 1. Strength is 1, with left/middle gradient alpha 0.92/0.78. A faint full-width photo underlay fills the previously solid area behind each section’s text while the main 76%-width image retains its framing. Mobile uses a subtler vertical underlay. Footer shading stays at its original fixed gradient and is independent of the section overlay strength.

Workflow and Contact use `process-v2.png` and `contact-v2.png`: targeted edits removing foreground trees crossing top boundaries while retaining architecture, low planting and lighting. Originals remain saved. `prepare-assets.mjs` emits versioned filenames to avoid stale browser images. Contact’s picture width is capped by its native aspect ratio and anchored at the top, retaining roof and pool vertically on desktop and mobile. Separate views remain a sequence of rooms, rather than a geometrically continuous stitched building.

## Brand intro

`Intro.astro`, `intro.css` and `intro.ts` animate the saved Swastik wordmark on a solid black background. Execution Partners follows, then the intro exits after about 3.2 seconds. It plays once per browser using `swastik:intro:seen:v1` in localStorage. Escape dismisses it, reduced motion bypasses it, and an inline 4.5-second fallback releases the page if the main script fails.

Open the normal site URL in a fresh incognito session to see the first-visit intro.
