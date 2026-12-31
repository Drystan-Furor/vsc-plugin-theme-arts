# Theme Arts

Design a light or dark color theme inside desktop VS Code. Click the part of the preview you want to change, pick a color and see the result as you edit. Your current theme stays in place until you apply the design.

Want to change a button's hover color? Click **Open** in the sample notification, choose **Hover** and change the fill. You can find the right color without looking up setting names or editing JSON. You can also style code, check contrast for supported color pairs and export a theme that works without Theme Arts.

## Make your first theme

Install **Theme Arts** in desktop VS Code. Search Extensions for `@id:arts-ict.theme-arts`, or run **Extensions: Install from VSIX…** and select `theme-arts.vsix` or `theme-arts-local.vsix`.

1. Press **F1** and run **Theme Arts: New Theme**. Choose **Dark**, then **VS Code Standard**. Name it **Night Shift**.
2. In **Workbench**, search for `editor.background` and press **Enter**. Enter `#172334` in **HEX** and press **Enter**. The preview turns dark blue.
3. Click a tab in the preview and change its background. Try **Undo** and **Redo**, then wait for **Saved**.
4. Choose **Apply to Session** and open a source file to see your colors in use. Choose **Restore** to switch back. Your design stays saved.

Theme Arts saves drafts as JSON files in `~/theme-arts`. Run **Theme Arts: Open Theme** to keep editing. For a head start, choose **Gruvbox** or **Darcula** when creating a theme. **Theme Arts: Import Theme** makes a local copy of an existing [standalone theme JSON file](https://github.com/Drystan-Furor/vsc-plugin-theme-arts/blob/master/docs/theme-format.md).

## Fine-tune the details

| In the editor | What you can change |
| --- | --- |
| **Workbench** | Explore menus, search and debugging controls. Click a tab and choose **All tab colors** to see states outside the preview. Search by color ID or use **Changed only** to review your edits. |
| **Syntax** | Change the color and font style of comments, strings and other code using TextMate rules. |
| **Semantic** | Give specific symbols their own style. For example, use `variable.readonly:typescript` to distinguish read-only TypeScript variables. |

The preview uses sample code. Language extensions and workspace settings can change how your files look, so check the result in a real editor before you share it.

## Try it, keep it or share it

- **Apply to Session** lasts until you restore, close or reload the window. Closing the Theme Arts tab keeps the trial active.
- **Apply to Settings** keeps the design in your current profile across restarts. Apply again to pick up later edits.
- **Theme Arts: Restore Previous Theme** ends a trial first. Run it again to undo the last saved application. Restore before uninstalling Theme Arts.

Both apply options use profile settings. Other windows using the same profile and Settings Sync may pick up changes.

**Theme Arts: Package Theme** exports a standalone VSIX you can share privately. With the saved theme open, run **Theme Arts: Use Theme in VS Code**, install the exported VSIX and select it under **Preferences: Color Theme**. Packaging requires VS Code's built-in Node.js 22 or newer.

No publisher account is needed to design, apply or package a theme. **Publish theme to marketplace** is optional and disabled by default. See the [packaging and publishing guide](https://github.com/Drystan-Furor/vsc-plugin-theme-arts/blob/master/docs/publishing.md) for release steps.

## Troubleshooting

If commands are missing, check that Theme Arts is enabled in your active profile and run **Developer: Reload Window**. If you see **Not saved**, keep the tab open and choose **Retry** or **Export Copy** before quitting. See [draft recovery](https://github.com/Drystan-Furor/vsc-plugin-theme-arts/blob/master/docs/autosave.md) for conflicts and recovered edits.

For AI assistants, [llms.txt](llms.txt) lists commands, an importable theme and links to the guides. Both editor VSIX builds include it.

[Editor guide](https://github.com/Drystan-Furor/vsc-plugin-theme-arts/blob/master/docs/editor.md) · [Development and testing](https://github.com/Drystan-Furor/vsc-plugin-theme-arts/blob/master/docs/development.md) · [Apache License 2.0](LICENSE)
