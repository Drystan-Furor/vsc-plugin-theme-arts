# Development and testing

To use Theme Arts, see the [quick start](../README.md). To rebuild the extension as a practice project, start with the [rebuild guide](rebuild.md) and [story backlog](../backlog.md).

## Build and install from source

A fresh clone excludes generated VSIX files. Use Node.js 24 with npm. From the repository root, run the following commands.

```sh
npm ci --ignore-scripts
npm run install:local
```

The first command restores locked dependencies. The second compiles the editor, creates `theme-arts-local.vsix` in the repository root and installs it using `code`. After source edits, repeat `npm run install:local` and reload the VS Code window. Repeat the dependency step when the lockfile changes. To build without installing, run `npm run package:local`.

## Check the installed extension

Open a terminal in the folder containing the VSIX. To reinstall a local build and check its version, run

```sh
code --install-extension ./theme-arts-local.vsix --force
code --list-extensions --show-versions | grep -i '^arts-ict\.theme-arts@'
```

Look for `arts-ict.theme-arts@` followed by the installed version. The `--force` flag allows reinstalling the same local version. These commands target the default VS Code profile. For a named profile, add `--profile "Profile Name"` to each `code` command, using an existing profile name.

If Terminal says **command not found: code**, run **Shell Command: Install 'code' command in PATH** from the Command Palette, then open a new Terminal. For a standard installation you can also run the following command.

```sh
"/Applications/Visual Studio Code.app/Contents/Resources/app/bin/code" --install-extension ./theme-arts-local.vsix --force
```

## Verify a saved theme

Follow the Night Shift example in the [README](../README.md). Set `activityBar.inactiveForeground` to `#86B7FF` and wait for **Saved**. Close the tab, run **Theme Arts: Open Theme** and reopen **Night Shift**. Check that `editor.background` is still `#172334` and the inactive icon color matches your edit.

Theme Arts checks each saved file on disk. Names become lowercase filenames with spaces replaced by hyphens. Inspect the example in Terminal on macOS with these commands.

```sh
open "$HOME/theme-arts"
cat "$HOME/theme-arts/night-shift.json"
```

## End-to-end verification

Run the suites one at a time because they share compiled files. Run `npm run test:container` with Docker. The Linux image uses a restricted build context and runs Chromium without network access. Each scenario creates a temporary theme library.

For native checks, use Node 24, run `npm ci --ignore-scripts` and install the browser with `npx playwright install --with-deps chromium --only-shell`.

- `npm test` compiles and runs the story regression suite in `integration/regression/`. CI runs it on macOS, Windows and Linux with the locked Playwright Chromium build. Temporary theme libraries are removed after the tests.
- `npm run test:e2e` exercises the compiled editor and file writer through a browser bridge. It checks keyboard editing, recovery, WCAG A/AA rules with axe, forced colors and narrow layouts. On the code sample, use the left and right arrows to explore tokens and Enter to inspect.
- `npm run test:vscode` builds and installs Theme Arts and two sample themes in an isolated profile, checks rendered backgrounds, restarts VS Code with the same profile and verifies persistent settings and restoration. It downloads VS Code Stable unless `VSCODE_EXECUTABLE_PATH` points to the desktop executable. On headless Linux use `xvfb-run -a npm run test:vscode`.

CI schedules regression, offline Marketplace, browser and native checks on Windows, macOS and Linux. The native suite uses a separate test host without themes so VS Code loads the saved profile theme on restart. Full automation of the installed editor journey remains open under TA-20. The performance scenario measures the 95th percentile across 100 preview updates after warmup and 30 saves using 246 colors, 241 syntax rules and three semantic styles. The preview target is below 50 ms from input to the next animation frame with the expected color. Disk verification and the full save round trip are reported separately. Frame timing approximates paint latency. Automated accessibility scans still require manual screen reader and usability follow-up.

## Offline Marketplace review

Run `npm run smoke:marketplace` with no credentials. Tests block network access and publishing subprocesses, build local VSIX files and simulate the Microsoft client. Review first release and update bytes, cancellation, denied access, changed packages, duplicate versions and uncertain responses. For a manual offline check, leave publishing disabled, use **Review local rehearsal** and choose **Simulate Publish**. Live Marketplace acceptance requires separate human verification.

See the [test guide](testing.md) for the full command sequence and coverage details.
