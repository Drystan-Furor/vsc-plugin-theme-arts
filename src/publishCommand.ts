import { Memento, window } from 'vscode';
import { reviewedPackage, Snapshot } from './reviewedPackage';
import { packagingTool } from './packageTheme';

export async function publishTheme(snapshot: Snapshot, state: Memento) {
    const pkg = await reviewedPackage(snapshot, state);
    await packagingTool();
    const publisher = pkg.id.split('.')[0];
    const detail = [
        pkg.id + ' v' + pkg.version, pkg.path,
        'Local checks passed for the saved theme, VSIX, Node 22+ and vsce 4.1.1.',
        'Microsoft identity and tenant have not been verified. The account must have permission to publish under ' + publisher + '.',
        'Live publishing is disabled pending human verification. No sign-in or upload will occur.'
    ].join('\n\n');
    await window.showInformationMessage('Publish Theme · Offline only', { modal: true, detail });
}
