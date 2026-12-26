const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const { downloadAndUnzipVSCode, resolveCliPathFromVSCodeExecutablePath, runTests } = require('@vscode/test-electron');
const { build } = require('../out/packageTheme');

async function main() {
    const vscodeExecutablePath = process.env.VSCODE_EXECUTABLE_PATH || await downloadAndUnzipVSCode('stable');
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'arts-native-'));
    const launchArgs = ['--disable-telemetry', '--disable-updates', '--user-data-dir=' + path.join(dir, 'profile'),
        '--extensions-dir=' + path.join(dir, 'themes')];
    try {
        const install = [...launchArgs];
        for (const [type, background] of [['dark', '#123456'], ['light', '#ffeedd']]) {
            const bytes = Buffer.from(JSON.stringify({
                name: 'Arts ' + type, type, colors: { 'editor.background': background }
            }));
            const archive = await build(bytes, {
                publisher: 'TestAuthor', name: 'test-' + type, version: '0.1.0',
                displayName: 'Sample Theme', description: 'Offline integration fixture.'
            });
            const file = path.join(dir, type + '.vsix');
            await fs.writeFile(file, archive);
            install.push('--install-extension', file);
        }
        const cli = resolveCliPathFromVSCodeExecutablePath(vscodeExecutablePath);
        if (process.platform === 'win32') {
            // The Windows distribution exposes code.cmd, which resolves its versioned installation.
            const args = [cli, ...install].map(arg => {
                if (/["%\r\n]/.test(arg)) throw new Error('Unsupported character in VS Code test path.');
                return '"' + arg + '"';
            });
            await promisify(execFile)('cmd.exe', ['/d', '/v:off', '/s', '/c', '"' + args.join(' ') + '"'], {
                windowsVerbatimArguments: true
            });
        } else {
            await promisify(execFile)(cli, install);
        }
        for (const phase of ['initial', 'restart']) {
            await runTests({
                vscodeExecutablePath, launchArgs: [...launchArgs], extensionDevelopmentPath: path.resolve(__dirname, '..'),
                extensionTestsPath: path.join(__dirname, 'vscode.e2e.cjs'),
                extensionTestsEnv: { ARTS_TEST_DIR: dir, ARTS_TEST_PHASE: phase }
            });
        }
        console.log(await fs.readFile(path.join(dir, 'verified.txt'), 'utf8'));
    } finally {
        await fs.rm(dir, { recursive: true, force: true, maxRetries: 5 });
    }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
