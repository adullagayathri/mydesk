# Deploy mydesk from the source repository

The [Pages workflow](.github/workflows/pages.yml) runs on pushes to `main` and can be started manually from **Actions → Deploy MyDesk to GitHub Pages → Run workflow**. Select `main` for deployment.

## One-time configuration

1. Run `gh api user --jq .login` and verify the result is `adullagayathri` before creating the repository or pushing. Connect this existing Git history to the public repository at `https://github.com/adullagayathri/mydesk`. Keep private exports, credentials and local logs outside Git. A public repository exposes the source and history as well as the site.
2. Open **Settings → Pages → Build and deployment** in the repository. Choose **GitHub Actions** as the source. The workflow is already in the repository. No publishing branch, separate repository or ZIP upload is needed.
3. Push the reviewed `main` branch or manually run the workflow. If the first push preceded Pages configuration, rerun it after enabling Pages.
4. Check the build and deploy jobs in **Actions**. The build installs locked dependencies on Node 24, runs the synthetic suite, builds with Vite and uploads only `dist/`. The deploy job uses the GitHub Pages environment and GitHub-provided credentials. The separate Chrome test suite is documented in [TESTING.md](TESTING.md).
5. Follow the deployment URL in the successful run or **Settings → Pages → Visit site**. The expected public project address is `https://adullagayathri.github.io/mydesk/`. Use the published URL as the source of truth.

## Verify after publishing

Open the HTTPS site in a fresh browser tab. Try the synthetic sample and compare the [expected results](fixtures/expected.md). Check the styles, worksheet picker with a fictional workbook, download and reset. Confirm that static assets and the Excel worker load under the project path. Keep hosted verification separate from the manual check of the original spreadsheet.

See [GitHub’s publishing settings](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) and [Actions workflow guide](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages). Treat the site as public unless access controls are verified. Review [Pages usage limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) before a commercial rollout.
