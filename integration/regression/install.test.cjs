const test = require('node:test'),
    assert = require('node:assert/strict');
const fs = require('node:fs'),
    os = require('node:os'),
    path = require('node:path');
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'arts-'));
os.homedir = () => home;
test.after(() => fs.rmSync(home, { recursive: true, force: true }));
const calls = [],
    answers = [],
    details = [];
let installed = false;
const commands = {},
    errors = [],
    state = new Map();
let panel,
    clean = true,
    output = path.join(home, 'theme.vsix'),
    onReview;
const window = {
    showInformationMessage: (_, options, ...items) => {
        if (options?.modal && items.includes('Install from VSIX…')) {
            details.push(options.detail);
            return answers.shift();
        }
        return items.includes('Package') ? 'Package' : 'Dark';
    },
    showInputBox: (options) => (options.title === 'New Theme' ? 'Night' : options.value || 'Studio'),
    showQuickPick: (items) => items[0],
    showErrorMessage: (m) => errors.push(m),
    showSaveDialog: () => ({ scheme: 'file', fsPath: output }),
    createWebviewPanel: () =>
        (panel = {
            active: true,
            onDidDispose() {},
            webview: {
                onDidReceiveMessage(f) {
                    this.send = f;
                    return { dispose() {} };
                },
                postMessage(m) {
                    if (m.kind === 'packageCheck') this.send({ ...m, clean });
                    else this.last = m;
                    return Promise.resolve(true);
                }
            }
        })
};
const Module = require('node:module'),
    orig = Module._load;
Module._load = function (id, ...args) {
    return id === 'vscode'
        ? {
              window,
              workspace: { getConfiguration: () => ({ get: () => 'Old Theme' }) },
              extensions: {
                  getExtension: () =>
                      installed
                          ? {
                                packageJSON: {
                                    version: '0.1.0',
                                    contributes: { themes: [{ label: 'Night', uiTheme: 'vs-dark' }] }
                                }
                            }
                          : undefined
              },
              commands: { executeCommand: (id) => calls.push(id), registerCommand: (id, f) => (commands[id] = f) },
              ViewColumn: { Active: 1 },
              Uri: { file: (fsPath) => ({ fsPath }) }
          }
        : orig.call(this, id, ...args);
};
require('../../out/extension').activate({
    subscriptions: [],
    globalStorageUri: { fsPath: path.join(home, 'private') },
    globalState: { get: (k) => state.get(k), update: (k, v) => state.set(k, v) }
});
test('TA-14 guide, cancel, verify installed version and reject tampered package', async () => {
    await commands['themeArts.newTheme']();
    await panel.webview.send({ kind: 'ready' });
    await commands['themeArts.packageTheme']();
    const use = commands['themeArts.useTheme'];
    await use();
    assert.deepEqual(calls, []);
    assert.match(details[0], /Old Theme/);
    answers.push('Install from VSIX…');
    await use();
    assert.deepEqual(calls, ['workbench.extensions.action.installVSIX']);
    installed = true;
    answers.push('Choose Color Theme');
    await use();
    assert.equal(calls.at(-1), 'workbench.action.selectTheme');
    fs.appendFileSync(output, 'changed');
    await use();
    assert.match(errors.pop(), /changed/);
    assert.equal(calls.length, 2);
});
