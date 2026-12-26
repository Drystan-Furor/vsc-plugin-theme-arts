const test = require('node:test'),
    assert = require('node:assert/strict');
const fs = require('node:fs/promises'),
    os = require('node:os'),
    path = require('node:path');
const JSZip = require('jszip');
const listing = {
    publisher: 'StudioArt',
    name: 'night-shift',
    displayName: 'Night Shift',
    description: 'Calm editor colors.',
    version: '0.1.0'
};
const theme = {
    name: 'Midnight',
    type: 'dark',
    colors: { 'editor.background': '#111111' },
    tokenColors: [],
    semanticTokenColors: {}
};
test('TA-13 package excludes decoys beside source and verifies exact reviewed payload', async (t) => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'arts-test-'));
    t.after(() => fs.rm(dir, { recursive: true, force: true }));
    const file = path.join(dir, 'midnight.json');
    const bytes = Buffer.from(JSON.stringify(theme, null, 2) + '\n');
    await fs.writeFile(file, bytes);
    await fs.writeFile(path.join(dir, '.env'), 'TOKEN=DECOY');
    await fs.writeFile(path.join(dir, 'other.json'), '{"name":"Other"}');
    const { build } = require('../../out/packageTheme');
    const archive = await build(await fs.readFile(file), listing);
    const zip = await JSZip.loadAsync(archive);
    const entries = Object.keys(zip.files);
    assert.deepEqual(
        entries.sort(),
        [
            '[Content_Types].xml',
            'extension.vsixmanifest',
            'extension/package.json',
            'extension/readme.md',
            'extension/LICENSE.txt',
            'extension/themes/night-shift-color-theme.json'
        ].sort()
    );
    assert.deepEqual(await zip.file('extension/themes/night-shift-color-theme.json').async('nodebuffer'), bytes);
    const manifest = JSON.parse(await zip.file('extension/package.json').async('nodebuffer'));
    assert.deepEqual(manifest.contributes.themes, [
        { label: 'Midnight', uiTheme: 'vs-dark', path: './themes/night-shift-color-theme.json' }
    ]);
    assert.equal(manifest.main, undefined);
    assert.deepEqual(await fs.readFile(file), bytes);
});
test('TA-13 light base and supplied license', async () => {
    const { build } = require('../../out/packageTheme');
    const archive = await build(
        Buffer.from(JSON.stringify({ ...theme, type: 'light' })),
        listing,
        'Custom license text.'
    );
    const zip = await require('yauzl').fromBufferPromise(archive);
    const files = {};
    for await (const entry of zip.eachEntry()) {
        const stream = await zip.openReadStreamPromise(entry);
        files[entry.fileName] = await require('node:stream/consumers').text(stream);
    }
    assert.equal(JSON.parse(files['extension/package.json']).contributes.themes[0].uiTheme, 'vs');
    assert.equal(files['extension/LICENSE.txt'], 'Custom license text.');
});
test('TA-13 invalid metadata or unsupported imports fail before staging', async () => {
    const { build } = require('../../out/packageTheme');
    for (const invalid of [
        { name: '../oops' },
        { publisher: '' },
        { displayName: '  ' },
        { description: '\n' },
        { version: '1.0.0-beta' },
        { version: '01.2.3' }
    ]) {
        await assert.rejects(build(Buffer.from(JSON.stringify(theme)), { ...listing, ...invalid }));
    }
    for (const fields of [
        { include: './other' },
        { tokenColors: './other' },
        { main: './run.js' },
        { colors: { 'editor.background': 'x' } },
        { semanticTokenColors: { variable: '#fffa' } }
    ]) {
        await assert.rejects(build(Buffer.from(JSON.stringify({ ...theme, ...fields })), listing));
    }
});
test('TA-13 secret scanning and safe listing', async () => {
    const { build } = require('../../out/packageTheme');
    await assert.rejects(
        build(
            Buffer.from(JSON.stringify(theme)),
            listing,
            '-----BEGIN PRIVATE KEY-----\n' + 'X'.repeat(80) + '\n-----END PRIVATE KEY-----'
        )
    );
    await assert.rejects(
        build(Buffer.from(JSON.stringify(theme)), {
            ...listing,
            description: '![unreviewed](https://example.com/image.jpg)'
        })
    );
});
test('TA-13 modified theme and injected archive entries fail verification', async (t) => {
    const cp = require('node:child_process'),
        original = cp.execFile;
    t.after(() => {
        cp.execFile = original;
    });
    for (const entry of ['extension/themes/night-shift-color-theme.json', 'extra.txt']) {
        cp.execFile = (bin, args, options, cb) =>
            original(bin, args, options, async (err) => {
                if (err) return cb(err);
                const output = args.at(-1);
                const zip = await JSZip.loadAsync(await fs.readFile(output));
                zip.file(entry, 'unexpected', { createFolders: false });
                await fs.writeFile(output, await zip.generateAsync({ type: 'nodebuffer' }));
                cb(null, '');
            });
        await assert.rejects(
            require('../../out/packageTheme').build(Buffer.from(JSON.stringify(theme)), listing),
            /verification failed/
        );
    }
});
