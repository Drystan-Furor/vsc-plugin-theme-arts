# Rebuild Theme Arts with Codex

The exercise starts with an empty desktop VS Code extension and ends with an installed design tool. Use the [backlog](../backlog.md) as the specification. Your completion record is independent of the reference project's status.

## Prepare a separate project

If you already have the practice ZIP, extract it to a new directory and open it directly. Otherwise, from a checkout containing these guides, export just the specification, public README and license to a **new** directory. This example uses a POSIX shell and a unique temporary directory. Move it to permanent storage before starting work.

```sh
practice=$(mktemp -d)
git archive HEAD backlog.md docs README.md LICENSE | tar -xf - -C "$practice"
printf '%s\n' "$practice"
```

On Windows you can instead copy those four entries into an empty folder. Open only that folder in Codex. Initialize a new Git repository with a `master` branch, commit the kit, and use one feature branch per story. Keep the practice repository independent of the reference remote. Do not copy source, tests, lockfiles, real exports, credentials or built packages. The README describes the finished product. The npm commands in the [development guide](development.md) become available as you implement them.

Use desktop VS Code, Node 24, npm and strict TypeScript. Begin with a minimal extension manifest, a CommonJS build from `src/` to `out/`, VS Code types and a Node test script. Give the practice extension a unique publisher and name. Use an isolated OS account or disposable environment for real editor trials. A separate VS Code profile alone still shares the OS home and theme library.

## Paste this into Codex

> Read backlog.md, docs/architecture.md and the linked guide for the next story. Work only in this practice project. Start with TA-01. Restate the observable goal, open questions, dependencies and first failing test. Use a disposable library. Prove the test fails for the intended reason before implementing. Complete each acceptance example, rerun earlier tests and record the result in progress.md. Stop after this story for my review. Do not fetch the reference implementation, use live credentials, publish or push. Use a fake Marketplace client with network access blocked.

For later turns replace TA-01 with the next ID and include the previous progress row. If a guide describes a later capability, defer it until its story. Never implement a whole stage just to pass the first example.

## Build order

| Stage | Stories in order | Demonstration before moving on |
| --- | --- | --- |
| Local library | 01, 02 | Create Night Shift, commit `#172334`, close immediately after receipt, reopen in a fresh host and compare disk bytes. |
| Safety | 03, 04, 05 | Interrupt replacement, recover, protect a competing writer and round-trip the [synthetic file](theme-format.md). |
| Authoring | 06, 07, 08, 29, 09, 10, 11, 12 | Select a tab separator by pointer and keyboard, mix alpha, undo a drag, reset a custom key, check contrast and edit two rule families. |
| First use | 23, 21, 22 | Try six starters, install the editor VSIX and measure reflow and preview latency. |
| Session | 17, 18, 28 | Apply twice, restart and restore the initial profile. Repeat with interrupted cleanup. |
| Distribution | 13, 14, 24, 25, 15, 16, 26 | Install a standalone theme, rehearse and test every release branch offline. |
| Reproducibility | 19, 20, 27 | Repeat from tracked files, drive the installed editor journey and hand a fresh kit to another learner. |

Start the test harness in TA-01. TA-19 consolidates it in CI. Use VS Code Standard implicitly until TA-23, and add footer controls only when their stories arrive. For TA-15–16 define the access and release contracts against fakes first. Keep external submission disabled throughout practice.

## Progress template

| Story | Failing test and observed result | Passing command and environment | Manual evidence or open gap | Commit |
| --- | --- | --- | --- | --- |
| TA-01 | | | | |

Keep failures reproducible. Record the OS, runtime, VS Code version, expected and actual behavior, skipped checks and next action. Use [testing](testing.md) for gates and [repository boundaries](repository.md) before sharing. An offline release simulation cannot certify a live publisher account.
