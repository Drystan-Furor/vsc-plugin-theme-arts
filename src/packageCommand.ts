import { digest, Receipt } from './reviewedPackage';
import { randomUUID } from 'node:crypto';
import * as fs from 'node:fs/promises';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { Memento, Uri, window } from 'vscode';
import { filename } from './library';
import { fields, Listing, problem, readme, reviewTheme } from './listing';
import { build } from './packageTheme';

async function chooseLicense() {
    const choice = await window.showQuickPick(['All rights reserved', 'Choose a local license file…'], {
        title: 'Choose a license for this theme'
    });
    if (!choice) return;
    if (choice === 'All rights reserved') return { label: choice, text: choice + '.\n' };
    const [uri] = await window.showOpenDialog({ title: 'Choose the reviewed plain-text license', canSelectMany: false }) ?? [];
    if (!uri) return;
    if (uri.scheme !== 'file') throw new Error('Choose a local license file.');
    const stat = await fs.lstat(uri.fsPath);
    if (!stat.isFile() || stat.size > 128 * 1024) throw new Error('Choose a regular text license up to 128 KiB.');
    const text = new TextDecoder('utf-8', { fatal: true }).decode(await fs.readFile(uri.fsPath));
    if (!text.trim() || text.includes('\0')) throw new Error('Choose a nonempty UTF-8 text license.');
    return { label: uri.fsPath, text };
}

export async function packageTheme(snapshot: () => Promise<Buffer>, state: Memento) {
    const bytes = await snapshot();
    const theme = reviewTheme(bytes);
    const key = 'listing.' + filename(theme.name);
    const listing = {
        publisher: '', name: theme.name.toLowerCase().replace(/\s+/g, '-'), displayName: theme.name,
        description: theme.name + ' color theme for VS Code.', version: '0.1.0', ...state.get<Partial<Listing>>(key)
    };
    for (const field of Object.keys(fields) as (keyof Listing)[]) {
        const value = await window.showInputBox({
            title: 'Package Theme', value: listing[field],
            prompt: field === 'publisher'
                ? 'Publisher ID · [Find or create your Marketplace publisher](https://marketplace.visualstudio.com/manage). Use local-preview for local testing.'
                : fields[field],
            validateInput: input => problem(field, input)
        });
        if (value === undefined) return;
        listing[field] = value;
    }
    const license = await chooseLicense();
    if (!license) return;
    const id = listing.publisher + '.' + listing.name;
    const uri = await window.showSaveDialog({
        title: 'Export to a new VSIX', filters: { 'VS Code extension': ['vsix'] },
        defaultUri: Uri.file(join(homedir(), id + '-' + listing.version + '.vsix'))
    });
    if (!uri) return;
    if (uri.scheme !== 'file' || !/\.vsix$/i.test(uri.fsPath)) throw new Error('Choose a local .vsix file.');
    const detail = [
        id + ' v' + listing.version, 'Theme · ' + theme.name + ' (' + theme.type + ')',
        'License · ' + license.label, 'Export · ' + uri.fsPath, 'README', readme(theme, listing),
        'Review these public details for private information. Nothing will be uploaded.'
    ].join('\n');
    if (await window.showInformationMessage('Package this saved theme?', { modal: true, detail }, 'Package') !== 'Package') return;
    const archive = await build(bytes, listing, license.text);
    await state.update(key, listing);
    const receipt: Receipt = { id, version: listing.version, path: uri.fsPath, digest: digest(archive), revision: digest(bytes) };
    const temp = join(dirname(uri.fsPath), '.' + randomUUID() + '.tmp');
    try {
        await fs.writeFile(temp, archive, { flag: 'wx', mode: 0o600 });
        if (!(await fs.readFile(temp)).equals(archive)) throw new Error('VSIX export verification failed.');
        if (!(await snapshot()).equals(bytes)) throw new Error('Theme changed. Review the new revision before packaging.');
        await fs.link(temp, uri.fsPath);
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'EEXIST') throw new Error('File exists. Choose a new filename.');
        throw error;
    } finally {
        await fs.rm(temp, { force: true });
    }
    await state.update('latest.' + filename(theme.name), receipt);
    void window.showInformationMessage('Verified ' + theme.name + ' v' + listing.version + ' · ' + uri.fsPath + '. Use Theme in VS Code or click Publish theme to marketplace in your theme tab.');
}
