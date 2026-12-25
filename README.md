# Theme Arts

Design a color theme inside VS Code. Pick a part of a miniature workbench, change its color, and see how it looks alongside the rest of the window.

**Status — planning.** There is no installable extension yet.

## Planned workflow

1. Run **Theme Arts: New Theme**, choose Light or Dark, and give the theme a name. You can also import a standalone VS Code color theme.
2. Select a tab, line of code, terminal color, or other detail in the preview. Search by VS Code color ID when you know exactly what you want.
3. Enter HEX or switch to RGB. Adjust hue, saturation, brightness, and opacity. Valid changes save automatically in `$HOME/theme-arts/<theme-name>.json`.
4. Reopen the theme, install a local theme package, or explicitly publish a reviewed version to the Visual Studio Marketplace.

**Saved** means Theme Arts has checked the file on disk. A failed write must leave a visible warning and a way to recover the edit. Editing works offline and leaves your active VS Code settings alone.

## License

[Apache License 2.0](LICENSE)
