# Test strategy

The [backlog](../backlog.md) is the behavior specification. The commands below describe the reference suite. Recreate equivalent checks in the [practice project](rebuild.md). Use a fresh temporary library, isolated VS Code user data and isolated extensions for every integration run. Never write into a developer’s actual home library or publish from routine tests.

## Run the reference suite

Use Node 24 and npm from the repository root. Run these commands **sequentially**. Several scripts compile into the same output directory, so concurrent compilation can break another suite.

```sh
npm ci --ignore-scripts
npx playwright install --with-deps chromium --only-shell
npm test
npm run smoke:marketplace
npm run test:e2e
npm run test:vscode
npm run test:container
```

On headless Linux prefix the native VS Code command with `xvfb-run -a`. Set `VSCODE_EXECUTABLE_PATH` to an installed desktop executable to avoid a Stable download. Setup, browser downloads and image builds may need network access. The Marketplace suite blocks network connections and publishing subprocesses. Never supply real credentials.

| Command | Scope at commit `6dd4c5c` |
| --- | --- |
| `npm test` | 131 Node regression cases in `integration/regression/`, including Chromium, synthetic fixtures and child hosts |
| `npm run smoke:marketplace` | 12 offline checks in `integration/marketplace.it.cjs` covering packaging, credentials, simulated outcomes and direct client calls with fakes |
| `npm run test:e2e` | 13 browser cases in `integration/editor.e2e.cjs` using compiled host logic, real files and a substituted VS Code panel |
| `npm run test:vscode` | Installed Theme Arts VSIX, generated Light and Dark themes, rendered backgrounds and profile restoration across two launches |
| `npm run test:container` | Docker build and network-isolated Linux repeat of the browser suite. No Testcontainers library or native VS Code inside this job |

The GitHub Actions workflow runs the first four suites on Ubuntu, Windows and macOS and the Docker job on Ubuntu. Configuration does not establish a passing run. Record results for each platform and check for skipped or cancelled cases.

## Work one example at a time

1. Name the test after the story and observable result. Start TA-01 with a fresh host reopening the first named theme. Start TA-02 with a regression for closing after a completed edit.
2. Run the test and record why it fails. A missing dependency or broken harness is a setup failure.
3. Implement the smallest behavior that passes. Exercise each alternative and failure separately. Refactor with all previous examples green.
4. Record the tested operating systems, VS Code versions, evidence for manual checks and unresolved limits. Reopen from a fresh process for every persistence claim.

## Test boundaries

| Stories | Automated evidence | Additional verification |
| --- | --- | --- |
| TA-01–04 | Real temporary filesystem, deterministic fault injection, fresh child host, two competing writers | macOS, Windows and Linux local volumes. Desktop with remote workspace still writes locally. |
| TA-05 | Structural equality after import, single edit and undo. Compare the source bytes. Include malformed and oversized input. | Use the [synthetic round trip](theme-format.md) and check an unsupported style survives an unrelated edit. |
| TA-06–08 | DOM tests for focus, hit targets, keyboard parity, complete catalog coverage and all 256 alpha bytes | Narrow split, 200% zoom, high contrast, reduced motion and keyboard-only completion. Inspect light and dark results. |
| TA-09–10 | History boundaries, reset to absence, compositing and threshold tests | Screen reader announcements and focus return after an error |
| TA-11–12 | Duplicate names, ordered scopes, empty styles, language modifiers, semantic overrides on and off | Compare selected examples against VS Code’s token inspector with a known language provider |
| TA-13–14 | Build and inspect a real VSIX offline. Verify exact theme and manifest, then install into disposable profiles | Select both bases and restore previous theme. Confirm no editor dependency. |
| TA-15–16 | Simulated process and network outcomes, redacted errors, package digest mismatch, cancellation and timeout reconciliation | Verify the actual credential provider separately. A public release requires the author’s explicit confirmation and never runs as a test side effect. |
| TA-17–18, TA-28 | Settings across two VS Code launches, Apply, edit isolation, reapply, restore, manual theme preservation and simulated interruption | Verify shutdown, restart and Settings Sync effects with disposable profiles. |
| TA-19 | Tracked regression harness and three-platform workflow | Repeat on a clean checkout and record the actual CI results. |
| TA-20–21 | Installer build and individual workflow tests | The complete installed-editor journey remains open. Use the protocol below. |
| TA-22–23 | Keyboard, axe, narrow layout, timing, six starters and rendered preset colors | Check screen readers, zoom and actual installed colors. |
| TA-24–26 | Mocked Microsoft client, command routing, package shortcut, masked prompt, opt-in and byte comparisons | [Review offline](publishing.md). A live trial is separate and requires explicit authorization. |
| TA-27 | Validate links and fixture syntax in an exported kit | Have a new learner rebuild without reference code. |

## Installed editor protocol for TA-20

Build with `npm run package:local`. Use a disposable OS home plus temporary user-data and extension directories. Install the editor with `code --user-data-dir <profile> --extensions-dir <extensions> --install-extension ./theme-arts-local.vsix`. Launch with those same directories and no development extension path. Verify the installed ID and version. Keep Settings Sync off.

Run the exact [TA-20 scenario](../backlog.md#ta-20-installed-editor-journey). Capture the miniature and host colors separately, the reopened file and the profile settings before Apply and after Restore. Repeat the command after the tab closes. Record which steps were manual. Tear down the test instance and its temporary data even on failure. The native suite exercises the installed extension and calls the compiled ThemeSession directly. The full UI journey still needs separate verification.

## Autosave fault matrix

| Injected event | Required observable outcome |
| --- | --- |
| Paste followed by blur or duplicate operation delivery | One logical revision and one history entry |
| Delayed first write, rapid edits to two keys, obsolete response | Both final values survive. Only the newest verified revision can show Saved. |
| Close panel after host receipt while a write is pending | The host finishes or reports failure without needing a webview |
| Kill host after verified recovery snapshot, before replacement | Old file parses and recovered candidate is offered |
| Kill host after replacement, before acknowledgement | Reopen verifies the new data and avoids duplicate replay |
| Fail flush or replacement | Last good file remains valid. Retry is possible. No Saved indicator. |
| Fail final readback | State remains unverified. Reconcile from disk before retry. |
| Deny recovery and target storage | Memory-only warning and export alternative. No promise of restart recovery. |
| Edit externally, remove file or introduce stale lock | No blind overwrite. Compare, recovery or read-only path available. |
| Change theme while package review is open | Block stale upload and request review of a new snapshot |

## Remaining release checks

Manually test assistive technology, high zoom, actual language providers and the oldest supported desktop runtime. Packaging needs Node 22 in the extension host despite the manifest’s `^1.74.0` engine range. Track the installed-editor journey independently. Never infer live Marketplace authorization or public availability from the fake client.
