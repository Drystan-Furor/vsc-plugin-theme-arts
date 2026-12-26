const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { setup, home } = require('./editor-host.cjs');
test('TA-06 active tab background by pointer and keyboard', async (t) => {
    const { page } = await setup(t, 'Pointer');
    const tab = page.locator('[data-bg="tab.activeBackground"]');
    const role = page.getByRole('button', { name: 'tab.activeBackground', exact: true });
    await tab.click();
    assert(await role.evaluate((el) => el === document.activeElement));
    assert(await page.getByRole('button', { name: 'tab.activeForeground', exact: true }).isVisible());
    await page.keyboard.press('Escape');
    assert(await tab.evaluate((el) => el === document.activeElement));
    await page.keyboard.press('Enter');
    assert(await role.evaluate((el) => el === document.activeElement));
    assert.equal(await page.evaluate(() => sent.length), 1);
});
test('TA-06 multi-color edits survive delayed acknowledgement and preserve editor', async (t) => {
    const { page, v, reply } = await setup(t, 'Queued');
    const input = page.locator('#hex');
    for (const [key, value] of [
        ['tab.activeBackground', '#152636'],
        ['activityBar.inactiveForeground', '#abcdef88']
    ]) {
        await page
            .locator('[data-bg="' + key + '"],[data-fg="' + key + '"]')
            .first()
            .click();
        await input.fill(value);
        await input.press('Enter');
    }
    const edits = await page.evaluate(() => sent.slice(1));
    assert.equal(edits.length, 2);
    await v.send(edits[0]);
    await reply(v.last);
    assert.equal(await input.inputValue(), '#abcdef88');
    await v.send(edits[1]);
    await reply(v.last);
    assert.equal(await page.locator('output').innerText(), 'Saved');
    const theme = JSON.parse(fs.readFileSync(path.join(home, 'theme-arts', 'queued.json')));
    assert.deepEqual(theme.colors, {
        'tab.activeBackground': '#152636',
        'activityBar.inactiveForeground': '#abcdef88'
    });
    await v.send({ kind: 'edit', session: v.last.session, id: 3, base: 2, target: '__proto__', value: '#123456' });
    assert.equal(v.last.kind, 'rejected');
});
test('TA-06 wide sample, role switching, search, forced colors and narrow split', async (t) => {
    const { page } = await setup(t, 'Narrow');
    for (const cls of ['tree', 'rail', 'tabs', 'gutter', 'code', 'terminal', 'status'])
        assert(await page.locator('.' + cls).isVisible());
    await page.locator('[data-bg="list.activeSelectionBackground"]').click();
    await page.getByRole('button', { name: 'list.activeSelectionForeground', exact: true }).click();
    assert.equal(await page.locator('#hex').getAttribute('aria-label'), 'list.activeSelectionForeground HEX');
    await page.getByRole('button', { name: 'Show in preview' }).click();
    assert.equal(await page.evaluate(() => document.activeElement.dataset.fg), 'list.activeSelectionForeground');
    await page.locator('#search').fill('statusBar.debuggingBackground');
    await page.locator('#search').press('Enter');
    assert.equal(await page.locator('#scene').inputValue(), 'Debugging');
    await page.setViewportSize({ width: 320, height: 640 });
    await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
    await page.getByRole('button', { name: 'Hide preview' }).click();
    assert(await page.locator('#hex').isVisible());
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
    assert.equal(await page.locator('output').innerText(), 'Saved');
    await page.getByRole('button', { name: 'Show in preview' }).click();
    assert.equal(await page.evaluate(() => document.activeElement.dataset.bg), 'statusBar.debuggingBackground');
});
test('TA-06 search reaches all sample settings, no writes, high contrast and valid overlays', async (t) => {
    const { page, v, reply } = await setup(t, 'All');
    const keys = await page.evaluate(() => Object.keys(JSON.parse(document.querySelector('#frame').dataset.defaults)));
    for (const id of keys) {
        await page.locator('#search').fill(id);
        await page.locator('#search').press('Enter');
        assert.equal(await page.locator('#hex').getAttribute('aria-label'), id + ' HEX');
        assert(await page.locator('#frame .selected').isVisible(), id);
    }
    assert.equal(await page.evaluate(() => sent.length), 1);
    await page.locator('#hex').fill('#ff0000');
    await page.locator('#hex').press('Enter');
    assert.equal(await page.evaluate(() => sent.length), 1);
    assert.match(await page.locator('#error').textContent(), /transparen/i);
    await v.send({
        kind: 'edit',
        session: v.last.session,
        id: 1,
        base: 0,
        target: 'diffEditor.removedTextBackground',
        value: '#fff'
    });
    assert.equal(v.last.kind, 'rejected');
});
test('TA-06 imported colors, light theme and keyboard sizing', async (t) => {
    const { page, v, reply } = await setup(t, 'Light', 'Light');
    await reply({
        kind: 'saved',
        session: 'fresh',
        previousSession: v.last.session,
        id: 0,
        colors: { 'tab.activeBackground': '#112233' },
        value: ''
    });
    const tab = page.locator('[data-bg="tab.activeBackground"]');
    assert.equal(await tab.evaluate((e) => getComputedStyle(e).backgroundColor), 'rgb(17, 34, 51)');
    await page.locator('#split').press('ArrowRight');
    assert.equal(await page.locator('#split').getAttribute('aria-valuenow'), '310');
    await tab.click();
    assert.equal(await page.locator('#hex').inputValue(), '#112233');
});
test('TA-06 switching scenes from status keeps overlay visible and returns keyboard focus', async (t) => {
    const { page } = await setup(t, 'Scenes');
    await page.locator('.status').click();
    for (const [scene, selector] of [
        ['Notification', '#notice'],
        ['Search', '#searchBox'],
        ['Diff', '#diff']
    ]) {
        await page.locator('#scene').selectOption(scene);
        assert(await page.locator(selector).isVisible(), scene);
    }
    await page.locator('#search').fill('active tab background');
    await page.locator('#search').press('Enter');
    assert.equal(await page.locator('#hex').getAttribute('aria-label'), 'tab.activeBackground HEX');
});
test('TA-06 imported opaque diff is preserved with a warning and transparent correction works', async (t) => {
    const { page, v, reply } = await setup(t, 'Overlay');
    const key = 'diffEditor.insertedTextBackground';
    await reply({
        kind: 'saved',
        session: 'second',
        previousSession: v.last.session,
        id: 0,
        colors: { [key]: '#abcdef' },
        value: ''
    });
    await page.locator('#search').fill(key);
    await page.locator('#search').press('Enter');
    assert.match(await page.locator('#error').textContent(), /transparen/i);
    assert.equal(await page.evaluate(() => sent.length), 1);
    await page.locator('#hex').fill('#abc8');
    await page.locator('#hex').press('Enter');
    assert.equal(await page.evaluate(() => sent.at(-1).target), key);
});
