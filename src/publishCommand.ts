import { env, Memento, Uri, window, workspace } from 'vscode';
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
    const detail = [
        pkg.id + ' v' + pkg.version, pkg.path,
        'Microsoft identity and tenant have not been verified. The account must have permission to publish under ' + publisher + '.',
        ...(enabled ? [
            'Review these files before manually uploading the VSIX at https://marketplace.visualstudio.com/manage.',
            ...await packageFiles(await pkg.recheck()), 'SHA-256 · ' + pkg.digest,
            'Opening the manager sends no package. You choose the file and submit it in your browser.'
        ] : [
            'Live publishing is disabled. To enable manual publishing in a trusted window, open User Settings and search for themeArts.enableMarketplacePublishing.'
        ])
    ].join('\n');
    const start = 'Review local rehearsal';
    const open = 'Open Marketplace Manager';
    const title = enabled ? 'Publish Theme · Manual upload' : 'Publish Theme · Offline only';
    const choice = await window.showInformationMessage(title, { modal: true, detail }, start, ...(enabled ? [open] : []));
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
