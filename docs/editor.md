# Editor experience

## First minute

1. Run **Theme Arts: New Theme** in the Command Palette, select Light or Dark, pick a starter and name it. The input previews the filename. Open Theme lists saved designs. Import Theme creates an independent copy without applying a starter.
2. In Workbench, click a tab in the miniature window, choose its background role and enter `#172334`. Observe the sample before pressing Enter. Finish the edit and wait for **Saved**. Close and reopen the same theme to check it.
3. Switch to Syntax for ordered TextMate rules or Semantic for selector styles. Use [the color controls](colors.md) to edit the selected target. A failed write shows **Not saved** with [recovery actions](autosave.md).
4. **Apply to Settings** saves the verified design across restarts. **Apply to Session** tries it temporarily. **Package Theme** exports a separate theme extension. **Publish theme to marketplace** checks that export and opens [release guidance](publishing.md).

## Starter palettes

VS Code Standard leaves workbench, syntax and semantic overrides empty for both bases. The other starters store colors and six ordered TextMate rules. Darcula Light is a custom adaptation. No preset requires an installed theme or network download.

| Role | Gruvbox Dark | Gruvbox Light | Darcula Dark | Darcula Light |
| --- | --- | --- | --- | --- |
| background | #282828 | #fbf1c7 | #2b2b2b | #f7f8fa |
| foreground | #ebdbb2 | #3c3836 | #a9b7c6 | #252a31 |
| panel | #1d2021 | #f2e5bc | #313335 | #edf0f3 |
| surface | #3c3836 | #ebdbb2 | #3c3f41 | #e2e5e9 |
| selection | #504945 | #d5c4a1 | #214283 | #c4dcff |
| muted | #a89984 | #766957 | #939393 | #596676 |
| keyword | #fb4934 | #9d0006 | #cc7832 | #a34a08 |
| string | #b8bb26 | #666600 | #82a66b | #407329 |
| fn | #fabd2f | #935400 | #ffc66d | #814f00 |
| type | #8ec07c | #076678 | #a9b7c6 | #245a92 |
| variable | #83a598 | #8f3f71 | #9876aa | #773f91 |

Store these workbench overrides. Leave all other IDs inherited.

- **background** — `editor.background`, `tab.activeBackground`, `breadcrumb.background`, `input.background`, `button.foreground`
- **foreground** — `editor.foreground`, `titleBar.activeForeground`, `sideBar.foreground`, `list.activeSelectionForeground`, `tab.activeForeground`, `panelTitle.activeForeground`, `terminal.foreground`, `statusBar.foreground`, `input.foreground`, `notifications.foreground`
- **panel** — `sideBar.background`, `panel.background`, `terminal.background`, `notifications.background`
- **surface** — `titleBar.activeBackground`, `activityBar.background`, `editorGroupHeader.tabsBackground`, `tab.inactiveBackground`, `statusBar.background`, `statusBar.noFolderBackground`
- **selection** — `editor.selectionBackground`, `list.activeSelectionBackground`
- **muted** — `editorLineNumber.foreground`, `activityBar.inactiveForeground`, `tab.inactiveForeground`, `breadcrumb.foreground`
- **variable** — `activityBar.foreground`, `button.background`

For syntax, map Comments to `comment` using muted, Keywords to `keyword` and `storage` using keyword, Strings to `string`, Functions to `entity.name.function` and `support.function` using fn, Types to `entity.name.type` and `support.type`, and Variables to `variable` and `constant`. Use a string for a single scope and an array for a pair. Leave semantic overrides empty.

## Apply and Restore

Editing affects only the miniature workbench. Each Apply button uses the clean saved design and sets the profile theme to **Theme Arts Light** or **Theme Arts Dark**. Another window using this profile may see it and Settings Sync may copy it. A workspace theme override or another live session owner blocks application.

Keep the first baseline across repeated session applications. Applying to Settings ends the trial and saves one undo point from the pre-trial profile. Restore ends a trial first, then a second Restore can undo the persistent choice even after restart. Closing the tab leaves the session active. Click **Restore** or run **Theme Arts: Restore Previous Theme** in that window. Preserve manual changes and leave the draft alone. Window shutdown or reload cleans up only temporary changes. Startup retries interrupted cleanup. Restore before uninstalling.

## Layout and selection

Above 880 CSS pixels, start with a 300-pixel inspector on the left and a flexible preview on the right. Allow resizing. In narrower splits stack the preview over the inspector with a way to collapse the preview. Keep search, selection and status accessible at 200% zoom. Use the host’s typography, spacing, focus, high contrast and reduced motion preferences.

The inspector has Workbench, Syntax and Semantic modes. Workbench search accepts color IDs and names. Filter by area or **Changed only**. Use **Add custom ID** for valid extension colors. **Reset** removes an override. The platform-neutral preview keeps the main window in place as you switch scenes. **Normal** includes a sample notification with buttons. **Editor** clears the overlays. **Controls** shows an input, dropdown, radio buttons, a checkbox and actions. Use **Command Palette**, **Context Menu**, **Debugging**, **Empty window**, **Search**, **Diff** and **Notification** to inspect other surfaces.

In **Normal**, click the bottom-left **›‹** icon to edit the shared `statusBar.background` and `statusBar.foreground`. These affect the entire local bar. In the same dropdown, choose **Remote indicator** → `statusBarItem.remoteBackground`, `statusBarItem.remoteForeground`, `statusBarItem.remoteHoverBackground` or `statusBarItem.remoteHoverForeground`. The preview switches to **Remote** automatically. Choose a **Local indicator** color to return. Both Apply actions carry both sets of colors. The preview scene does not connect to a remote host.

Open **Browse by section** to see counts and expand a section. Tab to a property, then use Up, Down, Home or End and press Enter. Rows show a swatch, name, exact ID and saved value or **Inherited**. A checkerboard shows transparency or an unavailable inherited sample. Imported extension IDs appear under **Custom colors**. Clear filters with Escape to return to browsing.

Click the sample **Open** button to inspect its normal color. Move the pointer on and off the button or hold it down to try its feedback. Use **Hover** to keep the hover fill visible while editing. **Rest** returns to the normal fill. **Focus** shows the shared focus border. Controls with a dedicated pressed color, such as the scrollbar, also offer **Pressed**. On a narrow split these shortcuts move into the inspector.

The property dropdown groups colors for the selected part and its surroundings. On the primary button you can pick `button.border`, `button.separator` or the containing notification’s `widget.shadow`. Shared colors affect every sample using that key. Borders, separators and shadows have a larger detail preview. Press Escape in the color field to cancel an edit, or on a selected role to return to the sample.

When a component has additional colors, the shortcut under the search filters opens its full list. For example, **All tab colors** finds the `tab.` keys, including unfocused states. The miniature maps 168 workbench IDs. The full catalog and imported keys remain available even when a setting has no visual sample.

| Preview action | Target examples | Disambiguation |
| --- | --- | --- |
| Choose an inactive activity icon | `activityBar.inactiveForeground` | Select the surrounding strip for its background |
| Choose an Explorer row | `list.activeSelectionBackground`, `list.activeSelectionForeground` | Offer row and label roles |
| Choose a tab | `tab.activeBackground`, `tab.inactiveForeground` | Switch active or inactive state without editing |
| Click between tabs | `tab.border` | Select **Tab separator** under **Editor Groups & Tabs** for the same result |
| Click below a notification | `widget.shadow` | Choose the Notification scene or search for the ID |
| Choose a gutter or selection | `editorLineNumber.foreground`, `editor.selectionBackground` | Toggle normal, selected and diagnostic samples |
| Choose a code symbol | Scoped TextMate rule or semantic selector | Identify the sample match, allow inspecting the underlying syntax |
| Choose a terminal swatch | `terminal.ansiBrightCyan` | Offer normal and bright ANSI samples |
| Choose the bottom strip | `statusBar.background`, `statusBar.debuggingBackground` | Switch normal, debugging and empty-window states |

Include a title area, activity strip, Explorer, tabs, breadcrumbs, editor, scrollbar, panel and status bar. Add sample states for search, diff, notifications, inputs and buttons. Use a short original TypeScript example with identifiers, a type, strings, numbers, comments and diagnostics. Do not read the open project. No sample commands actually execute.

Hover or keyboard focus outlines a candidate and shows its label. Click or Enter selects it. If several roles overlap, offer a short choice. Focusing a property highlights its sample without changing its value. Escape dismisses the picker and returns focus to the initiating row. Provide searchable equivalents for every visual target, visible focus, accessible names and restrained live announcements. Avoid placing every code token in the tab order.

## Fidelity and usability gates

The sample is an approximation. Base defaults, operating system title bars, fonts, language providers and user overrides can differ from installed results. Label unrepresented settings “No sample for this setting”. Validate the actual theme through [local installation](publishing.md).

In a fresh profile ask five first-time users to create a theme, change the inactive activity icon, close, reopen and identify the saved value. Target at least four unaided completions in two minutes, zero false success indications and full keyboard completion. These are proposed release targets, not measurements.

References — [Native Quick Picks](https://code.visualstudio.com/api/ux-guidelines/quick-picks) · [Message options](https://code.visualstudio.com/api/references/vscode-api#MessageOptions) · [Webview guidance](https://code.visualstudio.com/api/ux-guidelines/webviews)
