# MyDesk · Weekly hiring follow-up

## Definition of done

Every Monday, the office manager can open the website, upload a Discovered CSV, review potential delays and copy or download one draft per hiring manager. She can trace every result to its source rows and see which records need attention outside the drafts. Confirmed session corrections can be used immediately. Permanent changes belong in Discovered.

The first version processes the CSV in the browser. No login, database, automatic sending, candidate ranking or persistent applicant storage. Starting over clears the report and source rows from the page. Downloaded files remain on the user's device.

**Coverage limit** — The tool can only review applications present in the file. Show a reminder before upload and alongside results to export all active applications, including older ones. A new-applicants-only export cannot support a complete weekly review. Confirm export coverage before customer sign-off.

## Input and decisions

- Match columns by trimmed header name in any order. Expect Candidate Name, Email, Job Title, Hiring Manager, Status and Status Date. Ignore Assessment Score entirely, including during duplicate checks. Ignore extra fields.
- Proposed file handling — Treat absent Email or Hiring Manager columns like blank values and warn once. For other missing required headers, ambiguous duplicate headers or unreadable CSV, explain what to fix before generating drafts. Respect quoted commas and report ignored blank rows.
- Default the report date to today. Changing it recalculates the report from the uploaded snapshot. It cannot reconstruct an earlier pipeline.
- Use calendar days between Status Date and the report date. Same day is zero. Accept YYYY-MM-DD, MM/DD/YYYY (US month first) and D MMM YYYY with English month names, such as 12 Nov 2026. Send missing, impossible, unsupported or future dates to Verification.
- Trim and collapse whitespace and ignore case when comparing names, titles and statuses. Trim email and compare case-insensitively. Preserve original values for inspection. Never infer a status from an unfamiliar label.

| Recorded status | Flag at | Draft action |
|---|---|---|
| Assessment Completed | 2 days or more | Confirm whether a call occurred and call if needed |
| Interview Requested | 3 days or more | Check whether booked and follow up if needed |
| New candidate, Send Assessment, Interview Scheduled, Offer Sent | More than 7 days | Review progress and confirm the next step |
| Rejected, Hired, Withdrawn | Never | Exclude from drafts |
| Blank or unfamiliar | Verification | Check in Discovered |

Apply one rule per resolved application. Keep thresholds fixed in one place in the code. The recorded status alone cannot prove a missed call or unbooked interview.

## Resolving multiple rows

1. Group by normalized email and job title before excluding closed applications. Different jobs stay separate. A blank email leaves the row independent with a visible warning. Still evaluate it. Never merge by name alone. When the same normalized name and job have different usable emails, keep both applications eligible and warn about a possible duplicate. Shared managers do not identify candidates.
2. Keep all source rows and row numbers in memory. Collapse equivalent rows within a group, ignoring score. Compare dates as calendar dates. Check the entire history in chronological order, regardless of file order.
3. Use the latest reliable row for repeated statuses or forward progress. Show the chosen row, earlier rows and reason. Compute waiting time from the chosen date.
4. Send the whole group to Verification if any date is unreliable, a status is unknown, records conflict or a transition goes backward. Show all reasons and source rows together. Never pick a winner by file order.
5. Proposed conflict rules pending customer confirmation — Different nonblank candidate names within a group or competing managers on the latest date (including blank versus assigned), different statuses on the same date, conflicting closed outcomes or reopening after closure require verification. Missing name or job title values produce warnings. Keep rows without a job title independent. Compare only nonblank candidate names. Treat unusable email like missing email. Use the latest reliable manager even when earlier ownership differs. A latest blank leaves the application unassigned.
6. Proposed forward order — New candidate → Send Assessment → Assessment Completed → Interview Requested → Interview Scheduled → Offer Sent. Allow skipped steps and movement from any active stage to a closed status. Confirm this order with the customer.

Identical repeat applications for the same job cannot be distinguished without an application ID. Rows without email may produce repeated reminders. Explain this limitation beside the warning.

## Results and drafts

Show one outcome per resolved application or verification group. Verification takes priority, then Closed, then Unassigned for active applications without a manager (show whether follow-up is needed), then Needs follow-up or Within timeframe. Show counts and allow inspection of each group. Account for every source row, including duplicates, without counting historical rows as separate applications.

Only Needs follow-up enters drafts. Each draft includes a subject, manager greeting and one entry per application with candidate name, job, recorded status, days in status and suggested action. Support copying the subject and body and downloading a plain-text draft. Keep warnings visible even when no drafts are generated. Say “No follow-ups identified in this file” when applicable.

## Customer questions and working assumptions

| Confirm with the customer | Working assumption |
|---|---|
| Does Monday's export include every active application regardless of creation date? Which export filters achieve that? | A fresh, complete export is available each Monday |
| Does Status Date mean entry into the current stage? Do repeated rows reflect history, corrections or reapplications? | Latest reliable status date starts the clock |
| Are 2, 3 and more than 7 calendar days correct, including weekends and scheduled interviews? | Use the table above |
| Are slash dates US month first? Which timezone defines today? | US month first and browser-local today |
| Is the proposed stage order valid? Can applications reopen, move backward or change managers? | Allow dated reassignments and verify backward or reopened stages |
| Can candidates apply twice to the same job? Are manager names unique? | Email plus job usually identifies an application and manager name identifies one recipient |

## Acceptance checklist

- [x] **Manual verification, original Discovered spreadsheet.** The project owner reports testing the original spreadsheet and verifying the website’s functionality. That initial report supplied no counts, timings, itemized results or separate customer sign-off.
- [x] **Automated verification, synthetic data.** The [release report](evidence/REPORT.md) links to the local test results and Chrome checks. The original release run used fictional inputs.
- [x] **Follow-up verification, original export.** The [two-date comparison](CUSTOMER-CHECK.md) covers application routing, warnings, draft content and source records. It also checks that reasons and next steps appear before expansion and that applications with multiple issues count once across the dashboard groups.
- [x] **Hosted smoke check, synthetic data.** After the [successful Pages deployment](https://github.com/adullagayathri/mydesk/actions/runs/49746323992), Chrome received HTTP 200 from [MyDesk](https://adullagayathri.github.io/mydesk/). The sample dashboard matched the expected category counts and two managers. Start over, worksheet selection and the receipt for a fictional Excel workbook worked without reported page errors.

## Synthetic acceptance cases

The table below defines expected behavior for the fictional inputs. It does not record individual findings from the manual check.

Use 15 Nov 2026 as the report date unless specified. Use separate applications for boundary comparisons. Assume valid, assigned records unless stated otherwise.

| Test | Expected result |
|---|---|
| Assessment Completed on Nov 14 and Nov 13 | Only Nov 13 flagged, 2 days |
| Interview Requested on Nov 13 and Nov 12 | Only Nov 12 flagged, 3 days |
| Each other active status on Nov 8 and Nov 7 | Only Nov 7 flagged, 8 days |
| 2026-11-12, 11/12/2026 and 12 Nov 2026 | All yield 3 days. Changing report date to Nov 14 yields 2 |
| Blank date, 02/30/2026, 11/16/2026, blank or unfamiliar status | Verification with reason, no draft entry |
| Same email and job, repeated stage or forward stages dated Nov 1 and Nov 12, newest row first | Use Nov 12 once, show both rows and explain selection |
| Same group with a backward step, same-day status conflict, latest-date manager conflict or unreliable older date | One verification case per group, no draft entry |
| Active followed by Rejected, Hired or Withdrawn | Closed, no reminder. Reverse order requires verification |
| Equivalent rows differing only in score, or file without score column | Same outcome and one entry if follow-up is needed |
| Same name and job with different emails | Keep separate with warnings, both eligible |
| Changed manager on a newer reliable date | Use only the latest owner |
| Same email with two jobs needing follow-up under one manager | One draft with two entries |
| Two rows needing follow-up without email | Evaluate separately with warnings, no merging |
| Missing manager on a row needing follow-up | Unassigned with delay shown. An invalid date takes priority and sends it to Verification |
| Mixed file with two managers, closed rows and conflicts | Separate drafts contain only each manager's eligible applications. All rows traceable |
| No eligible rows but unresolved cases | Show verification count and coverage reminder alongside empty result |
| Quoted names, reordered headers, missing Status Date header | Quoted names and reordered headers work. Missing Status Date blocks drafts with guidance |
| Copy, download, reset and inspect network traffic | Draft text matches preview, reset clears the page and no applicant data leaves the browser through the site |

## Session workspace and Excel

CSV remains primary. Accept XLSX, XLS and XLSM locally with worksheet eligibility checks. Preserve worksheet name, physical row, raw numeric date and source history. Apply the same processing rules to the chosen worksheet.

Keep original processing counts and session progress separate. Assignment, undo, review with reason, reopening and draft edits never change the source. Other requires a nonblank private note. Confirm destructive resets including changing the report date after work begins. No persistent application storage.

Allow reversible status, date and manager confirmations for eligible Verification records. Preserve original source rows, original receipt and warnings. Never infer a disputed stage or use a future date. Keep unresolved identity and structural conflicts in Verification. Apply the existing delay rules to the confirmed snapshot. Corrections are temporary and have no separate download. Retain unfinished inputs across filters. Require a fresh confirmation reason for a changed history choice or changed details in a disputed history. After correction or undo, clear the affected review reason and preserve private notes.

Refresh untouched drafts automatically. Preserve manual edits and require reconciliation before exporting a changed draft. Copy, download and user-initiated email app handoff use current drafts. Do not infer manager addresses from candidate email. No automatic sending.
