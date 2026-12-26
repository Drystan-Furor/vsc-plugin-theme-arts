const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { setup, home } = require('./editor-host.cjs');
async function example(t, name, colors) {
    const { page, v, reply } = await setup(t, name);
    await reply({
        ...v.last,
        session: name,
        previousSession: v.last.session,
        colors,
        value: colors['editor.background'] ?? ''
    });
    const choose = async (id) => {
        await page.locator('#search').fill(id);
        await page.locator('#search').press('Enter');
    };
    const contrast = () => page.locator('#contrast').innerText();
    return { page, v, reply, choose, contrast };
}
test('TA-10 white on fully transparent black over white gives 1:1', async (t) => {
    const { page, choose, contrast } = await example(t, 'Transparent', {
        'editor.background': '#fff',
        'editor.selectionBackground': '#00000000',
        'editor.foreground': '#ffffff'
    });
    await choose('editor.selectionBackground');
    assert.match(await contrast(), /\b1:1\b/);
    assert.match(await contrast(), /low contrast/i);
    assert.match(await contrast(), /editor.background/);
    assert.equal(await page.evaluate(() => sent.length), 1);
});
test('TA-10 black on white, thresholds before rounding, live edits and Escape', async (t) => {
    const { page, choose, contrast } = await example(t, 'Threshold', {
        'editor.background': '#fff',
        'editor.foreground': '#000'
    });
    await choose('editor.foreground');
    assert.match(await contrast(), /21:1/);
    assert.match(await contrast(), /normal and large/i);
    const hex = page.locator('#hex');
    for (const [color, expected] of [
        ['#158a00', /large text only/i],
        ['#11ad00', /low contrast/i],
        ['#777', /large text only/i],
        ['#767676', /normal and large/i],
        ['#0000', /\b1:1\b/]
    ]) {
        await hex.fill(color);
        assert.match(await contrast(), expected);
    }
    await hex.press('Escape');
    assert.match(await contrast(), /21:1/);
    assert.equal(await page.evaluate(() => sent.length), 1);
});
test('TA-10 unknown layers have no score, ANSI uses terminal background', async (t) => {
    const { page, choose, contrast } = await example(t, 'Unknown', {
        'vendor.unknown': '#123456',
        'terminal.ansiRed': '#fff',
        'terminal.background': '#000'
    });
    for (const key of ['vendor.unknown', 'scrollbarSlider.background', 'focusBorder']) {
        await choose(key);
        assert.match(await contrast(), /Background unknown/);
        assert.doesNotMatch(await contrast(), /:1/);
    }
    await choose('terminal.ansiRed');
    assert.match(await contrast(), /21:1/);
    assert.match(await contrast(), /terminal.background/);
});
test('TA-10 low contrast saves exactly and undo restores advice', async (t) => {
    const { page, v, reply } = await setup(t, 'Low');
    const input = page.locator('#hex');
    await input.fill('#dce1ea');
    await input.press('Enter');
    await v.send(await page.evaluate(() => sent.at(-1)));
    await reply(v.last);
    assert.equal(await page.locator('output').innerText(), 'Saved');
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(home, 'theme-arts', 'low.json'))).colors, {
        'editor.background': '#dce1ea'
    });
    assert.match(await page.locator('#contrast').innerText(), /low contrast/i);
    await page.locator('#undo').click();
    await v.send(await page.evaluate(() => sent.at(-1)));
    await reply(v.last);
    assert.match(await page.locator('#contrast').innerText(), /normal and large/i);
});
test('TA-10 unrounded WCAG boundaries and compositing order', () => {
    const context = {};
    require('node:vm').runInNewContext(fs.readFileSync(require.resolve('../../out/contrast.js'), 'utf8'), context);
    const { contrastRatio: ratio, contrastAdvice: advice } = context;
    assert.equal(ratio('#ffffff', ['#00000000']), undefined);
    assert.equal(ratio('#fff', ['#000']), 21);
    assert.equal(ratio('#fff', ['#fff', '#0000']), 1);
    assert.equal(ratio('#0000', ['#abc']), 1);
    assert.match(advice(3), /large text only/i);
    assert.match(advice(4.5), /normal and large/i);
    assert.match(advice(4.499999), /large text only/i);
    assert.match(advice(2.999999), /low contrast/i);
    const lum = (x) => ((x + 0.055) / 1.055) ** 2.4;
    const bg = (1 - 128 / 255) * (1 - 64 / 255) + 64 / 255;
    const fg = bg * (1 - 68 / 255);
    assert(Math.abs(ratio('#0004', ['#fff', '#00000080', '#ffffff40']) - (lum(bg) + 0.05) / (lum(fg) + 0.05)) < 1e-10);
});
test('TA-10 layered tab and narrow layout with forced colors', async (t) => {
    const { page, choose, contrast } = await example(t, 'Layers', {
        'editor.background': '#111',
        'tab.activeForeground': '#000',
        'tab.activeBackground': '#0000',
        'editorGroupHeader.tabsBackground': '#fff'
    });
    await choose('tab.activeForeground');
    assert.match(await contrast(), /21:1/);
    assert.match(await contrast(), /editorGroupHeader.tabsBackground/);
    await page.setViewportSize({ width: 320, height: 680 });
    await page.emulateMedia({ forcedColors: 'active' });
    await page.locator('#toggle').click();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
});
test('TA-10 rounded display cannot imply thresholds are met', async (t) => {
    const { contrast } = await example(t, 'Boundary', { 'editor.foreground': '#158a00', 'editor.background': '#fff' });
    assert.doesNotMatch(await contrast(), /Contrast · 4.5:1/);
});
test('TA-10 explicit selection foreground overrides ordinary editor text', async (t) => {
    const { page, choose, contrast } = await example(t, 'Selection', {
        'editor.background': '#fff',
        'editor.selectionForeground': '#000',
        'editor.foreground': '#fff',
        'editor.selectionBackground': '#0000'
    });
    await choose('editor.selectionBackground');
    assert.match(await contrast(), /21:1/);
    assert.match(await contrast(), /editor.selectionForeground/);
    assert.equal(
        await page.locator('[data-bg="editor.selectionBackground"]').evaluate((e) => getComputedStyle(e).color),
        'rgb(0, 0, 0)'
    );
});
test('TA-10 changing contrast during a gesture keeps wheel and pad stationary', async (t) => {
    const { page } = await example(t, 'Stable', { 'editor.background': '#fff', 'editor.foreground': '#000' });
    const before = await page.locator('#pad').boundingBox();
    await page.locator('#hex').fill('#000');
    const after = await page.locator('#pad').boundingBox();
    assert.equal(after.y, before.y);
});
