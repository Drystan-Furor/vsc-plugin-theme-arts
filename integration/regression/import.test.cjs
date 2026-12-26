const test = require('node:test'),
    assert = require('node:assert/strict');
const fs = require('node:fs'),
    path = require('node:path'),
    os = require('node:os');
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'arts-import-'));
os.homedir = () => home;
const source = path.join(home, 'export.json'),
    dir = path.join(home, 'theme-arts');
const commands = {},
    errors = [],
    warnings = [],
    names = [],
    modes = [],
    panels = [];
const window = {
    showErrorMessage: (m) => errors.push(m),
    showWarningMessage: (m) => warnings.push(m),
    showOpenDialog: async () => [{ scheme: 'file', fsPath: source }],
    showInputBox: async () => names.shift(),
    showInformationMessage: async () => modes.shift(),
    showQuickPick: async (items) => items.find((x) => x.label === 'Concept'),
    createWebviewPanel: (_, title) => {
        const dispose = [];
        const panel = {
            title,
            onDidDispose: (f) => dispose.push(f),
            dispose: () => dispose.forEach((f) => f()),
            webview: {
                onDidReceiveMessage(f) {
                    this.receive = f;
                    return { dispose() {} };
                },
                postMessage(m) {
                    this.last = m;
                }
            }
        };
        panels.push(panel);
        return panel;
    }
};
const Module = require('node:module'),
    orig = Module._load;
Module._load = function (id, ...args) {
    return id === 'vscode'
        ? {
              window,
              commands: { registerCommand: (id, f) => (commands[id] = f) },
              ViewColumn: { Active: 1 },
              Uri: { file: (fsPath) => ({ fsPath }) }
          }
        : orig.call(this, id, ...args);
};
const extension = require('../../out/extension');
extension.activate({ subscriptions: [], globalStorageUri: { fsPath: path.join(home, 'private') } });
test.after(async () => {
    await extension.deactivate();
    fs.rmSync(home, { recursive: true, force: true });
});
async function run(data) {
    const bytes = Buffer.isBuffer(data) ? data : Buffer.from(typeof data === 'string' ? data : JSON.stringify(data));
    fs.writeFileSync(source, bytes);
    errors.length = warnings.length = 0;
    await commands['themeArts.importTheme']();
    assert.deepEqual(fs.readFileSync(source), bytes);
    return bytes;
}
test('TA-05 Concept equivalent imports, edits and reopens losslessly', async () => {
    const original = {
        name: 'Concept',
        type: 'dark',
        semanticHighlighting: true,
        colors: {
            'editor.background': '#1e1e1e',
            'tab.activeBackground': '#1e1e1e',
            'activityBar.inactiveForeground': '#ffffff66',
            'sideBarSectionHeader.background': '#00000000',
            ...Object.fromEntries(Array.from({ length: 242 }, (_, i) => ['custom.' + i, '#AaBbCc']))
        },
        tokenColors: Array.from({ length: 241 }, (_, i) => ({
            name: 'Repeated',
            scope: i < 183 ? 'a, b' : ['a', 'b'],
            settings: { foreground: '#123456', fontStyle: i % 2 ? 'normal' : '' }
        })),
        semanticTokenColors: {
            enumMember: { foreground: '#ff00ff' },
            'variable.constant': { bold: false },
            'variable.defaultLibrary': '#abcdef'
        },
        custom: { extra: ['x', 'y'] }
    };
    const bytes = await run(original);
    assert.deepEqual(errors, []);
    const file = path.join(dir, 'concept.json');
    assert.deepEqual(JSON.parse(fs.readFileSync(file)), original);
    const panel = panels.at(-1),
        v = panel.webview;
    await v.receive({ kind: 'ready' });
    await v.receive({ kind: 'edit', session: v.last.session, id: 1, base: 0, value: '#172334' });
    panel.dispose();
    await commands['themeArts.openTheme']();
    const reopened = panels.at(-1).webview;
    await reopened.receive({ kind: 'ready' });
    assert.equal(reopened.last.value, '#172334');
    original.colors['editor.background'] = '#172334';
    assert.deepEqual(JSON.parse(fs.readFileSync(file)), original);
    assert.deepEqual(fs.readFileSync(source), bytes);
    assert.match(warnings.join(' '), /style/i);
    await reopened.receive({ kind: 'undo', session: reopened.last.session, id: 1, base: 0 });
    assert.deepEqual(JSON.parse(fs.readFileSync(file)), JSON.parse(bytes));
    assert.deepEqual(fs.readFileSync(source), bytes);
});
for (const [data, reason] of [
    ['{\n "name":"Test","type":"dark","colors":{"x":"#abc","\\u0078":"#def"}}', /duplicate.*line 2.*column/i],
    ['{"name":"Test","type":"dark",}', /trailing comma.*line 1.*column/i],
    ['{ // bad\n"name":"Test","type":"dark"}', /comment.*line 1.*column/i],
    ['{\n"name":}', /line 2.*column/i],
    [{ include: './relative.json' }, /include/],
    [{ tokenColors: './file' }, /tokenColors/],
    [{ type: 'hcDark' }, /type/],
    [{ name: 12 }, /name/],
    [{ colors: [] }, /colors/],
    [{ colors: { 'editor.background': 'xyz' } }, /colors.*editor.background/],
    [{ semanticHighlighting: 0 }, /semanticHighlighting/],
    [{ tokenColors: [{ scope: [1], settings: {} }] }, /tokenColors\[0\].scope/],
    [{ tokenColors: [{ settings: { foreground: 5 } }] }, /tokenColors\[0\].settings.foreground/],
    [{ semanticTokenColors: { foo: { bold: 'no' } } }, /semanticTokenColors.*foo.*bold/],
    [Buffer.from([255]), /UTF-8/i],
    [Buffer.alloc(4194305), /4 MiB/],
    ['['.repeat(5000) + ']'.repeat(5000), /depth/i],
    ['{"extra":1e500}', /number/i],
    [[], /object/i]
])
    test('TA-05 reject ' + reason, async () => {
        const before = fs.readdirSync(dir);
        await run(data);
        assert.match(errors.join(' '), reason);
        assert.deepEqual(fs.readdirSync(dir), before);
    });
test('TA-05 cancellation leaves no copy', async () => {
    const before = fs.readdirSync(dir);
    await run({ name: 'Cancelled' });
    await run({ type: 'light' });
    assert.deepEqual(fs.readdirSync(dir), before);
});
test('TA-05 fill only missing fields and preserve absent collections', async () => {
    names.push('Sparse');
    modes.push('Light');
    await run({ extra: true });
    assert.deepEqual(errors, []);
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir, 'sparse.json'))), {
        name: 'Sparse',
        type: 'light',
        extra: true
    });
    const v = panels.at(-1).webview;
    await v.receive({ kind: 'ready' });
    await v.receive({ kind: 'edit', session: v.last.session, id: 1, base: 0, value: '#123456' });
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir, 'sparse.json'))), {
        name: 'Sparse',
        type: 'light',
        extra: true,
        colors: { 'editor.background': '#123456' }
    });
});
test('TA-05 unsafe name and collision prompt for a safe independent name', async () => {
    const existing = path.join(dir, 'concept.json'),
        old = fs.readFileSync(existing);
    names.push('Concept', 'Copy');
    await run({ name: '../Escape', type: 'dark', colors: { 'extension.color': '#fff' } });
    assert.deepEqual(errors, []);
    assert.deepEqual(fs.readFileSync(existing), old);
    assert.equal(JSON.parse(fs.readFileSync(path.join(dir, 'copy.json'))).name, 'Copy');
    assert.match(warnings.join(' '), /color/i);
});
test('TA-05 edit back to original value preserves inert metadata and ordered rules', async () => {
    const raw =
        '{"name":"Inert","type":"light","colors":{"editor.background":"#ffffff"},"__proto__":{"custom":true},"tokenColors":[{"settings":{"fontStyle":"normal"}}],"semanticTokenColors":{"a":"#fff"}}';
    await run(raw);
    assert.deepEqual(errors, []);
    const v = panels.at(-1).webview;
    await v.receive({ kind: 'ready' });
    for (const [base, value] of ['#172334', '#ffffff'].entries())
        await v.receive({ kind: 'edit', session: v.last.session, id: base + 1, base, value });
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir, 'inert.json'))), JSON.parse(raw));
    assert.equal({}.custom, undefined);
    assert.equal(fs.readFileSync(source, 'utf8'), raw);
});
test('TA-05 cancelled picker and remote URI never open a panel', async () => {
    const n = panels.length;
    window.showOpenDialog = async () => undefined;
    await commands['themeArts.importTheme']();
    assert.equal(panels.length, n);
    window.showOpenDialog = async () => [{ scheme: 'https', fsPath: source }];
    await commands['themeArts.importTheme']();
    assert.match(errors.join(' '), /local JSON/);
    assert.equal(panels.length, n);
});
