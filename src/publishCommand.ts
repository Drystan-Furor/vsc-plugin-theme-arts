import { commands, env, Memento, Uri, window, workspace } from 'vscode';
import { release } from './marketplace';
import { rehearse } from './rehearsal';
import { digest, packageFiles, PackageRequired, reviewedPackage, Snapshot } from './reviewedPackage';
import { packagingTool } from './packageTheme';

function marketplaceEnabled() {
    return workspace.isTrusted && workspace.getConfiguration('themeArts')
        .inspect<boolean>('enableMarketplacePublishing')?.globalValue === true;
}

export async function publishTheme(snapshot: Snapshot, state: Memento) {
    let pkg;
    try {
        pkg = await reviewedPackage(snapshot, state);
    } catch (error) {
        if (!(error instanceof PackageRequired)) throw error;
        const pack = 'Package Theme';
        const choice = await window.showInformationMessage('Package your theme before publishing', {
            modal: true,
            detail: error.message + '\n\nCreate a local VSIX with your publisher ID, listing details and license. ' +
                'Then click Publish theme to marketplace again to enter your access token and review the release. Nothing is uploaded during packaging.'
        }, pack);
        if (choice === pack) await commands.executeCommand('themeArts.packageTheme');
        return;
    }
    await packagingTool();
    const publisher = pkg.id.split('.')[0];
    const enabled = marketplaceEnabled();
    const publish = 'Publish theme to marketplace';
    const enable = 'Enable and continue';
    const detail = [
        pkg.id + ' v' + pkg.version, pkg.path,
        'Publisher · ' + publisher,
        ...(enabled ? [
            'Direct publishing checks your access and asks for final confirmation before sending this VSIX to the public Marketplace.',
            ...await packageFiles(await pkg.recheck()), 'SHA-256 · ' + pkg.digest,
            'Open Marketplace Manager is an alternative for manual uploads in your browser.'
        ] : [
            'Live publishing is disabled.',
            workspace.isTrusted
                ? 'Enable and continue turns on Marketplace publishing on this machine and opens a masked token prompt. ' +
                    'You will review the release before any upload. You can turn this off in User Settings under themeArts.enableMarketplacePublishing.'
                : 'Restricted Mode allows offline rehearsal only. Open your theme in a trusted VS Code window to publish.'
        ])
    ].join('\n');
    const start = 'Review local rehearsal';
    const open = 'Open Marketplace Manager';
    const actions = enabled ? [publish, open] : workspace.isTrusted ? [enable] : [];
    const choice = await window.showInformationMessage(publish, { modal: true, detail }, ...actions, start);
    if (choice === enable && !enabled && workspace.isTrusted) {
        await workspace.getConfiguration('themeArts').update('enableMarketplacePublishing', true, true);
    }
    if ((enabled && choice === publish) || (!enabled && choice === enable)) {
        const checkEnabled = () => {
            if (!marketplaceEnabled()) throw new Error('Marketplace publishing is disabled.');
        };
        checkEnabled();
        const token = await window.showInputBox({
            password: true, ignoreFocusOut: true, title: 'Marketplace access for ' + publisher,
            placeHolder: 'Paste your Azure DevOps personal access token (PAT)',
            prompt: '[Create a token](https://code.visualstudio.com/api/working-with-extensions/publishing-extension#get-a-personal-access-token) ' +
                'for All accessible organizations with Marketplace (Manage). Press Enter to verify access. The token is used once and never saved.'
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
