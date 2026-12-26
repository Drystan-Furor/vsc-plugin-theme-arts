const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { setup, home, panels, openTheme } = require('./editor-host.cjs');
const original = {
    name: 'Syntax',
    type: 'dark',
    colors: { 'editor.background': '#111111' },
    tokenColors: [
        {
            name: 'Repeat',
            scope: 'keyword.control, storage.type',
            settings: { foreground: '#abc', fontStyle: 'normal' }
        },
        {
            name: 'Repeat',
            scope: ['comment', 'foo.bar'],
            custom: true,
            settings: { fontStyle: 'italic', background: '#112233', other: 42 }
        },
        { scope: 'string', settings: { fontStyle: '' } }
    ],
    semanticTokenColors: { variable: { bold: true } }
};
async function theme(name, source = original) {
    const dir = path.join(home, 'theme-arts');
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, name.toLowerCase() + '.json');
    fs.writeFileSync(file, JSON.stringify({ ...source, name }));
    await openTheme(name);
    const v = panels.at(-1).webview;
    await v.send({ kind: 'ready' });
    const disk = () => JSON.parse(fs.readFileSync(file));
    async function send(kind, target, field, value) {
        const base = v.last.id;
        await v.send({ kind, session: v.last.session, id: base + 1, base, target, field, value });
        return v.last;
    }
    return { disk, v, send };
}
original.semanticHighlighting = true;
original.semanticTokenColors = {
    'variable.constant': { foreground: '#123456', italic: false, extra: 42 },
    variable: '#fff',
    '*.readonly:typescript': { bold: false }
};
const key = 'semanticTokenColors[variable.constant]';
test('TA-12 disable, edit variable.constant, enable without losing selectors', async () => {
    const { disk, send } = await theme('Semantic');
    const expected = disk();
    await send('semantic', key, 'enabled', false);
    assert.equal(disk().semanticHighlighting, false);
    await send('semantic', key, 'foreground', '#abc');
    await send('semantic', key, 'enabled', true);
    expected.semanticTokenColors['variable.constant'].foreground = '#aabbcc';
    assert.deepEqual(disk(), expected);
    await send('undo');
    await send('undo');
    await send('undo');
    assert.deepEqual(disk().semanticTokenColors, original.semanticTokenColors);
});
test('TA-12 string conversion, false, inherit, order and undo', async () => {
    const { disk, send } = await theme('Flags');
    const id = 'semanticTokenColors[variable]';
    await send('semantic', id, 'foreground', '#def');
    assert.equal(disk().semanticTokenColors.variable, '#ddeeff');
    await send('semantic', id, 'bold', false);
    assert.deepEqual(disk().semanticTokenColors.variable, { foreground: '#ddeeff', bold: false });
    await send('semantic', id, 'bold', null);
    assert.deepEqual(disk().semanticTokenColors.variable, { foreground: '#ddeeff' });
    await send('semantic', id, 'remove');
    assert(!('variable' in disk().semanticTokenColors));
    await send('undo');
    assert.deepEqual(Object.keys(disk().semanticTokenColors), Object.keys(original.semanticTokenColors));
    await send('undo');
    await send('undo');
    assert.equal(disk().semanticTokenColors.variable, '#ddeeff');
});
test('TA-12 add qualified modifier, reject duplicate, malformed and alpha, restore absent keys', async () => {
    const { disk, send } = await theme('Sparse', { type: 'light' });
    const id = 'semanticTokenColors[*.readonly.static:typescript]';
    await send('semantic', id, 'add');
    assert.deepEqual(disk().semanticTokenColors, { '*.readonly.static:typescript': {} });
    for (const [target, field, value] of [
        [id, 'add'],
        [id, 'foreground', '#ffff11aa'],
        [id, 'bold', 'false'],
        ['semanticTokenColors[__proto__]', 'add'],
        ['semanticTokenColors[x..a]', 'add']
    ]) {
        assert.equal((await send('semantic', target, field, value)).kind, 'rejected');
    }
    await send('semantic', id, 'enabled', false);
    await send('undo');
    await send('undo');
    assert.deepEqual(disk(), { name: 'Sparse', type: 'light' });
    await send('redo');
    assert.deepEqual(disk().semanticTokenColors, { '*.readonly.static:typescript': {} });
});
test('TA-12 Chromium semantic preview, fallback, tri-state and opaque mixer', async (t) => {
    const { page, v, reply } = await setup(t, 'Browser');
    const source = structuredClone(original);
    source.tokenColors.push({ scope: 'variable', settings: { foreground: '#123', fontStyle: 'italic' } });
    const { v: host, disk } = await theme('BrowserRules', source);
    await reply({ ...host.last, previousSession: v.last.session });
    async function flush() {
        const m = await page.evaluate(() => sent.at(-1));
        const messages = [];
        host.postMessage = (data) => messages.push(data);
        await host.send(m);
        for (const data of messages) await reply(data);
        assert.equal(messages.at(-1).kind, 'saved');
    }
    const color = () => page.evaluate(() => getComputedStyle(document.querySelector('pre var')).color);
    await page.click('#semanticMode');
    await page.click('pre var');
    assert.match(await page.textContent('#semanticMatch'), /variable.constant/);
    assert.match(await page.textContent('#fallbackRule'), /variable.other/);
    assert.equal(await color(), 'rgb(18, 52, 86)');
    assert.equal(await page.inputValue('#semantic-italic'), 'false');
    assert(await page.isHidden('#opacity'));
    await page.fill('#hex', '#fffa');
    assert.equal(await page.getAttribute('#hex', 'aria-invalid'), 'true');
    await page.press('#hex', 'Escape');
    await page.selectOption('#highlighting', 'false');
    await flush();
    assert.equal(await color(), 'rgb(17, 34, 51)');
    await page.selectOption('#semantic-italic', '');
    await flush();
    assert(!('italic' in disk().semanticTokenColors['variable.constant']));
    await page.click('#rgbMode');
    await page.fill('#red', '123');
    await page.press('#red', 'Enter');
    await flush();
    assert.equal(disk().semanticTokenColors['variable.constant'].foreground, '#7b3456');
    await page.selectOption('#highlighting', 'true');
    await flush();
    assert.equal(await color(), 'rgb(123, 52, 86)');
    await page.fill('#selector', 'variable.constant:typescript');
    await page.click('#addSelector');
    await flush();
    await page.click('#hexMode');
    await page.fill('#hex', '#abc');
    await page.press('#hex', 'Enter');
    await flush();
    assert.equal(await color(), 'rgb(170, 187, 204)');
    await page.click('#removeSelector');
    await flush();
    assert.equal(await color(), 'rgb(123, 52, 86)');
    await page.click('#undo');
    await flush();
    assert.equal(await color(), 'rgb(170, 187, 204)');
    await page.setViewportSize({ width: 360, height: 800 });
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.click('#fallbackRule');
    assert.equal(await page.inputValue('#rules'), 'tokenColors[3]');
    assert(await page.isVisible('#opacity'));
});
test('TA-12 unmatched token offers its own selector and protects prior selection', async (t) => {
    const { page, v, reply } = await setup(t, 'Unmatched');
    await reply({
        ...v.last,
        previousSession: v.last.session,
        session: 'new',
        semantic: { enabled: true, colors: original.semanticTokenColors }
    });
    await page.click('#semanticMode');
    await page.click('pre i');
    assert.equal(await page.inputValue('#selector'), 'comment');
    assert(await page.isHidden('#hex'));
    assert(await page.isHidden('#removeSelector'));
});
test('TA-12 semantic draft survives reload with false flag and alpha exception', async () => {
    const { Recovery } = require('../../out/recovery');
    const dir = fs.mkdtempSync(path.join(home, 'recovery-'));
    const storage = path.join(dir, 'private');
    const recovery = new Recovery(dir, storage);
    fs.writeFileSync(path.join(dir, 'syntax.json'), JSON.stringify(original));
    const { base, theme } = await recovery.open('syntax.json');
    theme.semanticTokenColors['variable.constant'].foreground = '#1234';
    theme.semanticHighlighting = false;
    await recovery.snapshot(theme, base, 1, key);
    const draft = await new Recovery(dir, storage).open('syntax.json');
    assert.equal(draft.conflict, false);
    assert.match(draft.disk, /#123456/);
    assert.deepEqual(draft.theme, theme);
    assert.equal(draft.target, key);
});
