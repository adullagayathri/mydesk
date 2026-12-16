# MyDesk test and release notes

## Reproduction

Run `npm test` and `npm run build`. For browser tests, start the production preview on 127.0.0.1 port 4173. With Chrome and playwright-core 1.66.0 available, run `node checks/browser.cjs`. For an isolated install on macOS, use `npm install --prefix /private/tmp/mydesk-check playwright-core@1.66.0` then `NODE_PATH=/private/tmp/mydesk-check/node_modules node checks/browser.cjs`. This check uses synthetic data and clipboard access. It does not launch a real mail application.

- Compare CSV, XLS, XLSX and XLSM versions of the 43-record fixture for the same cases, days, decisions and messages. Check both Excel calendars, times, serial 60, titled sheets, embedded blanks, bad headers and corrupt input.
- Stress cases cover 10,000 rows in CSV and Excel. The browser check selects one of two eligible sheets in a three-sheet workbook, pages through results and verifies the physical Excel row.
- Exercise manager assignment, undo, review, reopening, required Other notes, edited drafts, reset cancellation and acceptance, copy and download. Check that internal notes do not appear in the text export.
- Check Chrome at 1360 by 880 and 375 by 812. Inspect requests and browser storage. Only local asset GETs are expected. No applicant data should be posted or stored by MyDesk.

## Findings and constraints

- A test incorrectly assumed a manager's position would stay fixed after reviewing a reminder. Drafts and tests use normalized manager identity. Filtering previously discarded unfinished notes. The session now keeps them across filters.
- CSV is primary. The separate Excel worker is approximately 382 KB minified and 128 KB gzipped. SheetJS CE 0.20.3 supports legacy XLS and modern workbooks. It is outside the affected ranges for [prototype pollution](https://github.com/advisories/GHSA-4r6h-8v6p-xvw6) and [regular expression denial of service](https://github.com/advisories/GHSA-5pgg-2g8v-p4x9). This is not a full security audit.
- Use trusted, unlocked exports. Excel is limited to 20 MB per file, 30 seconds of worker time and 100,000 data rows or 2 million rectangular cells per sheet. These checks do not bound decompressed memory. All sheets are read locally. Very large files, drafts and synchronous CSV processing may slow the tab. Only one worksheet is reviewed at a time. Data should have a single header row. Excel formulas rely on cached results and macros are never run.
- Numeric Excel status dates are interpreted as serial days, ignoring time of day. CSV dates accept year-month-day, US month/day/year and English day month year. A workbook without a date system flag uses the 1900 calendar.
- An email address is typed manually. Manager names are assumed unique. The 2,000-character encoded link cutoff is conservative. Actual limits and availability depend on the configured email application. Link generation is tested without sending mail. Clipboard access needs HTTPS or localhost. Copies, downloaded files and mail drafts leave the browser session under user control.
- The customer export, actual email application, physical mobile devices, other browsers and external hosting still require validation. Confirm older active applications appear and Status Date means entry into the current stage. The synthetic workbook cannot verify those assumptions.
