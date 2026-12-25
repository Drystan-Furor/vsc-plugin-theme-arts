import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import * as vscode from 'vscode';
import { memoryWarning, Recovery } from './recovery';

function background(value: unknown) {
    if (typeof value !== 'string' || !/^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(value)) return;
    let hex = value.slice(1).toLowerCase();
    if (hex.length <= 4) hex = hex.replace(/./g, '$&$&');
    return '#' + (hex.length === 8 && hex.endsWith('ff') ? hex.slice(0, 6) : hex);
}

export function attach(panel: vscode.WebviewPanel, recovery: Recovery, initial: Awaited<ReturnType<Recovery['open']>>) {
    const session = randomUUID();
    let closed = false;
    let { theme, base, revision } = initial;
    let verified = 0;
    let recovering = initial.disk !== undefined;
    let failure = initial.conflict ? 'Conflict. Original file changed or is unavailable.'
        : recovering ? 'Unsaved draft found.' : '';
    if (initial.memoryOnly) failure += ' ' + memoryWarning;
    let tail = Promise.resolve();

    function send(kind: string, id: number, detail?: string) {
        if (!closed) void panel.webview.postMessage({
            kind, session, id, failure, detail, disk: recovering ? initial.disk : undefined,
            value: theme.colors['editor.background'] ?? ''
        });
    }

    function enqueue() {
        const candidate = theme;
        const id = revision;
        tail = tail.then(async () => {
            if (failure) return;
            try {
                base = await recovery.save(candidate, base, id);
                verified = id;
                send('saved', id);
            } catch (error) {
                failure = String(error);
                // Stop promotion, but retain the newest edit already accepted in this queue.
                if (revision !== id) {
                    try {
                        await recovery.snapshot(theme, base, revision);
                    } catch (snapshotError) {
                        failure += ' ' + String(snapshotError);
                    }
                }
                send('failed', revision);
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

    const listener = panel.webview.onDidReceiveMessage(message => {
        if (message?.kind === 'ready') {
            if (initial.conflict) return send('conflict', revision);
            if (recovering) return send('draft', revision);
            return send(failure ? 'failed' : verified === revision ? 'saved' : 'accepted', revision);
        }
        if (message?.session !== session) return;
        if (message.kind === 'export' && failure) return offerCopy();
        if (initial.conflict) return send('conflict', revision);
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
    <button id="export">Export Copy</button>
    <p id="result" role="status"></p>
</section>
<script nonce="${nonce}">${script}</script>
</body></html>`;
}
