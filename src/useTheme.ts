import { commands, extensions, Memento, window, workspace } from 'vscode';
import { reviewedPackage, Snapshot } from './reviewedPackage';

export async function useTheme(snapshot: Snapshot, state: Memento) {
    const pkg = await reviewedPackage(snapshot, state);
    const { theme, id, version } = pkg;
    const previous = workspace.getConfiguration('workbench').get<string>('colorTheme');
    const install = 'Install from VSIX…';
    const choose = 'Choose Color Theme';
    function installed() {
        const manifest = extensions.getExtension(id)?.packageJSON;
        return manifest?.version === version && manifest.contributes?.themes?.[0]?.label === theme.name &&
            manifest.contributes.themes[0].uiTheme === (theme.type === 'dark' ? 'vs-dark' : 'vs');
    }

    const detail = [
        id + ' v' + version + ' · ' + theme.type, pkg.path,
        'Use Extensions: Install from VSIX… to select this file. Then select ' + theme.name + ' in Preferences: Color Theme.',
        'To switch back, choose ' + previous + '. Color overrides can change the result. Package updates with a higher version.'
    ].join('\n\n');
    let action = await window.showInformationMessage('Use ' + theme.name + ' in VS Code?', { modal: true, detail },
        install, ...(installed() ? [choose] : []));
    if (action === install) {
        await pkg.recheck();
        await commands.executeCommand('workbench.extensions.action.installVSIX');
        if (!installed()) return;
        action = await window.showInformationMessage('Select ' + theme.name + ' in Preferences: Color Theme?', { modal: true }, choose);
    }
    if (action === choose && installed()) await commands.executeCommand('workbench.action.selectTheme');
}
