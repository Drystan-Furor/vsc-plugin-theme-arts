# Theme Arts design decisions

The [backlog](../backlog.md) defines observable behavior. The [practice guide](rebuild.md) sequences the same behavior for a fresh implementation.

| Subject | Decision and reason |
| --- | --- |
| [Editor](editor.md) | Native commands and prompts surround one custom editor tab. A miniature workbench needs two-way selection and multiple simultaneous color controls. |
| [Storage](autosave.md) | The desktop host owns revisions and verifies each applied change. A browser tab, settings sync or closing event cannot provide this guarantee. |
| [Theme format](theme-format.md) | Keep a standalone VS Code theme file that survives round trips. Store private recovery and publishing state separately. |
| [Color controls](colors.md) | One byte-based color value powers every control. The inspector remains readable even when the preview becomes unreadable. |
| [Publishing](publishing.md) | Build a separate, declarative extension per theme. Only an explicit release action can publish. |
| [Tests](testing.md) | Exercise real files and VS Code at boundaries. Simulate storage failures and Marketplace responses. |
| [Repository](repository.md) | Track the sanitized specifications and tests. Exclude private themes and packages. |

## Desktop boundary

Use strict TypeScript, ordinary DOM controls and the VS Code desktop API. The manifest declares `^1.74.0`. The built-in Node runtime must be at least 22 for packaging. Verify both the oldest claimed runtime and current Stable separately.

Use a Node UI extension host with `extensionKind: ["ui"]`. The library belongs to the machine running the desktop UI, including in an SSH or container window. Resolve the local OS home via `os.homedir()`. If the local host is unavailable, explain the limitation and stop. Never fall back to the remote home or workspace. Browser-only VS Code is outside this release.

Expose **Theme Arts** commands in the Command Palette, activate on command or after startup for session recovery and dispose listeners with their panel or extension context. Do not scan projects on startup. Support an empty window. In Restricted Mode permit local design with no workspace execution. Disable external publishing tools until trust and user intent are established.

## Responsibilities

| Owner | Owns | Must never do |
| --- | --- | --- |
| VS Code host | Prompts, library enumeration, session identity, revision queue, file operations and native notifications | Trust a path, command or executable supplied by the preview |
| Theme model | Pure edits, validation, color conversion, rule order and undo | Read settings, send requests or write files |
| Webview panel | Selection, draft fields, sample rendering and status for the current session | Treat rendered state as durable or request arbitrary file access |
| Package and release adapter | Snapshot validation, staging, tool execution, identity checks and release receipts | Read unrelated files or publish on save |

Open a standard `WebviewPanel` for the designer. A document editor whose persistence depends on VS Code’s file save settings would make the product contract depend on the user’s Auto Save preference. Keep raw JSON available in the normal text editor. Treat external writes as conflicts. Use a single panel per canonical theme per window. Retain the webview context while hidden. Reuse an existing panel for the same file. Restore actual theme content from verified host storage on every handshake.

## Message contract

- The host renders the validated name and base in the tab. On ready it returns an opaque session ID, current revision, model and persistence state. The panel never chooses the file path.
- A completed edit carries session ID, operation ID, expected base revision, target, action and typed value. Send it immediately in panel order, using the previous submitted revision as the next expected base. The host acknowledges intake separately from disk verification. If the host rejects an operation, pause dependent edits and reconcile against a fresh snapshot. Retain the pending draft for comparison.
- The host validates type, size, selector, legal operation and base. Reject stale or cross-session messages. Ignore duplicate revisions without repeating a write. Report intake, verified, conflict and failure as distinct events. Ignore outdated responses for the active indicator.
- Treat theme text as data. Use text nodes and validated color values. Reject dangerous object paths and unbounded structures. Use a restrictive content security policy starting with `default-src 'none'`, local resource roots limited to packaged assets, nonce-authorized scripts, no external scripts, fonts or network calls. Disable command URIs. Never pass the VS Code API handle to page globals.
- Use VS Code CSS variables and theme classes for the shell. Scope the authored palette to the sample. No account, telemetry, automatic network traffic or global theme mutation is needed for editing.

## Profile changes

A session owns a local lock and a recovery record in extension storage. Before updating settings, record the original values and whether they existed. Update only the selected base’s bracketed section in `workbench.colorCustomizations`, `editor.tokenColorCustomizations` and `editor.semanticTokenColorCustomizations`, then change `workbench.colorTheme`. Keep the first baseline across Apply to Session calls. Apply to Settings first unwinds any temporary trial. After all writes succeed, promote the recovery record to a single persistent undo record. Startup recovers only unfinished or temporary writes. Manual Restore consumes a trial before a saved undo point. Serialize Apply and Restore. During cleanup compare each current value with the recorded applied value before restoring it. Preserve unrelated keys and remove formerly absent settings when empty.

## Evidence

[Extension host placement](https://code.visualstudio.com/api/advanced-topics/extension-host) · [Webview UX](https://code.visualstudio.com/api/ux-guidelines/webviews) · [Webview lifecycle and security](https://code.visualstudio.com/api/extension-guides/webview) · [Workspace trust](https://code.visualstudio.com/api/extension-guides/workspace-trust) · [API reference](https://code.visualstudio.com/api/references/vscode-api)
