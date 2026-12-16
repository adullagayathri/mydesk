# MyDesk

**Your Monday, handled.** The wordmark is **mydesk.**

## Weekly review

1. Export all active applications from Discovered, including older ones. Choose a review date and drop the CSV onto the homepage. For Excel, choose the correct worksheet when prompted. **Try sample data** uses 15 November 2026.
2. Select a summary count and expand an application. Inspect warnings and source records. For an unassigned application, choose a manager or type a new name and click **Assign manager**. To reverse it, open that record and click **Undo assignment**.
3. Mark a reminder reviewed to remove it from pending drafts. Choose a reason. **Other** requires a note. Notes stay private. Open **Reviewed** to reopen a reminder.
4. Select a manager and check the generated message. Type the manager's own address, edit the draft and choose **Open in email app**. Review and send in that app. For long drafts, copy the subject and body or download all pending drafts in a single MyDesk-drafts-YYYY-MM-DD.txt file.
5. When applications change, untouched fields update. For a manually edited draft, compare the latest text, correct your edits and acknowledge the change, or reset the draft. A manager with no pending reminders disappears until there is a reminder again.
6. Compare current session totals with original results in the receipt. MyDesk does not modify the file or Discovered. Make permanent corrections in Discovered. Refreshing or closing the tab clears the review. A date change, worksheet switch or reset requests confirmation when work would be lost.

## Development and deployment

Use Node 24 and npm. Run `npm ci`, then `npm run dev`. Use `npm test` and `npm run build` before release. The lockfile pins the [official SheetJS distribution](https://cdn.sheetjs.com/) with an integrity hash. Installation requires access to npm and the SheetJS CDN. Runtime assets are local.

Serve the contents of **dist/** over HTTPS on a static host, preserving the assets directory and JavaScript MIME types. Do not publish the project directory or real exports. Relative asset URLs support a subfolder. Opening index.html directly from disk can prevent module and worker loading. Run `npm run preview -- --host 127.0.0.1` for a local production preview. This server is for testing only.

See [test and release notes](TESTING.md), [requirements](REQUIREMENTS.md) and [fixture expectations](fixtures/expected.md).
