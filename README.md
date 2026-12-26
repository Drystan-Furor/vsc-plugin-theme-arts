# Theme Arts

Design a color theme inside VS Code, save it locally and try it in a real editor window. **Marketplace publishing is off by default.** Editing, packaging and local testing require no publisher account.

## Choose a workflow

| Goal | Start here |
| --- | --- |
| Design locally | Run **Theme Arts: New Theme** and follow the [first example](#first-test-in-two-minutes). |
| Use a design now | [Apply to Settings or Session](#apply-and-restore) in your current profile. |
| Install independently of Theme Arts | [Package a standalone theme](#install-your-design-as-a-standalone-vs-code-theme). |
| Share a release | [Review the publishing steps](#marketplace-publishing). |

**Practice project** — In the source repository, start with the [rebuild guide](docs/rebuild.md), [story backlog](backlog.md) and [test guide](docs/testing.md). These local guide links work in the repository and practice ZIP. In the installed extension, visit the [source repository](https://github.com/Drystan-Furor/vsc-plugin-theme-arts) for the guides.

## Install on desktop VS Code

Use **F1** to open the Command Palette on any desktop platform. The shortcut examples below use macOS. This build was tested on VS Code 1.151.1 for Apple silicon. The editor extension is **Theme Arts** (`theme-arts-local.theme-arts`). Installing it adds commands and leaves your current color theme alone.

### Already installed?

Press **⇧⌘P** (Shift–Command–P), type **Theme Arts** and choose **Theme Arts: New Theme**. If the commands are missing after installing or updating, run **Developer: Reload Window**. Save any unfinished work first.

### Install the ready-made VSIX

If you have the editor installer, press **F1** in VS Code, choose **Extensions: Install from VSIX…** and select **theme-arts-local.vsix**. Review any trust prompt. Only install a build you trust. No Node installation is needed for this route.

Or open Terminal in the folder containing the VSIX and run the following commands.

```sh
code --install-extension ./theme-arts-local.vsix --force
code --list-extensions --show-versions | grep -i '^theme-arts-local\.theme-arts@'
```

Expect `theme-arts-local.theme-arts@0.0.2`. The `--force` flag allows reinstalling the same local version. These commands target the default VS Code profile. For a named profile, add `--profile "Profile Name"` to each `code` command, using an existing profile name.

If Terminal says **command not found: code**, run **Shell Command: Install 'code' command in PATH** from the Command Palette, then open a new Terminal. For a standard installation you can also run the following command.

```sh
"/Applications/Visual Studio Code.app/Contents/Resources/app/bin/code" --install-extension ./theme-arts-local.vsix --force
```

### Build or update from the repository

A fresh clone excludes generated VSIX files. Use Node.js 24 with npm. From the repository root, run the following commands.

```sh
npm ci --ignore-scripts
npm run install:local
```

The first command restores locked dependencies. The second compiles the editor, creates `theme-arts-local.vsix` in the repository root and installs it using `code`. After source edits, repeat `npm run install:local` and reload the VS Code window. Repeat the dependency step when the lockfile changes. To build without installing, run `npm run package:local`.

## First test in two minutes

1. Open **⇧⌘P → Theme Arts: New Theme**. Choose **Dark**, select **VS Code Standard**, enter **Night Shift** and press Return. Use another unique name if it already exists.
2. In **Workbench**, search for `editor.background` and press Return. Enter `#172334` in **HEX** and press Return. The miniature editor should turn dark blue. Your actual VS Code window keeps its current theme.
3. Search for `activityBar.inactiveForeground` and set it to `#86B7FF`. Try **Undo** and **Redo**. Wait for **Saved**.
4. Close the Theme Arts tab. Run **Theme Arts: Open Theme**, choose **Night Shift** and search for `editor.background` again. Confirm the value is `#172334`.

For a different starting point, choose **Gruvbox** or **Darcula** after selecting Light or Dark. Both include editable workbench colors and syntax rules. Darcula Light is a custom adaptation. **VS Code Standard** inherits the VS Code base theme, with approximate colors in the miniature preview. Importing an existing theme preserves its own palette.

Theme Arts checks each saved file on disk. Names become lowercase filenames with spaces replaced by hyphens. Inspect the example in Terminal with these commands.

```sh
open "$HOME/theme-arts"
cat "$HOME/theme-arts/night-shift.json"
```

## Edit a theme

- **Import** — Run **Theme Arts: Import Theme** and pick a standalone Light or Dark theme JSON file. The editor works on a copy in `~/theme-arts`. If asked, choose a new name. Use strict JSON without comments, trailing commas, duplicate keys, external includes or references to separate token files.
- **Workbench** — Open **Browse by section** → **Editor Groups & Tabs** → **Tab separator** (`tab.border`), or click the line between tabs. The dropdown below the selected color lists other properties in that section. Search by name or color ID to jump directly to a property. When a region has several roles, choose the foreground or background ID. Filter by area or **Changed only**. For a missing extension-defined ID, enter the complete key and choose **Add custom ID**. The first color saves it.
- **Colors** — Enter HEX, switch to RGB or move the hue, saturation, brightness and opacity controls. Press Return, leave the field or release the slider to save. Escape cancels an unfinished edit. **Reset** removes the selected override. Recent swatches remember the last six colors. Contrast advice appears for known text and background pairs.
- **Syntax** — Select a TextMate rule or enter a scope such as `comment` and choose **Add rule**. Set foreground and font styles. **Plain** explicitly clears styling. **Inherit style** removes that override. In the code preview, use the left and right arrows to explore tokens and Return to inspect one.
- **Semantic** — Set semantic highlighting to **On**, **Off** or **Inherit**. Add a selector such as `variable.readonly:typescript`. Choose an opaque foreground and set each style to **On**, **Off** or **Inherit**. The preview uses sample tokens. For real code, run **Developer: Inspect Editor Tokens and Scopes** with the cursor on a token.

## Apply and Restore

Choose an action at the bottom of the theme tab. Both use the verified workbench colors, syntax rules and semantic styles. Later edits stay in the miniature preview until you apply again.

| Action | What happens |
| --- | --- |
| **Apply to Settings** (default) | Saves the design in the current VS Code profile. It stays selected across window reloads and restarts. |
| **Apply to Session** | Tries the design until you restore, close or reload the window. Closing the theme tab alone keeps it active. |
| **Restore** | Ends a temporary trial first. With no trial active, undoes the last distinct settings application, even after restart. |

For example, save Gruvbox with **Apply to Settings**, then try Darcula with **Apply to Session**. Restore once to return to Gruvbox and again to return to the theme before Gruvbox. You can also run **Theme Arts: Restore Previous Theme** after closing the tab. Restore preserves manual theme selections and leaves the draft alone.

Both actions use **Theme Arts Dark** or **Theme Arts Light** and scoped profile settings. Other windows sharing the profile and Settings Sync may see changes. Keep Theme Arts enabled for these themes. To use your design independently, package it below.

## Install your design as a standalone VS Code theme

The editor VSIX installs the design tool. **Package Theme** creates a second, independent VSIX for the colors you designed. Packaging uses VS Code's built-in Node runtime and requires Node 22 or newer in VS Code.

1. Note the current selection in **Preferences: Color Theme** so you can switch back. Return to the Theme Arts tab. Finish pending edits and wait for **Saved**.
2. Run **Theme Arts: Package Theme**. For a local trial, use these example values.

   | Prompt | Example |
   | --- | --- |
   | Publisher ID | `local-preview` |
   | Extension name | `night-shift` |
   | Display name | Night Shift |
   | Public description | Dark blue editor colors for local testing. |
   | Stable version | `0.1.0` |

3. Choose **All rights reserved** or supply a reviewed plain-text license. Save to a new file, for example `~/local-preview.night-shift-0.1.0.vsix`. Review the generated README, destination and public fields. Choose **Package**. No upload occurs.
4. Keep the saved theme tab active. Run **Theme Arts: Use Theme in VS Code**, choose **Install from VSIX…** and select the new **theme** file. Choose **Choose Color Theme** if offered, or press **⌘K** then **⌘T** and select **Night Shift**.
5. Check a real source file, tabs and terminal. To restore your previous theme, press **⌘K** then **⌘T** and select it. For another iteration, keep the same publisher and extension name, increase the version to `0.1.1` and export a new file.

To install the example theme directly from Terminal instead of step 4, run the following command and then choose **Night Shift** in the color theme picker.

```sh
code --install-extension "$HOME/local-preview.night-shift-0.1.0.vsix"
```

## Troubleshooting and recovery

| Symptom | What to do |
| --- | --- |
| Commands missing | Open Extensions with **⇧⌘X**, search for `@id:theme-arts-local.theme-arts`, check the active profile and enable the extension. Reload the window. |
| Read-only | Close the other window editing this theme, then choose **Reload**. |
| Not saved | Keep the editor open. Check file permissions and free space, then **Retry** or **Export Copy**. If only a memory draft exists, export before quitting. |
| Recovered draft | Compare the on-disk and draft values. Choose **Recover** to save the draft or **Export Copy** to keep a separate file. |
| Conflict | **Compare** reviews changes. **Keep Both** saves the pending version under a new name. **Reload** discards pending changes after confirmation. |
| Package blocked | Finish or clear unfinished color, scope or selector inputs. Resolve save errors. Check the reported unsupported import field and use a new output filename. Package again after editing the theme or moving the VSIX. |
| Installed colors differ | Check the selected label and version, user and workspace color overrides, semantic highlighting and language extensions. The miniature preview is approximate. |

## Uninstall

Before uninstalling, restore any active trial and then restore any saved settings you want to undo. Switch back to another color theme before removing the example theme. The first command removes the sample theme only if you installed it using the example IDs. The second removes the design tool.

```sh
code --uninstall-extension local-preview.night-shift
code --uninstall-extension theme-arts-local.theme-arts
```

You can also use **Extensions → Theme Arts → Uninstall**. Your saved JSON library in `~/theme-arts` and exported VSIX files remain on disk. Back up the library before deleting files manually.

## End-to-end verification

Run the suites one at a time because they share compiled files. Run `npm run test:container` with Docker. The Linux image uses a restricted build context and runs Chromium without network access. Each scenario creates a temporary theme library.

For native checks, use Node 24, run `npm ci --ignore-scripts` and install the browser with `npx playwright install --with-deps chromium --only-shell`.

- `npm test` compiles and runs the story regression suite in `integration/regression/`. CI runs it on macOS, Windows and Linux with the locked Playwright Chromium build. Temporary theme libraries are removed after the tests.
- `npm run test:e2e` exercises the compiled editor and file writer through a browser bridge. It checks keyboard editing, recovery, WCAG A/AA rules with axe, forced colors and narrow layouts. On the code sample, use the left and right arrows to explore tokens and Enter to inspect.
- `npm run test:vscode` installs Light and Dark packages in an isolated profile, checks rendered backgrounds, restarts VS Code with the same profile and verifies persistent settings and restoration. It downloads VS Code Stable unless `VSCODE_EXECUTABLE_PATH` points to the desktop executable. On headless Linux use `xvfb-run -a npm run test:vscode`.

CI schedules regression, offline Marketplace, browser and native checks on Windows, macOS and Linux. The native suite loads the design tool from source. Full automation of the installed editor journey remains open under TA-20. The performance scenario measures the 95th percentile across 100 preview updates after warmup and 30 saves using 246 colors, 241 syntax rules and three semantic styles. The preview target is below 50 ms from input to the next animation frame with the expected color. Disk verification and the full save round trip are reported separately. Frame timing approximates paint latency. Automated accessibility scans still require manual screen reader and usability follow-up.

## Marketplace publishing

1. Click **Publish theme to marketplace**. If the current design has no verified VSIX, choose **Package Theme**. [Find or create your publisher ID](https://marketplace.visualstudio.com/manage), complete the listing, select a license and save a new VSIX. Packaging stays local.
2. Click **Publish theme to marketplace** again in a trusted window. On first use, **Enable and continue** turns on `themeArts.enableMarketplacePublishing` on this machine and opens the credential prompt. Restricted Mode allows offline rehearsal only.
3. For later releases, check the package and choose **Publish theme to marketplace** in the review dialog. **Open Marketplace Manager** remains available for manual releases.
4. Paste an [Azure DevOps personal access token](https://code.visualstudio.com/api/working-with-extensions/publishing-extension#get-a-personal-access-token) for **All accessible organizations** with **Marketplace (Manage)** scope into the masked prompt. Press Enter to check access. Theme Arts never saves the token. Cancel with Escape.
5. Review the account, public destination, publisher, ID, version, files and SHA-256 digest. **Publish publicly** sends the verified VSIX directly to Microsoft. Cancel before that step to keep the package local.

Acceptance can precede public availability. If the result is unknown, check [Marketplace Manager](https://marketplace.visualstudio.com/manage) before attempting another release. Theme Arts never automatically retries an upload. An existing version requires a higher version.

### Offline human review

Run `npm run smoke:marketplace` with no credentials. Tests block network access and publishing subprocesses, build local VSIX files and simulate the Microsoft client. Review first release and update bytes, cancellation, denied access, changed packages, duplicate versions and uncertain responses. For a manual offline check, leave publishing disabled, use **Review local rehearsal** and choose **Simulate Publish**. Live Marketplace acceptance requires separate human verification.

## License

[Apache License 2.0](LICENSE)
