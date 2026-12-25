const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const vscode = require('vscode');

exports.run = async () => {
    const { workspace, extensions, window, commands } = vscode;
    const dir = process.env.ARTS_TEST_DIR;
    assert(dir && !workspace.workspaceFolders);
    const editor = extensions.all.find(extension => extension.packageJSON.name === 'theme-arts');
    await editor.activate();
    const available = await commands.getCommands();
    for (const { command } of editor.packageJSON.contributes.commands) assert(available.includes(command), command);
    const config = workspace.getConfiguration('workbench');
    const prior = config.inspect('colorTheme').globalValue;
    const settings = path.join(dir, 'profile', 'User', 'settings.json');
    for (const [type, expected] of [['dark', 'rgb(18, 52, 86)'], ['light', 'rgb(255, 238, 221)']]) {
        const ext = extensions.getExtension('testauthor.test-' + type);
        assert.equal(await fs.realpath(path.dirname(ext.extensionPath)), await fs.realpath(path.join(dir, 'themes')));
        const label = ext.packageJSON.contributes.themes[0].label;
        assert.equal(label, 'Arts ' + type);
        const panel = window.createWebviewPanel('sample', 'Theme test', 1, { enableScripts: true, localResourceRoots: [] });
        try {
            await config.update('colorTheme', label, true);
            assert((await fs.readFile(settings, 'utf8')).includes(label));
            await new Promise((resolve, reject) => {
                const timeout = setTimeout(() => reject(Error('Expected editor background ' + expected)), 10000);
                panel.webview.onDidReceiveMessage(color => {
                    if (color === expected) {
                        clearTimeout(timeout);
                        resolve();
                    }
                });
                panel.webview.html = `<body style="background:var(--vscode-editor-background)"><script>
                    const api = acquireVsCodeApi();
                    setInterval(() => api.postMessage(getComputedStyle(document.body).backgroundColor), 100);
                </script>`;
            });
        } finally {
            panel.dispose();
            await config.update('colorTheme', prior, true);
        }
        assert.equal(workspace.getConfiguration('workbench').inspect('colorTheme').globalValue, prior);
    }
    await fs.writeFile(path.join(dir, 'verified.txt'), 'Light and dark applied and restored on VS Code ' + vscode.version);
};
