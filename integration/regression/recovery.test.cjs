const test = require('node:test'),
    assert = require('node:assert/strict'),
    fs = require('node:fs'),
    path = require('node:path');
function setup(t) {
    const home = fs.mkdtempSync(path.join(require('os').tmpdir(), 'arts-'));
    t.after(() => fs.rmSync(home, { recursive: true, force: true }));
    const file = path.join(home, 'theme-arts', 'night.json');
    const host = (mode) =>
        JSON.parse(
            require('node:child_process')
                .execFileSync(process.execPath, [require.resolve('./host.cjs'), home, mode])
                .toString() || '{}'
        );
    const color = (p = file) => JSON.parse(fs.readFileSync(p)).colors['editor.background'];
    return { home, file, host, color };
}
test('TA-03 denied replacement: fresh host compares and explicitly recovers', (t) => {
    const { host, color } = setup(t);
    assert.match(host('new-denied').last.failure, /EACCES/);
    assert.equal(color(), undefined);
    const state = host('open').last;
    assert.equal(state.kind, 'draft');
    assert.equal(state.disk, 'Inherited');
    assert.equal(state.value, '#172334');
    assert.equal(color(), undefined);
    assert.equal(host('recover').last.kind, 'saved');
    assert.equal(color(), '#172334');
    assert.equal(host('open').last.kind, 'saved');
});
test('TA-03 kill immediately before replacement', (t) => {
    const { host, color } = setup(t);
    host('new-before');
    assert.equal(host('open').last.kind, 'draft');
    assert.equal(color(), undefined);
});
test('TA-03 kill immediately after replacement verifies without replay', (t) => {
    const { host, color, file } = setup(t);
    host('new-after');
    const ino = fs.statSync(file).ino;
    assert.equal(host('open').last.kind, 'saved');
    assert.equal(color(), '#172334');
    assert.equal(fs.statSync(file).ino, ino);
});
test('TA-03 latest pending edit survives failed queue', (t) => {
    const { host, color } = setup(t);
    host('new-burst');
    host('recover');
    assert.equal(color(), '#123456');
});
for (const mode of ['new-retry', 'new-memory-retry'])
    test('TA-03 ' + mode, (t) => {
        const { host, color } = setup(t);
        const { before, last } = host(mode);
        if (mode.includes('memory')) assert.match(before.failure, /only in memory/);
        assert.equal(last.kind, 'saved');
        assert.equal(color(), '#172334');
    });
test('TA-03 export verifies new copy and leaves original pending', (t) => {
    const { host, color, home } = setup(t);
    host('new-denied');
    assert.equal(host('export').last.kind, 'exported');
    assert.equal(color(path.join(home, 'copy.json')), '#172334');
    assert.equal(color(), undefined);
    assert.equal(host('open').last.kind, 'draft');
});
for (const mode of ['changed', 'deleted', 'corrupt'])
    test('TA-03 divergent ' + mode, (t) => {
        const { host, file } = setup(t);
        host('new-denied');
        if (mode === 'changed') fs.appendFileSync(file, ' ');
        if (mode === 'deleted') fs.unlinkSync(file);
        if (mode === 'corrupt') fs.writeFileSync(file, 'bad');
        const bytes = () => (fs.existsSync(file) ? fs.readFileSync(file) : null);
        const old = bytes();
        assert.equal(host('recover').last.kind, 'conflict');
        assert.deepEqual(bytes(), old);
        assert.equal(host('export').last.kind, 'exported');
    });
test('TA-03 unverified replacement reconciles on restart', (t) => {
    const { host, color } = setup(t);
    assert.match(host('new-readback').last.failure, /EIO/);
    assert.equal(host('open').last.kind, 'saved');
    assert.equal(color(), '#172334');
});
test('TA-03 reopen after recovery storage failure retains warning', (t) => {
    const { host } = setup(t);
    const state = host('new-memory-reopen').last;
    assert.equal(state.value, '#172334');
    assert.match(state.failure, /only in memory/);
});
test('TA-03 export cannot recreate missing original', (t) => {
    const { host, file } = setup(t);
    host('new-denied');
    fs.unlinkSync(file);
    assert.equal(host('export-original').last.kind, 'exportFailed');
    assert(!fs.existsSync(file));
});
test('TA-03 export cannot replace existing file', (t) => {
    const { host, home } = setup(t);
    host('new-denied');
    const copy = path.join(home, 'copy.json');
    fs.writeFileSync(copy, 'existing');
    assert.equal(host('export').last.kind, 'exportFailed');
    assert.equal(fs.readFileSync(copy, 'utf8'), 'existing');
});
test('TA-06 recover tab setting without adding editor background', (t) => {
    const { host, file } = setup(t);
    host('new-tab');
    const draft = host('open').last;
    assert.equal(draft.target, 'tab.activeBackground');
    assert.equal(draft.disk, 'Inherited');
    assert.equal(draft.value, '#172334');
    host('recover');
    assert.deepEqual(JSON.parse(fs.readFileSync(file)).colors, { 'tab.activeBackground': '#172334' });
});
test('TA-08 custom color recovers after denied replacement', (t) => {
    const { host, file } = setup(t);
    host('new-custom');
    const draft = host('open').last;
    assert.equal(draft.target, 'vendor.customAccent');
    assert.equal(draft.value, '#172334');
    host('recover');
    assert.deepEqual(JSON.parse(fs.readFileSync(file)).colors, { 'vendor.customAccent': '#172334' });
});
