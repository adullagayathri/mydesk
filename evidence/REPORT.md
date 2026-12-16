# MyDesk · Cobalt and butter yellow release checks

The production build was tested on local Chrome 159.0.8154.59 with synthetic data. Node 24.24.0 and npm 11.21.3 were used. The processing and workspace logic were unchanged. The [static package](../MyDesk-static.zip) was checked for ZIP integrity and byte equality against dist. See [SHA-256](checksum.txt).

**Separate manual check.** After this synthetic release run, the project owner reported testing the original Discovered spreadsheet and verifying the website’s functionality. None of the measurements below used the original customer export. The local project path in the test log was redacted. The [handoff](../HANDOFF.md) lists separate clean-install checks.

## Reproduce

From the project root with dependencies installed, run the following. The temporary dependencies are browser test tools only. Use a free port 4173 or the preview of this same build. The test uses a temporary Chrome profile, clipboard access and synthetic downloads. It writes screenshots and accessibility output into evidence/. Use a separate working copy to preserve the original evidence.

```sh
npm install --prefix /private/tmp/mydesk-check playwright-core@1.66.0 axe-core@4.14.1
/usr/bin/time -p npm test
/usr/bin/time -p npm run build
NODE_PATH=/private/tmp/mydesk-check/node_modules /usr/bin/time -p node checks/browser.cjs
/usr/bin/time -p npm audit --omit=dev --json
```

| Final command | Result | Wall time |
|---|---|---:|
| [npm test](tests.txt) | 82 tests passed in 7 files, including 77 existing tests. Vitest reported 408 ms | 0.63 s |
| [npm run build](build.txt) | TypeScript and Vite completed. Main JS 90.70 kB gzipped. Separate Excel worker 381.75 kB uncompressed | 1.05 s |
| [Browser checks](browser.txt) | Completed with no reported page errors | 11.35 s |
| [Production dependency audit](audit.json) | Zero known vulnerabilities reported by npm. The initial sandboxed request failed DNS resolution and was retried with registry access | 0.34 s |

### Browser performance

Measurements from [the final run](browser.txt) use the 375 × 812 viewport. Each upload began after synthetic file generation. Endpoints were the rendered picker or receipt, not just parser completion. The script counted 12,000 matching job titles in each single-manager draft. Input rows were distinct. The timing tests use different input fields across formats. Parity is tested separately on the same 43-record fixture.

| 12,000 records | First run | Final run |
|---|---:|---:|
| CSV selection to receipt | 401 ms | 408 ms |
| XLSX selection to worksheet picker | 323 ms | 304 ms |
| XLSX worksheet click to receipt | 490 ms | 493 ms |

[First run](browser-first.txt). The final Excel intervals total 797 ms excluding human selection time. These are individual local observations, not limits or averages. No peak memory, low-end device or concurrent load measurements were made.

## Requirements and acceptance review

| Requirement | Tested evidence |
|---|---|
| CSV primary, named columns, quoted commas, blank rows, missing fields and malformed input | [Parser tests](../src/processing/parseCsv.test.ts) and a CSV drop in Chrome. Missing required headers block reports. Invalid rows stay visible. |
| Worksheets and dates | [Excel tests](../src/processing/excel.test.ts) compare fixture cases and drafts across CSV, XLS, XLSX and XLSM. Both Excel calendars, fractional days, serial 60, title rows and blank rows covered. Browser selects two eligible sheets, rejects a corrupt file and checks physical row 29 after pagination. |
| Day boundaries and status handling | [Report tests](../src/processing/report.test.ts) compare every [fixture outcome](../fixtures/expected.md) and day count, including 1/2, 2/3 and 7/8 days, invalid dates, unknown stages and six stage-specific actions. |
| Identity and progression | [Reconciliation](../src/processing/reconcile.test.ts) checks 43 rows across 32 cases, same-name warnings, missing identities, history, ownership and score independence. [Added checks](../src/processing/acceptance.test.ts) cover all three closures and reopenings, blank latest ownership and simultaneous stage and manager changes. |
| Grouping and drafts | Sample has 12 assigned reminders, 1 unassigned, 9 verification, 7 within timeframe and 3 closed. Exact source lists tested for both managers. Reversed CSV and missing score retain draft text. |
| Working session | [Session tests](../src/workspace/session.test.ts) and [browser checks](../checks/browser.cjs) cover new and existing assignments, undo, required Other notes, filtering, reopening, stale draft blocking, manual edits, copied subject/body, download content, date cancellation and confirmation, reset and reload. Original receipt counts stayed fixed. Progress moved from 0 to 1 of 13 and back. |
| Empty states and privacy | A file containing only an unresolved case showed the coverage notice and no pending drafts. A closed-only case rendered HTML-like text literally. The Chrome request log contained only local GETs. Local storage, session storage and IndexedDB were empty after reload. Browser downloads and clipboard copies intentionally leave the page. |
| Layout and accessibility | Horizontal overflow assertions on home and dashboard at widths 320, 375, 600, 768, 920, 1024 and 1360. Chrome interactions at desktop and mobile dimensions, Escape on help, reduced motion emulation. [Initial scan](accessibility-before.json) caught a sample button naming mismatch. After separating its description, [eight axe scans](accessibility.json) reported no violations. Color contrast remained inconclusive in four states. |

Screenshots show the [home](home.png), [dashboard](dashboard.png), [review activity](activity.png), [mobile upload](mobile-home.png), [mobile error](mobile-error.png) and [mobile dashboard](mobile-dashboard.png). The sample button uses the fixed fixture date. Direct uploads use the local review date, so counts can differ.

## Findings and limitations

- The first hero layout wrapped the desktop headline and pushed the bottom of the upload area out of view at 1360 × 880. The revised desktop layout fits that viewport. The mobile layout stacks cards.
- Input matching assumes each name used as a manager label identifies a single recipient. Separate people with identical manager names may share a draft. There is no application ID. Two genuine identical applications can be consolidated, while missing emails can create repeated reminders. Validate these assumptions, date meanings and export coverage against a customer file before rollout.
- Excel is limited to trusted unlocked workbooks. The worker timeout and file limits do not cap expanded archive memory. Formula caches can be stale. One worksheet is processed per review. Text CSV parsing and the final report run on the main thread. Very large drafts can block interaction. Repeated list filtering on edits and the shared dashboard component are maintainability and performance risks. No engine refactor was made.
- The audit covers advisories known to npm, not all possible risks or the integrity of every third-party distribution. No penetration testing was performed. No backend, analytics, mail sending or permanent file updates are involved.
- The mail link and recipient validation were tested in code and the enabled control was checked in Chrome. No real email client was launched. Clipboard and text file export were exercised. The 2,000-character cutoff can require copying instead. Edited text acknowledged by a user is not semantically checked for omitted or extra candidates.
- This automated run did not cover the original customer export, external deployment, physical mobile devices, non-Chrome browsers, full keyboard traversal or assistive technologies. Automated checks are not a WCAG certification.
