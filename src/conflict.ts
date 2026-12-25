import { randomUUID } from 'node:crypto';
import * as vscode from 'vscode';
import { filename, persist, readBytes, serialize, Theme } from './library';

export async function compare(panel: vscode.WebviewPanel, dir: string, theme: Theme) {
    let disk: string;
    try {
        disk = (await readBytes(dir, filename(theme.name))).toString();
    } catch (error) {
        disk = 'Original unavailable. ' + String(error);
    }
    const scheme = 'theme-arts-' + randomUUID();
    const draft = serialize(theme).toString();
    const provider = vscode.workspace.registerTextDocumentContentProvider(scheme, {
        provideTextDocumentContent: uri => uri.toString().endsWith('/disk.json') ? disk : draft
    });
    panel.onDidDispose(() => provider.dispose());
    await vscode.commands.executeCommand('vscode.diff', vscode.Uri.parse(scheme + ':/disk.json'),
        vscode.Uri.parse(scheme + ':/draft.json'), theme.name + ' — On disk ↔ Draft');
}

export async function keepBoth(dir: string, theme: Theme) {
    const name = await vscode.window.showInputBox({
        title: 'Keep Both', prompt: 'Name the new theme. The original will stay untouched.',
        value: theme.name + ' Copy',
        validateInput(value) {
            try {
                if (filename(value) === filename(theme.name)) return 'Choose a different name.';
            } catch (error) {
                return String(error);
            }
        }
    });
    if (name === undefined) return;
    const file = filename(name);
    if (file === filename(theme.name)) throw new Error('Choose a different name.');
    const copy = { ...theme, name: name.trim().normalize() };
    await persist(dir, file, copy);
    return copy;
}
