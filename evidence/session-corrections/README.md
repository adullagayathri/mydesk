# Session correction regression evidence

The office manager can now resolve a known stage, date or manager during a review and undo that decision. The source export stays intact. The screenshots below use a fictional applicant. They compare two local builds of the correction feature, before and after the three fixes. The older public version did not include this feature.

| Reproduction | Before | After |
|---|---|---|
| Choose a reason for a restart, then select a different row. | [The earlier reason stayed selected.](previous-history.png) | [The reason clears and confirmation is disabled.](current-history.png) |
| Begin a review, then correct Offer Sent to Interview Requested. | [The old review reason still enabled completion.](previous-review.png) | [Private notes remain. A new reason is required.](current-review.png) |
| Change an unconfirmed date from Nov 20 to Nov 21, filter the row out, then return. | [The editor lost Nov 21.](previous-filter.png) | [The unfinished editor retains Nov 21.](current-filter.png) |

## How we checked the revision

- The default Vitest run passed 86 tests and skipped the six opt-in tests. With the original CSV supplied privately, all 92 passed. The production build and both synthetic Chrome suites passed.
- The three sequences above ran on both review dates with a synthetic case and a separate hypothetical correction on the private export. The previous feature build reproduced all three issues. The corrected build passed all 12 comparisons.
- In separate hypothetical runs, four applications were corrected and restored. The two dates covered 30 checkpoints including alternative history selections. Manually edited email text survived a change in waiting time on the same row. Sharing stayed disabled until reconciliation or restoration.
- Fresh sessions with the unchanged export matched all 44 groups, 47 source records and 282 displayed source fields per date. The reports and both downloaded files matched the pre-fix run and the deployed baseline at 343d845 byte for byte.

Run the [synthetic and private checks](../../TESTING.md) to reproduce the results. The [acceptance report](../../CUSTOMER-CHECK.md) separates unchanged results from hypothetical decisions. The browser tests use Chrome and resized desktop windows. Four automated checks still require manual contrast review. Customer acceptance, real mail delivery and physical-device coverage remain unverified.
