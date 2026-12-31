const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { listFiles, PackageManager } = require('@vscode/vsce');
const { reviewTheme } = require('../../out/listing');
const manifest = require('../../package.json');
const root = path.resolve(__dirname, '../..');

test('the editor ships the documentation index linked from its README', async () => {
    const files = await listFiles({ cwd: root, packageManager: PackageManager.None });
    assert.ok(files.includes('llms.txt'), 'llms.txt missing from the editor package');
    assert.match(fs.readFileSync(path.join(root, 'README.md'), 'utf8'), /\[llms\.txt\]\(llms\.txt\)/);
});

test('the documentation index matches the manifest, theme validator and project guides', () => {
    const index = fs.readFileSync(path.join(root, 'llms.txt'), 'utf8').replaceAll('\r\n', '\n');
    assert.ok(index.startsWith('# ' + manifest.displayName + '\n\n> '));
    assert.ok(index.includes(manifest.publisher + '.' + manifest.name));
    for (const { command } of manifest.contributes.commands) {
        assert.ok(index.includes('`' + command + '`'), command);
    }
    const example = index.match(/```json\n([\s\S]+?)\n```/);
    assert.ok(example, 'missing theme example');
    reviewTheme(Buffer.from(example[1]));

    const base = manifest.repository.url.replace('github.com', 'raw.githubusercontent.com').replace(/\.git$/, '/master/');
    const links = [...index.matchAll(/^- \[.+?\]\(([^)]+)\)/gm)];
    assert.ok(links.length > 0, 'missing documentation links');
    for (const [, url] of links) {
        assert.ok(url.startsWith(base), url);
        assert.ok(fs.statSync(path.join(root, url.slice(base.length))).isFile(), url);
    }
});
