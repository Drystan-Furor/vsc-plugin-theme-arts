import { startingPalettes } from './palettes';
import { ThemeSession } from './themeSession';
import { publishTheme } from './publishCommand';
import { useTheme } from './useTheme';
import { packageTheme } from './packageCommand';
import { ColorHistory } from './history';
import { attach } from './editor';
import { homedir } from 'node:os';
import { join } from 'node:path';
import * as vscode from 'vscode';
import { create, filename, list, Theme } from './library';
import { readImport } from './import';
import { Recovery } from './recovery';
import { targets } from './workbench';
import { acquire } from './writer';

const { window } = vscode;

async function importTheme(dir: string) {
    const files = await window.showOpenDialog({
        title: 'Import Theme', canSelectMany: false, filters: { 'Theme JSON': ['json'] },
        defaultUri: vscode.Uri.file(homedir())
    });
    if (!files?.length) return;
    if (files[0].scheme !== 'file') throw new Error('Select a local JSON file.');
    const source = await readImport(files[0].fsPath);
    const theme = await newTheme(dir, source);
    if (theme && (source.tokenColors?.length || Object.keys(source.semanticTokenColors ?? {}).length ||
        Object.keys(source.colors ?? {}).some(id => !targets.includes(id)))) {
        void window.showWarningMessage('Colors and token styles outside the sample are preserved but not previewed. VS Code may ignore unknown IDs or unsupported styles.');
    }
    return theme;
}

async function newTheme(dir: string, source?: Partial<Theme>) {
    let type = source?.type;
    if (!type) {
        const mode = await window.showInformationMessage('Choose a starting theme', { modal: true }, 'Light', 'Dark');
        if (!mode) return;
        type = mode === 'Dark' ? 'dark' : 'light';
    }
    let initial = source;
    if (!source) {
        const palette = await window.showQuickPick(startingPalettes(type), {
            title: 'New Theme', placeHolder: 'Choose a ' + type + ' starting palette. You can edit every color later.'
        });
        if (!palette) return;
        initial = palette.theme;
    }
    let prompt = 'Enter a theme name';
    let name = source?.name;
    if (name) {
        try {
            filename(name);
        } catch (error) {
            prompt = String(error);
            name = undefined;
        }
    }
    while (true) {
        name = name || await window.showInputBox({
            title: source ? 'Import Theme' : 'New Theme',
            prompt,
            validateInput(value) {
                try {
                    return { message: filename(value), severity: vscode.InputBoxValidationSeverity.Info };
                } catch (error) {
                    return String(error);
                }
            }
        });
        if (name === undefined) return;
        try {
            return await create(dir, name, type, initial);
        } catch (error) {
            if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
            prompt = filename(name) + ' already exists. Choose another name.';
            name = undefined;
        }
    }
}

async function openTheme(dir: string, recovery: Recovery) {
    const themes = new Map((await list(dir)).map(theme => [filename(theme.name), theme]));
    for (const draft of await recovery.drafts()) themes.set(filename(draft.name), draft);
    const items = [...themes.values()].map(theme => ({
        label: theme.name, description: theme.type, detail: filename(theme.name), theme
    }));
    if (!items.length) {
        await window.showInformationMessage('No readable themes found. Run Theme Arts: New Theme to get started.');
        return;
    }
    return (await window.showQuickPick(items, { title: 'Open Theme' }))?.theme;
}

const pending = new Map<string, Promise<void>>();
const panels = new Map<string, vscode.WebviewPanel>();

let session: ThemeSession;

export async function deactivate() {
    await session.restore();
    await Promise.allSettled(pending.values());
    for (const panel of panels.values()) panel.dispose();
    await Promise.allSettled(pending.values());
}

export function activate(context: vscode.ExtensionContext) {
    const dir = join(homedir(), 'theme-arts');
    const snapshots = new Map<vscode.WebviewPanel, () => Promise<Buffer>>();
    const histories = new Map<string, { base: string; history: ColorHistory }>();
    const recovery = new Recovery(dir, join(context.globalStorageUri.fsPath, 'drafts'));

    session = new ThemeSession(context.globalStorageUri.fsPath);
    const recovered = session.restore();
    void recovered.catch(error => window.showErrorMessage('Theme Arts: ' + String(error)));
    async function applyTheme(bytes: Buffer, mode: 'session' | 'settings') {
        await recovered;
        await session.apply(bytes, mode);
    }

    async function restoreTheme(source?: vscode.WebviewPanel) {
        await recovered;
        const detail = await session.restorePrevious();
        for (const panel of panels.values()) {
            if (panel !== source) void panel.webview.postMessage({ kind: 'restored', detail });
        }
        return detail;
    }

    context.subscriptions.push(vscode.commands.registerCommand('themeArts.restoreTheme', async () => {
        try {
            void window.showInformationMessage(await restoreTheme());
        } catch (error) {
            void window.showErrorMessage('Theme Arts: ' + String(error));
        }
    }));

    async function show(file: string) {
        const existing = panels.get(file);
        if (existing) return existing.reveal();
        const claim = () => acquire(dir, file, async () => {
            const answer = await window.showWarningMessage(
                'The previous writer for ' + file + ' stopped. Recover write access?',
                { modal: true }, 'Recover');
            return answer === 'Recover';
        });
        let writer = await claim();
        try {
            const initial = await recovery.open(file, !writer);
            const panel = window.createWebviewPanel('themeArts.editor', initial.theme.name, vscode.ViewColumn.Active,
                { enableScripts: true, retainContextWhenHidden: true, localResourceRoots: [] });
            const drain = attach(panel, recovery, initial, writer, async () => writer ??= await claim(),
                context.globalState, histories, applyTheme, () => restoreTheme(panel));
            panels.set(file, panel);
            snapshots.set(panel, drain.snapshot);
            panel.onDidDispose(() => {
                panels.delete(file);
                snapshots.delete(panel);
                const closing = drain().finally(() => writer?.release());
                pending.set(file, closing);
                void closing.finally(() => pending.delete(file)).catch(error => window.showErrorMessage(String(error)));
            });
        } catch (error) {
            await writer?.release();
            throw error;
        }
    }

    function register(id: string, choose: (dir: string) => Promise<Theme | undefined>) {
        context.subscriptions.push(vscode.commands.registerCommand(id, async () => {
            try {
                const selected = await choose(dir);
                if (!selected) return;
                const file = filename(selected.name);
                while (pending.has(file)) await pending.get(file);
                const opening = show(file);
                pending.set(file, opening);
                try {
                    await opening;
                } finally {
                    if (pending.get(file) === opening) pending.delete(file);
                }
            } catch (error) {
                void window.showErrorMessage('Theme Arts: ' + String(error));
            }
        }));
    }

    function registerActive(id: string, action: typeof packageTheme) {
        context.subscriptions.push(vscode.commands.registerCommand(id, async () => {
            try {
                const active = [...snapshots].find(([panel]) => panel.active);
                if (!active) throw new Error('Open the theme in Theme Arts first.');
                await action(active[1], context.globalState);
            } catch (error) {
                void window.showErrorMessage('Theme Arts: ' + String(error));
            }
        }));
    }

    registerActive('themeArts.packageTheme', packageTheme);
    registerActive('themeArts.useTheme', useTheme);
    registerActive('themeArts.publishTheme', publishTheme);
    register('themeArts.newTheme', newTheme);
    register('themeArts.importTheme', importTheme);
    register('themeArts.openTheme', dir => openTheme(dir, recovery));
}
