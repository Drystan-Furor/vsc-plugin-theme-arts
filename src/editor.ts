import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import * as vscode from 'vscode';
import { persist, read } from './library';

function background(value: unknown) {
    if (typeof value !== 'string' || !/^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(value)) return;
    let hex = value.slice(1).toLowerCase();
    if (hex.length <= 4) hex = hex.replace(/./g, '$&$&');
    return '#' + (hex.length === 8 && hex.endsWith('ff') ? hex.slice(0, 6) : hex);
}

export function attach(panel: vscode.WebviewPanel, dir: string, file: string, initial: Awaited<ReturnType<typeof read>>) {
    const session = randomUUID();
    let closed = false;
    let revision = 0;
    let verified = 0;
    let failure = '';
    let tail = Promise.resolve();
    let { theme, bytes } = initial;

    function send(kind: string, id: number) {
        if (!closed) void panel.webview.postMessage({
            kind, session, id, failure, value: theme.colors['editor.background'] ?? ''
        });
    }

    const listener = panel.webview.onDidReceiveMessage(message => {
        if (message?.kind === 'ready') {
            return send(failure ? 'failed' : verified === revision ? 'saved' : 'accepted', revision);
        }
        if (message?.kind !== 'edit' || message.session !== session) return;
        const { id, base } = message;
        if (failure) return send('failed', revision);
        if (Number.isSafeInteger(id) && id > 0 && id <= revision) {
            return send(id <= verified ? 'saved' : 'accepted', id);
        }
        const value = background(message.value);
        if (!value || id !== revision + 1 || base !== revision) return send('rejected', revision);

        revision = id;
        const candidate = { ...theme, colors: { ...theme.colors, 'editor.background': value } };
        theme = candidate;
        send('accepted', id);
        tail = tail.then(async () => {
            if (failure) return;
            try {
                bytes = (await persist(dir, file, candidate, bytes)).bytes;
                verified = id;
                send('saved', id);
            } catch (error) {
                failure = String(error);
                send('failed', revision);
                if (closed) void vscode.window.showErrorMessage(theme.name + ' — Not saved. ' + failure);
            }
        });
        return tail;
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
<script nonce="${nonce}">${script}</script>
</body></html>`;
}
