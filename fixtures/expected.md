# MyDesk · Weekly review test for synthetic.csv

Set the report date to **15 November 2026** before comparing results. The date is fixed even though it falls on a Sunday. Row 1 is Ava, the first data row. Add one for spreadsheet line numbers. Ranges include both endpoints. Days refer to the selected status date. A dash means the case needs verification or is closed.

## Expected applications and verification cases

| Data rows | Applicant | Outcome | Days | Explanation |
|---|---|---|---|---|
| 1 | Ava Reed | Within | 1 | Assessment below 2 days |
| 2 | Ben Fox | Follow-up | 2 | Assessment at threshold |
| 3 | Cam Lee | Within | 2 | Interview request below 3 days |
| 4 | Dee Ray | Follow-up | 3 | Interview request at threshold |
| 5 | Eli West | Within | 7 | New candidate at 7 days |
| 6 | Fay Cole | Follow-up | 8 | New candidate over 7 days |
| 7 | Gus Hill | Unassigned | 3 | Interview request needs follow-up, no manager or draft |
| 8 | Hana Yu | Verification | — | Missing date |
| 9 | Ian May | Verification | — | Impossible date takes priority over missing manager. Show both problems |
| 10 | Jia Lin | Verification | — | Future date |
| 11-12 | Kai Wood | Follow-up | 5 | Identical rows, one assessment reminder |
| 13 | Luz Cruz | Follow-up | 4 | Driver, interview requested |
| 14 | Luz Cruz | Follow-up | 9 | Dispatcher, offer sent |
| 15-16 | Max Webb | Within | 2 | Row 15 supersedes older assessment. No stale reminder |
| 17-19 | Nia Lane | Verification | — | Latest rows 18 and 19 disagree on status |
| 20-21 | Oli Shaw | Verification | — | Interview request followed by assessment completion goes backward |
| 22 | Paz Kim | Follow-up | 3 | Warn about missing email, keep independently |
| 23 | Paz Kim | Follow-up | 3 | Same warning, preserve even though identical to 22 |
| 24-25 | Quin Snow | Closed | — | Row 25 rejected, supersedes assessment |
| 26 | Rae Dean | Verification | — | Paused is unfamiliar |
| 27 | Sol Ng | Closed | — | Hired |
| 28 | Tia Hall | Closed | — | Withdrawn |
| 29-30 | Uma King | Within | 7 | Row 30 latest Send Assessment date wins |
| 31 | Vic Gray | Follow-up | 8 | Interview Scheduled over 7 days |
| 32 | Wes Day | Within | 7 | Offer Sent at 7 days |
| 33 | Young, Zoë | Follow-up | 8 | Send Assessment over 7 days. Preserve comma and accent |
| 34 | Alex Lake | Within | 7 | Interview Scheduled at 7 days |
| 35-36 | Bo Sun | Follow-up | 2 | Scores differ, one assessment reminder |
| 37-38 | Cleo Rice | Follow-up | 10 | Row 38 reassigns ownership to Sam Bell |
| 39-40 | Drew Ash | Verification | — | Reopened after rejection |
| 41-42 | Ezra Pine | Verification | — | Impossible date on row 41 makes chronology unreliable |
| 43 | Flo Hart | Verification | — | Blank status |

## How to check completeness

1. Compare every table entry against the report, including closed and within-threshold cases. Expand each grouped case to confirm all source rows and the reason for the decision. Each of the 43 source rows must appear exactly once across 32 cases. The 11 additional rows include history and conflicts as well as duplicates.
2. Expect **12 Follow-up, 1 Unassigned, 9 Verification, 7 Within and 3 Closed**. There are 13 confirmed threshold matches including Gus. Expect two missing-email warnings.
3. Check both drafts against these exact row lists in any order. Jo Park gets 6 entries (2, 6, 11, 22, 23, 35). Sam Bell gets 6 (4, 13, 14, 31, 33, 38). Verify both jobs for Luz and both independent Paz entries. No other entries or drafts.
4. Compare preview, copied and downloaded text. Each entry gives name, job, status, days and action. Verify calls for assessment cases, check booking for interview requests and review next steps for other active stages. Never assert a missed call or unbooked interview. Scores must be absent.
5. Repeat with rows reversed, comparing by application rather than row number. Repeat without Assessment Score. Decisions and draft membership must stay the same.

## Separate customer check still required

This fictional file tests the agreed rules and provisional transition order. Import and test the original customer sample separately when available. Check actual headers, dates, stage order and repeated records against Discovered. Confirm the export includes a known older active application. A balanced row count cannot detect applicants omitted from the export.
