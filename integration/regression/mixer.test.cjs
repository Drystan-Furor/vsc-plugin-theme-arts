const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { setup, home, panels, modes, names, commands } = require('./editor-host.cjs');
async function mixer(t, name, value) {
    const { page, v, reply } = await setup(t, name);
    await reply({
        ...v.last,
        session: name,
        previousSession: v.last.session,
        colors: { 'editor.background': value },
        value
    });
    const field = (id) => page.locator('#' + id);
    const edits = () => page.evaluate(() => sent.filter((m) => m.kind === 'edit'));
    return { page, field, edits, reply };
}
test('TA-07 #ffffff66 100 RGB round trips retain alpha 102 and never write', async (t) => {
    const { page, field, edits } = await mixer(t, 'Roundtrip', '#ffffff66');
    assert.equal(await field('hexMode').getAttribute('aria-pressed'), 'true');
    await page.evaluate(() => {
        for (let i = 0; i < 100; i++) {
            document.querySelector('#rgbMode').click();
            document.querySelector('#hexMode').click();
        }
    });
    assert.equal(await field('hex').inputValue(), '#ffffff66');
    assert.equal(await field('opacity').inputValue(), '40');
    assert.equal(await field('red').inputValue(), '255');
    assert.deepEqual(await edits(), []);
});
test('TA-07 RGB validation, opacity, zero and keyboard', async (t) => {
    const { field, edits } = await mixer(t, 'Bytes', '#007acc00');
    await field('rgbMode').click();
    const red = field('red');
    await red.fill('256');
    await red.blur();
    assert.match(await field('error').textContent(), /255/);
    assert.deepEqual(await edits(), []);
    await red.press('Escape');
    assert.equal(await red.inputValue(), '0');
    await field('opacity').fill('50');
    await field('opacity').press('Enter');
    assert.equal((await edits()).at(-1).value, '#007acc80');
    await field('blueRange').press('ArrowRight');
    assert.equal((await edits()).at(-1).value, '#007acd80');
    await field('opacityRange').press('Home');
    assert.equal((await edits()).at(-1).value, '#007acd00');
    assert.equal((await edits()).length, 3);
});
test('TA-07 grayscale hue retained, shorthand, inherited and invalid HEX', async (t) => {
    const { field, edits } = await mixer(t, 'Gray', '#80808001');
    await field('hue').fill('240');
    await field('hue').press('Enter');
    assert.deepEqual(await edits(), []);
    await field('saturation').fill('100');
    await field('saturation').press('Enter');
    assert.equal((await edits()).at(-1).value, '#00008001');
    await field('hex').fill('#1234');
    await field('hex').press('Enter');
    await field('rgbMode').click();
    assert.equal(await field('red').inputValue(), '17');
    assert.equal(await field('green').inputValue(), '34');
    assert.equal(await field('blue').inputValue(), '51');
    await field('blue').fill('52');
    await field('blue').press('Enter');
    assert.equal((await edits()).at(-1).value, '#11223444');
});
test('TA-07 single commit on release, Escape rolls back wheel pad and slider', async (t) => {
    const { page, field, edits } = await mixer(t, 'Drag', '#33aa7781');
    for (const id of ['wheel', 'pad', 'opacityRange']) {
        const control = field(id);
        await control.scrollIntoViewIfNeeded();
        const b = await control.boundingBox();
        const point = (f) =>
            page.mouse.move(
                b.x + b.width * (id === 'wheel' ? 0.5 + 0.45 * Math.sin(f * 6.28) : f),
                b.y + b.height * (id === 'wheel' ? 0.5 - 0.45 * Math.cos(f * 6.28) : 0.5),
                { steps: 5 }
            );
        const start = await field('hex').inputValue(),
            count = (await edits()).length;
        await point(0.2);
        await page.mouse.down();
        await point(0.8);
        assert.notEqual(await field('hex').inputValue(), start);
        assert.equal((await edits()).length, count);
        await page.keyboard.press('Escape');
        await point(0.9);
        await page.mouse.up();
        assert.equal(await field('hex').inputValue(), start);
        assert.equal((await edits()).length, count);
        await point(0.3);
        await page.mouse.down();
        await point(0.75);
        await page.mouse.up();
        assert.equal((await edits()).length, count + 1);
    }
});
test('TA-07 every alpha byte survives a channel edit', async (t) => {
    const { page } = await mixer(t, 'Alpha', '#000000');
    const invalid = await page.evaluate(() => {
        const errors = [];
        for (let i = 0; i < 256; i++) {
            const suffix = i.toString(16).padStart(2, '0');
            hex.value = '#010203' + suffix;
            hex.dispatchEvent(new Event('input'));
            hex.dispatchEvent(new Event('blur'));
            rgbMode.click();
            red.value = '4';
            red.dispatchEvent(new Event('input'));
            red.dispatchEvent(new Event('blur'));
            if (sent.at(-1).value !== '#040203' + (i === 255 ? '' : suffix)) errors.push(i);
            hexMode.click();
        }
        return errors.length;
    });
    assert.equal(invalid, 0);
});
test('TA-07 six verified unique colors persist across host launches, exclude failures', async (t) => {
    const store = path.join(home, 'state.json');
    const host = (mode) =>
        JSON.parse(
            require('node:child_process')
                .execFileSync(process.execPath, [require.resolve('./recent.cjs'), home, mode])
                .toString()
        );
    host('write');
    assert.deepEqual(host('read'), ['#000003', '#000007', '#000006', '#000005', '#000004', '#000002']);
});
test('TA-07 swatch applies once, reset removes override and restores inherited value', async (t) => {
    const { page, field, edits, reply } = await mixer(t, 'Swatch', '#112233');
    await reply({ kind: 'saved', session: 'Swatch', id: 0, value: '#112233', recent: ['#aabbcc01'] });
    await page.getByRole('button', { name: 'Use #aabbcc01' }).click();
    assert.equal((await edits()).at(-1).value, '#aabbcc01');
    await field('reset').click();
    assert.equal((await edits()).at(-1).kind, 'edit');
    assert.equal((await edits()).at(-1).value, null);
    assert.equal(await field('hex').inputValue(), '');
    assert.equal((await edits()).length, 2);
});
test('TA-07 overlay opacity rejected before commit, keyboard reset and inherited state', async (t) => {
    const { page, field, edits } = await mixer(t, 'OverlayMix', '#abcdef');
    await field('search').fill('diffEditor.insertedTextBackground');
    await field('search').press('Enter');
    await field('opacityRange').press('End');
    assert.match(await field('error').textContent(), /transparen/);
    assert.equal((await edits()).length, 0);
    await field('opacityRange').press('Escape');
    assert.equal(await field('hex').inputValue(), '');
    assert.equal(await field('opacity').inputValue(), '24');
    await field('opacityRange').press('Home');
    assert.equal((await edits()).at(-1).value, '#439a5600');
    await field('reset').press('Enter');
    assert.equal((await edits()).at(-1).value, null);
    assert.equal(await field('opacity').inputValue(), '24');
});
test('TA-07 cancellation preserves remembered hue over gray', async (t) => {
    const { field, edits } = await mixer(t, 'Grayscale', '#888888');
    await field('hue').fill('145');
    await field('hue').press('Enter');
    await field('hue').fill('20');
    await field('hue').press('Escape');
    assert.equal(await field('hue').inputValue(), '145');
    assert.equal((await edits()).length, 0);
});
test('TA-07 narrow forced colors, wheel and reset remain visible', async (t) => {
    const { page, field } = await mixer(t, 'Compact', '#aabbcc');
    await page.setViewportSize({ width: 320, height: 680 });
    await page.emulateMedia({ forcedColors: 'active' });
    await field('toggle').click();
    assert((await field('reset').boundingBox()).height < 40);
    assert.notEqual(await field('wheel').evaluate((e) => getComputedStyle(e).backgroundImage), 'none');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
});
test('TA-07 reset deletes only the selected override on disk', async (t) => {
    modes.push('Dark');
    names.push('Deleted');
    await commands['themeArts.newTheme']();
    const v = panels.at(-1).webview;
    await v.send({ kind: 'ready' });
    for (const [base, [target, value]] of [
        ['tab.activeBackground', '#abc'],
        ['editor.background', '#123'],
        ['tab.activeBackground', null]
    ].entries()) {
        await v.send({ kind: 'edit', session: v.last.session, id: base + 1, base, target, value });
        assert.equal(v.last.kind, 'saved');
    }
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(home, 'theme-arts', 'deleted.json'))).colors, {
        'editor.background': '#112233'
    });
});
test('TA-07 pointer capture loss restores pad, keyboard swatches keep focus after save', async (t) => {
    const { page, field, edits, reply } = await mixer(t, 'Focus', '#123456');
    await field('pad').scrollIntoViewIfNeeded();
    const box = await field('pad').boundingBox();
    await field('pad').evaluate((e) =>
        e.addEventListener('pointerdown', (event) => e.releasePointerCapture(event.pointerId), { once: true })
    );
    await page.mouse.move(box.x + 10, box.y + 10);
    await page.mouse.down();
    await page.mouse.move(box.x + 30, box.y + 20);
    await page.mouse.up();
    assert.equal(await field('hex').inputValue(), '#123456');
    assert.equal((await edits()).length, 0);
    const ack = { kind: 'saved', session: 'Focus', id: 0, value: '#123456', recent: ['#123456', '#abcdef'] };
    await reply(ack);
    const button = page.getByRole('button', { name: 'Use #abcdef' });
    await button.press('Enter');
    await reply({ ...ack, id: 1, value: '#abcdef', recent: ['#abcdef', '#123456'] });
    assert(await button.evaluate((e) => document.activeElement === e));
});
test('TA-07 hue landmarks match wheel colors, no commit on unrelated arrow keys', async (t) => {
    const { page, field, edits } = await mixer(t, 'Spectrum', '#ff0000');
    for (const [i, expected] of [
        '#ff0000',
        '#ffff00',
        '#00ff00',
        '#00ffff',
        '#0000ff',
        '#ff00ff',
        '#ff0000'
    ].entries()) {
        await field('hue').fill(String(i * 60));
        await field('hue').press('Enter');
        assert.equal(await field('hex').inputValue(), expected);
    }
    await field('rgbMode').click();
    const count = (await edits()).length;
    await field('red').fill('12');
    await field('red').press('ArrowLeft');
    assert.equal((await edits()).length, count);
});
