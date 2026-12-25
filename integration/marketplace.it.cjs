// Explicit, offline integration checks. Run with npm run smoke:marketplace.
const assert = require('node:assert/strict');
const test = require('node:test');
const { build } = require('../out/packageTheme');

const listing = {
    publisher: 'SmokeStudio', name: 'local-only', version: '0.1.0',
    displayName: 'Local only', description: 'Offline integration fixture.'
};
const identity = {
    publisher: listing.publisher, account: 'author@example.invalid', tenant: 'local',
    expires: Date.now() + 60000, canPublish: true
};

test('TA-15 denied, expired or ambiguous access never reaches submission', async () => {
    const { publisherAccess } = require('../out/publisher');
    const archive = await build(Buffer.from(JSON.stringify({ type: 'dark', name: 'Local' })), listing);
    const original = Buffer.from(archive);
    let submissions = 0;
    for (const [access, reason] of [
        [{ ...identity, canPublish: false }, /publisher owner/i],
        [{ ...identity, expires: 0 }, /expired/i],
        [{ ...identity, publisher: 'Other' }, /publisher ID/i],
        [{ ...identity, tenant: '' }, /identity/i],
        [undefined, /sign in/i]
    ]) {
        await assert.rejects(async () => {
            await publisherAccess(listing.publisher, async () => access);
            submissions++;
        }, reason);
    }
    await assert.rejects(publisherAccess(listing.publisher, async () => { throw Error('private-test-marker'); }),
        error => !String(error).includes('private-test-marker') && /access/i.test(error.message));
    assert.equal(submissions, 0);
    assert.deepEqual(archive, original);
});

const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const { digest } = require('../out/reviewedPackage');

async function fixture(t) {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'theme-arts-it-'));
    t.after(() => fs.rm(dir, { recursive: true, force: true }));
    const bytes = Buffer.from(JSON.stringify({ type: 'dark', name: 'Local' }));
    const archive = await build(bytes, listing);
    const file = path.join(dir, 'local.vsix');
    await fs.writeFile(file, archive);
    const receipt = {
        id: listing.publisher + '.' + listing.name, version: listing.version,
        path: file, digest: digest(archive), revision: digest(bytes)
    };
    const storage = new Map([['latest.local.json', receipt]]);
    const state = { get: key => storage.get(key), update: async (key, value) => storage.set(key, value) };
    return { archive, receipt, state, snapshot: async () => bytes };
}

test('TA-15 native review explains offline lock and preserves local package on cancel', async t => {
    const { state, snapshot, archive, receipt } = await fixture(t);
    const Module = require('node:module');
    const original = Module._load;
    const dialogs = [];
    const window = { showInformationMessage: (...args) => { dialogs.push(args); } };
    Module._load = function (id, ...args) {
        return id === 'vscode' ? { window } : original.call(this, id, ...args);
    };
    let publishTheme;
    try {
        ({ publishTheme } = require('../out/publishCommand'));
    } finally {
        Module._load = original;
    }
    await publishTheme(snapshot, state);
    assert.equal(dialogs.length, 1);
    const [, options, ...actions] = dialogs[0];
    assert(options.modal);
    assert.match(options.detail, /Live publishing is disabled/);
    assert.match(options.detail, /SmokeStudio/);
    assert(!actions.includes('Publish'));
    assert.deepEqual(await fs.readFile(receipt.path), archive);
});
