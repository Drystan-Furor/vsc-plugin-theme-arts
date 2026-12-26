import { env, Memento, Uri, window, workspace } from 'vscode';
import { release } from './marketplace';
import { rehearse } from './rehearsal';
import { digest, packageFiles, reviewedPackage, Snapshot } from './reviewedPackage';
import { packagingTool } from './packageTheme';

function marketplaceEnabled() {
    return workspace.isTrusted && workspace.getConfiguration('themeArts')
        .inspect<boolean>('enableMarketplacePublishing')?.globalValue === true;
}

export async function publishTheme(snapshot: Snapshot, state: Memento) {
    const pkg = await reviewedPackage(snapshot, state);
    await packagingTool();
    const publisher = pkg.id.split('.')[0];
    const enabled = marketplaceEnabled();
    const publish = 'Publish theme to marketplace';
    const detail = [
        pkg.id + ' v' + pkg.version, pkg.path,
        'Publisher · ' + publisher,
        ...(enabled ? [
            'Direct publishing checks your access and asks for final confirmation before sending this VSIX to the public Marketplace.',
            ...await packageFiles(await pkg.recheck()), 'SHA-256 · ' + pkg.digest,
            'Open Marketplace Manager is an alternative for manual uploads in your browser.'
        ] : [
            'Live publishing is disabled. To enable publishing in a trusted window, open User Settings and search for themeArts.enableMarketplacePublishing.'
        ])
    ].join('\n');
    const start = 'Review local rehearsal';
    const open = 'Open Marketplace Manager';
    const title = enabled ? 'Publish theme to marketplace' : 'Publish Theme · Offline only';
    const choice = await window.showInformationMessage(title, { modal: true, detail }, ...(enabled ? [publish, open] : []), start);
    if (enabled && choice === publish) {
        const checkEnabled = () => {
            if (!marketplaceEnabled()) throw new Error('Marketplace publishing is disabled.');
        };
        checkEnabled();
        const token = await window.showInputBox({
            password: true, title: 'Marketplace access for ' + publisher,
            prompt: 'Azure DevOps personal access token · All accessible organizations · Marketplace (Manage). Used only for this release.'
        });
        if (!token?.trim()) return;
        const result = await release(pkg, state, token.trim(), checkEnabled, async detail => {
            const submit = 'Publish publicly';
            return await window.showInformationMessage('Publish this theme publicly?', { modal: true, detail }, submit) === submit;
        });
        void window.showInformationMessage(result);
        return;
    }
    if (enabled && choice === open) {
        await pkg.recheck();
        if (!marketplaceEnabled()) throw new Error('Marketplace publishing is disabled.');
        if (!await env.openExternal(Uri.parse('https://marketplace.visualstudio.com/manage'))) {
            throw new Error('Could not open Marketplace Manager. Your VSIX remains local.');
        }
        return;
    }
    if (choice !== start) return;

    const result = await rehearse(pkg, state, {
        access: async () => ({
            publisher, account: 'author@example.invalid', tenant: 'local simulation',
            canPublish: true, expires: Date.now() + 60000
        }),
        lookup: async () => 'absent',
        submit: async bytes => digest(bytes) === pkg.digest ? 'accepted' : 'rejected'
    }, async review => {
        const run = 'Simulate Publish';
        return await window.showInformationMessage('Review local rehearsal', { modal: true, detail: review }, run) === run;
    });
    void window.showInformationMessage(result);
}
