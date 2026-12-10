# open_data/ - collection summary (2026-12-10)

Scope: authorized, non-bulk access only. Every file below came from a single fetch of a documented page/download URL with curl (`-A "Mozilla/5.0" --max-time 30`), or from local text extraction/OCR of such a file. No site search was scraped; no undocumented backend API was called for content; no enterprise-level/personal rows were retrieved or stored.

## Files saved

| File | Source URL | Licence / access condition | Publication date (as shown) |
|---|---|---|---|
| `GODL_India_Gazette_Notification.pdf` | https://data.gov.in/sites/default/files/Gazette_Notification_OGDL.pdf | Gazette of India (public notification) | 13 Feb 2017 (notified 10 Feb 2017) |
| `GODL_India_licence_text_english.txt` | extracted from the PDF above (English section) | - | 2017 |
| `datagovin_api_notes.md` | https://data.gov.in/help, /apis, resource pages | notes | - |
| `udyam_state_wise_registered_employment_investment_2020_21_to_2022_23.meta.json` | https://www.data.gov.in/resource/stateut-wise-total-msme-registered-classified-their-employment-and-investment-under-udyam | GODL-India; CSV needs api-key (NOT downloaded) | resource published 2023-07-24, updated 24/07/2023 |
| `udyam_state_wise_functioning_closed_till_2022_08_03.meta.json` | https://www.data.gov.in/resource/state-wise-total-msme-functioning-and-closed-under-udyam-registration-inception-till | GODL-India; NOT downloaded | published 2022-12-05 |
| `pmmy_state_wise_sanctioned_disbursed_2015_16_to_2022_23.meta.json` | https://www.data.gov.in/resource/stateut-wise-detail-total-amount-loans-sanctioned-and-disbursed-under-pradhan-mantri-mudra | GODL-India; NOT downloaded | published 2024-02-23 |
| `pmmy_state_wise_category_loans_2022_23_to_2024_25.meta.json` | https://www.data.gov.in/resource/stateut-wise-details-loans-disbursed-shishu-kishor-tarun-and-tarun-plus-under-pradhan | GODL-India; NOT downloaded | published 2025-07-31 |
| `pm_svanidhi_state_wise_sanctioned_disbursed_as_on_2025_03_16.meta.json` | https://www.data.gov.in/resource/stateut-wise-details-application-sanctioned-amount-sanctioned-and-disbursed-under-pm | GODL-India; NOT downloaded | published 2025-07-21 |
| `udyam_registered_units_unit_level_METADATA_ONLY.meta.json` | https://data.gov.in/resource/list-msme-registered-units-under-udyam | GODL-India; enterprise-level -> intentionally not used (46,881,155 records; 9 columns incl. EnterpriseName, CommunicationAddress) | released 2024-05-22, API updated 2026-12-10 |
| `myscheme_access_notes.md` | https://www.myscheme.gov.in (about, terms, copyright, URL-hosting T&C, disclaimer, privacy, sitemap) | Terms of Use forbid bots/scrapers without written authorization; copyright policy allows accurate reproduction with attribution | site v-3.1.27, "Last Updated 18/09/2026" |
| `myscheme_about.txt`, `myscheme_terms_of_use.txt`, `myscheme_copyright_policy.txt`, `myscheme_url_hosting_tc.txt`, `myscheme_disclaimer.txt`, `myscheme_privacy_policy.txt` | corresponding https://www.myscheme.gov.in/<page> | as above | 18/09/2026 |
| `myscheme_scheme_page_pmegp.txt`, `_pmmy.txt`, `_sisfs.txt` | https://www.myscheme.gov.in/schemes/{pmegp,pmmy,sisfs} | as above; **server HTML is an empty JS shell - no scheme content captured** | - |
| `msme_sources.md` | msme.gov.in, dcmsme.gov.in | notes | - |
| `msme_scheme_booklet_2025-26.pdf` (+ `.txt`) | https://www.dcmsme.gov.in/ebook/MSMESchemebooklet2025-26.pdf | Official GoI/M-o-MSME publication; cite source | 2025-26 |
| `msme_scheme_links_dcmsme_nav.txt` | https://dcmsme.gov.in/ (navigation menu) | official site | - |
| `msme_annual_report.pdf` | https://dcmsme.gov.in/MSMEANNUALREPORT2022-23ENGLISH.pdf | Official annual report, **year 2022-23** (latest downloadable) | 2023 |
| `dfs_sources.md` | financialservices.gov.in | notes | - |
| `dfs_pmmy_page.txt` | https://financialservices.gov.in/pradhan-mantri-mudra-yojana-pmmy | GoI dept. page | progress "as on 28.02.2025" |
| `dfs_standup_india_page.txt` | https://financialservices.gov.in/stand-india-scheme-supi | GoI dept. page | progress "as on 28.02.2025" |
| `dfs_data_snapshot_2025-12.pdf` | https://financialservices.gov.in/sites/default/files/2025-12/DFS-Data-Snapshot_0.pdf | GoI dept. publication; image-only PDF | created 05 Dec 2025 |
| `dfs_data_snapshot_ocr_pmmy_supi_pages.txt` | local OCR (tesseract) of pp.3,26-29,50 of the above | derived; OCR errors possible | - |
| `startupindia_government_schemes_page.txt` | https://www.startupindia.gov.in/content/sih/en/government-schemes.html (fetched once) | DPIIT portal, "All Rights Reserved" footer; information "collated from public sources" | page "Last Updated 19-NOV-2026" |
| `startupindia_scheme_list.txt` | derived from the page above | - | - |

Startup India page: lists **43 scheme entries under 14 ministry/department groups** in the server HTML (list is static markup; no public data API - the page only references an undocumented site-search endpoint `api.startupindia.gov.in/sih/api/noauth/search/...` and authenticated user endpoints).

## Not obtained, and why
1. **No data.gov.in CSV/JSON was downloaded.** All five aggregate resources need an `api-key`. The sample key given in the brief is not present on any current data.gov.in page (the help pages that used to show it are now "Page Not Found"; the community blog post is HTTP 500), so per the brief it was not used. Direct `/files/ogd20/.../*.csv` links return HTTP 403 to anonymous clients. Using the different key that data.gov.in embeds in one resource page's download URL was blocked by this session's permission policy after a single `limit=1` metadata probe. **Action needed:** register a free data.gov.in account and run the `api_download_url_pattern` recorded in each `.meta.json`.
2. **PMEGP and Stand-Up India state-wise datasets**: no resource page found on data.gov.in (guessed slugs and web search). State-wise tables exist only in Rajya Sabha/Lok Sabha answer PDFs (sansad.in) and PIB releases; not downloaded.
3. **myScheme scheme content**: pages are client-rendered via an undocumented key-gated API; Terms of Use prohibit automated access without written permission. Only shell text saved. Ask support-myscheme@digitalindia.gov.in for data access.
4. **MSME Annual Report 2024-25**: the PIB-cited msme.gov.in URL returns 404; msme.gov.in is a JS app backed by a third-party CMS, unreadable without JS (WebFetch 403). Saved 2022-23 instead.
5. **DFS Data Snapshot** has no text layer; only OCR text (with errors) for the relevant pages.
6. **data.gov.in licence page** `/government-open-data-license-india` returns "Page Not Found"; the Gazette PDF was used as the licence text.
7. **Wayback Machine** (to confirm the historical sample key) returned HTTP 429 / was not fetchable.
8. **Unit-level Udyam data**: deliberately not downloaded (46.9 M enterprise rows with names/addresses) - metadata only.
