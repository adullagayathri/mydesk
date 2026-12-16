# MyDesk frozen release

## Scope

Reviewed the original requirements at commit `ef6036c` against [the current agreement](REQUIREMENTS.md) and [release evidence](evidence/REPORT.md). The core deliverable remains a weekly Discovered CSV review with traceable reminders, human-reviewed drafts and no candidate scoring. The following changes were agreed during development.

- Missing identity values became warnings. Different usable emails for the same name and job stay separate. A later reliable manager assignment supersedes an earlier one. See the [reconciliation tests](src/processing/reconcile.test.ts).
- Excel import and temporary workspace changes supplement the original CSV flow. [Excel parity](src/processing/excel.test.ts) and [session tests](src/workspace/session.test.ts) cover the additions.
- The [original customer verification](TESTING.md#customer-verification-still-pending) is open. Production readiness, time savings and 200-customer use have not been established.

The working tree includes changes and untracked files beyond the last commit, including UI components and evidence. A checkout of that commit alone will not reproduce the release. Preserve the reviewed source, assets, checks and documentation together when recording the release. The [built ZIP](MyDesk-static.zip) is for static hosting. It does not contain the source project.

## Freeze checks

A fresh temporary directory containing the source, fixtures, public assets, manifests and build configuration was used without changing the working application's dependencies.

| Check | Observation |
|---|---|
| `npm ci --no-audit --no-fund --fetch-retries=0` | Installed 61 packages. npm warned about the fsevents install script policy. Tests and compilation completed without changing that policy. |
| `npm test` | 82 passed across 7 files. Vitest reported 421 ms for this separate check. |
| `npm run build` | TypeScript completed and Vite reported 370 ms for bundling. |
| `diff -qr` of both dist directories | No differences reported. |
| `shasum -a 256 -c evidence/checksum.txt` | MyDesk-static.zip matched. ZIP integrity and byte comparison with all 11 dist files also passed. |

The [recorded browser measurements](evidence/browser.txt) are from the prior production run. The browser suite was not rerun during the documentation freeze.

## Repository privacy check

Inspected the project file inventory, ignored export extensions, six reachable Git commits, 55 reachable file blobs, commit messages and both the working and historical ZIP contents. The scan covered the application tree and generated dist files, excluding installed node_modules and internal Git metadata. It searched readable text for common credential patterns, private key markers, URLs with embedded credentials, local home paths, email domains and agent transcript markers. Binary contents were not subject to text matching. The included screenshots came from the synthetic browser check.

- No apparent credentials, private applicant exports or raw private agent logs were found within that scope. The only spreadsheet on disk in the inspected project tree was the [fictional CSV](fixtures/synthetic.csv). Example addresses, including a short dummy address in an acceptance test, are test literals.
- A local home directory path in [Vitest output](evidence/tests.txt) was replaced with `[project root]`. Test counts and timings were retained. Browser logs record local asset requests. The ZIP contains the fictional demo data bundled into the app.
- Pattern checks cannot establish that arbitrary secrets or identifiers are absent. Review new files before any push. Keep real exports outside the project. Ignore rules do not protect a file already tracked by Git.

No Git remote was configured when checked. No files were pushed and no hosting deployment was tested. See [GitHub Pages demo instructions](DEPLOYMENT.md).
