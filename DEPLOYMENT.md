# GitHub Pages demo deployment

These are instructions for publishing the frozen MyDesk build as a static demo. **No GitHub deployment was performed.** The ZIP was verified locally. The instructions use a dedicated repository so the site contains only the release files.

## Before publishing

- Use fictional data for demonstrations. Treat the site as public unless the organization has verified access controls. A private source repository does not by itself ensure a private site. See [GitHub's publishing guidance](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).
- [GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) prohibit using Pages to run an online business or provide commercial SaaS. Select a suitable approved host for a commercial rollout.
- Choose either the frozen [MyDesk-static.zip](MyDesk-static.zip) or a fresh build created with the [setup commands](README.md#local-setup). For the frozen ZIP, run `shasum -a 256 -c evidence/checksum.txt` in the project root on macOS. Expect `MyDesk-static.zip: OK`.

## Publish the static files

1. Create an empty GitHub repository such as `mydesk-demo` under the intended owner. Choose a repository visibility and plan that support Pages. Leave the application source repository separate.
2. Extract the ZIP locally, or open the fresh `dist/` folder. Upload **its contents** to the demo repository's root on `main`. Keep `index.html`, `THIRD-PARTY-NOTICES.txt` and the complete `assets/` folder together. Do not upload the ZIP itself, the project root or a parent folder named dist.
3. Use **Add file → Create new file** to create an empty file named `.nojekyll` in the root. Commit it to the publishing branch. This uses the prebuilt site directly.
4. Open **Settings → Pages → Build and deployment**. Set **Source** to **Deploy from a branch**, choose **main** and **/(root)**, then save. If your branch has a different name, select that branch. See [GitHub's branch publishing instructions](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).
5. Check the Pages deployment in **Actions**. Once successful, open **Settings → Pages → Visit site**. A [project site](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) typically uses `https://OWNER.github.io/mydesk-demo/`. The existing [Vite configuration](vite.config.ts) uses relative asset URLs.

## Check the hosted copy

- Open the HTTPS address in a fresh browser tab. Confirm the fonts and illustrations load. If the page is blank, verify index.html is at the publishing root and all referenced assets are present.
- Choose **Try sample data**. Confirm 32 cases, 12 assigned reminders and two six-entry drafts. Check copy, download and reset. Use only synthetic inputs.
- Try a fictional workbook with two worksheets. Confirm the picker appears and the correct sheet opens. A missing worker asset can break Excel even when the CSV demo works.
- Check the browser network panel for unexpected requests. Never commit customer files to test the hosted page.
- For future releases, replace the published build as a complete set. Restore the last verified publishing commit if the new release fails these checks.
