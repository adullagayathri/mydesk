# MyDesk

**Your Monday, handled.**

[Open MyDesk](https://adullagayathri.github.io/mydesk/) · [Source repository](https://github.com/adullagayathri/mydesk)

MyDesk helps an office manager review a weekly Discovered export, identify applications that may need attention and prepare one email per hiring manager. The customer described a two-hour Monday review. Time savings have not been measured.

**Follow-up revision verified on 18 December 2026.** The initial release recorded an owner-reported manual check and synthetic automated tests. The revised source explains draft exclusions and separates warnings from application totals. A [private-data acceptance check](CUSTOMER-CHECK.md) compared every application and both managers’ drafts on two dates. The frozen ZIP preserves the original release. GitHub Pages builds the current site from main.

[Setup](#local-setup) · [Correction evidence](evidence/session-corrections/README.md) · [Initial release evidence](evidence/REPORT.md) · [Known limits](TESTING.md) · [GitHub Actions and Pages](DEPLOYMENT.md) · [Requirements](REQUIREMENTS.md)

![MyDesk hiring review using fictional applications](evidence/dashboard.png)

## Try the sample

Open MyDesk and select **Try sample data**. It uses [43 fictional records](fixtures/synthetic.csv) and a fixed review date of **15 November 2026**. Manually importing the same file defaults to the browser's current date, so select the fixed date to reproduce these results.

| Original outcome | Cases |
|---|---:|
| Needs follow-up | 12 |
| Unassigned | 1 |
| Verification | 9 |
| Within timeframe | 7 |
| Closed | 3 |
| **Total** | **32** |

The other 11 rows are retained within case histories. The sample has **13 follow-ups** including one without a manager. Jo Park and Sam Bell each start with six reminders. See [expected results for every source row](fixtures/expected.md).

## Session corrections

Expand a Verification record and select **Resolve issue**. For conflicting histories, choose a confirmed entry or enter different details and select why you trust them. Check the preview before confirming. If the stage or date is uncertain, cancel. A missing manager leaves an active application Unassigned. Conflicting names or misaligned columns require a corrected source export.

You can switch filters and return to an unfinished correction. Changing the selected entry, stage, date or manager clears the previous confirmation reason. Applying or undoing a correction clears the unfinished review reason for that application and keeps your private notes. Select a fresh reason before marking it reviewed.

Use **Corrected this session** to see original rows, confirmation times and changes. **Undo correction** goes back one step. Reopen a reviewed reminder before changing it. These changes last until reset or refresh. Update Discovered separately for future exports.

An untouched draft refreshes automatically. If an edited draft is affected, open **View latest draft**, update your wording and select **I checked my edits**. Check names, stages, waiting times and requested actions. **Reset draft** replaces manual text with the new generated version after confirmation. Sharing through MyDesk stays blocked for an outdated draft, including the combined download. A manager who loses their last reminder keeps their edits separately for this session. Replace earlier copies, downloads and email drafts yourself.

## Monday workflow

1. **Export all active applications**, including older ones. A new-applicants-only report can miss the very cases you need. Choose the review date and open a CSV or Excel file. Select one eligible worksheet if prompted.
2. **Check exceptions.** Read the reason and next step under each application. In Verification, use **Resolve issue** only when you know the current status and date. Leave the manager blank if unknown. For Unassigned, expand the record to choose a manager for this session. Warnings flag details in the original file. Those applications already count toward the dashboard total.
3. **Review pending reminders.** Progress includes reviewed applications, pending reminders ready for drafts and due reminders awaiting a manager. Assigning a due application moves it between the two pending counts without changing the total. Mark a follow-up reviewed and choose a reason. Other requires a nonblank note. Notes stay out of generated emails. Reopen an item from Reviewed to return it to the pending list.
4. **Check each briefing.** Confirm the recipient independently. Edit the subject and message, then copy, download all drafts or open the prepared message in your email app. MyDesk does not send it. If a draft’s applications or their details change, compare the current draft with your edits before acknowledging or resetting them.
5. **Finish the review.** Compare session progress with the original receipt. Make permanent updates in Discovered. Start over to clear the session. Refreshing or closing the tab loses work. Changing the review date, switching sheets or starting over prompts for confirmation when there are session changes.

## What the report means

CSV is the primary input. Excel support covers XLSX, XLS and XLSM. Column order is flexible. Required headers are **Candidate Name**, **Job Title**, **Status** and **Status Date**. Include **Email** for matching and **Hiring Manager** for assignment. Missing values can produce warnings even when the headers exist. Assessment Score has no role in decisions.

| Recorded status | Calendar-day rule |
|---|---|
| Assessment Completed | At least 2 days |
| Interview Requested | At least 3 days |
| New candidate, Send Assessment, Interview Scheduled, Offer Sent | More than 7 days |
| Hired, Rejected, Withdrawn | Exclude if reliable |
| Unknown status or unreliable date | Verify in Discovered |

These rules flag time in a recorded stage. They cannot establish whether a call occurred or an interview was booked. Text dates accept YYYY-MM-DD, US MM/DD/YYYY and English dates such as 12 Nov 2026. Excel dates use the workbook's date system.

A matching email and job can link rows. Consistent histories use the latest date. Missing email or job title keeps records separate. Different jobs stay separate. Different emails with the same name and job trigger a warning. Conflicting identities, backward transitions and disputed ownership on the latest date require verification. See [the full rules](REQUIREMENTS.md).

## Local setup

Use the tested environment of Node.js 24.24.0 and npm 11.21.3, or verify your own environment with the commands below. Run them in the folder containing package.json. Installation uses the npm registry and the [SheetJS distribution](https://cdn.sheetjs.com/) pinned in package-lock.json.

```sh
npm ci
npm run dev
```

Open the local URL Vite prints. Stop it with Ctrl+C. To check the production build, run the following.

```sh
npm test
npm run build
npm run preview -- --host 127.0.0.1
```

Open the preview address, normally http://127.0.0.1:4173/. Serve the contents of `dist/` over HTTP locally or HTTPS when hosted. Opening index.html directly from disk can interfere with modules and the workbook worker. The [frozen ZIP](MyDesk-static.zip) contains the built site. No application server, account, API key or database setup is required.

## Evidence and privacy

- [Release evidence](evidence/REPORT.md) maps the original acceptance checks to tests. [Testing notes](TESTING.md) cover reproduction, actual issues, limits and customer verification. The 12,000-row Chrome runs used generated data.
- The application processes files in browser memory. The [Chrome run](evidence/browser.txt) recorded only local asset requests. Clipboard copies, downloads and messages opened in another application are outside MyDesk's control.
- Keep real exports, drafts, support screenshots and private logs out of Git. The [repository review](HANDOFF.md) describes what was checked.

## Future improvements and reuse across 200 customers

This is a rollout proposal. No 200-customer deployment or concurrency test has taken place.

Keep one versioned build and the shared processing engine. Start with a small pilot. For each customer, validate a sanitized export, agree on expected outcomes and check one Monday review against a manual review. Record mismatches and review time before expanding in batches.

If workflows differ, introduce validated customer profiles for column aliases, status mappings, thresholds, date conventions and templates. Keep applicant data and recipient lists out of public builds. Maintain a synthetic regression fixture per profile. Prefer stable application and manager IDs when available. Track release versions, provide a rollback path and use hosting approved for the intended customer access model.
