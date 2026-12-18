# MyDesk test and release notes

See the [initial release report](evidence/REPORT.md) for measurements, acceptance coverage and open issues.

## Manual verification of the original spreadsheet

The project owner reports manually testing the original Discovered spreadsheet and verifying the website’s functionality. No detailed results were supplied. The original file stays outside the repository. The initial automated checks used synthetic inputs.

## Follow-up with the original CSV

See [customer acceptance and reproduction](CUSTOMER-CHECK.md) for the subsequent two-date run. The default suite runs 86 tests and skips six opt-in checks. With the original export supplied privately, all 92 passed for this revision. The [customer tests](checks/customer.test.js) check source membership, timing, exceptions and draft membership. The [Chrome check](checks/customer-browser.cjs) checks visible guidance, group counts, assignment, review, reopening, undo, progress totals, clipboard and downloaded drafts. Run it locally with a fresh private output directory. Never point it at the public evidence folder.

## Session corrections

See the [before-and-after evidence](evidence/session-corrections/README.md). The regression check switches between historical entries, changes a stage, revisits unfinished work after filtering and verifies that confirmation and review reasons are refreshed while notes survive.

Run `npm run build` and then `node checks/corrections.cjs` with Chrome, playwright-core and port 4176 available. The synthetic browser check exercises a blank date and manager, a conflicting history, correction undo, changes to waiting time on the same row, blocked sharing, review of preserved edits, a manager losing their last reminder and reset protection. No actual customer values were supplied to fill blanks. The uncorrected customer reports and downloaded drafts matched the deployed baseline on both dates.

## Synthetic evidence

The 43-row CSV, workbooks generated from it and larger test inputs are fictional. The [acceptance checklist](REQUIREMENTS.md#acceptance-checklist) distinguishes this evidence from the owner's manual check.

## Reproduction

Run `npm test` and `npm run build`. For browser tests, leave port 4173 available or serve the same production build there. Run from a disposable copy if you want to preserve the recorded screenshots and accessibility output. With Chrome, playwright-core 1.66.0 and axe-core 4.14.1 available, run `node checks/browser.cjs`. For an isolated install on macOS, use `npm install --prefix /private/tmp/mydesk-check playwright-core@1.66.0 axe-core@4.14.1` then `NODE_PATH=/private/tmp/mydesk-check/node_modules node checks/browser.cjs`. This check uses synthetic data and clipboard access. It does not launch a real mail application.

- Compare CSV, XLS, XLSX and XLSM versions of the 43-record fixture for the same cases, days, decisions and messages. Check both Excel calendars, times, serial 60, titled sheets, embedded blanks, bad headers and corrupt input.
- Vitest covers 10,000 rows in CSV and Excel. The browser suite exercises 12,000 rows per format. The browser check selects one of two eligible sheets in a three-sheet workbook, pages through results and verifies the physical Excel row.
- Exercise manager assignment, undo, review, reopening, required Other notes, edited drafts, reset cancellation and acceptance, copy and download. Check that internal notes do not appear in the text export.
- Check Chrome at 1360 by 880 and 375 by 812. Inspect requests and browser storage. Only local asset GETs are expected. No applicant data should be posted or stored by MyDesk.

## Development issues and resolutions

| Observed issue | Resolution and evidence |
|---|---|
| The build could not resolve the DM Sans latin.css import. | The [stylesheet](src/ui/style.css) imports the installed index.css. The [production build](evidence/build.txt) emitted local font files. |
| Equivalent rows initially selected references 12 and 36 instead of 11 and 35. | Reconciliation uses the earlier source reference for equivalent records. Conflicting records still require verification. The [draft membership assertions](src/processing/report.test.ts) check the expected rows. |
| A test assumed a fixed manager position after a review changed draft order. | The [session test](src/workspace/session.test.ts) identifies the manager by key when checking stale edits. |
| Filtering could discard a partially entered note. | Session state retains unfinished form values. The [browser check](checks/browser.cjs) filters away and back before asserting the note value. |
| The desktop headline wrapped and the sample button had an accessible name mismatch. | Adjusted the layout and separated the label from its description. See the [desktop result](evidence/home.png), [initial scan](evidence/accessibility-before.json) and [new scan](evidence/accessibility.json). Four contrast checks still require manual review. |

These are development observations. The retained test outputs document the final runs. Earlier failure logs were not retained for every issue.

## Known limitations

- CSV is primary. The separate Excel worker is approximately 382 KB minified and 128 KB gzipped. SheetJS CE 0.20.3 supports legacy XLS and modern workbooks. It is outside the affected ranges for [prototype pollution](https://github.com/advisories/GHSA-4r6h-8v6p-xvw6) and [regular expression denial of service](https://github.com/advisories/GHSA-5pgg-2g8v-p4x9). This is not a full security audit.
- Use trusted, unlocked exports. Excel is limited to 20 MB per file, 30 seconds of worker time and 100,000 data rows or 2 million rectangular cells per sheet. These checks do not bound decompressed memory. All sheets are read locally. Very large files, drafts and synchronous CSV processing may slow the tab. Only one worksheet is reviewed at a time. Data should have a single header row. The reader uses cached formula results. Macro execution was not tested.
- Numeric Excel status dates are interpreted as serial days, ignoring time of day. CSV dates accept year-month-day, US month/day/year and English day month year. A workbook without a date system flag uses the 1900 calendar.
- An email address is typed manually. Manager names are assumed unique. The 2,000-character encoded link cutoff is conservative. Actual limits and availability depend on the configured email application. Link generation is tested without sending mail. Clipboard access needs HTTPS or localhost. Copies, downloaded files and mail drafts leave the browser session under user control.
- The manual report did not specify the email client, devices, browsers, export filters or status date semantics. The synthetic tests cannot verify those customer-specific details.
