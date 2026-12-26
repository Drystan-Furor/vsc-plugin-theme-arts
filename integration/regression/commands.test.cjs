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
let pick, palette = 'VS Code Standard';
const window = {
    showInformationMessage: (_, options) => {
        assert(options.modal);
        return modes.shift();
    },
    showInputBox: () => names.shift(),
    showErrorMessage: (m) => errors.push(m),
    showQuickPick: (items, options) => options.title === 'New Theme' ? items.find(item => item.label === palette) : items.find((x) => x.label === pick),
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
require('../../out/extension').activate({
    subscriptions: [],
    globalStorageUri: { fsPath: path.join(home, 'private') }
});
const create = () => commands['themeArts.newTheme']();
test('TA-01 cancel either prompt leaves library absent', async () => {
    await create();
    modes.push('Light');
    await create();
    assert(!fs.existsSync(path.join(home, 'theme-arts')));
});
test('TA-01 collision retries and Open reuses selected tab', async () => {
    modes.push('Dark', 'Light');
    names.push('Night', 'NIGHT', 'Day');
    await create();
    await create();
    assert.deepEqual(
        panels.map((p) => p.title),
        ['Night', 'Day']
    );
    pick = 'Night';
    await commands['themeArts.openTheme']();
    assert.equal(panels.length, 2);
});
test('TA-02 close on intake persists exact background in fresh process', async () => {
    const panel = panels[0],
        view = panel.webview;
    await view.send({ kind: 'ready' });
    const promise = view.send({ kind: 'edit', session: view.last.session, base: 0, id: 1, value: '#172334' });
    assert.equal(view.last.kind, 'accepted');
    panel.close();
    await promise;
    const file = path.join(home, 'theme-arts', 'night.json');
    assert.equal(
        require('node:child_process')
            .execFileSync(process.execPath, [
                '-e',
                'process.stdout.write(require(process.argv[1]).colors["editor.background"])',
                file
            ])
            .toString(),
        '#172334'
    );
    assert.deepEqual(errors, []);
});
test('TA-02 invalid or stale input leaves bytes intact', async () => {
    const v = panels[1].webview;
    await v.send({ kind: 'ready' });
    const session = v.last.session;
    for (const [value, base] of [
        ['#12345', 0],
        ['#abcdef', 4]
    ]) {
        await v.send({ kind: 'edit', session, base, id: base + 1, value });
        assert.equal(v.last.kind, 'rejected');
    }
});
test('TA-02 rapid 100 edits in order, duplicate ignored', async () => {
    const v = panels[1].webview;
    await v.send({ kind: 'ready' });
    const session = v.last.session;
    const edits = Array.from({ length: 100 }, (_, base) => ({
        kind: 'edit',
        session,
        base,
        id: base + 1,
        value: '#' + String(base).padStart(6, '0')
    }));
    await Promise.all([...edits, edits[99]].map((e) => v.send(e)));
    assert.equal(v.last.kind, 'saved');
    assert.equal(v.last.id, 100);
    assert.equal(
        require('node:child_process')
            .execFileSync(process.execPath, [
                '-e',
                'process.stdout.write(require(process.argv[1]).colors["editor.background"])',
                path.join(home, 'theme-arts', 'day.json')
            ])
            .toString(),
        '#000099'
    );
});
test('TA-02 browser preview, invalid input, Escape, old replies and failure', async (t) => {
    const html = panels[1].webview.html;
    assert.match(html || '', /editor.background/);
    const browser = await chromium.launch();
    t.after(() => browser.close());
    const page = await browser.newPage();
    page.setDefaultTimeout(5000);
    await page.evaluate(() => {
        window.sent = [];
        window.acquireVsCodeApi = () => ({ postMessage: (m) => sent.push(m) });
    });
    await page.setContent(html);
    const reply = (kind, id, value) =>
        page.evaluate((data) => window.dispatchEvent(new MessageEvent('message', { data })), {
            session: 'test',
            kind,
            id,
            value
        });
    await reply('saved', 0, '');
    const input = page.locator('#hex');
    assert.equal(await input.getAttribute('aria-invalid'), 'false');
    await input.evaluate((el) => {
        el.value = '#123456';
        el.dispatchEvent(new InputEvent('input', { inputType: 'insertFromPaste' }));
    });
    assert.equal(await page.evaluate(() => sent.at(-1).value), '#123456');
    await reply('saved', 1, '#123456');
    await input.fill('#12345');
    await input.press('Enter');
    assert.equal(await input.getAttribute('aria-invalid'), 'true');
    await input.press('Escape');
    assert.equal(await input.inputValue(), '#123456');
    assert.equal(await page.evaluate(() => sent.length), 2);
    await input.fill('#172334');
    assert.equal(await page.locator('pre').evaluate((el) => getComputedStyle(el).backgroundColor), 'rgb(23, 35, 52)');
    await input.press('Enter');
    await input.fill('#abc');
    await input.blur();
    assert.equal(await page.evaluate(() => sent.length), 4);
    await reply('saved', 2, '#172334');
    assert.match(await page.locator('output').innerText(), /Saving/);
    await reply('saved', 3, '#aabbcc');
    await reply('accepted', 1, '#172334');
    assert.equal(await page.locator('output').innerText(), 'Saved');
    await input.fill('#789');
    await input.press('Enter');
    await reply('failed', 4, '#778899');
    assert.match(await page.locator('output').innerText(), /Not saved/);
});
test('TA-03 draft comparison, retry and export status', async (t) => {
    const browser = await chromium.launch();
    t.after(() => browser.close());
    const page = await browser.newPage();
    page.setDefaultTimeout(5000);
    await page.evaluate(() => {
        window.sent = [];
        window.acquireVsCodeApi = () => ({ postMessage: (m) => sent.push(m) });
    });
    await page.setContent(panels[1].webview.html);
    const reply = (kind, extra = {}) =>
        page.evaluate((data) => window.dispatchEvent(new MessageEvent('message', { data })), {
            session: 'test',
            kind,
            id: 3,
            value: '#172334',
            disk: '#000000',
            ...extra
        });
    const click = async (name, kind) => {
        await page.getByRole('button', { name }).click();
        assert.equal(await page.evaluate(() => sent.at(-1).kind), kind);
    };
    const status = () => page.locator('output').innerText();
    await reply('draft');
    assert.equal(await status(), 'Not saved');
    assert.match(await page.locator('body').innerText(), /#000000.*#172334/s);
    await click('Export Copy', 'export');
    await reply('exported', { detail: 'Copy verified' });
    assert.equal(await status(), 'Not saved');
    await click('Recover', 'recover');
    await reply('failed', { failure: 'only in memory ENOSPC' });
    assert.match(await page.locator('body').innerText(), /only in memory ENOSPC/);
    await click('Retry', 'retry');
    await reply('saved');
    assert.equal(await status(), 'Saved');
    assert(await page.locator('#hex').isEditable());
    await reply('conflict');
    assert.equal(await page.getByRole('button', { name: /Recover|Retry/ }).count(), 0);
    await click('Export Copy', 'export');
});
test('TA-04 read-only reload and conflict controls', async (t) => {
    const browser = await chromium.launch();
    t.after(() => browser.close());
    const page = await browser.newPage();
    page.setDefaultTimeout(5000);
    await page.evaluate(() => {
        window.sent = [];
        window.acquireVsCodeApi = () => ({ postMessage: (m) => sent.push(m) });
    });
    await page.setContent(panels[1].webview.html);
    let session = 'test';
    const reply = (kind, id, value) => {
        const previousSession = kind === 'saved' ? session : undefined;
        if (previousSession) session += 'x';
        return page.evaluate((data) => window.dispatchEvent(new MessageEvent('message', { data })), {
            session,
            previousSession,
            kind,
            id,
            value
        });
    };
    const click = async (name, kind) => {
        await page.getByRole('button', { name }).click();
        assert.equal(await page.evaluate(() => sent.at(-1).kind), kind);
    };
    const input = page.locator('#hex');
    await reply('readonly', 0, '#000000');
    assert.equal(await input.isEditable(), false);
    assert.equal(await page.locator('output').innerText(), 'Read-only');
    await click('Reload', 'reload');
    await reply('saved', 0, '#123456');
    assert.equal(await input.inputValue(), '#123456');
    assert(await input.isEditable());
    await input.fill('#abcdef');
    await input.press('Enter');
    await reply('conflict', 1, '#abcdef');
    assert.equal(await input.isEditable(), false);
    await click('Compare', 'compare');
    await click('Keep Both', 'keepBoth');
    await click('Reload', 'reload');
    await reply('saved', 0, '#333333');
    assert.equal(await input.inputValue(), '#333333');
    assert(await input.isEditable());
});

test('New Theme offers editable light and dark starters and cancels without writing', async () => {
    const { reviewTheme } = require('../../out/listing');
    const dir = path.join(home, 'theme-arts');
    palette = undefined;
    modes.push('Dark');
    names.push('Cancelled');
    await create();
    assert(!fs.existsSync(path.join(dir, 'cancelled.json')));
    names.length = 0;
    for (const [label, dark, light] of [
        ['VS Code Standard', undefined, undefined],
        ['Gruvbox', '#282828', '#fbf1c7'],
        ['Darcula', '#2b2b2b', '#f7f8fa']
    ]) {
        for (const mode of ['Dark', 'Light']) {
            palette = label;
            const name = label.replaceAll(' ', '') + mode;
            modes.push(mode);
            names.push(name);
            await create();
            const file = path.join(dir, name.toLowerCase() + '.json');
            const theme = reviewTheme(fs.readFileSync(file));
            assert.equal(theme.type, mode.toLowerCase());
            assert.equal(theme.colors['editor.background'], mode === 'Dark' ? dark : light);
            if (dark) {
                assert(theme.colors['sideBar.background']);
                assert(theme.colors['terminal.background']);
                assert(theme.tokenColors.some(rule => rule.scope.includes('keyword')));
                assert(theme.tokenColors.some(rule => rule.scope.includes('string')));
                const view = panels.at(-1).webview;
                await view.send({ kind: 'ready' });
                await view.send({ kind: 'edit', session: view.last.session, id: 1, base: 0, value: '#123456' });
                const edited = reviewTheme(fs.readFileSync(file));
                assert.equal(edited.colors['editor.background'], '#123456');
                assert.deepEqual(edited.tokenColors, theme.tokenColors);
            }
        }
    }
});
