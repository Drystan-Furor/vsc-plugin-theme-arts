const fs = require('node:fs/promises'),
    os = require('node:os'),
    path = require('node:path');
const [home, mode] = process.argv.slice(2);
os.homedir = () => home;
const target = path.join(home, 'theme-arts', 'night.json');
const commands = {},
    messages = [],
    errors = [],
    dispose = [];
let view;
const window = {
    showWarningMessage: async () => 'Recover',
    showErrorMessage: (m) => errors.push(m),
    showInformationMessage: () => 'Dark',
    showInputBox: () => 'Night',
    showQuickPick: (items, options) => options.title === 'New Theme' ? items[0] : items.find((x) => x.label === 'Night'),
    showSaveDialog: () => ({
        scheme: 'file',
        fsPath: mode === 'export-original' ? target : path.join(home, 'copy.json')
    }),
    createWebviewPanel: () => ({
        onDidDispose: (f) => dispose.push(f),
        webview: (view = {
            onDidReceiveMessage(f) {
                this.receive = f;
                return { dispose() {} };
            },
            postMessage(m) {
                messages.push(m);
            }
        })
    })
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
require('../../out/extension').activate({
    subscriptions: [],
    globalStorageUri: { fsPath: path.join(home, 'private') }
});
async function run() {
    const open = () => commands['themeArts.openTheme']();
    const send = (kind, data = {}) => view.receive({ kind, session: messages.at(-1)?.session, ...data });
    if (mode.startsWith('new')) {
        await commands['themeArts.newTheme']();
        await send('ready');
        const rename = fs.rename,
            read = fs.readFile;
        fs.rename = async (a, b) => {
            if (b === target) {
                if (mode === 'new-readback') {
                    await rename(a, b);
                    fs.readFile = (file, ...args) =>
                        file === target ? Promise.reject(Error('EIO readback')) : read(file, ...args);
                    return;
                }
                if (mode === 'new-after') {
                    await rename(a, b);
                    process.exit(0);
                }
                if (mode === 'new-before') process.exit(0);
                throw Error('EACCES denied');
            }
            if (mode.startsWith('new-memory')) throw Error('ENOSPC full');
            return rename(a, b);
        };
        const first = send('edit', {
            base: 0,
            id: 1,
            target:
                mode === 'new-tab'
                    ? 'tab.activeBackground'
                    : mode === 'new-custom'
                      ? 'vendor.customAccent'
                      : 'editor.background',
            value: '#172334'
        });
        if (mode === 'new-burst') await send('edit', { base: 1, id: 2, value: '#123456' });
        await first;
        fs.rename = rename;
        fs.readFile = read;
        if (mode === 'new-memory-reopen') {
            dispose.forEach((f) => f());
            await open();
            await send('ready');
        }
    } else {
        await open();
        if (!view) throw Error(JSON.stringify(errors));
        await send('ready');
    }
    const before = messages.at(-1);
    if (mode.endsWith('retry')) await send('retry');
    if (mode.startsWith('export')) await send('export');
    else if (mode === 'recover') await send(mode);
    console.log(JSON.stringify({ before, last: messages.at(-1), errors }));
}
run();
