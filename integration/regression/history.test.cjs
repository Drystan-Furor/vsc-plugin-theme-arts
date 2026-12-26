const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { window, setup, home, panels, openTheme } = require('./editor-host.cjs');
fs.mkdirSync(path.join(home, 'theme-arts'), { recursive: true });
const file = (name) => path.join(home, 'theme-arts', name.toLowerCase() + '.json');
async function open(name) {
    await openTheme(name);
    const v = panels.at(-1).webview;
    await v.send({ kind: 'ready' });
    return v;
}
test('TA-09 50-shade drag, undo once, reopen inherited color', async (t) => {
    const { page, v, reply } = await setup(t, 'Shade');
    const b = await page.locator('#pad').boundingBox();
    await page.mouse.move(b.x + 5, b.y + 5);
    await page.mouse.down();
    await page.mouse.move(b.x + 80, b.y + 72, { steps: 50 });
    await page.mouse.up();
    const sent = await page.evaluate(() => window.sent);
    assert.equal(sent.length, 2);
    await v.send(sent[1]);
    await reply(v.last);
    assert.equal(v.last.id, 1);
    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    const undo = await page.evaluate(() => sent.at(-1));
    assert.equal(undo.kind, 'undo');
    await v.send(undo);
    await reply(v.last);
    assert.equal(v.last.id, 2);
    assert.equal(v.last.kind, 'saved');
    assert.equal(await page.locator('#hex').inputValue(), '');
    assert(await page.locator('#undo').isDisabled());
    assert(await page.locator('#redo').isEnabled());
    panels.at(-1).close();
    const next = await open('Shade');
    assert.deepEqual(next.last.colors, {});
    assert.deepEqual(JSON.parse(fs.readFileSync(file('Shade'))).colors, {});
});
async function fresh(name, colors) {
    const obj = {
        name,
        type: 'dark',
        metadata: { untouched: [1, 'a'] },
        tokenColors: [{ settings: { fontStyle: 'normal' } }]
    };
    if (colors) obj.colors = colors;
    fs.writeFileSync(file(name), JSON.stringify(obj));
    return { v: await open(name), original: obj, disk: () => JSON.parse(fs.readFileSync(file(name))) };
}
function action(v, kind, base, target, value) {
    return v.send({ kind, base, id: base + 1, session: v.last.session, target, value });
}
test('TA-09 exact original casing, reset and key isolation, branch invalidation', async () => {
    const { v, original, disk } = await fresh('Exact', { 'custom.accent': '#AAbbCC01', 'editor.background': '#AbC' });
    await action(v, 'edit', 0, 'custom.accent', null);
    await action(v, 'edit', 1, 'tab.activeBackground', '#abc');
    await action(v, 'undo', 2);
    assert.deepEqual(disk().colors, { 'editor.background': '#AbC' });
    await action(v, 'undo', 3);
    assert.deepEqual(disk(), original);
    await action(v, 'redo', 4);
    assert.deepEqual(disk().colors, { 'editor.background': '#AbC' });
    await action(v, 'edit', 5, 'editor.background', '#ffffff');
    assert.equal(v.last.canRedo, false);
    await action(v, 'redo', 6);
    assert.equal(v.last.id, 6);
    assert.deepEqual(disk().colors, { 'editor.background': '#ffffff' });
});
test('TA-09 immediate, duplicate, stale and queued history operations preserve absence', async () => {
    const { v, original, disk } = await fresh('Sparse');
    const write = action(v, 'edit', 0, 'editor.background', '#123');
    const undo = action(v, 'undo', 1);
    await action(v, 'undo', 1);
    await Promise.all([write, undo]);
    assert.deepEqual(disk(), original);
    assert.equal(v.last.canRedo, true);
    assert.equal(v.last.canUndo, false);
    await action(v, 'redo', 2);
    assert.equal(disk().colors['editor.background'], '#112233');
    await action(v, 'undo', 3);
    assert.deepEqual(disk(), original);
});
test('TA-09 conflict reload clears incompatible history', async () => {
    const { v, disk } = await fresh('Conflict', {});
    await action(v, 'edit', 0, 'editor.background', '#abcdef');
    fs.writeFileSync(file('Conflict'), JSON.stringify({ ...disk(), colors: { 'x.y': '#aba' } }));
    await action(v, 'undo', 1);
    assert.equal(v.last.kind, 'conflict');
    window.showWarningMessage = () => 'Reload';
    await v.send({ kind: 'reload', session: v.last.session });
    assert.equal(v.last.canUndo, false);
    assert.equal(v.last.canRedo, false);
    assert.deepEqual(disk().colors, { 'x.y': '#aba' });
});
test('TA-09 native field undo and history shortcuts, selected role, redo and branch', async (t) => {
    const { page, v, reply } = await setup(t, 'Keys');
    const input = page.locator('#hex');
    const sync = async (kind) => {
        const msg = await page.evaluate(() => sent.at(-1));
        assert.equal(msg.kind, kind);
        await v.send(msg);
        await reply(v.last);
    };
    await input.fill('#123456');
    await input.press('Enter');
    await sync('edit');
    await input.press('End');
    await page.keyboard.type('aa');
    await input.press('ControlOrMeta+z');
    assert.equal(await page.evaluate(() => sent.length), 2);
    await input.press('Escape');
    await page.locator('[data-bg="tab.activeBackground"]').click();
    await input.fill('#abcdef');
    await input.press('Enter');
    await sync('edit');
    await page.locator('[data-bg="editor.background"]').click();
    await page.keyboard.press('ControlOrMeta+z');
    await sync('undo');
    assert.equal(await input.getAttribute('aria-label'), 'tab.activeBackground HEX');
    assert.equal(await input.inputValue(), '');
    assert.equal(await page.locator('#origin').innerText(), 'Inherited');
    await page.keyboard.press('ControlOrMeta+Shift+z');
    await sync('redo');
    assert.equal(await input.inputValue(), '#abcdef');
    assert.equal(await page.locator('#red').inputValue(), '171');
    await page.locator('#undo').click();
    await sync('undo');
    await input.fill('#112233');
    await input.press('Enter');
    await sync('edit');
    assert(await page.locator('#redo').isDisabled());
    assert.deepEqual(JSON.parse(fs.readFileSync(file('Keys'))).colors, {
        'editor.background': '#123456',
        'tab.activeBackground': '#112233'
    });
    await page.setViewportSize({ width: 320, height: 680 });
    await page.emulateMedia({ forcedColors: 'active' });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
});
test('TA-09 close during save, reopen unchanged, undo imported colors then reopen and redo', async () => {
    const { v, original, disk } = await fresh('Import', {
        'editor.background': '#AbC',
        'unrelated.opaque': '#aaaaaa80'
    });
    const write = action(v, 'edit', 0, 'editor.background', '#172334');
    panels.at(-1).close();
    const next = await open('Import');
    await write;
    assert.equal(next.last.canUndo, true);
    await action(next, 'undo', 0);
    assert.deepEqual(disk(), original);
    panels.at(-1).close();
    const redo = await open('Import');
    assert.equal(redo.last.canRedo, true);
    await action(redo, 'redo', 0);
    assert.deepEqual(disk(), { ...original, colors: { ...original.colors, 'editor.background': '#172334' } });
});
test('TA-09 external change and unrelated theme do not inherit stale history', async () => {
    const { v, disk } = await fresh('Outside', {});
    await action(v, 'edit', 0, 'editor.background', '#123456');
    panels.at(-1).close();
    const other = await fresh('Separate', {});
    assert.equal(other.v.last.canUndo, false);
    const updated = { ...disk(), metadata: { external: true } };
    fs.writeFileSync(file('Outside'), JSON.stringify(updated));
    const next = await open('Outside');
    assert.equal(next.last.canUndo, false);
    assert.equal(next.last.canRedo, false);
    await action(next, 'undo', 0);
    assert.deepEqual(disk(), updated);
});
test('TA-09 failed undo preserves prior file, retry verifies inherited color and enables redo', async () => {
    const { v, disk } = await fresh('Failure', {});
    await action(v, 'edit', 0, 'tab.activeBackground', '#abc');
    const fsp = require('node:fs/promises'),
        rename = fsp.rename;
    try {
        fsp.rename = async (a, b) => {
            if (b === file('Failure')) throw Error('EACCES');
            return rename(a, b);
        };
        await action(v, 'undo', 1);
    } finally {
        fsp.rename = rename;
    }
    assert.equal(v.last.kind, 'failed');
    assert.equal(v.last.canRedo, false);
    assert.deepEqual(disk().colors, { 'tab.activeBackground': '#aabbcc' });
    await v.send({ kind: 'retry', session: v.last.session });
    assert.equal(v.last.canRedo, true);
    assert.deepEqual(disk().colors, {});
});
test('TA-09 history in flight cannot be overtaken by another color edit', async (t) => {
    const { page, v, reply } = await setup(t, 'Ordering');
    const hex = page.locator('#hex');
    await hex.fill('#112233');
    await hex.press('Enter');
    await v.send(await page.evaluate(() => sent.at(-1)));
    await reply(v.last);
    await page.locator('#undo').click();
    const msg = await page.evaluate(() => sent.at(-1));
    assert.equal(msg.kind, 'undo');
    assert.equal(await hex.isEditable(), false);
    const pending = v.send(msg);
    await reply(v.last);
    assert.equal(await hex.isEditable(), true);
    assert.equal(await hex.inputValue(), '');
    assert.equal(await page.locator('output').innerText(), 'Saving…');
    await pending;
    await reply(v.last);
    assert.equal(await page.locator('output').innerText(), 'Saved');
});
