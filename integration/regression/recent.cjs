const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const home = process.argv[2];
os.homedir = () => home;
const commands = {},
    panels = [],
    names = [],
    modes = [],
    errors = [];
let pick;
const window = {
    showInformationMessage: (_, options) => {
        assert(options.modal);
        return modes.shift();
    },
    showInputBox: () => names.shift(),
    showErrorMessage: (m) => errors.push(m),
    showQuickPick: (items, options) => options.title === 'New Theme' ? items[0] : items.find((x) => x.label === pick),
    createWebviewPanel: (_, title) => {
        const p = {
            title,
            reveal() {},
            onDidDispose(f) {
                const prev = this.close;
                this.close = () => {
                    prev?.();
                    f();
                };
            },
            webview: {
                onDidReceiveMessage(f) {
                    this.send = f;
                    return { dispose() {} };
                },
                postMessage(m) {
                    this.last = m;
                },
                asWebviewUri: (x) => x,
                cspSource: 'local'
            }
        };
        panels.push(p);
        return p;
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
              Uri: { joinPath: () => '' }
          }
        : orig.call(this, id, ...args);
};
const state = path.join(home, 'state.json');
const extension = require('../../out/extension');
extension.activate({
    subscriptions: [],
    globalStorageUri: { fsPath: path.join(home, 'private') },
    globalState: {
        get: (k, fallback) => (fs.existsSync(state) ? JSON.parse(fs.readFileSync(state))[k] : fallback),
        update: async (k, val) => fs.writeFileSync(state, JSON.stringify({ [k]: val }))
    }
});
async function run() {
    const mode = process.argv[3];
    modes.push('Dark');
    names.push(mode);
    await commands['themeArts.newTheme']();
    const v = panels.at(-1).webview;
    await v.send({ kind: 'ready' });
    if (mode === 'write') {
        for (const [base, n] of [1, 2, 3, 4, 5, 6, 7, 3, 8].entries()) {
            if (n === 8) fs.appendFileSync(path.join(home, 'theme-arts', 'write.json'), ' ');
            await v.send({ session: v.last.session, kind: 'edit', id: base + 1, base, value: '#00000' + n });
        }
    }
    console.log(JSON.stringify(v.last.recent ?? []));
}
run();
