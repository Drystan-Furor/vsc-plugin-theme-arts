# Autosave and recovery

**Promise to the author** — When Theme Arts says **Saved**, reopening the file in another process returns the applied revision, unless something else has changed the file since verification. A device can run out of space, lose power or reject writes. Never describe a pending or failed change as saved.

## Library contract

Use `$HOME/theme-arts/<slug>.json` on local desktop storage. “Night Shift” becomes `night-shift.json`. Keep the original display name in the document. For a new name, trim, normalize Unicode to NFC, lowercase using a locale-independent mapping, and collapse whitespace to hyphens. Allow letters, marks, digits, hyphens and underscores. Reject empty, control, separator, traversal and reserved device names, plus excessive length. Explain how to fix an invalid name. Compare normalized names case-insensitively and use exclusive creation. Never silently suffix or truncate an existing theme.

Check that the library is a directory and managed targets are regular files. Reject links at these boundaries. Keep private recovery data under a restricted local extension storage directory, indexed by canonical file identity. Temporary replacements must be siblings of the target on its filesystem. List only completed managed themes. Never store these paths inside published JSON.

## What counts as an edit

| Interaction | Result |
| --- | --- |
| Type a partial HEX value or move a pointer | Preview valid intermediate values locally. Label an unfinished draft as editing. |
| Enter or blur a valid field, paste a complete value, release a drag, choose a swatch, finish a keyboard adjustment, reset, undo or redo | Submit immediately. Collapse duplicate blur after Enter. No timer or Save button. |
| Escape or pointer cancellation before completion | Restore the prior applied value. No write. |
| Invalid completion | Keep the input with an accessible error and leave disk untouched. Do not allow this draft into a package. |
| Switch fields or panels | Finish a valid field before switching where possible. Retain the host queue on panel disposal. |

A value counts as **saved** only once committed and verified. Applying it to VS Code is a separate action. During a write the sample may show the candidate with **Saving…**. Do not debounce completed changes away. Coalesce only intermediate drag frames. Do not depend on shutdown callbacks to initiate writes.

## Ordered write protocol

1. Confirm ownership. Use a single queue per canonical file, an exclusive per-file writer lock across cooperating processes and a fingerprint of the last verified bytes. Never rely on file timestamps alone.
2. Validate the incoming operation against the latest accepted revision. Apply it in order to the in-memory model, assign a monotonic revision and retain the operation ID. A change to a second key must include the first change. Mark pending immediately.
3. Persist a private recovery snapshot with the last known disk fingerprint, candidate fingerprint and revision before replacing the target. Write and flush a temporary file before promoting the snapshot. Do not discard the prior good snapshot on failure.
4. Serialize complete UTF-8 JSON. Write to a unique, exclusively created sibling, flush, close, parse and compare. Recheck the target against the base immediately before replacement. Use a no-overwrite operation for first creation. For updates use same-filesystem atomic replacement where supported. Never truncate the live file first or delete it to work around a failed rename.
5. Sync the parent directory where supported. Reopen the final path, compare bytes and parse it. Update the verified fingerprint and acknowledge that revision. Clean up only owned temporary files and recovery records whose contents are accounted for. A newer pending revision keeps **Saving…** visible.
6. On error, stop promotion, preserve pending work and show the actual state. The panel may disappear during any step. Finish host-owned work independently and use a native warning if the panel has closed.

A plain filesystem offers no universal compare-and-swap against an unrelated editor. Recheck the fingerprint before replacement. There is no continuous external file watcher and a residual race remains between checking and replacing. Do not claim power-loss guarantees on every volume. Test the supported local filesystems before release.

## Recovery decisions

| Evidence on open or retry | Action |
| --- | --- |
| Disk equals pending fingerprint | Verify it, clear matching recovery state and reopen without duplicating history. |
| Disk equals recorded base and a newer draft exists | Show the difference and offer Recover or Export Copy. Recover uses the ordinary write protocol. |
| Disk diverged, vanished or cannot parse | Enter Conflict and preserve both versions. Compare with native diff. Offer Reload with confirmation or Keep Both under a new name. Never recreate a deleted theme silently. |
| Permission denied, disk full or target locked | Display **Not saved** with theme, cause and Retry or Export Copy. Retry the latest complete state only after validating the base. Verify the copy and leave the original’s failed state explicit. |
| No recovery storage available | Retain in memory while the host lives. Warn that closing VS Code risks loss and offer a native export dialog. Never report recoverability before a draft is verified. |
| Another window owns the lock | Open read-only. Verify owner identity and liveness before stale-lock recovery. Uncertain ownership stays read-only. |

A crash before the host receives a draft or before any storage accepts it can lose that draft. Recovery begins at the first successful durable snapshot. Test these boundaries explicitly in [the fault matrix](testing.md).

Reference — [Node filesystem operations, syncing and write ordering](https://nodejs.org/api/fs.html). The protocol above is a product design to verify on each platform.
