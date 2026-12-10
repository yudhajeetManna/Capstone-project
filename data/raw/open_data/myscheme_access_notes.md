# myScheme (https://www.myscheme.gov.in) - access notes (2026-12-10)

## Official public API or bulk download?
- **None found.** No developer/API page, no "download all schemes" link, no data export is offered on the site. Sitemap (`/sitemap.xml` -> `/sitemap-0.xml`, 38 URLs, lastmod 2026-11-19) lists only static pages; **no `/schemes/<slug>` URLs are in the sitemap.**
- The front end (Next.js, assets on cdn.myscheme.in) loads scheme content in the browser from `https://api.myscheme.gov.in/schemes/v6/public/schemes/...` (plus `/v1/feedback`, `/transactions/v2/...`, `/accounts/v4/...`) using a hard-coded `x-api-key` header embedded in the JavaScript bundle. This is an **internal, undocumented** backend, not a published public API; it was **not called**.
- No robots.txt restriction (`Allow: /`), but the Terms of Use are explicit (see below).

## Terms (from pages fetched individually; full text saved alongside)
- Terms of Use (`myscheme_terms_of_use.txt`): "LIMITATION ON USE: Any unauthorized use of myScheme is prohibited. The use of any software (e.g. bots, scraper tools) or other automatic devices to access, monitor, or copy the platform pages is prohibited unless expressly authorized by the myScheme in writing." Content "provided by the various Organizations, Departments, and Ministries"; not a statement of law.
- Copyright Policy (`myscheme_copyright_policy.txt`): "Material featured on this platform may be reproduced free of charge ... reproduced accurately and not ... in a derogatory manner or a misleading context ... the source must be prominently acknowledged." Third-party/user-submitted material excluded.
- T&C for URL Hosting (`myscheme_url_hosting_tc.txt`): governs partners embedding myScheme links; URL must stay unmodified, no framing/iframes.
- Disclaimer / Privacy Policy saved (`myscheme_disclaimer.txt`, `myscheme_privacy_policy.txt`).
- About (`myscheme_about.txt`): National Platform for scheme discovery; developed/operated by NeGD (MeitY) with DARPG; powered by Digital India Corporation. Version shown: v-3.1.27, "Last Updated On: 18/09/2026". Contact: support-myscheme[at]digitalindia[dot]gov[dot]in, (011) 24303714.

## Conclusion for this project
- Scraping the search or scheme pages would breach the Terms of Use. The compliant routes are (a) the copyright policy's permission to reproduce material with attribution for pages a human reads, or (b) writing to support-myscheme@digitalindia.gov.in to request API/bulk access in writing.
- `/terms`, `/faq`, `/hyperlinking-policy` returned 404; `/faqs` exists per sitemap (not fetched).

## Sample scheme pages (3 fetched: /schemes/pmegp, /schemes/pmmy, /schemes/sisfs)
- All three returned HTTP 200 with an identical 41,955-byte Next.js shell; `__NEXT_DATA__.props.pageProps` is empty, `nextExport: true`. **No scheme text is present server-side**; the extracted "text" (`myscheme_scheme_page_*.txt`) is only header/footer chrome. Structure, when rendered in a browser, is populated from the API above (details, benefits, eligibility, application process, documents required, FAQs, sources, news, application channel). WebFetch of the same URL returned HTTP 403.
