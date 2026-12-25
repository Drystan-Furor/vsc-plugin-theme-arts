import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import * as vscode from 'vscode';
import { compare, keepBoth } from './conflict';
import { Conflict, filename } from './library';
import { acquire } from './writer';
import { memoryWarning, Recovery } from './recovery';

function background(value: unknown) {
    if (typeof value !== 'string' || !/^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(value)) return;
    let hex = value.slice(1).toLowerCase();
    if (hex.length <= 4) hex = hex.replace(/./g, '$&$&');
    return '#' + (hex.length === 8 && hex.endsWith('ff') ? hex.slice(0, 6) : hex);
}

type Writer = Awaited<ReturnType<typeof acquire>>;

export function attach(panel: vscode.WebviewPanel, recovery: Recovery, initial: Awaited<ReturnType<Recovery['open']>>,
    writer: Writer, claim: () => Promise<Writer>) {
    let session = randomUUID();
    let closed = false;
    let { theme, base, revision } = initial;
    const file = filename(theme.name);
    let verified = 0;
    let recovering = initial.disk !== undefined;
    let conflict = initial.conflict;
    let failure = initialFailure();
    let tail = Promise.resolve();

    function initialFailure() {
        const reason = conflict ? 'Conflict. Original file changed or is unavailable.'
            : recovering ? 'Unsaved draft found.' : '';
        return initial.memoryOnly ? reason + ' ' + memoryWarning : reason;
    }

    function send(kind: string, id: number, detail?: string, previousSession?: string) {
        if (!closed) void panel.webview.postMessage({
            kind, session, previousSession, id, failure, detail, disk: recovering ? initial.disk : undefined,
            value: theme.colors?.['editor.background'] ?? ''
        });
    }

    function enqueue() {
        const candidate = theme;
        const id = revision;
        tail = tail.then(async () => {
            if (failure) return;
            try {
                if (!writer) throw new Error('Read-only theme.');
                await writer.check();
                base = await recovery.save(candidate, base, id);
                verified = id;
                send('saved', id);
            } catch (error) {
                conflict = error instanceof Conflict;
                failure = String(error);
                // Stop promotion, but retain the newest edit already accepted in this queue.
                if (revision !== id) {
                    try {
                        await recovery.snapshot(theme, base, revision);
                    } catch (snapshotError) {
                        failure += ' ' + String(snapshotError);
                    }
                }
                send(conflict ? 'conflict' : 'failed', revision);
                if (closed) void vscode.window.showErrorMessage(theme.name + ' — Not saved. ' + failure);
            }
        });
        return tail;
    }

    async function offerCopy() {
        try {
            const uri = await vscode.window.showSaveDialog({
                title: 'Export Copy to a new file', filters: { 'Theme JSON': ['json'] }
            });
            if (!uri || !failure) return;
            if (uri.scheme !== 'file') throw new Error('Choose a local file.');
            await recovery.exportCopy(theme, uri.fsPath);
            send('exported', revision, 'Copy verified. Original still not saved.');
        } catch (error) {
            send('exportFailed', revision, 'Export failed. ' + String(error));
        }
    }

    async function resolve(kind: string) {
        if (kind === 'compare') return compare(panel, recovery.dir, theme);
        if (kind === 'keepBoth') {
            const copy = await keepBoth(recovery.dir, theme);
            if (!copy) return;
            await recovery.clear(file);
            send('copied', revision, 'Saved as ' + copy.name + '. Open it with Theme Arts: Open Theme.');
            return;
        }
        if (conflict) {
            const answer = await vscode.window.showWarningMessage(
                'Discard pending changes to ' + theme.name + ' and reload from disk?', { modal: true }, 'Reload');
            if (answer !== 'Reload') return;
            initial = await recovery.open(file, true);
            await recovery.clear(file);
        } else {
            const next = await claim();
            initial = await recovery.open(file, !next);
            writer = next;
        }
        ({ theme, base, revision } = initial);
        verified = 0;
        recovering = initial.disk !== undefined;
        conflict = initial.conflict;
        failure = initialFailure();
        const previousSession = session;
        session = randomUUID();
        ready(previousSession);
    }

    function ready(previousSession?: string) {
        const kind = !writer ? 'readonly' : conflict ? 'conflict' : recovering ? 'draft'
            : failure ? 'failed' : verified === revision ? 'saved' : 'accepted';
        send(kind, revision, undefined, previousSession);
    }

    const listener = panel.webview.onDidReceiveMessage(message => {
        if (message?.kind === 'ready') return ready();
        if (message?.session !== session) return;
        if ((!writer && message.kind === 'reload') ||
            (conflict && ['compare', 'reload', 'keepBoth'].includes(message.kind))) {
            const kind = message.kind;
            tail = tail.then(async () => {
                if (closed || message.session !== session || (writer && !conflict)) return;
                await resolve(kind);
            }).catch(error => send('actionFailed', revision, String(error)));
            return tail;
        }
        if (!writer) return ready();
        if (message.kind === 'export' && failure) return offerCopy();
        if (conflict) return send('conflict', revision);
        if (failure && message.kind === (recovering ? 'recover' : 'retry')) {
            recovering = false;
            failure = '';
            return enqueue();
        }
        if (message.kind !== 'edit') return;
        const { id, base } = message;
        if (failure) return send('failed', revision);
        if (Number.isSafeInteger(id) && id > 0 && id <= revision) {
            return send(id <= verified ? 'saved' : 'accepted', id);
        }
        const value = background(message.value);
        if (!value || id !== revision + 1 || base !== revision) return send('rejected', revision);

        revision = id;
        theme = { ...theme, colors: { ...theme.colors, 'editor.background': value } };
        send('accepted', id);
        return enqueue();
    });
    panel.onDidDispose(() => {
        closed = true;
        listener.dispose();
    });
    panel.webview.html = render(theme.name, theme.type);
    return () => tail;
}

function render(name: string, type: string) {
    const nonce = randomUUID();
    const script = readFileSync(join(__dirname, 'webview.js'), 'utf8');
    const dark = type === 'dark';
    return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}'">
<style nonce="${nonce}">
body { max-width: 46rem; margin: 3rem auto; padding: 0 1.5rem; }
header { display: flex; align-items: baseline; flex-wrap: wrap; gap: 1rem; }
h1 { font-size: 1.6rem; font-weight: 500; overflow-wrap: anywhere; }
output { margin-left: auto; }
pre, input { font: 1rem/1.7 var(--vscode-editor-font-family, monospace); }
pre { background: ${dark ? '#1e1e1e' : '#ffffff'}; color: ${dark ? '#d4d4d4' : '#333333'};
      padding: 2rem; overflow: auto; border: 1px solid var(--vscode-contrastBorder, transparent); }
input { display: block; width: 14ch; padding: .3rem .6rem; margin: .5rem 0;
        color: var(--vscode-input-foreground); background: var(--vscode-input-background);
        border: 1px solid var(--vscode-input-border, transparent); }
input:focus { outline: 1px solid var(--vscode-focusBorder); }
button { margin: .7rem .5rem 0 0; padding: .4rem .8rem; cursor: pointer;
         background: var(--vscode-button-background); color: var(--vscode-button-foreground);
         border: 1px solid var(--vscode-contrastBorder, transparent); }
button:focus { outline: 1px solid var(--vscode-focusBorder); outline-offset: 2px; }
#error { color: var(--vscode-errorForeground); overflow-wrap: anywhere; }
</style>
</head>
<body>
<header><h1>${name}</h1><span>${dark ? 'Dark' : 'Light'}</span><output aria-live="polite">Loading…</output></header>
<pre aria-label="Editor preview">function greet(name) {
    return "Hello, " + name;
}

greet("World");</pre>
<label>editor.background · HEX
<input disabled required pattern="#([0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})" placeholder="Inherited" aria-describedby="hint error" spellcheck="false">
</label>
<div id="hint">Paste, press Enter or leave the field to save. Escape cancels.</div>
<div id="error" role="alert"></div>
<section hidden aria-label="Unsaved changes">
    <p id="comparison"></p>
    <button id="retry">Retry</button>
    <button id="compare">Compare</button>
    <button id="reload">Reload</button>
    <button id="keepBoth">Keep Both</button>
    <button id="export">Export Copy</button>
    <p id="result" role="status"></p>
</section>
<script nonce="${nonce}">${script}</script>
</body></html>`;
}
