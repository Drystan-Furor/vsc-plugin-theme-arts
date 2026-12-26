const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'arts-'));
// Resolve Playwright's browser cache before redirecting the extension's home.
const { chromium } = require('playwright');
os.homedir = () => home;
test.after(() => fs.rmSync(home, { recursive: true, force: true }));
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
const extension = require('../../out/extension');
extension.activate({ subscriptions: [], globalStorageUri: { fsPath: path.join(home, 'private') } });
async function setup(t, name, mode = 'Dark') {
    modes.push(mode);
    names.push(name);
    await commands['themeArts.newTheme']();
    const v = panels.at(-1).webview;
    const browser = await chromium.launch();
    t.after(() => browser.close());
    const page = await browser.newPage({ viewport: { width: 1250, height: 800 } });
    page.setDefaultTimeout(5000);
    page.on('pageerror', (err) => assert.fail(err));
    await page.evaluate(() => {
        window.sent = [];
        window.acquireVsCodeApi = () => ({ postMessage: (m) => sent.push(m) });
    });
    const reply = (m) => page.evaluate((data) => window.dispatchEvent(new MessageEvent('message', { data })), m);
    await page.setContent(v.html);
    await v.send({ kind: 'ready' });
    await reply(v.last);
    return { page, v, reply };
}

async function openTheme(name) {
    pick = name;
    await commands['themeArts.openTheme']();
}
module.exports = { window, setup, home, panels, openTheme, modes, names, commands };
