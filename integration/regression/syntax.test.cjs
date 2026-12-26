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
test('TA-11 edit second duplicate name by position, preserve every other property', async () => {
    const { disk, send } = await theme('Syntax');
    const expected = structuredClone(original);
    expected.tokenColors[1].settings.foreground = '#123456';
    await send('syntax', 'tokenColors[1]', 'foreground', '#123456');
    assert.deepEqual(disk(), expected);
});
test('TA-11 style, reset, remove, mixed undo redo', async () => {
    const { disk, send } = await theme('Styles');
    const key = 'tokenColors[1]';
    await send('syntax', key, 'foreground', '#fff');
    await send('syntax', key, 'fontStyle', 'bold italic');
    await send('syntax', key, 'foreground', null);
    const rule = structuredClone(original.tokenColors[1]);
    rule.settings.fontStyle = 'bold italic';
    assert.deepEqual(disk().tokenColors[1], rule);
    await send('syntax', key, 'fontStyle', '');
    assert.equal(disk().tokenColors[1].settings.fontStyle, '');
    await send('syntax', key, 'fontStyle', null);
    assert(!('fontStyle' in disk().tokenColors[1].settings));
    const before = disk();
    await send('syntax', key, 'remove');
    assert.deepEqual(
        disk().tokenColors,
        original.tokenColors.filter((_, i) => i !== 1)
    );
    await send('edit', 'editor.background', undefined, '#fff');
    await send('undo');
    await send('undo');
    assert.deepEqual(disk(), before);
    await send('redo');
    assert.equal(disk().tokenColors.length, 2);
});
test('TA-11 add and undo with absent collection, reject malformed or stale edits', async () => {
    const { disk, send, v } = await theme('Absent', { type: 'light' });
    const key = 'tokenColors[0]';
    await send('syntax', key, 'add', 'comment.line');
    assert.deepEqual(disk().tokenColors, [{ scope: 'comment.line', settings: {} }]);
    const before = disk();
    for (const [target, field, value] of [
        [key, 'fontStyle', 'bogus'],
        [key, 'add', ' '],
        [key, 'foreground', 'red'],
        ['tokenColors[-1]', 'remove'],
        ['tokenColors[1]', 'remove'],
        [key, 'scope', 'x']
    ]) {
        assert.equal((await send('syntax', target, field, value)).kind, 'rejected');
    }
    await v.send({ session: v.last.session, id: 2, base: 0, kind: 'syntax', field: 'remove', target: key });
    assert.deepEqual(disk(), before);
    await send('undo');
    assert(!('tokenColors' in disk()));
    await send('redo');
    assert.deepEqual(disk(), before);
});
test('TA-11 Chromium syntax controls, sample, full mixer, undo and empty state', async (t) => {
    const { page, v, reply } = await setup(t, 'Browser');
    const { v: host, disk } = await theme('BrowserRules');
    await reply({ ...host.last, previousSession: v.last.session });
    async function flush() {
        const m = await page.evaluate(() => sent.at(-1));
        const messages = [];
        host.postMessage = (data) => messages.push(data);
        await host.send(m);
        for (const data of messages) await reply(data);
        assert.equal(messages.at(-1).kind, 'saved');
    }
    await page.click('pre i');
    assert.equal(await page.inputValue('#rules'), 'tokenColors[1]');
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('pre i')).fontStyle), 'italic');
    await page.click('#rgbMode');
    await page.fill('#red', '123');
    await page.press('#red', 'Enter');
    await flush();
    assert.match(disk().tokenColors[1].settings.foreground, /^#7b/);
    await page.click('#reset');
    await flush();
    assert.deepEqual(disk().tokenColors, original.tokenColors);
    await page.check('[value=bold]');
    await flush();
    assert.equal(disk().tokenColors[1].settings.fontStyle, 'bold italic');
    await page.click('#removeRule');
    await flush();
    await page.click('#undo');
    await flush();
    assert.equal(await page.inputValue('#rules'), 'tokenColors[1]');
    await page.setViewportSize({ width: 360, height: 800 });
    await page.fill('#scope', 'entity.name.function');
    await page.click('#addRule');
    await flush();
    await page.click('#hexMode');
    await page.fill('#hex', '#456');
    assert.equal(
        await page.evaluate(() => getComputedStyle(document.querySelector('pre u')).color),
        'rgb(68, 85, 102)'
    );
    await page.press('#hex', 'Enter');
    await flush();
    assert.equal(disk().tokenColors[3].settings.foreground, '#445566');
    assert.deepEqual(disk().colors, original.colors);
    for (let i = 0; i < 4; i++) {
        await page.click('#removeRule');
        await flush();
    }
    assert(await page.isHidden('#hex'));
    await page.click('#workbenchMode');
    assert.equal(await page.inputValue('#hex'), '#111111');
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
});
test('TA-11 restore syntax draft with disk and pending style, preserve unknowns', async () => {
    const { Recovery } = require('../../out/recovery');
    const dir = fs.mkdtempSync(path.join(home, 'recovery-'));
    const storage = path.join(dir, 'private');
    const recovery = new Recovery(dir, storage);
    fs.writeFileSync(path.join(dir, 'syntax.json'), JSON.stringify(original));
    const { base, theme } = await recovery.open('syntax.json');
    theme.tokenColors[1].settings.fontStyle = 'bold';
    await recovery.snapshot(theme, base, 1, 'tokenColors[1]');
    const draft = await new Recovery(dir, storage).open('syntax.json');
    assert.equal(draft.conflict, false);
    assert.match(draft.disk, /italic/);
    assert.deepEqual(draft.theme, theme);
    assert.equal(draft.target, 'tokenColors[1]');
});
test('TA-11 syntax editor keeps unsupported styles visible and blocks invalid HEX from changing styles', async (t) => {
    const { page, v, reply } = await setup(t, 'Guard');
    await reply({ ...v.last, previousSession: v.last.session, session: 'guard', rules: original.tokenColors });
    await page.click('#syntaxMode');
    assert.match(await page.textContent('#styleLabel'), /normal.*unsupported/i);
    await page.fill('#hex', 'bad');
    assert(await page.isDisabled('[value=bold]'));
    await page.press('#hex', 'Escape');
    assert(await page.isEnabled('[value=bold]'));
});
