const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { setup, home, panels, openTheme } = require('./editor-host.cjs');
test('TA-08 missing ANSI color can be set and reset without serializing defaults', async (t) => {
    const { page, v, reply } = await setup(t, 'Terminal');
    const search = page.locator('#search'),
        hex = page.locator('#hex');
    const id = 'terminal.ansiBrightMagenta';
    const file = path.join(home, 'theme-arts', 'terminal.json');
    await search.fill(id);
    await search.press('Enter');
    assert.equal(await hex.getAttribute('aria-label'), id + ' HEX');
    assert.match(await page.locator('aside').innerText(), /No sample for this setting/);
    assert.match(await page.locator('#origin').innerText(), /Inherited/);
    assert.equal(await page.evaluate(() => sent.length), 1);
    await hex.fill('#aabbcc');
    await hex.press('Enter');
    await v.send(await page.evaluate(() => sent.at(-1)));
    await reply(v.last);
    assert.deepEqual(JSON.parse(fs.readFileSync(file)).colors, { [id]: '#aabbcc' });
    assert.match(await page.locator('#origin').innerText(), /Overridden/);
    await page.locator('#reset').click();
    await v.send(await page.evaluate(() => sent.at(-1)));
    await reply(v.last);
    assert.deepEqual(JSON.parse(fs.readFileSync(file)).colors, {});
    assert.match(await page.locator('#origin').innerText(), /Inherited/);
});
test('TA-08 every pinned ID resolves to the correct property and area', async (t) => {
    const { page } = await setup(t, 'Coverage');
    const ids = require('./ids.json');
    assert.equal(ids.length, 971);
    const failures = await page.evaluate((keys) => {
        const search = document.querySelector('#search');
        return keys.filter((key) => {
            search.value = key;
            search.dispatchEvent(new Event('input'));
            const item = document.querySelector('#matches button');
            if (!item || item.dataset.id !== key || !item.closest('[role=group]')?.getAttribute('aria-label'))
                return true;
            search.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
            return document.querySelector('#hex').getAttribute('aria-label') !== key + ' HEX';
        });
    }, ids);
    assert.equal(failures.length, 0, failures.slice(0, 5).join(','));
    assert.equal(await page.evaluate(() => sent.length), 1);
});
test('TA-08 custom selection is explicit, valid and independent of imported unknown colors', async (t) => {
    const { page, v, reply } = await setup(t, 'Custom');
    const id = 'vendor.customAccent',
        search = page.locator('#search');
    await reply({ ...v.last, session: 'new', previousSession: v.last.session, colors: { 'partner.extra': '#fedcba' } });
    await search.fill('partner.extra');
    await search.press('Enter');
    assert.equal(await page.locator('#hex').inputValue(), '#fedcba');
    for (const invalid of ['custom..foo', 'bad name', '../bad', '__proto__.bad', 'x.constructor', 'bad.<b>']) {
        await search.fill(invalid);
        assert.equal(await page.getByRole('button', { name: /Add custom ID/ }).count(), 0);
    }
    await search.fill(id);
    await search.press('Enter');
    assert.equal(await page.locator('#hex').inputValue(), '#fedcba');
    await page.getByRole('button', { name: /Add custom ID/ }).click();
    assert.equal(await page.evaluate(() => sent.length), 1);
    assert.equal(await page.locator('#hex').inputValue(), '');
    await page.locator('#hex').fill('#AABBCC');
    await page.locator('#hex').press('Enter');
    await v.send({ ...(await page.evaluate(() => sent.at(-1))), session: v.last.session });
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(home, 'theme-arts', 'custom.json'))).colors, {
        [id]: '#aabbcc'
    });
});
test('TA-08 grouped browse, changed only, Escape and narrow layout', async (t) => {
    const { page, v, reply } = await setup(t, 'Browse');
    await reply({
        ...v.last,
        session: 'browse',
        previousSession: v.last.session,
        colors: { 'partner.extra': '#111111', 'terminal.ansiRed': '#222222' }
    });
    const changed = page.getByLabel('Changed only'),
        area = page.getByLabel('Color area');
    await changed.check();
    const keys = () => page.locator('#matches [data-id]').evaluateAll((nodes) => nodes.map((n) => n.dataset.id));
    assert.deepEqual(await keys(), ['terminal.ansiRed', 'partner.extra']);
    await area.selectOption('Integrated Terminal');
    assert.deepEqual(await keys(), ['terminal.ansiRed']);
    await changed.uncheck();
    assert.equal((await keys()).length, 61);
    await area.press('Escape');
    assert.equal(await page.locator('#hex').getAttribute('aria-label'), 'editor.background HEX');
    await page.locator('#search').fill('ansi bright');
    await page.setViewportSize({ width: 320, height: 680 });
    await page.emulateMedia({ forcedColors: 'active' });
    await page.locator('#toggle').click();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
    await page.locator('#search').press('ArrowDown');
    await page.keyboard.press('Enter');
    assert.match(await page.locator('#hex').getAttribute('aria-label'), /^terminal.ansiBright/);
    assert.equal(await page.evaluate(() => sent.length), 1);
});
test('TA-08 arbitrary host messages cannot bypass ID or transparency checks', async (t) => {
    const { v } = await setup(t, 'Unsafe');
    for (const target of [
        '__proto__',
        'bad name',
        '../path',
        'x.constructor',
        'x..name',
        'terminal.findMatchBackground',
        'editor.wordHighlightBackground',
        {},
        42
    ]) {
        await v.send({ kind: 'edit', session: v.last.session, target, base: 0, id: 1, value: '#ffffff' });
        assert.equal(v.last.kind, 'rejected', String(target));
    }
});
test('TA-08 imported extension id with no dot can be edited without touching unrelated data', async (t) => {
    const { v, page, reply } = await setup(t, 'Partner');
    const file = path.join(home, 'theme-arts', 'partner.json');
    panels.at(-1).close();
    const data = JSON.parse(fs.readFileSync(file));
    data.colors = { customAccent: '#abc', 'x.kept': '#ffffff66' };
    fs.writeFileSync(file, JSON.stringify(data));
    await openTheme('Partner');
    const opened = panels.at(-1).webview;
    await opened.send({ kind: 'ready' });
    await reply({ ...opened.last, previousSession: v.last.session });
    await page.locator('#search').fill('customAccent');
    await page.locator('#search').press('Enter');
    assert.equal(await page.locator('#hex').inputValue(), '#abc');
    await page.locator('#reset').click();
    await opened.send(await page.evaluate(() => sent.at(-1)));
    assert.deepEqual(JSON.parse(fs.readFileSync(file)).colors, { 'x.kept': '#ffffff66' });
});
test('TA-08 keyboard browse has one tab stop and restores the original selection', async (t) => {
    const { page } = await setup(t, 'Keyboard');
    const search = page.locator('#search');
    await search.fill('terminal.ansi');
    await search.press('ArrowDown');
    const focused = () => page.evaluate(() => document.activeElement.dataset.id);
    assert.equal(await focused(), 'terminal.ansiBlack');
    await page.keyboard.press('ArrowDown');
    assert.equal(await focused(), 'terminal.ansiBlue');
    await page.keyboard.press('End');
    assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Add custom ID · terminal.ansi');
    await page.keyboard.press('ArrowUp');
    assert.equal(await focused(), 'terminal.ansiYellow');
    assert.equal(
        await page.locator('#matches button').evaluateAll((rows) => rows.filter((r) => r.tabIndex === 0).length),
        1
    );
    await page.keyboard.press('Escape');
    assert(await search.evaluate((el) => el === document.activeElement));
    assert.equal(await page.locator('#hex').getAttribute('aria-label'), 'editor.background HEX');
});
