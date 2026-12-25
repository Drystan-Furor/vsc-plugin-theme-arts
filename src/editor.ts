import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import * as vscode from 'vscode';
import { compare, keepBoth } from './conflict';
import { Conflict, filename } from './library';
import { acquire } from './writer';
import { memoryWarning, Recovery } from './recovery';
import { areas, customId, overlays, validColorId } from './catalog';
import { workbench } from './workbench';
import { ColorHistory } from './history';
import { changeRule, describeRule, foreground, ruleIndex } from './rules';
import { styles } from './styles';

function hexColor(value: unknown) {
    if (typeof value !== 'string' || !/^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(value)) return;
    let hex = value.slice(1).toLowerCase();
    if (hex.length <= 4) hex = hex.replace(/./g, '$&$&');
    return '#' + (hex.length === 8 && hex.endsWith('ff') ? hex.slice(0, 6) : hex);
}

type Writer = Awaited<ReturnType<typeof acquire>>;

export function attach(panel: vscode.WebviewPanel, recovery: Recovery, initial: Awaited<ReturnType<Recovery['open']>>,
    writer: Writer, claim: () => Promise<Writer>, state: vscode.Memento,
    histories: Map<string, { base: string; history: ColorHistory }>) {
    let session = randomUUID();
    let closed = false;
    let { theme, base, revision } = initial;
    const file = filename(theme.name);
    let target = initial.target;
    const previous = histories.get(file);
    let history = writer && !initial.disk && previous?.base === base ? previous.history : new ColorHistory();
    histories.delete(file);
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

    function recent() {
        return state?.get<string[]>('recentColors', []) ?? [];
    }

    function send(kind: string, id: number, detail?: string, previousSession?: string, snapshot?: 'all' | 'rules') {
        if (!closed) void panel.webview.postMessage({
            kind, session, previousSession, id, failure, detail, disk: recovering ? initial.disk : undefined,
            canUndo: !!writer && !failure && history.canUndo,
            canRedo: !!writer && !failure && history.canRedo,
            recent: kind === 'accepted' ? undefined : recent(),
            target, value: foreground(theme, target) ?? '',
            draft: failure ? describeRule(theme, target) : undefined,
            rules: snapshot ? (theme.tokenColors ?? []).map(({ name, scope, settings }) => ({
                name, scope, settings: { foreground: settings.foreground, fontStyle: settings.fontStyle }
            })) : undefined,
            colors: snapshot === 'all'
                ? Object.fromEntries(Object.entries(theme.colors ?? {}).filter(([key]) => validColorId(key)))
                : undefined
        });
    }

    function enqueue(remember = true) {
        const candidate = theme;
        const id = revision;
        const key = target;
        tail = tail.then(async () => {
            if (failure) return;
            try {
                if (!writer) throw new Error('Read-only theme.');
                await writer.check();
                base = await recovery.save(candidate, base, id, key);
                verified = id;
                const color = remember && foreground(candidate, key);
                if (state && color && recent()[0] !== color) {
                    const next = [color, ...recent().filter(item => item !== color)].slice(0, 6);
                    try {
                        await state.update('recentColors', next);
                    } catch {
                        void vscode.window.showWarningMessage('Theme saved. Recent colors could not be updated.');
                    }
                }
                send('saved', id);
            } catch (error) {
                conflict = error instanceof Conflict;
                failure = String(error);
                // Stop promotion, but retain the newest edit already accepted in this queue.
                if (revision !== id) {
                    try {
                        await recovery.snapshot(theme, base, revision, target);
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
        ({ theme, base, revision, target } = initial);
        history = new ColorHistory();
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
        send(kind, revision, undefined, previousSession, 'all');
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
        if (!['edit', 'syntax', 'undo', 'redo'].includes(message.kind)) return;
        const { id, base } = message;
        if (failure) return send('failed', revision);
        if (Number.isSafeInteger(id) && id > 0 && id <= revision) {
            return send(id <= verified ? 'saved' : 'accepted', id);
        }
        if (id !== revision + 1 || base !== revision) return send('rejected', revision);
        if (message.kind === 'syntax') {
            const index = ruleIndex(message.target);
            const value = message.field === 'foreground' && message.value !== null ? hexColor(message.value) : message.value;
            const rule = changeRule(theme, index, message.field, value);
            if (rule === undefined) return send('rejected', revision);
            ({ theme, target } = history.syntax(theme, index, rule ?? undefined));
        } else if (message.kind === 'edit') {
            const key = message.target ?? 'editor.background';
            const value = hexColor(message.value);
            const reset = message.value === null;
            if (!validColorId(key) || (!reset && (!value || (overlays.includes(key) && value.length !== 9)))) {
                return send('rejected', revision);
            }
            theme = history.edit(theme, key, value);
            target = key;
        } else {
            const change = history.move(theme, message.kind);
            if (!change) return ready();
            ({ theme, target } = change);
        }
        revision = id;
        const colorEdit = message.kind === 'syntax' && message.field === 'foreground';
        send('accepted', id, undefined, undefined, !colorEdit && ruleIndex(target) >= 0 ? 'rules' : undefined);
        return enqueue(message.kind !== 'syntax' || colorEdit);
    });
    panel.onDidDispose(() => {
        closed = true;
        listener.dispose();
    });
    panel.webview.html = render(theme.name, theme.type);
    return async () => {
        await tail;
        if (writer && !failure && verified === revision && (history.canUndo || history.canRedo)) {
            histories.set(file, { base, history });
        }
    };
}

function render(name: string, type: string) {
    const nonce = randomUUID();
    const script = ['search.js', 'contrast.js', 'syntax.js', 'inspector.js', 'mixer.js', 'webview.js'].map(file => readFileSync(join(__dirname, file), 'utf8')).join('\n');
    function channel(id: string, label: string, max: number) {
        return `<div class="channel">
            <label for="${id}">${label}</label>
            <input id="${id}Range" type="range" min="0" max="${max}" aria-label="${label} slider">
            <input id="${id}" type="number" min="0" max="${max}" required aria-describedby="error">
        </div>`;
    }
    const dark = type === 'dark';
    return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}'">
<style nonce="${nonce}">
${styles}
</style>
</head>
<body>
<header><h1>${name}</h1><span>${dark ? 'Dark' : 'Light'}</span>
<div class="history" role="group" aria-label="Theme history">
    <button id="undo" aria-keyshortcuts="Control+Z Meta+Z" disabled>Undo</button>
    <button id="redo" aria-keyshortcuts="Control+Y Control+Shift+Z Meta+Shift+Z" disabled>Redo</button>
</div>
<output aria-live="polite" tabindex="0">Loading…</output></header>
<main>
<aside aria-label="Color inspector">
<div class="modes" role="group" aria-label="Theme section">
    <button id="workbenchMode" aria-pressed="true">Workbench</button>
    <button id="syntaxMode" aria-pressed="false">Syntax</button>
</div>
<div id="syntax" hidden>
    <label for="rules">TextMate rules</label>
    <select id="rules"></select>
    <div id="scopeLabel"></div>
    <fieldset id="ruleActions">
        <form class="field" id="newRule">
            <input id="scope" aria-label="New scope" placeholder="Scope, e.g. comment" required>
            <button id="addRule">Add rule</button>
        </form>
        <div id="font">
            <div class="filters" role="group" aria-label="Font style">
                ${['Bold', 'Italic', 'Underline', 'Strikethrough'].map(flag =>
                    `<label><input type="checkbox" value="${flag.toLowerCase()}">${flag}</label>`).join('')}
            </div>
            <div id="styleLabel"></div>
            <div class="filters">
                <button id="inheritStyle">Inherit style</button>
                <button id="plainStyle">Plain</button>
                <button id="removeRule">Remove rule</button>
            </div>
        </div>
    </fieldset>
    <small>Approximate preview · simple scopes only</small>
    <div id="ruleSample">Sample text</div>
</div>
<div id="catalog" data-areas='${JSON.stringify(areas)}' data-custom="${customId.source}" data-overlays="${overlays.join(' ')}">
    <label for="search">Workbench colors</label>
    <input id="search" type="search" placeholder="Search by name or ID" autocomplete="off" aria-controls="matches">
    <div class="filters">
        <select id="area" aria-label="Color area"></select>
        <label><input id="changed" type="checkbox"> Changed only</label>
    </div>
    <div id="matches"></div>
</div>
<div id="colorEditor">
<h2 id="label">Editor background</h2>
<div id="origin"></div>
<div id="roles" aria-label="Color roles"></div>
<p id="noSample" hidden>No sample for this setting</p>
<div id="contrast" tabindex="0" role="group" aria-label="Text contrast">
    <strong id="ratio"></strong>
    <div id="advice"></div>
    <div id="pair"></div>
</div>
<div class="modes" role="group" aria-label="Color format">
    <button id="hexMode" aria-pressed="true">HEX</button>
    <button id="rgbMode" aria-pressed="false">RGB</button>
</div>
<div class="field"><span class="checker"><span id="chip"></span></span><span id="summary" hidden></span><input id="hex" disabled required pattern="#([0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})" placeholder="Inherited" aria-describedby="hint error" spellcheck="false"><button id="reset" disabled>Reset</button></div>
<fieldset id="mix" disabled>
    <div id="rgb" hidden>${channel('red', 'Red', 255)}${channel('green', 'Green', 255)}${channel('blue', 'Blue', 255)}</div>
    <div class="picker" aria-hidden="true">
        <div id="wheel"></div>
        <div id="pad"></div>
    </div>
    ${channel('hue', 'Hue °', 360)}
    ${channel('saturation', 'Saturation %', 100)}
    ${channel('brightness', 'Brightness %', 100)}
    ${channel('opacity', 'Opacity %', 100)}
    <div id="recent" hidden><span>Recent colors</span><div id="swatches"></div></div>
</fieldset>
<div id="hint">Release, press Enter or leave the field to save. Escape cancels.</div>
</div>
<div id="error" role="alert"></div>
<span id="announcement" role="status"></span>
<section hidden aria-label="Unsaved changes">
    <p id="comparison"></p>
    <button id="retry">Retry</button>
    <button id="compare">Compare</button>
    <button id="reload">Reload</button>
    <button id="keepBoth">Keep Both</button>
    <button id="export">Export Copy</button>
    <p id="result" role="status"></p>
</section>
<button id="locate">Show in preview</button>
</aside>
<div id="split" role="separator" aria-label="Resize inspector" aria-orientation="vertical" tabindex="0"></div>
<article aria-label="Sample workbench">
<button id="toggle" aria-expanded="true" aria-controls="preview">Hide preview</button>
${workbench(dark)}
</article>
</main>
<script nonce="${nonce}">${script}</script>
</body></html>`;
}
