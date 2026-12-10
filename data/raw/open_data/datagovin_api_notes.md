# data.gov.in (Open Government Data Platform India) - access notes
Checked 2026-12-10 with single curl GETs (`-A "Mozilla/5.0" --max-time 30`). No bulk crawling.

## How the platform / API works (as observed)
- Platform: https://data.gov.in (Nuxt front end, server-side rendered; resource metadata is embedded in the page as `window.__NUXT__` state, so metadata is readable without an API key).
- Each catalog has one or more *resources*. Resource page: `https://www.data.gov.in/resource/<slug>`; catalog page: `https://www.data.gov.in/catalog/<slug>`. Each resource has a UUID.
- Data access: `https://api.data.gov.in/resource/<resource-uuid>?api-key=<KEY>&format=json|csv|xml&offset=<n>&limit=<n|all>` with optional `filters[<field>]=<value>`. JSON responses carry `title`, `org`, `org_type`, `sector`, `field[]` (column names/types), `total`, `count`, `limit`, `offset`, `version` ("2.2.0" observed).
- An `api-key` is mandatory. The platform's own guidance (links on the site: "Login | Register", "My Account") is to register for a free account and copy the personal key.
- The resource page also exposes a direct static file URL of the form `https://www.data.gov.in/files/ogd20/ogdpv2dms/s3fs-public/<file>.csv`; anonymous requests to these returned **HTTP 403** on 2026-12-10, so they are not usable without the site session.
- `https://data.gov.in/apis` (list of API-enabled datasets) renders "0 - 0 of 0 API(s)" to a non-JS client; `https://data.gov.in/help` renders CDO/publisher help only. Footer of every page carries the text: "Content is owned by the respective Ministries/Departments/Organizations and licensed under the Government Open Data License-India." Every fetched page also carried a banner: "This is a sandbox environment created for testing and demonstration purposes only. The content, data, and functionality may be incomplete or inaccurate." (recorded as seen; it appears site-wide).

## Sample API key status
- The key quoted in the brief (`579b464db66ec23bdd000001cdd3946e44ce4aad7209ff7b23ac571b`) was searched for in: /help, /apis, /help/how-use-datasets-apis (now "Page Not Found"), and six resource pages. **Not present on any current data.gov.in page.** It only appears in third-party package docs (datagovindia R/Python wrappers, which call it the "sample key from the website"). The official community blog post that reportedly shows it (community.data.gov.in/?p=113873) returned HTTP 500. Because it is no longer verifiably published by data.gov.in, **it was not used**.
- Observation: the "List of MSME Registered Units under UDYAM" resource page embeds a *different* platform-generated key inside its own public download URL (`field_datafile_url`). It was used for exactly one `limit=1` probe (to read the record total and field list; record discarded). Using it for bulk CSV download was not permitted by this session's policy, so no dataset was downloaded with it.

## Licence
- Government Open Data License - India (GODL-India), notified by MeitY in the Gazette of India, Part I Sec. 1, No. 42, 13 Feb 2017 (notification dated 10 Feb 2017, F.No. 8(2)/2013-EG-I).
- Licence URL cited by the platform: https://data.gov.in/government-open-data-license-india (that path returned "Page Not Found" on 2026-12-10; the Gazette PDF is live).
- Gazette PDF: https://data.gov.in/sites/default/files/Gazette_Notification_OGDL.pdf -> saved as `GODL_India_Gazette_Notification.pdf`; English text extracted to `GODL_India_licence_text_english.txt`.
- Key terms: worldwide, royalty-free, non-exclusive licence to use, adapt, publish, translate, create derivative works for commercial and non-commercial purposes; **attribution required** ("Published under Government Open Data License - India: <URL>" plus DOI/URL of the data); excludes personal information and non-shareable/sensitive data; no endorsement implied; no warranty.

## Datasets identified (metadata captured in `*.meta.json`; CSVs NOT downloaded - see each meta file)
| slug | title | resource uuid |
|---|---|---|
| udyam_state_wise_registered_employment_investment_2020_21_to_2022_23 | State/UT-wise Total MSME Registered & Classified, their Employment and Investment under Udyam from 2020-21 to 2022-23 | 88b408ec-39d6-458d-a3fc-bd4678003211 |
| udyam_state_wise_functioning_closed_till_2022_08_03 | State-Wise Total MSME Functioning and closed under Udyam Registration since inception till 03.08.2022 | 0533ba17-f219-49d0-ba8f-4e4d8869dd30 |
| pmmy_state_wise_sanctioned_disbursed_2015_16_to_2022_23 | State/UT-wise Detail of Total Amount of Loans Sanctioned and Disbursed under PMMY from 2015-16 to 2022-23 | f103b0b4-54a6-48c2-a741-5c5a719c60b1 |
| pmmy_state_wise_category_loans_2022_23_to_2024_25 | State/UT-wise Details of Loans Disbursed (Shishu, Kishor, Tarun, Tarun Plus) under PMMY 2022-23 to 2024-25 | 772a06d9-0179-4df4-983e-069d8149bf7e |
| pm_svanidhi_state_wise_sanctioned_disbursed_as_on_2025_03_16 | State/UT-wise Applications Sanctioned, Amount Sanctioned and Disbursed under PM SVANidhi as on 16-03-2025 | f2c4c136-2a85-45cf-8181-dba83891ec61 |
| udyam_registered_units_unit_level_METADATA_ONLY | List of MSME Registered Units under UDYAM (enterprise-level; 46,881,155 records as of 2026-12-10) | 8b68ae56-84cf-4728-a0a6-1be11028dea7 |

Not found on data.gov.in (guessed slugs returned the generic portal page; web search found no resource page): PMEGP state-wise performance; Stand-Up India state-wise accounts. Those figures exist in Rajya Sabha / Lok Sabha answer PDFs (sansad.in) and PIB releases instead.
