# Package and publish a theme

[TA-13–16 and TA-24–26](../backlog.md) describe distribution. For temporary application without a package, see [Apply and Restore](editor.md). Installing Theme Arts gives you the editor. Its publisher, account, code and license are independent of every generated theme.

## Package locally

1. Keep the saved theme tab active. Complete or cancel unfinished colors, scopes and selectors. Resolve read-only access, recovery or conflicts. **Theme Arts: Package Theme** checks the clean webview, revision, writer and disk fingerprint. The host needs Node 22 or newer and the bundled `@vscode/vsce` 4.1.1.
2. Enter the publisher ID, lowercase extension name, display name, plain description and stable three-part version. For local trials use `local-preview`, `night-shift`, `Night Shift`, `A dark editor theme` and `0.1.0`. Use a real [publisher ID](https://marketplace.visualstudio.com/manage) before a public release. Keep the ID stable and increment the version for updates.
3. Choose **All rights reserved** or supply reviewed UTF-8 license text up to 128 KiB. Pick a new local VSIX filename. Check the listing, generated README and destination, then choose **Package**. No network or credentials are required.
4. To install, run **Theme Arts: Use Theme in VS Code**, choose **Install from VSIX…**, select the exported theme and use **Preferences: Color Theme**. The previous selection is shown for manual restoration. Check actual tokens and overrides.

The builder stages only `package.json`, `readme.md`, `LICENSE.txt` and `themes/<name>-color-theme.json`. The archive contains these under `extension/` plus `[Content_Types].xml` and `extension.vsixmanifest`. The manifest contributes one Themes entry labeled with the theme name, using `vs` or `vs-dark` and engine `^1.74.0`. There is no runtime entry point. Verify filenames, payloads and metadata before exporting without overwrite. Store the local path, ID, version and SHA-256 fingerprints of revision and archive outside the theme.

## From Publish to review

Choose **Publish theme to marketplace** in the footer or Command Palette. A missing, changed or stale package offers **Package Theme**. Finish that separate action and click Publish again. The host rechecks the local file and rejects archives over 8 MiB.

| Situation | Available action |
| --- | --- |
| Restricted Mode | Local rehearsal only with a verified package. Open a trusted window for a real release. |
| Trusted, publishing off | **Enable and continue** sets the machine preference `themeArts.enableMarketplacePublishing` and opens the masked prompt. Cancel or rehearse to leave it off. |
| Trusted, publishing on | Choose direct publication, **Open Marketplace Manager** for manual upload, or **Review local rehearsal**. The browser handoff sends no archive. |
| Practice or automated testing | Keep live publishing off. Select **Review local rehearsal** then **Simulate Publish**. Use fake service responses for the direct path. |

A workspace setting cannot enable publishing. Turning the setting off in User Settings blocks future submissions. Cancelling token entry leaves an explicit opt-in enabled.

## Direct release contract

Only a real release needs a fresh [Azure DevOps personal access token](https://code.visualstudio.com/api/working-with-extensions/publishing-extension#get-a-personal-access-token) for **All accessible organizations** with **Marketplace (Manage)** scope. Enter it in the masked native VS Code prompt. Escape cancels. Keep the token out of settings, theme JSON, webviews, logs and process arguments.

Pressing Enter contacts Microsoft to verify identity, publisher role and versions. The host uses `azure-devops-node-api` 12.5.0. Match the authenticated ID to a named Owner, Creator or Contributor assignment. Reject ambiguous access and failed lookups. A missing listing selects creation. An existing listing with an unused version selects update. A duplicate version blocks submission.

Review account, publisher, ID, version, path, archive entries, digest and public listing URL. Only **Publish publicly** authorizes sending bytes. Recheck access, identity, theme, package and opt-in. Record an uncertain result before submission, send the verified bytes once and disable automatic retries. Keep simulated and real outcomes separate.

| Result | Next step |
| --- | --- |
| Accepted with matching extension name and version | Follow the listing URL. Public indexing can lag acceptance. |
| Version conflict | Check Marketplace Manager, increase the stable version and package again. |
| Rejected | Check permissions and package details. Keep the local VSIX. |
| Timeout, incomplete response or other unknown result | Inspect [Marketplace Manager](https://marketplace.visualstudio.com/manage) before trying again. Recheck the version and confirm again. |

## Human review without a release

Use the [offline checks](testing.md). Inspect the manifest and archive allowlist, confirm the local rehearsal is labeled, cancel the masked prompt without entering a token, and verify that the fake create and update streams match the approved archive. Record what you reviewed. Real authorization, service acceptance and public availability remain unverified by these tests.
