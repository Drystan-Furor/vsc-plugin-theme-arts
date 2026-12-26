const assert = require('node:assert/strict');
const { test, before, after } = require('node:test');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { chromium } = require('playwright');
const axe = require('axe-core');
const { create } = require('../out/library');
const { Recovery } = require('../out/recovery');
const { acquire } = require('../out/writer');

// Substitute just the VS Code panel boundary. Run the compiled host, webview and disk writer.
const published = [];
const Module = require('node:module');
const load = Module._load;
Module._load = function (id, ...args) {
    return id === 'vscode' ? { window: { showErrorMessage: assert.fail }, commands: { executeCommand: id => published.push(id) } } : load.call(this, id, ...args);
};
const { attach } = require('../out/editor');
Module._load = load;

let browser;
before(async () => { browser = await chromium.launch(); });
after(async () => browser?.close());

async function library(t, type = 'dark', source) {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'theme-arts-'));
    t.after(() => fs.rm(dir, { recursive: true, force: true }));
    await create(dir, 'Example', type, source);
    const recovery = new Recovery(dir, path.join(dir, 'drafts'));
    const file = 'example.json';
    const disk = async () => JSON.parse(await fs.readFile(path.join(dir, file), 'utf8'));

    const writes = [];
    const save = recovery.save.bind(recovery);
    recovery.save = async (...args) => {
        const start = performance.now();
        const result = await save(...args);
        writes.push(performance.now() - start);
        return result;
    };
    async function open(apply, restore) {
        const writer = await acquire(dir, file, async () => false);
        const page = await browser.newPage({ offline: true });
        page.setDefaultTimeout(5000);
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        const disposals = [];
        const panel = {
            active: true,
            onDidDispose: fn => disposals.push(fn),
            webview: {
                onDidReceiveMessage(fn) { this.receive = fn; return { dispose() {} }; },
                postMessage: data => page.evaluate(data => {
                    window.dispatchEvent(new MessageEvent('message', { data }));
                    window.ready = true;
                    if (data.kind === 'saved') window.saved = data.id;
                }, data)
            }
        };
        const drain = attach(panel, recovery, await recovery.open(file), writer, async () => writer, undefined, new Map(), apply, restore);
        async function close() {
            if (page.isClosed()) return;
            await drain();
            disposals.forEach(fn => fn());
            await writer.release();
            await page.close();
            assert.deepEqual(errors, []);
        }
        t.after(close);
        await page.exposeFunction('sendToHost', message => panel.webview.receive(message));
        await page.evaluate(() => { window.acquireVsCodeApi = () => ({ postMessage: window.sendToHost }); });
        await page.setContent(panel.webview.html);
        await page.waitForFunction(() => window.ready);
        return { page, close };
    }
    return { open, disk, writes, file: path.join(dir, file) };
}

test('keyboard search, invalid edit, autosave, undo, redo and reopen', async t => {
    const { open, disk } = await library(t);
    const { page, close } = await open();
    const focus = () => page.evaluate(() => document.activeElement.id);
    assert.equal(await focus(), 'search');
    await page.keyboard.type('activityBar.inactiveForeground');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(() => document.activeElement.textContent), 'activityBar.inactiveForeground');
    for (let i = 0; i < 6 && await focus() !== 'hex'; ++i) await page.keyboard.press('Tab');
    assert.equal(await focus(), 'hex');
    await page.keyboard.type('#12');
    await page.keyboard.press('Enter');
    assert.equal(await page.getAttribute('#hex', 'aria-invalid'), 'true');
    assert(await page.getByRole('alert').innerText());
    await page.keyboard.press('Escape');
    await page.keyboard.type('#123456');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => window.saved === 1);
    assert.equal((await disk()).colors['activityBar.inactiveForeground'], '#123456');
    await page.locator('#undo').press('Enter');
    await page.waitForFunction(() => window.saved === 2);
    assert.equal((await disk()).colors['activityBar.inactiveForeground'], undefined);
    await page.locator('#redo').press('Enter');
    await page.waitForFunction(() => window.saved === 3);
    await close();
    const reopened = (await open()).page;
    await reopened.fill('#search', 'activityBar.inactiveForeground');
    await reopened.keyboard.press('Enter');
    assert.equal(await reopened.inputValue('#hex'), '#123456');
});

function fixture() {
    const colors = Object.fromEntries(Array.from({ length: 245 }, (_, i) =>
        ['fixture.color' + i, i < 60 ? '#11223344' : '#123456']));
    colors['editor.background'] = '#191b20';
    const tokenColors = Array.from({ length: 241 }, (_, i) => ({
        name: 'Rule ' + i, scope: i < 58 ? ['comment', 'fixture.' + i] : 'variable.' + i,
        settings: { foreground: '#aaccee' }
    }));
    return { colors, tokenColors, semanticHighlighting: true,
        semanticTokenColors: { variable: '#ffccaa', function: '#aabbcc', type: '#cceeff' } };
}

for (const type of ['light', 'dark']) test('accessibility · ' + type, async t => {
    const { page } = await (await library(t, type, {
        tokenColors: [{ scope: 'comment', settings: { fontStyle: 'italic' } }],
        semanticTokenColors: { variable: { bold: true } }
    })).open();
    if (type === 'light') await page.evaluate(() => {
        for (const [key, value] of Object.entries({
            'editor-background': '#ffffff', foreground: '#222222', 'input-background': '#ffffff',
            'descriptionForeground': '#444444', 'dropdown-background': '#ffffff', focusBorder: '#005a9e',
            'input-foreground': '#222222', 'dropdown-foreground': '#222222'
        })) document.body.style.setProperty('--vscode-' + key, value);
    });
    await page.evaluate(axe.source);
    const issues = new Set();
    for (const mode of ['workbench', 'syntax', 'semantic']) {
        await page.click('#' + mode + 'Mode');
        if (mode === 'syntax') await page.click('#rgbMode');
        const violations = await page.evaluate(async () => (await axe.run(document, {
            runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }
        })).violations.map(v => [v.id, v.nodes.map(n => [n.target, n.failureSummary])]));
        for (const [id, nodes] of violations) issues.add(id + ' ' + JSON.stringify(nodes));
    }
    assert.deepEqual([...issues], []);
});

test('reflow, forced colors, reduced motion and keyboard focus', async t => {
    const { page } = await (await library(t)).open();
    await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
    for (const width of [640, 320]) {
        await page.setViewportSize({ width, height: 450 });
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        await page.locator('#toggle').press('Enter');
        assert(await page.isHidden('#preview'));
        await page.locator('#search').press('Tab');
        assert(await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle !== 'none'));
        await page.locator('#toggle').press('Enter');
    }
});

test('keyboard traversal of code sample without a tab stop per token', async t => {
    const { page } = await (await library(t)).open();
    const code = page.locator('pre');
    await code.focus();
    await page.keyboard.press('ArrowRight');
    assert(await page.locator('pre i').evaluate(el => el === document.activeElement));
    await page.keyboard.press('Enter');
    assert.equal(await page.inputValue('#scope'), 'comment.line.double-slash.ts');
    await code.focus();
    await page.keyboard.press('Tab');
    assert(await page.locator('.scroll').evaluate(el => el === document.activeElement));
});

test('preview and verified save latency with 246 colors, 241 syntax rules and 3 semantic styles', async t => {
    const { open, disk, writes } = await library(t, 'dark', fixture());
    const { page } = await open();
    const preview = await page.evaluate(async () => {
        const input = document.getElementById('hex');
        const code = document.querySelector('pre');
        const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
        const samples = [];
        for (let i = 0; i < 110; i++) {
            await frame();
            input.value = '#' + (0x123400 + i).toString(16);
            const start = performance.now();
            input.dispatchEvent(new InputEvent('input'));
            await frame();
            if (getComputedStyle(code).backgroundColor !== 'rgb(18, 52, ' + i + ')') throw Error('Stale preview');
            if (i >= 10) samples.push(performance.now() - start);
        }
        return samples;
    });
    const saves = [];
    for (let i = 1; i <= 30; i++) {
        const color = '#' + (0x567800 + i).toString(16);
        await page.fill('#hex', color);
        const start = performance.now();
        await page.press('#hex', 'Enter');
        await page.waitForFunction(id => window.saved === id, i, { polling: 2 });
        saves.push(performance.now() - start);
        assert.equal((await disk()).colors['editor.background'], color);
    }
    function p95(samples) {
        return samples.sort((a, b) => a - b)[Math.ceil(samples.length * 0.95) - 1];
    }
    assert.equal(writes.length, 30);
    console.log(os.platform(), os.arch(), os.cpus()[0].model, 'Chromium', browser.version(),
        'p95 preview frame', p95(preview).toFixed(1), 'ms, disk verification', p95(writes).toFixed(1),
        'ms, save round trip', p95(saves).toFixed(1), 'ms');
    assert(p95(preview) < 50, 'Preview p95 must stay below 50 ms');
});

test('external changes survive a conflicting save and reopening the draft', async t => {
    const { open, disk, file } = await library(t);
    const { page, close } = await open();
    const external = await disk();
    external.colors['editor.background'] = '#456789';
    await fs.writeFile(file, JSON.stringify(external));
    await page.fill('#hex', '#abcdef');
    await page.keyboard.press('Enter');
    await page.locator('#compare').waitFor();
    assert.equal(await page.locator('output').innerText(), 'Not saved');
    assert.deepEqual(await disk(), external);
    await close();
    const reopened = (await open()).page;
    await reopened.locator('#compare').waitFor();
    const comparison = await reopened.innerText('#comparison');
    assert.match(comparison, /#456789/);
    assert.match(comparison, /#abcdef/);
    assert.deepEqual(await disk(), external);
});

test('TA-17 Apply uses only the saved revision and keeps later edits local', async t => {
    const { open, file } = await library(t);
    const applied = [];
    const { page } = await open((bytes, mode) => applied.push({ ...JSON.parse(bytes), mode }));
    const button = page.getByRole('button', { name: 'Apply to Settings', exact: true });
    const temporary = page.getByRole('button', { name: 'Apply to Session', exact: true });
    assert.equal(await temporary.count(), 1);
    assert.equal(await button.count(), 1);
    await page.setViewportSize({ width: 320, height: 450 });
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const box = await button.boundingBox();
    assert(box.x + box.width >= 295 && box.y + box.height >= 425 && box.y + box.height <= 450);
    await page.fill('#hex', '#12');
    assert(await button.isDisabled());
    assert(await temporary.isDisabled());
    await page.fill('#hex', '#123456');
    assert.equal(applied.length, 0);
    await button.click();
    await page.waitForFunction(() => document.querySelector('#applyStatus').textContent.includes('Applied'));
    assert.equal(applied[0].mode, 'settings');
    assert.equal(applied[0].colors['editor.background'], '#123456');
    await page.fill('#hex', '#abcdef');
    await page.press('#hex', 'Enter');
    await page.waitForFunction(() => window.saved === 2);
    assert.equal(applied.length, 1);
    await temporary.click();
    await page.waitForFunction(() => document.querySelector('#applyStatus').textContent.includes('Applied'));
    assert.equal(applied[1].mode, 'session');
    assert.equal(applied[1].colors['editor.background'], '#abcdef');
    await fs.writeFile(file, '{}');
    await button.click();
    await page.waitForFunction(() => document.querySelector('#applyStatus').textContent.includes('changed'));
    assert.equal(applied.length, 2);
});

test('TA-18 Restore works with an unfinished edit and leaves the draft intact', async t => {
    const { open, disk } = await library(t);
    let restores = 0;
    const { page } = await open(async () => {}, async () => {
        restores++;
        return 'Previous theme restored';
    });
    const restore = page.getByRole('button', { name: 'Restore Previous Theme' });
    assert.equal(await restore.count(), 1);
    await page.setViewportSize({ width: 320, height: 450 });
    await page.fill('#hex', '#123456');
    await page.click('#applySession');
    await page.waitForFunction(() => document.querySelector('#applyStatus').textContent.includes('Applied'));
    await page.fill('#hex', '#12');
    assert(await page.isDisabled('#apply'));
    await restore.press('Enter');
    await page.waitForFunction(() => document.querySelector('#applyStatus').textContent.includes('restored'));
    assert.equal(restores, 1);
    assert.equal(await page.inputValue('#hex'), '#12');
    assert.equal((await disk()).colors['editor.background'], '#123456');
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
});

test('Publish theme to marketplace routes a saved editor to the native command', async t => {
    const { page } = await (await library(t)).open();
    const publish = page.getByRole('button', { name: 'Publish theme to marketplace', exact: true });
    assert.equal(await publish.count(), 1);
    await page.setViewportSize({ width: 320, height: 450 });
    await page.fill('#hex', '#12');
    assert(await publish.isDisabled());
    await page.press('#hex', 'Escape');
    await publish.click();
    assert.deepEqual(published, ['themeArts.publishTheme']);
});

test('Starter palettes render their workbench and syntax colors in the miniature editor', async t => {
    const { startingPalettes } = require('../out/palettes');
    for (const mode of ['light', 'dark']) {
        for (const { theme } of startingPalettes(mode)) {
            if (!theme) continue;
            const { page, close } = await (await library(t, mode, theme)).open();
            const rgb = hex => 'rgb(' + hex.slice(1).match(/../g).map(pair => parseInt(pair, 16)).join(', ') + ')';
            const background = await page.locator('pre').first().evaluate(el => getComputedStyle(el).backgroundColor);
            const keyword = await page.locator('pre em').first().evaluate(el => getComputedStyle(el).color);
            assert.equal(background, rgb(theme.colors['editor.background']));
            assert.equal(keyword, rgb(theme.tokenColors.find(rule => rule.name === 'Keywords').settings.foreground));
            await close();
        }
    }
});

test('TA-29 Browse every workbench section, including imported keys, with swatches and exact IDs', async t => {
    const source = { colors: { 'tab.border': '#abcdef80', 'vendor.extra': '#123456' } };
    const { open, disk, writes } = await library(t, 'dark', source);
    const { page } = await open();
    const browser = page.locator('#sections');
    assert.equal(await browser.count(), 1);
    if (!await browser.evaluate(el => el.open)) await browser.locator(':scope > summary').click();
    const groups = page.locator('#sections details');
    const ids = await groups.evaluateAll(nodes => nodes.flatMap(node => {
        node.querySelector('summary').click();
        return Array.from(node.querySelectorAll('button'), item => item.dataset.id);
    }));
    assert.deepEqual(ids.sort(), [...require('./regression/ids.json'), 'vendor.extra'].sort());
    await browser.locator('summary').filter({ hasText: 'Editor Groups & Tabs' }).press('Enter');
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.dataset.id), 'editorGroup.border');
    await page.keyboard.press('ArrowDown');
    assert.equal(await page.evaluate(() => document.activeElement.dataset.id), 'editorGroup.dropBackground');
    const row = browser.locator('[data-id="tab.border"]');
    assert.match(await row.innerText(), /#abcdef80/);
    await row.press('Enter');
    assert.equal(await page.inputValue('#hex'), '#abcdef80');
    assert.equal(await browser.evaluate(el => el.open), false);
    assert.equal(writes.length, 0);
    await page.fill('#hex', '#112233');
    await page.press('#hex', 'Enter');
    await page.waitForFunction(() => window.saved === 1);
    assert.deepEqual((await disk()).colors, { ...source.colors, 'tab.border': '#112233' });
    await page.click('#undo');
    await page.waitForFunction(() => window.saved === 2);
    assert.deepEqual((await disk()).colors, source.colors);
    await page.selectOption('#related', 'editorGroup.border');
    assert.equal(await page.getAttribute('#hex', 'aria-label'), 'editorGroup.border HEX');
    assert(await page.isVisible('#detailSample'));
    await page.fill('#hex', '#112233');
    assert.equal(await page.locator('#detailSample span').evaluate(el => getComputedStyle(el).borderColor), 'rgb(17, 34, 51)');
    await page.press('#hex', 'Escape');
    assert.equal(writes.length, 2);
});

test('TA-29 Small preview edges select their exact color and visibly respond before saving', async t => {
    const { open, writes } = await library(t);
    const { page } = await open();
    const tab = await page.locator('[data-bg="tab.activeBackground"]').boundingBox();
    await page.mouse.click(tab.x + tab.width - 3, tab.y + tab.height / 2);
    assert.equal(await page.getAttribute('#hex', 'aria-label'), 'tab.border HEX');
    for (const id of ['tab.border', 'tab.activeBorderTop', 'tab.activeBorder', 'sideBar.border',
        'panel.border', 'titleBar.border', 'scrollbar.shadow', 'statusBar.border']) {
        const edge = page.locator('[data-edge="' + id + '"]').first();
        await edge.click();
        assert.equal(await page.getAttribute('#hex', 'aria-label'), id + ' HEX');
        await page.fill('#hex', '#ab12ef');
        assert.equal(await edge.evaluate(el => getComputedStyle(el, '::before').color), 'rgb(171, 18, 239)');
        await page.press('#hex', 'Escape');
    }
    await page.fill('#search', 'widget.shadow');
    await page.press('#search', 'Enter');
    assert(await page.isVisible('#notice'));
    await page.fill('#hex', '#f13377');
    assert.match(await page.locator('#notice').evaluate(el => getComputedStyle(el).boxShadow), /241, 51, 119/);
    await page.press('#hex', 'Escape');
    assert.equal(writes.length, 0);
});
