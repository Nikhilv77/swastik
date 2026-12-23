/// <reference types="astro/client" />
declare namespace App {
  interface Locals {
    siteSettings?: import("./lib/site-content").SiteSettings;
    contactPage?: import("./lib/site-content").ContactPageContent;
    cmsPreview?: "site-setting" | "contact-page" | import("./lib/editorial").EditorialKind;
    editorialDraft?: {
      kind: import("./lib/editorial").EditorialKind;
      content: import("./lib/editorial").EditorialPage<import("./lib/editorial").EditorialKind>;
    };
  }
}
