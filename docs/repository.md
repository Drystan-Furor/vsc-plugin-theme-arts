# Repository boundaries

Theme Arts uses `master` and the Apache 2.0 license. Start feature work from the current target branch. Give each coding agent a dedicated branch and worktree. Verify changes before merging, then remove the merged worktree. A [practice rebuild](rebuild.md) uses a separate repository.

| Destination | Include |
| --- | --- |
| Git | README, `llms.txt`, LICENSE, backlog, the reviewed Markdown guides, source, session theme assets, manifest and lockfile, build and ignore rules, integration tests, synthetic fixtures and CI workflow |
| Local only | Unreviewed notes, personal exports, managed libraries, credentials, development profiles, logs, installed dependencies, build output and generated VSIX files |
| Editor VSIX | Extension manifest, compiled runtime, required dependencies, session themes, README, `llms.txt`, license and VSIX metadata |
| Generated theme VSIX | One declarative theme, its manifest, listing README, license and VSIX metadata. See [publishing](publishing.md). |

The Git ignore rules admit reviewed guide paths individually. Add a new guide only after checking its provenance and examples. Avoid signed-in URLs, private filenames, personal identities and real tokens. Use [synthetic fixtures](theme-format.md) for reproduction. Inspect staged paths and content before committing. Ignore rules cannot protect files already tracked.

The installer has its own allowlist in `.vscodeignore`. Inspect the actual VSIX separately. A Git-tracked test or guide does not need to ship inside the installer. Preserve user libraries and exports when cleaning build output.

Maintain [llms.txt](../llms.txt) at the repository root. Update it when commands, theme compatibility or guide paths change. Before releasing the editor, check that the README link resolves on the default branch. For a documentation website, serve the same file at `/llms.txt` as UTF-8 plain text.
