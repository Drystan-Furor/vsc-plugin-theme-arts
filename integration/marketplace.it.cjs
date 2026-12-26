// Explicit, offline integration checks. Run with npm run smoke:marketplace.
const assert = require('node:assert/strict');
const test = require('node:test');
// Fail closed if a future change tries to reach the network or run the publish CLI.
const net = require('node:net');
const cp = require('node:child_process');
const forbidden = [];
net.Socket.prototype.connect = () => {
    forbidden.push('network');
    throw new Error('Offline integration test');
};
const execFile = cp.execFile;
cp.execFile = (file, args, options, callback) => {
    if (file !== process.execPath || args[1] !== 'package' || !args.includes('--no-dependencies')) {
        forbidden.push('command');
        throw new Error('Only offline packaging is allowed');
    }
    return execFile(file, args, options, callback);
};
test.after(() => assert.deepEqual(forbidden, []));
const { build } = require('../out/packageTheme');

const listing = {
    publisher: 'SmokeStudio', name: 'local-only', version: '0.1.0',
    displayName: 'Local only', description: 'Offline integration fixture.'
};
const identity = {
    publisher: listing.publisher, account: 'author@example.invalid', tenant: 'local',
    expires: Date.now() + 60000, canPublish: true
};

test('TA-15 denied, expired or ambiguous access never reaches submission', async t => {
    const { publisherAccess } = require('../out/publisher');
    const { simulated, run, calls } = await scenario(t);
    for (const [access, reason] of [
        [{ ...identity, canPublish: false }, /publisher owner/i],
        [{ ...identity, expires: 0 }, /expired/i],
        [{ ...identity, publisher: 'Other' }, /publisher ID/i],
        [{ ...identity, tenant: '' }, /identity/i],
        [undefined, /sign in/i]
    ]) {
        simulated.access = async () => access;
        await assert.rejects(run(), reason);
    }
    await assert.rejects(publisherAccess(listing.publisher, async () => { throw Error('private-test-marker'); }),
        error => !String(error).includes('private-test-marker') && /access/i.test(error.message));
    assert.deepEqual(calls, []);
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

test('Marketplace publishing requires a machine-level opt-in', () => {
    const manifest = require('../package.json');
    const toggle = manifest.contributes.configuration?.properties['themeArts.enableMarketplacePublishing'];
    assert.equal(toggle?.default, false);
    assert.equal(toggle.type, 'boolean');
    assert.equal(toggle.scope, 'machine');
});

test('TA-15 native review explains offline lock and preserves local package on cancel', async t => {
    const { state, snapshot, archive, receipt } = await fixture(t);
    const Module = require('node:module');
    const original = Module._load;
    const dialogs = [];
    const answers = [];
    const workspace = {
        isTrusted: true,
        getConfiguration: () => ({ inspect: () => ({ workspaceValue: true }) })
    };
    const window = { showInformationMessage: (...args) => { dialogs.push(args); return answers.shift(); } };
    Module._load = function (id, ...args) {
        return id === 'vscode' ? { window, workspace } : original.call(this, id, ...args);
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
    answers.push('Review local rehearsal');
    await publishTheme(snapshot, state);
    assert.equal(state.get('rehearsal.' + receipt.id + '.' + receipt.version), undefined);
    answers.push('Review local rehearsal', 'Simulate Publish');
    await publishTheme(snapshot, state);
    assert.match(dialogs.at(-1)[0], /Simulated acceptance only/);
    assert.deepEqual(await fs.readFile(receipt.path), archive);
});

async function scenario(t) {
    const { state, snapshot, archive, receipt } = await fixture(t);
    const { reviewedPackage } = require('../out/reviewedPackage');
    const { rehearse } = require('../out/rehearsal');
    let current = await snapshot();
    const pkg = await reviewedPackage(async () => current, state);
    const calls = [];
    const simulated = {
        access: async () => identity,
        lookup: async (id, version) => {
            assert.equal(id, receipt.id);
            assert.equal(version, receipt.version);
            calls.push('lookup');
            return 'absent';
        },
        submit: async bytes => {
            assert.deepEqual(bytes, archive);
            calls.push('submit');
            return 'accepted';
        }
    };
    const review = async detail => {
        for (const text of [identity.account, identity.tenant, receipt.id, receipt.version, receipt.digest,
            'extension/themes/local-only-color-theme.json', 'extension/LICENSE.txt', 'extension/readme.md',
            'https://marketplace.visualstudio.com/items?itemName=' + receipt.id]) assert(detail.includes(text), text);
        calls.push('review');
        return true;
    };
    return { calls, simulated, receipt, state, change: () => current = Buffer.from('changed'), run: (confirm = review) => rehearse(pkg, state, simulated, confirm) };
}

test('TA-16 timeout followed by retry checks exact version and never resends', async t => {
    const { calls, simulated, run } = await scenario(t);
    simulated.submit = async () => { calls.push('submit'); throw Error('private-test-marker'); };
    assert.match(await run(), /unknown/i);
    assert.deepEqual(calls, ['lookup', 'review', 'submit']);
    simulated.lookup = async () => { calls.push('lookup'); return 'present'; };
    assert.match(await run(), /exists/i);
    assert.deepEqual(calls, ['lookup', 'review', 'submit', 'lookup']);
});

test('TA-16 cancellation, modified package and revoked permission do not submit', async t => {
    const { calls, simulated, run, receipt } = await scenario(t);
    assert.match(await run(async () => false), /cancel/i);
    await assert.rejects(run(async () => {
        simulated.access = async () => ({ ...identity, canPublish: false });
        return true;
    }), /owner/);
    simulated.access = async () => identity;
    await assert.rejects(run(async () => {
        await fs.appendFile(receipt.path, 'changed');
        return true;
    }), /changed/);
    assert(!calls.includes('submit'));
});

test('TA-16 accepted simulation records local receipt, repeated version blocked', async t => {
    const { state, run, calls, receipt } = await scenario(t);
    assert.match(await run(), /simulated acceptance/i);
    const record = state.get('rehearsal.' + receipt.id + '.' + receipt.version);
    assert.equal(record.digest, receipt.digest);
    assert.equal(record.status, 'accepted');
    assert(record.time);
    assert.match(await run(), /higher version/i);
    assert.equal(calls.filter(action => action === 'submit').length, 1);
});

test('TA-16 unknown or rejected result requires a fresh check and explicit review', async t => {
    const { calls, simulated, run } = await scenario(t);
    simulated.submit = async () => { calls.push('submit'); return 'rejected'; };
    assert.match(await run(), /rejected/i);
    simulated.lookup = async () => { throw Error('private-test-marker'); };
    assert.match(await run(), /unknown/i);
    assert.deepEqual(calls, ['lookup', 'review', 'submit']);
});

test('TA-16 identity and theme changes invalidate review', async t => {
    const { run, calls, simulated, change } = await scenario(t);
    await assert.rejects(run(async () => {
        simulated.access = async () => ({ ...identity, tenant: 'different' });
        return true;
    }), /tenant changed/);
    await assert.rejects(run(async () => { change(); return true; }), /Theme changed/);
    assert(!calls.includes('submit'));
});

test('TA-16 ambiguous response cannot be recorded as accepted', async t => {
    const { run, simulated, receipt, state } = await scenario(t);
    simulated.submit = async () => undefined;
    assert.match(await run(), /unknown/i);
    assert.equal(state.get('rehearsal.' + receipt.id + '.' + receipt.version).status, 'unknown');
});

test('Marketplace handoff requires trust, current user opt-in and explicit review', async t => {
    const { state, snapshot, receipt } = await fixture(t);
    const Module = require('node:module');
    const original = Module._load;
    const dialogs = [], answers = [], opened = [];
    let enabled = true;
    const workspace = {
        isTrusted: true,
        getConfiguration: () => ({ inspect: () => ({ globalValue: enabled }) })
    };
    const api = {
        workspace, Uri: { parse: value => value }, env: { openExternal: uri => opened.push(uri) },
        window: { showInformationMessage: (...args) => { dialogs.push(args); return answers.shift()?.(); } }
    };
    delete require.cache[require.resolve('../out/publishCommand')];
    Module._load = function (id, ...args) {
        return id === 'vscode' ? api : original.call(this, id, ...args);
    };
    let publishTheme;
    try {
        ({ publishTheme } = require('../out/publishCommand'));
    } finally {
        Module._load = original;
    }
    const run = () => publishTheme(snapshot, state);
    const open = 'Open Marketplace Manager';
    workspace.isTrusted = false;
    await run();
    assert(!dialogs.at(-1).includes(open));
    workspace.isTrusted = true;
    await run();
    assert(dialogs.at(-1).includes(open));
    const review = dialogs.at(-1)[1].detail;
    for (const text of [receipt.id, receipt.version, receipt.digest, receipt.path, 'extension/readme.md']) {
        assert(review.includes(text), text);
    }
    answers.push(() => { enabled = false; return open; });
    await assert.rejects(run(), /disabled/i);
    assert.deepEqual(opened, []);
    enabled = true;
    answers.push(() => open);
    await run();
    assert.deepEqual(opened, ['https://marketplace.visualstudio.com/manage']);
    answers.push(async () => { await fs.appendFile(receipt.path, 'changed'); return open; });
    await assert.rejects(run(), /changed/);
    assert.equal(opened.length, 1);
});

test('Direct Marketplace release requires a fresh masked PAT and final review of the exact VSIX', async t => {
    const { state, snapshot, archive, receipt } = await fixture(t);
    const { WebApi } = require('azure-devops-node-api');
    const { GalleryApi } = require('azure-devops-node-api/GalleryApi');
    const { buffer } = require('node:stream/consumers');
    let enabled = true, role = 'Owner', existing = false, token, confirm, outcome;
    const uploads = [], dialogs = [], prompts = [];
    let lookupFailed = false;
    const publish = 'Publish theme to marketplace';
    const submit = 'Publish publicly';
    const api = {
        workspace: { isTrusted: true, getConfiguration: () => ({ inspect: () => ({ globalValue: enabled }) }) },
        window: {
            showInputBox: options => { prompts.push(options); return token; },
            showInformationMessage: (title, options, ...actions) => {
                dialogs.push([title, options, ...actions]);
                if (actions.includes(publish)) return publish;
                if (actions.includes(submit)) return confirm?.();
            }
        }
    };
    const Module = require('node:module');
    const original = Module._load;
    delete require.cache[require.resolve('../out/publishCommand')];
    Module._load = function (id, ...args) {
        return id === 'vscode' ? api : original.call(this, id, ...args);
    };
    let publishTheme;
    try {
        ({ publishTheme } = require('../out/publishCommand'));
    } finally {
        Module._load = original;
    }
    const run = () => publishTheme(snapshot, state);
    t.mock.method(WebApi.prototype, 'connect', async () => ({ authenticatedUser: { id: 'user' } }));
    t.mock.method(WebApi.prototype, 'getSecurityRolesApi', async () => ({
        getRoleAssignments: async () => [{ identity: { id: 'user', displayName: 'Test Author' }, role: { name: role } }]
    }));
    t.mock.method(GalleryApi.prototype, 'getExtension', async () => {
        if (lookupFailed) throw Error(token);
        if (!existing) return null;
        return { versions: [{ version: existing }] };
    });
    for (const method of ['createExtension', 'updateExtension']) {
        t.mock.method(GalleryApi.prototype, method, async (_, stream, publisher, name) => {
            uploads.push([method, await buffer(stream), publisher, name]);
            if (outcome) throw Object.assign(Error(token), { statusCode: outcome });
            return { extensionName: listing.name, versions: [{ version: listing.version }] };
        });
    }
    await publishTheme(snapshot, { get: () => undefined });
    assert(dialogs.at(-1).includes('Package Theme'));
    assert.equal(prompts.length, 0);
    api.workspace.isTrusted = false;
    await run();
    api.workspace.isTrusted = true;
    enabled = false;
    await run();
    assert.equal(prompts.length, 0);
    enabled = true;
    await run();
    assert.equal(prompts.length, 1);
    token = 'offline-private-marker';
    role = 'Reader';
    await assert.rejects(run(), /permission/i);
    role = 'Owner';
    await run();
    assert.equal(uploads.length, 0);
    const review = dialogs.at(-2)[1];
    assert(review.modal);
    for (const text of ['Test Author', receipt.id, receipt.version, receipt.digest, 'extension/readme.md', 'marketplace.visualstudio.com']) {
        assert(review.detail.includes(text), text);
    }
    confirm = () => submit;
    lookupFailed = true;
    await assert.rejects(run(), /Could not verify Marketplace versions/);
    lookupFailed = false;
    confirm = () => { role = 'Reader'; return submit; };
    await assert.rejects(run(), /permission/i);
    role = 'Contributor';
    confirm = () => { enabled = false; return submit; };
    await assert.rejects(run(), /disabled/i);
    enabled = true;
    confirm = async () => { await fs.appendFile(receipt.path, 'edited'); return submit; };
    await assert.rejects(run(), /changed/i);
    await fs.writeFile(receipt.path, archive);
    assert.equal(uploads.length, 0);
    confirm = () => submit;
    outcome = 403;
    await run();
    assert.match(dialogs.at(-1)[0], /rejected/i);
    assert.deepEqual(uploads, [['createExtension', archive, undefined, undefined]]);
    existing = '0.0.1';
    outcome = 503;
    await run();
    assert.match(dialogs.at(-1)[0], /unknown/i);
    assert.deepEqual(uploads[1], ['updateExtension', archive, listing.publisher, listing.name]);
    existing = listing.version;
    await run();
    assert.match(dialogs.at(-1)[0], /version/i);
    assert.equal(uploads.length, 2);
    existing = '0.0.1';
    outcome = undefined;
    await run();
    assert.match(dialogs.at(-1)[0], /accepted/i);
    assert.equal(uploads.length, 3);
    await run();
    assert.equal(uploads.length, 3);
    assert(prompts.every(options => options.password && !options.value));
    assert(!JSON.stringify([dialogs, prompts, state.get('marketplace.' + receipt.id.toLowerCase() + '.' + receipt.version)]).includes(token));
    assert.deepEqual(await fs.readFile(receipt.path), archive);
});

test('First release offers separate packaging, explicit opt-in and a masked credential prompt', async t => {
    const { state, snapshot, receipt } = await fixture(t);
    const calls = [], prompts = [], dialogs = [];
    let enabled = false;
    const api = {
        workspace: {
            isTrusted: true,
            getConfiguration: () => ({
                inspect: () => ({ globalValue: enabled }),
                update: async (key, value, global) => {
                    assert.equal(key, 'enableMarketplacePublishing');
                    assert.equal(global, true);
                    enabled = value;
                }
            })
        },
        commands: { executeCommand: id => calls.push(id) },
        window: {
            showInformationMessage: (title, options, ...actions) => {
                dialogs.push({ title, options, actions });
                return actions.find(item => ['Package Theme', 'Enable and continue', 'Publish theme to marketplace'].includes(item));
            },
            showInputBox: options => { prompts.push(options); }
        }
    };
    const Module = require('node:module');
    const original = Module._load;
    delete require.cache[require.resolve('../out/publishCommand')];
    Module._load = function (id, ...args) {
        return id === 'vscode' ? api : original.call(this, id, ...args);
    };
    let publishTheme;
    try {
        ({ publishTheme } = require('../out/publishCommand'));
    } finally {
        Module._load = original;
    }
    await publishTheme(snapshot, { get: () => undefined });
    assert.deepEqual(calls, ['themeArts.packageTheme']);
    assert.equal(enabled, false);
    api.workspace.isTrusted = false;
    await publishTheme(snapshot, state);
    assert(!dialogs.at(-1).actions.includes('Enable and continue'));
    assert.equal(prompts.length, 0);
    api.workspace.isTrusted = true;
    await publishTheme(snapshot, state);
    assert.equal(enabled, true);
    assert.equal(prompts.length, 1);
    assert(prompts[0].password);
    assert.match(prompts[0].title, /SmokeStudio/);
    assert.match(prompts[0].prompt, /Marketplace .*Manage/);
    assert.match(prompts[0].prompt, /https:\/\//);
    await fs.unlink(receipt.path);
    await publishTheme(snapshot, state);
    assert.equal(calls.length, 2);
    assert.equal(prompts.length, 1);
});
