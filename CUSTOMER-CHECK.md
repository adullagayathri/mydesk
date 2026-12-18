# Original export acceptance check

Follow-up to the initial submission at d8f9e75. The original release evidence remains unchanged. These results describe one supplied CSV and two review dates applied to the same snapshot. They do not establish export completeness, real contact history or customer approval of the rules.

| Review date | Draft entries (A / B) | Unassigned (due) | Verification | Within | Closed |
|---|---|---|---|---|---|
| 30 Nov 2026 (primary) | 18 (13 / 5) | 9 (5) | 7 | 6 | 4 |
| 18 Dec 2026 | 24 (17 / 7) | 9 (9) | 7 | 0 | 4 |

The owner independently confirmed aggregate counts. After preliminary processing, separate expectations were derived from the raw CSV and written requirements before adding assertions. This was an informed review. All 44 groups matched on both dates, including normalized dates, waiting time where applicable, routing, due flags and draft recipients. All 47 records were retained once. One equivalent pair contributed a single entry. Two pairs required history review. Different jobs remained separate.

## What changed and why

| Initial experience | Revised experience |
|---|---|
| The reviewer had to expand records to learn why they were outside a draft. | Collapsed summaries explain the decision and suggest what to do next. Reviewed records keep private notes out of the summary. |
| Backward histories required comparing source rows in file order. | A dated sequence shows older and newer stages in chronological order. Same-day statuses share one date. The reviewer still confirms the actual stage. |
| A missing date could obscure a missing manager. | Both issues appear together. Verification takes priority until timing is reliable. |
| A separate warning count could look like additional applications. | The dashboard explains each group, shows a single application total and breaks warnings down by current group. The receipt identifies pending reminders without a manager. |

Active reviews now expose the existing threshold as `firstDay` so the summary can say when to check again. The thresholds, grouping, eligibility, assignment rules and draft templates are unchanged.

## How to handle exceptions

- Open **Verification** first. Five cases lack dates. Confirm stage entry in Discovered before calculating a wait. Two histories move backward. Check whether each represents a restart, a correction or a separate application. If known, confirm the current details for this session. Keep uncertain cases in Verification. Update Discovered for future exports.
- Open **Unassigned** and read the timing guidance. Expand a record to choose a manager. Confirm ownership before assigning. Assignment affects this session only. Correct the source separately.
- **Warnings in the original file** lists ten applications with missing managers. One also lacks a date and appears in Verification. The other six verification cases are absent from this filter. Each application counts once across the six dashboard groups. Warnings are a separate view of those same applications. Closed and within-time cases require no reminder on the selected date.

## Follow-up UI check

The original review found that collapsed records hid reasons and next steps. In the updated build, open Verification and Unassigned without expanding any record. Each summary explains why the application is outside generated drafts and what to do next. Look for both the date and manager instructions on the overlapping case. Expand to inspect source rows or assign an eligible application. The summary describes generated draft eligibility. It does not analyze manual email edits.

The pre-correction production build passed all 88 tests and the two Chrome scenarios. The browser check also captures the collapsed lists at 1360 and 375 pixels and checks mobile page width. Both downloaded draft files matched the initial acceptance downloads byte for byte. The mobile check uses a resized desktop browser.

## Reversible corrections

The [session correction checks](evidence/session-corrections/README.md) passed on both review dates. With no corrections, the original results above stayed unchanged. The original files, detailed outputs and customer screenshots remain private.

Separate hypothetical decisions on four applications reduced Verification from seven to three. With those test inputs, draft entries rose from 18 to 21 on November 30 and from 24 to 28 on December 18. One case initially moved to Unassigned until a hypothetical manager was supplied. Undo restored the original counts and downloaded drafts exactly. These scenarios exercise the interface and do not establish any missing customer facts.

## Comparison with the initial submission

The private rerun compared each date with the saved expectations and the original acceptance outputs. All 44 groups matched. The only extra processing field was `firstDay` on 33 active applications per date. A separate browser pass compared all six displayed source fields for each of 47 records against the CSV on each date, including blanks. Assessment Score is intentionally excluded. The saved downloads matched both the initial and most recent pre-review downloads byte for byte.

The additional field-by-field check and historical file comparisons were performed separately. The commands below run the reusable regression and browser checks. They do not require or recreate the private historical evidence.

## Count checks

On both dates the six dashboard groups total 44. The ten applications with warnings initially break down into nine Unassigned and one Verification. Assigning one due application for the session changes that breakdown to eight Unassigned, one Verification and one Needs follow-up. The total stays 44. The original file still has ten applications with warnings. The browser check verifies both states and the number of pending reminders still missing a manager.

## Reproduce privately

Use Node 24, npm, desktop Chrome and the exact original CSV in its original order outside the checkout. Run from the repository root. Use a private local working environment since clipboard, test failure logs, downloads and screenshots can contain applicant details. Disable clipboard sync and avoid shared CI logs. The browser check uses local port 4175 and replaces clipboard text. No messages are sent.

```sh
npm ci
export MYDESK_CSV="/absolute/private/path/to/original.csv"
test -f "$MYDESK_CSV" || exit 1
export MYDESK_PRIVATE_DIR="$(mktemp -d)"
npm test
npm run build
npm install --prefix "$MYDESK_PRIVATE_DIR/tools" playwright-core@1.66.0
export NODE_PATH="$MYDESK_PRIVATE_DIR/tools/node_modules"
node checks/customer-browser.cjs
node checks/corrections.cjs
```

Use a fresh private output directory per run. The tests refuse to overwrite actual reports. Without MYDESK_CSV the six customer tests skip. With only MYDESK_CSV set, run `npm test -- checks/customer.test.js` for assertions without report files. The hash check detects even line-ending changes. Threshold probes change only the review date and inspect a single application each, without treating those dates as reconstructed pipelines.

In the initial acceptance run, all 88 tests passed with the sample. The production build passed. Headless Chrome 159 checked both dates, expanded all category and warning results, compared both subjects and bodies with the engine and clipboard, checked the complete text download and assigned one due case per date to a temporary test label. Original receipt counts stayed fixed. No page errors occurred in the completed run. An initial local port permission failure and an overly strict browser test locator were resolved before the completed run. This was a desktop automation and usability inspection. The revised build has not been tested on physical phones, in other browser engines or in a live customer workflow. Actual mail handoff, export completeness and customer approval of the stage order remain unverified.

## Screenshot comparison and remaining checks

The private review contains 20 matched pairs from the checksum-verified original ZIP and the revised production build. For each date, Chrome captured the overview, counts, Verification, Unassigned and Warnings at 1360 and 375 pixels. These are fresh local captures. Customer screenshots, draft downloads, original ledgers and logs stay outside Git.

Review progress counts all due reminders, including those awaiting assignment. The Needs follow-up card counts only those ready for manager drafts. On the primary date, 18 ready plus 5 unassigned due gives 23. On the secondary date, 24 plus 9 gives 33. The final tracker shows both pending counts below the reviewed total. An unassigned application enters this total only when due. The tracker uses current session groups and the same pending counts as the receipt.

In the final Chrome run, assigning one due application changed the primary split to 19 ready and 4 waiting. The secondary split became 25 ready and 8 waiting. Marking that application reviewed reduced the ready count by one and increased reviewed by one. Reopening and undoing the assignment restored both starting splits. Totals stayed at 23 and 33 respectively. Both reports and downloads matched the pre-tracker run byte for byte. The local freeze preserves the original release ZIP separately.

The original synthetic browser suite passed against an isolated copy of the revised build. Automated accessibility scans reported no violations, with contrast checks incomplete in four views. This does not establish full accessibility. These checks ran locally before deployment. The original ZIP remains unchanged.
