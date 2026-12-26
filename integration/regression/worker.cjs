const os = require('node:os'),
    path = require('node:path');
const [home, name, choice] = process.argv.slice(2);
os.homedir = () => home;
let view,
    last,
    prompts = [],
    dispose = [],
    diff,
    provider;
const commands = {};
const window = {
    showErrorMessage: (m) => {
        throw Error(m);
    },
    showWarningMessage: async (m, opts, action) => {
        prompts.push(m);
        return choice === 'yes' ? action : undefined;
    },
    showInputBox: async () => name + ' Copy',
    showQuickPick: (items) => items.find((x) => x.label === name),
    createWebviewPanel: () => ({
        dispose() {
            dispose.forEach((f) => f());
        },
        onDidDispose: (f) => dispose.push(f),
        webview: (view = {
            onDidReceiveMessage(f) {
                this.receive = f;
                return { dispose() {} };
            },
            postMessage(m) {
                last = m;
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
              commands: {
                  registerCommand: (id, f) => (commands[id] = f),
                  executeCommand: async (id, a, b) =>
                      (diff = [
                          id,
                          await provider.provideTextDocumentContent(a),
                          await provider.provideTextDocumentContent(b)
                      ])
              },
              workspace: { registerTextDocumentContentProvider: (scheme, p) => (provider = p) },
              ViewColumn: { Active: 1 },
              Uri: { parse: (s) => new URL(s) }
          }
        : orig.call(this, id, ...args);
};
const extension = require('../../out/extension');
extension.activate({ subscriptions: [], globalStorageUri: { fsPath: path.join(home, 'private') } });
process.on('message', async (kind) => {
    if (kind === 'ready') await commands['themeArts.openTheme']();
    if (kind === 'shutdown') await extension.deactivate?.();
    else if (kind === 'close') dispose.forEach((f) => f());
    else
        await view.receive({
            kind,
            session: last?.session,
            id: 1,
            base: 0,
            value: choice === 'yes' ? '#123456' : '#456789'
        });
    process.send({ ...last, prompts, diff });
});
