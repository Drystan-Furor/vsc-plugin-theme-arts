const test = require('node:test'),
    assert = require('node:assert/strict');
const fs = require('node:fs'),
    os = require('node:os'),
    path = require('node:path');
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'arts-'));
// Resolve Playwright's browser cache before redirecting the extension's home.
const { chromium } = require('playwright');
os.homedir = () => home;
test.after(() => fs.rmSync(home, { recursive: true, force: true }));
const commands = {},
    errors = [],
    state = new Map();
let panel,
    clean = true,
    output = path.join(home, 'theme.vsix'),
    onReview;
const window = {
    showInformationMessage: (_, options, ...items) => {
        if (items.includes('Package')) onReview?.();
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
              commands: { registerCommand: (id, f) => (commands[id] = f) },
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
test('TA-13 active editor rejects pending and stale revisions, no clobber and local receipt', async () => {
    await commands['themeArts.newTheme']();
    await panel.webview.send({ kind: 'ready' });
    const pack = commands['themeArts.packageTheme'];
    assert.equal(typeof pack, 'function');
    clean = false;
    await pack();
    assert.match(errors.pop(), /finish|pending/i);
    assert(!fs.existsSync(output));
    clean = true;
    await pack();
    assert.deepEqual(errors, []);
    const bytes = fs.readFileSync(output);
    assert(
        [...state.values()].some(
            (v) => v.digest === require('node:crypto').createHash('sha256').update(bytes).digest('hex')
        )
    );
    await pack();
    assert.deepEqual(fs.readFileSync(output), bytes);
    assert.match(errors.pop(), /exist|new filename/i);
    output = path.join(home, 'new.vsix');
    onReview = () => fs.appendFileSync(path.join(home, 'theme-arts', 'night.json'), ' ');
    await pack();
    assert(!fs.existsSync(output));
    assert.match(errors.pop(), /changed|review/i);
});
test('TA-13 real webview blocks unfinished HEX, rule input and saving', async (t) => {
    const browser = await chromium.launch();
    t.after(() => browser.close());
    const page = await browser.newPage();
    page.setDefaultTimeout(5000);
    await page.evaluate(() => {
        window.sent = [];
        window.acquireVsCodeApi = () => ({ postMessage: (m) => sent.push(m) });
    });
    await page.setContent(panel.webview.html);
    const reply = (kind) =>
        page.evaluate((kind) => {
            window.dispatchEvent(
                new MessageEvent('message', { data: { session: 'session', kind, id: 0, value: '', nonce: 'request' } })
            );
            return sent.at(-1).clean;
        }, kind);
    await reply('saved');
    assert.equal(await reply('packageCheck'), true);
    await page.fill('#hex', '#00');
    assert.equal(await reply('packageCheck'), false);
    await page.press('#hex', 'Escape');
    await page.click('#syntaxMode');
    await page.fill('#scope', 'string');
    assert.equal(await reply('packageCheck'), false);
    await page.fill('#scope', '');
    await page.click('#workbenchMode');
    await page.fill('#hex', '#fff');
    await page.press('#hex', 'Enter');
    assert.equal(await reply('packageCheck'), false);
});
