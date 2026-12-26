const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { join } = require('node:path');
const { execFileSync } = require('node:child_process');
const lib = require('../../out/library');
function setup(t) {
    const home = fs.mkdtempSync(join(require('os').tmpdir(), 'arts-'));
    t.after(() => fs.rmSync(home, { recursive: true, force: true }));
    return join(home, 'theme-arts');
}
function fresh(dir) {
    return JSON.parse(
        execFileSync(process.execPath, [
            '-e',
            'require(process.argv[1]).list(process.argv[2]).then(x=>console.log(JSON.stringify(x)))',
            require.resolve('../../out/library'),
            dir
        ])
    );
}
test('TA-01 Dark Night Shift survives fresh host', async (t) => {
    const dir = setup(t);
    await lib.create(dir, 'Night Shift', 'dark');
    const [theme] = fresh(dir);
    assert.equal(theme?.name, 'Night Shift');
    assert.equal(theme.type, 'dark');
    assert.deepEqual(JSON.parse(fs.readFileSync(join(dir, 'night-shift.json'))), theme);
});
test('TA-01 unsafe names rejected before creation', async (t) => {
    const dir = setup(t);
    for (const name of ['', '../bad', 'NUL', 'a/b', 'foo\n', 'CON', 'com1', 'a'.repeat(251)])
        await assert.rejects(lib.create(dir, name, 'light'));
    assert(!fs.existsSync(dir));
});
test('TA-01 equivalent names cannot replace bytes', async (t) => {
    const dir = setup(t);
    await lib.create(dir, 'Café Day', 'light');
    await assert.rejects(lib.create(dir, ' CAFE\u0301  DAY ', 'dark'), { code: 'EEXIST' });
    assert.equal(fresh(dir)[0].type, 'light');
});
test('TA-01 damaged entries and links isolated', async (t) => {
    const dir = setup(t);
    await lib.create(dir, 'Day', 'light');
    await lib.create(dir, 'Night', 'dark');
    fs.writeFileSync(join(dir, 'bad.json'), '{');
    fs.writeFileSync(join(dir, 'broken.json'), '{}');
    fs.symlinkSync(join(dir, 'day.json'), join(dir, 'link.json'));
    assert.deepEqual(
        fresh(dir)
            .map((x) => x.name)
            .sort(),
        ['Day', 'Night']
    );
});
test('TA-01 library link rejected', async (t) => {
    const dir = setup(t);
    fs.symlinkSync(join(dir, '..'), dir, process.platform === 'win32' ? 'junction' : 'dir');
    await assert.rejects(lib.create(dir, 'Escape', 'dark'));
});
