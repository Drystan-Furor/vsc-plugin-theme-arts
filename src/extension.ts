import { attach } from './editor';
import { homedir } from 'node:os';
import { join } from 'node:path';
import * as vscode from 'vscode';
import { create, filename, list, Theme } from './library';
import { Recovery } from './recovery';

const { window } = vscode;

async function newTheme(dir: string) {
    const mode = await window.showInformationMessage('Choose a starting theme', { modal: true }, 'Light', 'Dark');
    if (!mode) return;
    let prompt = 'Enter a theme name';
    while (true) {
        const name = await window.showInputBox({
            title: 'New Theme',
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
            return await create(dir, name, mode === 'Dark' ? 'dark' : 'light');
        } catch (error) {
            if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
            prompt = filename(name) + ' already exists. Choose another name.';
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

export function activate(context: vscode.ExtensionContext) {
    const dir = join(homedir(), 'theme-arts');
    const recovery = new Recovery(dir, join(context.globalStorageUri.fsPath, 'drafts'));
    const pending = new Map<string, Promise<void>>();
    const panels = new Map<string, vscode.WebviewPanel>();

    function register(id: string, choose: (dir: string) => Promise<Theme | undefined>) {
        context.subscriptions.push(vscode.commands.registerCommand(id, async () => {
            try {
                const selected = await choose(dir);
                if (!selected) return;
                const file = filename(selected.name);
                await pending.get(file);
                const initial = await recovery.open(file);
                const { theme } = initial;
                const existing = panels.get(file);
                if (existing) return existing.reveal();
                const panel = window.createWebviewPanel('themeArts.editor', theme.name, vscode.ViewColumn.Active,
                    { enableScripts: true, retainContextWhenHidden: true, localResourceRoots: [] });
                panels.set(file, panel);
                const drain = attach(panel, recovery, initial);
                panel.onDidDispose(() => {
                    panels.delete(file);
                    pending.set(file, drain().finally(() => pending.delete(file)));
                });
            } catch (error) {
                void window.showErrorMessage('Theme Arts: ' + String(error));
            }
        }));
    }

    register('themeArts.newTheme', newTheme);
    register('themeArts.openTheme', dir => openTheme(dir, recovery));
}
