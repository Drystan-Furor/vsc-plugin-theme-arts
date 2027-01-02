const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const vscode = require('vscode');

exports.run = async () => {
    const { workspace, extensions, window, commands } = vscode;
    const dir = process.env.ARTS_TEST_DIR;
    assert(dir && !workspace.workspaceFolders);
    const editor = extensions.getExtension('arts-ict.theme-arts');
    assert(editor, 'Theme Arts VSIX missing from test profile');
    assert.equal(await fs.realpath(path.dirname(editor.extensionPath)), await fs.realpath(path.join(dir, 'themes')));
    await editor.activate();
    const available = await commands.getCommands();
    for (const { command } of editor.packageJSON.contributes.commands) assert(available.includes(command), command);
    assert(available.includes('themeArts.restoreTheme'), 'TA-18 Restore command missing');
    if (process.env.ARTS_TEST_PHASE === 'initial') await commands.executeCommand('themeArts.restoreTheme');
    const config = workspace.getConfiguration('workbench');
    const prior = config.inspect('colorTheme').globalValue;
    const settings = path.join(dir, 'profile', 'User', 'settings.json');
    async function checkBackground(expected) {
        const panel = window.createWebviewPanel('sample', 'Theme test', 1, { enableScripts: true, localResourceRoots: [] });
        try {
            await new Promise((resolve, reject) => {
                let last = 'no webview message';
                const timeout = setTimeout(() => reject(Error(
                    `${process.env.ARTS_TEST_PHASE}: expected editor background ${expected}, got ${last} ` +
                    `(theme: ${read('workbench.colorTheme')}, panel visible: ${panel.visible})`
                )), 10000);
                panel.webview.onDidReceiveMessage(color => {
                    last = color;
                    if (color === expected) {
                        clearTimeout(timeout);
                        resolve();
                    }
                });
                panel.webview.html = `<body style="background:var(--vscode-editor-background)"><script>
                    const api = acquireVsCodeApi();
                    const sample = () => api.postMessage(getComputedStyle(document.body).backgroundColor);
                    sample();
                    setInterval(sample, 100);
                </script>`;
            });
        } finally {
            panel.dispose();
        }
    }
    const { ThemeSession } = require('../out/themeSession');
    const storage = path.join(dir, 'session');
    const read = key => workspace.getConfiguration().inspect(key).globalValue;
    const colors = { 'statusBar.background': '#123abc' };
    if (process.env.ARTS_TEST_PHASE === 'restart') {
        const restarted = new ThemeSession(storage);
        await restarted.restore();
        assert.equal(read('workbench.colorTheme'), 'Theme Arts Dark');
        assert.equal(read('workbench.colorCustomizations')['[Theme Arts Dark]']['editor.background'], '#345678');
        await checkBackground('rgb(52, 86, 120)');
        assert.equal(read('editor.tokenColorCustomizations')['[Theme Arts Dark]'].textMateRules[0].scope, 'comment');
        assert.equal(read('editor.semanticTokenColorCustomizations')['[Theme Arts Dark]'].rules.variable, '#abcdef');
        await restarted.apply(Buffer.from(JSON.stringify({ type: 'light', name: 'Trial' })), 'session');
        await restarted.restorePrevious();
        await checkBackground('rgb(52, 86, 120)');
        await restarted.restorePrevious();
        assert.equal(read('workbench.colorTheme'), 'Arts light');
        assert.deepEqual(read('workbench.colorCustomizations'), colors);
        assert.equal(read('editor.tokenColorCustomizations'), undefined);
        assert.equal(read('editor.semanticTokenColorCustomizations'), undefined);
        await checkBackground('rgb(255, 238, 221)');
        assert.match(await restarted.restorePrevious(), /No .*theme/i);
        await restarted.apply(Buffer.from(JSON.stringify({ type: 'light', name: 'Saved' })), 'settings');
        await config.update('colorTheme', 'Arts dark', true);
        await restarted.restorePrevious();
        assert.equal(read('workbench.colorTheme'), 'Arts dark');
        assert.deepEqual(read('workbench.colorCustomizations'), colors);
        await fs.writeFile(path.join(dir, 'verified.txt'), 'Settings persisted across restart and restored on VS Code ' + vscode.version);
        return;
    }
    for (const [type, expected] of [['dark', 'rgb(18, 52, 86)'], ['light', 'rgb(255, 238, 221)']]) {
        const ext = extensions.getExtension('testauthor.test-' + type);
        assert.equal(await fs.realpath(path.dirname(ext.extensionPath)), await fs.realpath(path.join(dir, 'themes')));
        const label = ext.packageJSON.contributes.themes[0].label;
        assert.equal(label, 'Arts ' + type);
        try {
            await config.update('colorTheme', label, true);
            assert((await fs.readFile(settings, 'utf8')).includes(label));
            await checkBackground(expected);
        } finally {
            await config.update('colorTheme', prior, true);
        }
        assert.equal(workspace.getConfiguration('workbench').inspect('colorTheme').globalValue, prior);
    }
    // TA-17 uses the profile only for the lifetime of the editor session.
    const session = new ThemeSession(storage);
    await config.update('colorCustomizations', colors, true);
    const apply = (type, color, target = session, mode = 'session') => target.apply(Buffer.from(JSON.stringify({
        type, name: 'Session', colors: { 'editor.background': color },
        tokenColors: [{ scope: 'comment', settings: { foreground: '#112233' } }],
        semanticHighlighting: true, semanticTokenColors: { variable: '#abcdef' }
    })), mode);
    await apply('dark', '#123456');
    await checkBackground('rgb(18, 52, 86)');
    const other = new ThemeSession(storage);
    await other.restore();
    await assert.rejects(other.apply(Buffer.from(JSON.stringify({ type: 'dark', name: 'Other' })), 'session'), /Another window/);
    await apply('dark', '#345678');
    await checkBackground('rgb(52, 86, 120)');
    assert.equal(read('workbench.colorCustomizations')['[Theme Arts Dark]']['editor.background'], '#345678');
    await apply('light', '#ffeedd');
    await checkBackground('rgb(255, 238, 221)');
    assert.equal(read('workbench.colorTheme'), 'Theme Arts Light');
    assert.equal(read('editor.tokenColorCustomizations')['[Theme Arts Light]'].textMateRules[0].scope, 'comment');
    assert.equal(read('editor.semanticTokenColorCustomizations')['[Theme Arts Light]'].rules.variable, '#abcdef');
    // Simulate process loss after a write. Only the on-disk recovery record survives.
    await session.lock.release();
    await other.restore();
    assert.equal(read('workbench.colorTheme'), prior);
    assert.deepEqual(read('workbench.colorCustomizations'), colors);
    assert.equal(read('editor.tokenColorCustomizations'), undefined);
    assert.equal(read('editor.semanticTokenColorCustomizations'), undefined);
    const fresh = new ThemeSession(storage);
    await fresh.apply(Buffer.from(JSON.stringify({ type: 'dark', name: 'New' })), 'session');
    await config.update('colorTheme', 'Arts light', true);
    await fresh.restorePrevious();
    assert.equal(read('workbench.colorTheme'), 'Arts light');

    // TA-18 Restore returns to the first baseline, even when queued behind another Apply.
    await apply('dark', '#123456', fresh);
    await Promise.all([apply('light', '#654321', fresh), fresh.restorePrevious()]);
    assert.equal(read('workbench.colorTheme'), 'Arts light');
    await checkBackground('rgb(255, 238, 221)');
    assert.deepEqual(read('workbench.colorCustomizations'), colors);
    assert.equal(read('editor.tokenColorCustomizations'), undefined);
    assert.equal(read('editor.semanticTokenColorCustomizations'), undefined);
    assert.match(await fresh.restorePrevious(), /No .*theme/i);
    assert.equal(read('workbench.colorTheme'), 'Arts light');
    // TA-28 A persistent choice made during a session replaces only the selected base.
    await apply('light', '#654321', fresh);
    await apply('dark', '#345678', fresh, 'settings');
    // Clicking twice must not replace the only undo point with the same design.
    await apply('dark', '#345678', fresh, 'settings');
    await fresh.restore();
    assert.equal(read('workbench.colorTheme'), 'Theme Arts Dark');
    assert.equal(read('workbench.colorCustomizations')['[Theme Arts Light]'], undefined);
    await checkBackground('rgb(52, 86, 120)');
};
