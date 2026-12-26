# Repository boundaries

Theme Arts uses `master` and the Apache 2.0 license. Start feature work from the current target branch. Give each coding agent a dedicated branch and worktree. Verify changes before merging, then remove the merged worktree. A [practice rebuild](rebuild.md) uses a separate repository.

| Destination | Include |
| --- | --- |
| Git | README, LICENSE, backlog, the nine reviewed Markdown guides, source, session theme assets, manifest and lockfile, build and ignore rules, integration tests, synthetic fixtures and CI workflow |
| Local only | Unreviewed notes, personal exports, managed libraries, credentials, development profiles, logs, installed dependencies, build output and generated VSIX files |
| Editor VSIX | Extension manifest, compiled runtime, required dependencies, session themes, README, license and VSIX metadata |
| Generated theme VSIX | One declarative theme, its manifest, listing README, license and VSIX metadata. See [publishing](publishing.md). |

The Git ignore rules admit reviewed guide paths individually. Add a new guide only after checking its provenance and examples. Avoid signed-in URLs, private filenames, personal identities and real tokens. Use [synthetic fixtures](theme-format.md) for reproduction. Inspect staged paths and content before committing. Ignore rules cannot protect files already tracked.

The installer has its own allowlist in `.vscodeignore`. Inspect the actual VSIX separately. A Git-tracked test or guide does not need to ship inside the installer. Preserve user libraries and exports when cleaning build output.
