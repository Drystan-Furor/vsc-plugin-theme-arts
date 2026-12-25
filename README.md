# Theme Arts

Design a color theme inside VS Code. Pick a part of a miniature workbench, change its color, and see how it looks alongside the rest of the window.

**Local preview.** Theme Arts creates installable theme packages. Marketplace publishing is disabled.

## Workflow

1. Run **Theme Arts: New Theme**, choose Light or Dark, and give the theme a name. You can also import a standalone VS Code color theme.
2. Select a tab, line of code, terminal color, or other detail in the preview. Search by VS Code color ID when you know exactly what you want.
3. Enter HEX or switch to RGB. Adjust hue, saturation, brightness, and opacity. Valid changes save automatically in `$HOME/theme-arts/<theme-name>.json`.
4. Run **Theme Arts: Package Theme** to review listing details and export a standalone VSIX. Packaging requires a VS Code desktop release with Node 22 or newer.
5. Run **Theme Arts: Use Theme in VS Code**. Choose the verified VSIX in **Extensions: Install from VSIX…**, then select its label in **Preferences: Color Theme**. To switch back, choose the previous theme. Color overrides can affect the result. Use a higher version for updates.

**Saved** means Theme Arts has checked the file on disk. A failed write must leave a visible warning and a way to recover the edit. Editing works offline and leaves your active VS Code settings alone.

## End-to-end verification

Run `npm run test:container` with Docker. The Linux image uses a restricted build context and runs Chromium without network access. Each scenario creates a temporary theme library.

For native checks, use Node 24, run `npm ci --ignore-scripts` and install the browser with `npx playwright install --with-deps chromium --only-shell`.

- `npm run test:e2e` exercises the compiled editor and file writer through a browser bridge. It checks keyboard editing, recovery, WCAG A/AA rules with axe, forced colors and narrow layouts. On the code sample, use the left and right arrows to explore tokens and Enter to inspect.
- `npm run test:vscode` installs Light and Dark packages in an isolated profile, checks rendered backgrounds and restores the previous selection. It downloads VS Code Stable unless `VSCODE_EXECUTABLE_PATH` points to the desktop executable. On headless Linux use `xvfb-run -a npm run test:vscode`.

CI runs both checks on Windows, macOS and Linux. The performance scenario measures the 95th percentile across 100 preview updates after warmup and 30 saves using 246 colors, 241 syntax rules and three semantic styles. The preview target is below 50 ms from input to the next animation frame with the expected color. Disk verification and the full save round trip are reported separately. Frame timing approximates paint latency. Automated accessibility scans still require manual screen reader and usability follow-up.

## Offline publishing rehearsal

**Theme Arts: Publish Theme** checks the saved revision and package, then offers a local rehearsal with a simulated account. Review the files, digest and intended listing before choosing **Simulate Publish**. The result is stored locally. The command never signs in or sends the package to Marketplace.

Run `npm run smoke:marketplace` explicitly for the separate integration checks. They build temporary VSIX files and simulate access, review, rejection and timeout recovery. No credentials are required. Live identity verification and a human release trial remain pending.

## License

[Apache License 2.0](LICENSE)
