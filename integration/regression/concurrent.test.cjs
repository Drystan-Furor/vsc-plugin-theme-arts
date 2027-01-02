const test = require('node:test'),
    assert = require('node:assert/strict'),
    fs = require('node:fs'),
    path = require('node:path');
const { fork } = require('node:child_process'),
    { once } = require('node:events');
const { create } = require('../../out/library');
async function setup(t) {
    const home = fs.mkdtempSync(path.join(require('os').tmpdir(), 'arts-'));
    const dir = path.join(home, 'theme-arts'),
        file = path.join(dir, 'night.json');
    await create(dir, 'Night', 'dark');
    await create(dir, 'Day', 'light');
    const kids = [];
    t.after(async () => {
        for (const child of kids) if (child.kill()) await once(child, 'exit');
        fs.rmSync(home, { recursive: true, force: true });
    });
    function host(name = 'Night', choice = 'yes') {
        const child = fork(require.resolve('./worker.cjs'), [home, name, choice]);
        kids.push(child);
        const send = async (kind) => {
            child.send(kind);
            return (await once(child, 'message'))[0];
        };
        send.kill = async () => {
            child.kill('SIGKILL');
            await once(child, 'exit');
        };
        return send;
    }
    return { host, file, dir, home };
}
test('TA-04 stale second host cannot submit or leave a draft', async (t) => {
    const { host, file, home } = await setup(t);
    const writer = host(),
        reader = host('Night', 'no');
    await writer('ready');
    const start = await reader('ready');
    await writer('edit');
    const result = await reader('edit');
    assert.equal(JSON.parse(fs.readFileSync(file)).colors['editor.background'], '#123456');
    assert.equal(start.kind, 'readonly');
    assert.equal(result.kind, 'readonly');
    assert(!fs.existsSync(path.join(home, 'private', 'drafts', 'night.json')));
});
test('TA-04 independent themes and reload after writer dies', async (t) => {
    const { host } = await setup(t);
    const writer = host(),
        reader = host(),
        day = host('Day');
    await writer('ready');
    await reader('ready');
    assert.equal((await day('ready')).kind, 'saved');
    assert.equal((await reader('reload')).kind, 'readonly');
    await writer('edit');
    await writer.kill();
    const loaded = await reader('reload');
    assert.equal(loaded.kind, 'saved');
    assert.equal(loaded.value, '#123456');
    assert.equal(loaded.prompts.length, 1);
});
for (const operation of ['lstat', 'readdir']) {
    test('TA-04 retry if another writer releases the lock before ' + operation, async (t) => {
        const { acquire } = require('../../out/writer');
        const { dir } = await setup(t);
        const first = await acquire(dir, 'night.json', assert.fail);
        const inspect = fs.promises[operation];
        t.mock.method(fs.promises, operation, async (file, ...args) => {
            if (file.endsWith('.lock')) await first.release();
            return inspect(file, ...args);
        });
        const next = await acquire(dir, 'night.json', assert.fail);
        assert(next);
        await next.check();
        await next.release();
    });
}
test('TA-04 stale recovery cancelled and simultaneous claim', async (t) => {
    const { host } = await setup(t);
    const writer = host();
    await writer('ready');
    await writer.kill();
    assert.equal((await host('Night', 'no')('ready')).kind, 'readonly');
    const a = host(),
        b = host();
    const states = await Promise.all([a('ready'), b('ready')]);
    assert.deepEqual(states.map((s) => s.kind).sort(), ['readonly', 'saved']);
});
for (const mode of ['changed', 'missing', 'invalid'])
    test('TA-04 ' + mode + ' conflict offers diff and independent copy', async (t) => {
        const { host, file, dir } = await setup(t),
            writer = host();
        await writer('ready');
        if (mode === 'missing') fs.unlinkSync(file);
        if (mode === 'invalid') fs.writeFileSync(file, '{oops');
        if (mode === 'changed')
            fs.writeFileSync(
                file,
                JSON.stringify({ ...JSON.parse(fs.readFileSync(file)), colors: { 'editor.background': '#111111' } })
            );
        const bytes = () => (fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null);
        const old = bytes();
        assert.equal((await writer('edit')).kind, 'conflict');
        const { diff } = await writer('compare');
        assert.equal(diff[0], 'vscode.diff');
        if (old) assert.equal(diff[1], old);
        assert.match(diff[2], /#123456/);
        assert.equal((await writer('keepBoth')).kind, 'copied');
        assert.equal(bytes(), old);
        assert.equal(
            JSON.parse(fs.readFileSync(path.join(dir, 'night-copy.json'))).colors['editor.background'],
            '#123456'
        );
    });
for (const choice of ['yes', 'no'])
    test('TA-04 reload confirmation ' + choice, async (t) => {
        const { host, file, home } = await setup(t),
            writer = host('Night', choice);
        await writer('ready');
        fs.appendFileSync(file, ' ');
        await writer('edit');
        const answer = await writer('reload');
        assert.equal(answer.prompts.length, 1);
        assert.equal(answer.kind, choice === 'yes' ? 'saved' : 'conflict');
        assert.equal(fs.existsSync(path.join(home, 'private', 'drafts', 'night.json')), choice === 'no');
    });
test('TA-04 reload invalidates stale session after ordinary close', async (t) => {
    const { host } = await setup(t),
        a = host(),
        b = host();
    await a('ready');
    const first = await b('ready');
    await a('close');
    let second;
    for (let attempt = 0; attempt < 100; attempt++) {
        second = await b('reload');
        if (second.kind !== 'readonly') break;
        await new Promise((r) => setTimeout(r, 20));
    }
    assert.equal(second.prompts.length, 0);
    assert.equal(second.kind, 'saved');
    assert.notEqual(first.session, second.session);
});
test('TA-04 unknown owner stays read-only', async (t) => {
    const { host, dir } = await setup(t),
        a = host(),
        b = host();
    await a('ready');
    const lock = path.join(
        dir,
        fs.readdirSync(dir).find((s) => s.endsWith('.lock'))
    );
    fs.writeFileSync(path.join(lock, 'unknown'), '');
    const second = await b('ready');
    assert.equal(second.kind, 'readonly');
    assert.equal(second.prompts.length, 0);
});
test('TA-04 orderly deactivation releases writer', async (t) => {
    const { host } = await setup(t),
        a = host(),
        b = host();
    await a('ready');
    await a('shutdown');
    assert.equal((await b('ready')).kind, 'saved');
});
