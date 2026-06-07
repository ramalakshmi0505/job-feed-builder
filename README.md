# Job Feed Builder

A small n8n automation that pulls open roles from a set of companies' careers pages, keeps only the jobs worth a look, and drops them into a Google Sheet. It runs on its own every morning, so you check one tidy list instead of twenty career pages.

I built it while job searching in the Netherlands, where you can only get a work visa through an IND-recognised sponsor. Every company in the list is one of those sponsors, so the feed is pre-filtered to places that can actually hire you. Swap in any companies you like and it works for any search.

## How it works

One workflow, four steps.

1. **Build Targets.** A short list of companies, each with the job-board system it uses and its slug. This is the only thing you edit.
2. **Fetch Postings.** Talks directly to each company's job-board API. No scraping, no headless browser.
3. **Parse, filter, dedupe.** Normalises the responses, keeps the roles whose title and location match your filters, and skips anything it has shown you before.
4. **Append Pipeline.** Writes the clean matches to a Google Sheet.

There is no separate sponsor register lookup. Because the company list is curated to sponsors, the list itself is the filter.

## The useful trick

Most companies post jobs through one of a handful of applicant tracking systems, and those expose clean public JSON. You can tell which one a company uses from its careers page URL:

| URL contains | ATS | Endpoint pattern |
|---|---|---|
| `boards.greenhouse.io` or `job-boards.greenhouse.io` | greenhouse | `boards-api.greenhouse.io/v1/boards/SLUG/jobs?content=true` |
| `jobs.lever.co` | lever | `api.lever.co/v0/postings/SLUG?mode=json` |
| `jobs.ashbyhq.com` | ashby | `api.ashbyhq.com/posting-api/job-board/SLUG` |
| `careers.smartrecruiters.com` | smartrecruiters | `api.smartrecruiters.com/v1/companies/SLUG/postings` |

The slug is the part right after the domain.

## What's in here

```
workflow/
  job_feed_builder.json   the n8n workflow
dashboard/
  dashboard_pipeline.js   reads the results sheet and renders the matches
```

## Setup

1. Create a Google Sheet with a tab named `pipeline`. Put these headers in row 1: `title`, `company`, `location`, `url`, `ats`, `found_at`, `sponsor_confirmed`.
2. Import `workflow/job_feed_builder.json` into n8n.
3. In the **Append Pipeline** node, replace `PASTE_YOUR_SHEET_ID` with your sheet ID and attach a Google Sheets credential.
4. In the **Build Targets** node, edit the list to the companies you want. Use the table above to find each one's ats and slug from its careers page URL.
5. Click Execute Workflow once to test, then toggle the workflow Active so it runs daily.

The starter list (Adyen, Backbase, Bitvavo, Mollie) is verified against live job boards. Backbase's greenhouse slug is `workatbackbase`, not `backbase`, which is the kind of detail that makes a fetch return nothing if you guess it.

## Dashboard (optional)

To see the feed on a page instead of in the sheet: publish the `pipeline` tab as CSV (File, Share, Publish to web, CSV), paste that URL into `dashboard/dashboard_pipeline.js`, and add `<div id="pipeline"></div>` plus the script tag to your page.

## Customising

- **Which roles.** The keyword filter lives in the parse node. Edit the `titleRe` regex to match the titles you want.
- **Notifications.** Add a Slack or email node after Append Pipeline for a morning digest.
- **Reset the dedupe.** To re-test from scratch, open the parse node and change `staticData.seen = staticData.seen || {}` to `staticData.seen = {}`, run once, then change it back.

## Notes

- Companies on Workday use a different request shape and are not covered here.
- Duplicates are tracked by job URL in the workflow's static data, so each role shows up once.
