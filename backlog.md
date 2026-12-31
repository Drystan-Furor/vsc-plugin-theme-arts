# Theme Arts backlog

Use this as the product specification for a [practice rebuild with Codex](docs/rebuild.md). The reference is Theme Arts 0.0.2 with TA-29. Start your own progress log at zero. Each story describes behavior to reproduce and the first test to write.

## Reference status and dependencies

TA-01–14 are implemented. TA-15–16 have offline coverage for access and submission. A human must still verify the live Microsoft flow. The table below separates the rest of the implementation from the remaining end-to-end work. [Test evidence and gaps](docs/testing.md) explain what each suite proves.

| Story | Requires | Reference status |
| --- | --- | --- |
| [TA-17 Apply for this session](#ta-17-apply-for-this-session) | 02, 04, 12 | Implemented |
| [TA-18 Restore previous theme](#ta-18-restore-previous-theme) | 17 | Implemented |
| [TA-19 Reproducible regression tests](#ta-19-reproducible-regression-tests) | 01–16 | Implemented in CI configuration |
| [TA-20 Installed editor journey](#ta-20-installed-editor-journey) | 18, 19, 21, 22, 23 | Open. Individual steps have coverage |
| [TA-21 Install the design tool](#ta-21-install-the-design-tool) | 01, 06 | Implemented |
| [TA-22 Accessible and responsive editing](#ta-22-accessible-and-responsive-editing) | 06–12 | Automated checks implemented. Human review pending |
| [TA-23 Choose a starter palette](#ta-23-choose-a-starter-palette) | 01, 06, 11 | Implemented |
| [TA-24 Gate and rehearse a release](#ta-24-gate-and-rehearse-a-release) | 13 | Implemented |
| [TA-25 Guide a first release](#ta-25-guide-a-first-release) | 13, 24 | Implemented |
| [TA-26 Submit directly or open the manager](#ta-26-submit-directly-or-open-the-manager) | 15, 16, 25 | Implemented with offline evidence only |
| [TA-27 Rebuild from the specification](#ta-27-rebuild-from-the-specification) | Documentation only | Rebuild kit provided. Independent rebuild unverified |
| [TA-28 Apply to Settings](#ta-28-apply-to-settings) | 17, 18 | Implemented |
| [TA-29 Browse workbench details](#ta-29-browse-workbench-details) | 06, 08 | Implemented |
| [TA-30 Inspect individual workbench elements](#ta-30-inspect-individual-workbench-elements) | 06, 08, 22, 29 | Implemented in the miniature. Native visual comparison pending |
| [TA-31 Match the local and connected status indicators](#ta-31-match-the-local-and-connected-status-indicators) | 17, 28, 30 | Implemented |
| [TA-32 Edit connected colors from the local indicator](#ta-32-edit-connected-colors-from-the-local-indicator) | 31 | Implemented |

## Original priority estimates

These scores preserve the initial ordering of TA-01–16. Later IDs identify changes, not priority. Follow the [dependency order](docs/rebuild.md) when starting from scratch.

[Weighted Shortest Job First](https://framework.scaledagile.com/wsjf/) = (user value + time criticality + risk reduction or opportunity enablement) / job size. V, T, R and S are relative estimates on 1, 2, 3, 5, 8, 13. Scores use unrounded inputs. Ties favor dependencies, then higher user value, then lower ID. Re-estimate after the first slice and whenever publishing requirements change.

| Rank | Story | V | T | R | S | WSJF | Requires |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | --- |
| 1 | [TA-01 Create and reopen](#ta-01-create-and-reopen) | 13 | 13 | 13 | 3 | 13.00 | — |
| 2 | [TA-02 Persist one color](#ta-02-persist-one-color) | 13 | 13 | 13 | 5 | 7.80 | 01 |
| 3 | [TA-03 Recover interrupted edits](#ta-03-recover-interrupted-edits) | 13 | 13 | 8 | 5 | 6.80 | 02 |
| 4 | [TA-04 Protect concurrent edits](#ta-04-protect-concurrent-edits) | 8 | 8 | 13 | 5 | 5.80 | 02, 03 |
| 5 | [TA-05 Import a theme](#ta-05-import-a-theme) | 13 | 5 | 8 | 5 | 5.20 | 04 |
| 6 | [TA-06 Inspect the mini workbench](#ta-06-inspect-the-mini-workbench) | 13 | 8 | 5 | 5 | 5.20 | 02 |
| 7 | [TA-07 Mix colors](#ta-07-mix-colors) | 13 | 5 | 5 | 5 | 4.60 | 06 |
| 8 | [TA-08 Search all workbench colors](#ta-08-search-all-workbench-colors) | 13 | 5 | 3 | 5 | 4.20 | 06 |
| 9 | [TA-09 Undo and redo](#ta-09-undo-and-redo) | 5 | 3 | 3 | 3 | 3.67 | 04, 07 |
| 10 | [TA-10 Check contrast](#ta-10-check-contrast) | 5 | 2 | 3 | 3 | 3.33 | 07 |
| 11 | [TA-11 Edit syntax](#ta-11-edit-syntax) | 8 | 3 | 5 | 5 | 3.20 | 05, 07 |
| 12 | [TA-12 Edit semantic rules](#ta-12-edit-semantic-rules) | 8 | 3 | 3 | 5 | 2.80 | 11 |
| 13 | [TA-13 Package a theme](#ta-13-package-a-theme) | 8 | 2 | 3 | 5 | 2.60 | 05, 12 |
| 14 | [TA-14 Use it in VS Code](#ta-14-use-it-in-vs-code) | 8 | 2 | 2 | 5 | 2.40 | 13 |
| 15 | [TA-15 Verify publisher access](#ta-15-verify-publisher-access) | 5 | 2 | 5 | 5 | 2.40 | 13 |
| 16 | [TA-16 Publish from VS Code](#ta-16-publish-from-vs-code) | 13 | 2 | 3 | 8 | 2.25 | 14, 15 |

The cost of losing an edit drives ranks 1–4. Import gives the preview a realistic test case. Publishing has high value but needs a verified package and a working credential path. Lower rank does not remove a requirement. Accessibility, input validation and privacy apply from the first UI story.

## Delivery rules

For each new implementation, start with a failing behavioral example. Use the story ID in the test. Prove the failure, implement one behavior, then refactor with the suite green. Repeat for every acceptance example, including failures. See [test plan](docs/testing.md) and [design decisions](docs/architecture.md).

### TA-01 Create and reopen

As a theme author I want a named Light or Dark starting point so I can resume work offline.

**First failing test** — In an empty temporary home, create Dark “Night Shift”, dispose the host, then find it by name in a new host.

- Given **New Theme**, when I choose Light or Dark, pick a starter (TA-23) and enter a valid name, then a verified JSON file appears under `$HOME/theme-arts/` and opens in an editor tab.
- Given cancellation at any prompt, an unsafe name or an existing filename, then no existing data changes. Explain invalid names and offer another name on collision.
- Given two themes, when I pick one in **Open Theme**, then its own name, mode and values load from disk. A malformed file cannot prevent opening the other.

### TA-02 Persist one color

As an author I want to change the editor background and close the tab without thinking about saving.

**First failing test** — Enter `#172334` for `editor.background`, finish the edit, immediately close the panel after host receipt and reopen in a fresh session. Assert the exact value and no settings changes.

- Given a valid change, when input completes, then the preview responds immediately, the host queues the write automatically and only verification of the latest revision shows **Saved**.
- Given 100 rapid changes with delayed responses, when writes settle, then the last value survives restart and older acknowledgements never clear a newer pending state.
- Given an incomplete or invalid field, then show an inline reason, leave disk unchanged and allow Escape to restore the previous value. Follow [autosave](docs/autosave.md).

### TA-03 Recover interrupted edits

As an author I want a clear way to recover when storage fails so a failed write cannot look successful.

**First failing test** — Deny replacement after staging, restart the host, and recover the new value while the prior JSON still parses.

- Given a full disk or denied permission, when persistence fails, then show **Not saved** with the cause, Retry and Export Copy. Keep the edit and block publishing.
- Given an interruption before or after replacement, when I reopen, then I see the verified current revision or a recoverable draft with a comparison. Never silently replace a divergent file.
- Given even the recovery location fails, then explicitly warn that the only pending copy is in memory. Retry after space is restored verifies the latest edit.

### TA-04 Protect concurrent edits

As an author I want edits from another window or text editor preserved.

**First failing test** — Open the same file in two hosts, change it in one, then submit a stale revision from the other. Assert the new disk content survives.

- Given an active writer, then a second Theme Arts window opens read-only with a reload action. Different themes remain independent.
- Given changed, missing or invalid disk content, when an edit arrives, then stop replacement and offer Compare, Reload or Keep Both. Reload requires confirmation before discarding pending changes.
- Given a stale lock after a crash, then offer verified recovery without stealing a live writer’s lock.

### TA-05 Import a theme

As a theme author I want to continue editing my exported JSON without losing its other rules.

**First failing test** — Import a synthetic [round-trip fixture](docs/theme-format.md), change one key, reopen and deep-compare every untouched value and array position.

- Given a valid standalone file, when I import it, then create an independent managed copy and leave the source byte-for-byte unchanged. Ask for missing name or base mode.
- Given an unknown ID or unsupported style, then preserve it and explain limitations. Given malformed JSON, duplicate keys or a file reference, then report the problem without a partial import.

### TA-06 Inspect the mini workbench

As a visual designer I want to select a visible element so I can find its setting without knowing an ID.

**First failing test** — Select the active tab background with a pointer and then by keyboard. Both paths must focus `tab.activeBackground`.

- Given a theme, when opened, then the [mini workbench](docs/editor.md) shows a file tree, tabs, code, gutter, terminal and status area together on a wide screen.
- Given overlapping targets, when I select one, then show candidate roles and highlight the chosen region. Moving focus from a property back to the preview identifies the same region.
- Given a narrow split or high contrast mode, then the inspector and persistence status remain readable and keyboard reachable.

### TA-07 Mix colors

As a designer I want precise HEX and RGB fields, circular controls and sliders so I can explore colors without losing opacity.

**First failing test** — Switch `#ffffff66` to RGB and back 100 times. Assert alpha 102 and no write.

- Given a color, then HEX is initially selected. RGB channels, hue wheel, saturation/value pad, circular swatches, sliders and opacity share one value.
- Given a drag, when released, then persist its final color once. Escape cancels the gesture. Keyboard alternatives must reach the same values.
- Given opacity at zero, then preserve the RGB bytes. Given a setting that requires transparency, then explain the restriction and reject an opaque value. See [color rules](docs/colors.md).

### TA-08 Search all workbench colors

As a power user I want to reach every supported color, including details absent from the sample window.

**First failing test** — Search for a terminal ANSI ID absent from the current file, set it, reset it and verify the key is absent again.

- Given the pinned VS Code color catalog, then every documented ID is discoverable by exact ID and grouped by area. Show overridden and inherited states separately.
- Given an imported or extension-specific ID, then allow valid custom keys and retain unknowns. A missing preview target must say so.
- Given a reset, then remove only the override and immediately persist. Do not copy computed defaults into the theme.

### TA-09 Undo and redo

As an author I want to undo experiments without reverting unrelated work.

**First failing test** — Drag through 50 shades, undo once, reopen and compare the prior value including whether it was inherited.

- Given an active editor, then one completed gesture creates one history entry. Text editing retains native field undo while focused.
- Given undo or redo, then persist it as a new revision. A new edit clears redo. A disk reload clears incompatible history.

### TA-10 Check contrast

As a reader I want to see when my text becomes difficult to read.

**First failing test** — Choose white text on a fully transparent black layer over white. Expect 1:1.

- Given known backgrounds, then report the composited ratio and a textual advisory. Black on white gives 21:1.
- Given unknown layers, then show “Background unknown”. Low contrast never blocks saving or changes the chosen color.

### TA-11 Edit syntax

As a developer I want to adjust syntax highlighting independently of interface colors.

**First failing test** — Edit the second of two identically named TextMate rules with different scopes and assert only its chosen property changes.

- Given string or array scopes, when I edit foreground or font style, then preserve rule order, untouched properties and scope form.
- Given a style-only rule, then I can preview the style and remove my foreground override without dropping the rule. Allow adding a scoped rule and removing a selected rule with undo.

### TA-12 Edit semantic rules

As a developer I want to distinguish language-aware tokens from TextMate matches.

**First failing test** — Disable and re-enable semantic highlighting around an edit to `variable.constant`. Assert all other selectors survive.

- Given a sample token, then show the matching sample selector and fallback rule separately. Explain that actual language providers may differ.
- Given a selector with modifiers or language suffix, then add, change and remove it independently. Preserve string and object styles, including explicit false flags.

### TA-13 Package a theme

As an author I want an installable VSIX that contains only the reviewed theme and its metadata.

**First failing test** — Place a decoy secret and an unrelated theme beside the source. Inspect the built archive and assert both are absent.

- Given a verified revision and valid [listing metadata](docs/publishing.md), then package a standalone declarative theme with the correct base, label and path. Validate the archive against the selected revision.
- Given invalid metadata, unsupported dependencies, failed packaging or a pending edit, then explain the issue and keep the last good package intact. No upload occurs.

### TA-14 Use it in VS Code

As a user I want my design in the real window before I share it.

**First failing test** — Install a generated Dark package in an isolated profile, select it, verify the label and background, then restore the prior selection.

- Given a reviewed VSIX, then guide installation through **Extensions: Install from VSIX…** and selection through **Preferences: Color Theme**. Cover both bases.
- Given cancellation, then leave the user’s selection alone. Explain overrides and versioned updates. No silent settings writes during preview.

### TA-15 Verify publisher access

As a publisher I want to check prerequisites before I send a package.

**First failing test** — Simulate missing publisher access and assert there is no upload, no credential in logs and a specific recovery action.

- Given a trusted window and opt-in, request a fresh masked Azure DevOps token and verify the authenticated identity against the publisher’s Owner, Creator or Contributor assignments. Block missing, unreadable or unauthorized identities. See [release contract](docs/publishing.md).
- Given cancellation or expired access, then keep the VSIX available locally. No secret goes through the webview or theme JSON.

### TA-16 Publish from VS Code

As a publisher I want to release the exact package I reviewed and know whether Marketplace accepted it.

**First failing test** — Simulate a timeout after upload and confirm that retry checks the remote version before considering another submission.

- Given verified access and package, then show publisher, extension ID, version, files and public destination in VS Code. Only explicit confirmation may submit. If the file or revision changes, require review again.
- Given success, then show the listing link and distinguish submission from availability. Given a version conflict, then require a new version and package.
- Given a rejection or unknown outcome, then report it accurately, retain the package and offer safe recovery. No automatic public retries.

### TA-17 Apply for this session

As a designer I want to try the saved design in my current editor with one click and keep subsequent experiments private to the tab.

**First failing test** — Start with a known profile, change `editor.background` to `#123456`, assert the host still has its original background, click **Apply to Session** and measure the rendered host color. Change the draft to `#abcdef`. The host must still show `#123456`.

- Keep both Apply actions in the bottom toolbar while scrolling, including a 320 px split. One click completes a valid field and waits for verification. No package or account is required.
- Block invalid fields, unfinished rules, read-only tabs, failed saves, stale disk data and conflicting workspace theme selection. Explain how to proceed without replacing settings.
- Apply the correct Light or Dark base, workbench overrides, TextMate rules and semantic settings. A second Apply replaces the temporary design. Closing the tab leaves it active.
- Preserve the original profile state before the first change. Limit ownership to one window per profile. Explain shared windows and Settings Sync. Reverse owned changes on session end and recover interrupted cleanup on startup (TA-18).

### TA-18 Restore previous theme

As a designer I want to return to my prior VS Code appearance without losing edits or closing the window.

**First failing test** — Start with custom settings, apply Dark then Light, close the tab and invoke **Theme Arts: Restore Previous Theme**. Compare all four original setting values, including absent keys.

- Offer **Restore** beside Apply and the command independently of the active tab. Both wait behind in-flight application and use the first baseline.
- An invalid, unfinished field must survive Restore. Keep the saved JSON, history and unrelated settings. Preserve a manual theme switch or overrides the user changed afterward.
- A repeat with no active session or saved undo point reports that nothing needs restoring. A different window cannot take over a live session. Simulate interrupted cleanup and verify the next host restores only still-owned values.

### TA-19 Reproducible regression tests

As a contributor I want to run the same regression suite from a fresh clone on macOS, Windows and Linux.

**First failing test** — Export only tracked files into a clean directory, install locked dependencies and Chromium, and run `npm test`. Remove any dependency on private fixtures, absolute browser paths and system ZIP utilities.

- Track the story tests, helpers and synthetic data. Use a disposable home and real child processes for restart, lock and recovery cases. Clean up after failures.
- Run the regression, offline release, browser and native suites sequentially on each OS. Run the separate Docker editor suite on Linux with networking disabled at runtime. Fail CI on a failed check.
- Report skipped or cancelled cases separately. The [test guide](docs/testing.md) records the current baseline. Test counts may grow.

### TA-20 Installed editor journey

As a new user I want proof that the shipped design tool supports the entire create, preview, apply and restore journey.

**First failing test** — Build the editor VSIX, install it alone into a clean VS Code profile with a disposable home and launch without a development extension path. Assert the activated extension resolves inside that profile’s extensions directory.

- Drive the real Command Palette, prompts and webview. Create Dark → VS Code Standard → Night Shift, type `#172334` for `editor.background`, check the miniature background before completion and the unchanged host. Complete, wait for **Saved**, close and reopen the same value.
- Click Apply to Session and measure the host background. Edit again and verify isolation. Restore from the tab, then reapply and restore from the Command Palette after closing it. Verify the original profile and saved draft independently.
- Repeat with a light preset. Cancel creation once and check that no file appears. Record OS, VS Code version, installer identity and failing step. Always remove the temporary profile, home and extensions. Never publish.
- **Open gap** — the current native suite installs generated themes and loads the editor from source. Browser tests substitute the panel boundary. Neither proves this installed journey.

### TA-21 Install the design tool

As a desktop user I want to install Theme Arts from a local VSIX and start in an empty window.

**First failing test** — Inspect the built editor installer for its manifest, compiled entry point, runtime dependencies and both session theme assets. Install it with an empty profile and check that the prior theme remains selected.

- Support **Extensions: Install from VSIX…** and the `code` CLI. Document build, reinstall, reload and uninstall. User themes and exports remain independent.
- Register New, Open, Import, Restore, Package, Use and Publish commands. Explain when a theme tab must be active. A generated theme must work without the designer.

### TA-22 Accessible and responsive editing

As a keyboard user I want to navigate a narrow split, inspect tokens and see feedback while editing a large theme.

**First failing test** — At 320 × 450 CSS pixels with forced colors and reduced motion, reach the preview toggle, property search and footer without horizontal scrolling.

- Verify visible focus and keyboard alternatives for visual targets. Use arrows within the code sample, Enter to inspect and Tab to leave it. Check all three modes in both bases with axe. Record manual screen reader results separately.
- Use the [large synthetic fixture](docs/theme-format.md). After ten warm-up edits, require p95 below 50 ms across 100 preview frames showing the expected color. Report disk verification and 30 save round trips separately.

### TA-23 Choose a starter palette

As a new author I want a useful editable starting point in either Light or Dark.

**First failing test** — Exercise all six combinations of mode and palette. Check the saved editor background and rendered keyword against the [palette table](docs/editor.md). Standard starts with empty overrides.

- Offer **VS Code Standard**, **Gruvbox** and **Darcula** after mode selection and before naming. Describe Darcula Light as a custom adaptation. Cancellation at any step creates nothing.
- Save workbench and syntax values for both colored presets. Changing one value preserves every other rule. New themes remain independent. Imports bypass the palette picker.

### TA-24 Gate and rehearse a release

As an author I want a way to practice a public release without credentials or network access.

**First failing test** — Set only a workspace opt-in and verify no direct upload is offered. Choose **Review local rehearsal** and **Simulate Publish** with networking blocked.

- Default live publishing to off. Only a trusted window with explicit machine-level opt-in may offer real submission. Restricted Mode permits local rehearsal.
- Review a verified archive, show simulated identity and destination, and distinguish simulated acceptance from public availability. Store rehearsal outcomes separately. Cancellation leaves the package intact.

### TA-25 Guide a first release

As a first-time publisher I want the next action explained when a package, publishing permission or token is missing.

**First failing test** — Click **Publish theme to marketplace** on a saved, unpackaged design. Choose **Package Theme**. Verify that only packaging starts, without a token prompt, opt-in or upload.

- Offer the same shortcut for an outdated, missing or altered export. Explain publisher ID setup, listing, license and export. Ask the author to return to Publish after packaging.
- With a verified package in a trusted window, **Enable and continue** enables the machine setting and opens the masked prompt. Show token creation help, required scope and publisher. Escape cancels. Enabling alone sends no archive.
- Subsequent releases require a new token. Never expose it to the tab, storage, logs or subprocesses. No release without final confirmation.

### TA-26 Submit directly or open the manager

As a publisher I want the button to submit my reviewed VSIX or let me choose a manual browser upload.

**First failing test** — Use a fake Microsoft client, return no listing then an older version, and capture the create and update streams. Each must equal the reviewed archive byte for byte.

- Follow TA-15–16. Check the exact version, show account, ID, version, path, files, digest and public URL. After **Publish publicly**, recheck authority and bytes. A revoked permission or changed file stops submission.
- Distinguish acceptance, conflict, rejection and an unknown outcome. Reconcile before another attempt. Do not retry automatically.
- **Open Marketplace Manager** opens the Microsoft portal after verification without transferring the package. All automated checks stay offline. Human release review is separate.

### TA-27 Rebuild from the specification

As a Codex user I want to recreate Theme Arts in an empty project using the same stories and public guides.

**First failing test** — Copy only the [practice kit](docs/rebuild.md) to an empty folder. Resolve its local links and write the TA-01 test without consulting the implementation.

- Include the story order, technical constraints, sample data, commands, failure examples and completion checklist. Require no private files, credentials or access to the original repository.
- Keep a separate progress log with failing evidence, passing checks and remaining gaps. Finish with TA-20 and a human offline release walkthrough. Keep live publishing outside practice.

### TA-28 Apply to Settings

As a designer I want to make my verified theme the default in my VS Code profile and undo that choice after a restart.

**First failing test** — Apply a saved design to Settings, close VS Code, launch the same isolated profile and verify the rendered editor background, syntax and semantic overrides. Restore the original selection and customizations.

- Show **Apply to Settings** as the primary action beside **Apply to Session**. Both require the same verified snapshot. Keep later edits private until explicitly applied.
- Saving during a trial replaces the trial and uses the pre-trial settings for undo. Reapplying identical settings preserves the undo point.
- Trying a session over a saved choice restores the saved choice first. A second Restore undoes the last distinct settings application. Preserve unrelated overrides and later manual theme switches.

### TA-29 Browse workbench details

As a theme designer I want to select tiny borders, separators and shadows and edit any workbench color without precision clicking.

**First failing test** — Import a theme with a translucent `tab.border` and a custom ID. Click just inside the right edge of the active tab. Verify the selected key and alpha, then reach the same property by keyboard under **Editor Groups & Tabs**.

- Provide expandable sections with counts, labels, swatches, exact IDs and override or inherited status. Include all 971 catalog colors and imported custom keys once each.
- Offer a dropdown for related properties and retain search, area and changed-only filtering. Browsing alone makes no writes.
- Give miniature edges wider pointer targets. Show live detail samples for borders, separators and shadows even when the miniature lacks the surface.
- Verify Escape cancels a preview, a committed edit changes only the chosen property, and undo restores its exact value. Keep the picker reachable and run accessibility checks in both modes.

### TA-30 Inspect individual workbench elements

As a theme designer I want to point at a specific part of a miniature VS Code window, try its interaction states and edit its colors without searching a long list.

**First failing test** — Open Normal with distinct button background and hover colors. Hover a visible primary button, press it, release it and move away. Verify the colors and pressed feedback, selection of the button and zero writes. Choose its hover color, preview a change with the pointer in the inspector, cancel, then commit and undo just that key.

- Match a platform-neutral desktop VS Code layout with individually selectable title controls, activity icons and badges, Explorer rows, tabs and actions, breadcrumbs, gutter, code, diagnostics, scrollbar, panel tabs, terminal, status items and widgets. Keep the main window visible. Include a button in Normal, offer a clear Editor scene and switch between Search, Diff, Notification, Debugging, Empty window, Controls, Command Palette and Context Menu.
- Point or focus to identify a part. Click or use the keyboard to inspect it. Make thin borders, separators and shadows reachable without precise aiming. Samples run no commands.
- Clicking a hovered part selects its normal color. Offer the selected part’s colors first, then its state and surrounding colors. For a button include text, fill, border, hover, focus and the containing widget’s shadow. Use real VS Code IDs only. Include a shortcut to filter the catalog to the component’s other colors. Keep full search, section browsing and custom IDs available separately.
- Show transient hover, press and focus feedback. Offer one-click shortcuts for supported states and keep a chosen state visible while editing it. Browsing and changing state never save. Preserve autosave, Escape, undo, syntax and semantic inspection.
- Verify mappings, both bases, narrow layouts and keyboard access. Distinguish shared colors and settings without a miniature sample.

### TA-31 Match the local and connected status indicators

As a designer I want clicking the bottom-left indicator to edit the colors VS Code uses in that window, with the same result from either Apply action.

**First failing test** — Load separate standard and remote colors. In Normal, click the disconnected icon and verify the standard status bar roles. In Remote, verify the connected label uses the remote roles, including hover.

- Explain that local indicator colors are shared with the bar. Keep connected colors independent and reveal the Remote scene when locating a remote color.
- Apply the saved colors to Session and Settings, check both sets in the scoped profile, and restore the original settings. Changing scenes alone makes no edits.

### TA-32 Edit connected colors from the local indicator

As a designer I want to click the local indicator and choose any connected color directly from its property dropdown.

**First failing test** — In Normal, click the bottom-left icon. Check the dropdown for the four remote foreground, background and hover keys. Choose each and verify the connected sample and exact edit target.

- Group local and remote properties separately. Switch the preview to the selected indicator, including its hover state, without requiring a scene change or search.
- Keep shared keys unique. Browsing makes no writes. Editing a remote color must preserve the local colors and support undo.
