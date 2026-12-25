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
            // Invoke the CLI directly under Electron to avoid cmd.exe argument parsing.
            await promisify(execFile)(vscodeExecutablePath, [
                path.join(path.dirname(vscodeExecutablePath), 'resources', 'app', 'out', 'cli.js'), ...install
            ], { env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' } });
        } else {
            await promisify(execFile)(cli, install);
        }
        await runTests({
            vscodeExecutablePath, launchArgs, extensionDevelopmentPath: path.resolve(__dirname, '..'),
            extensionTestsPath: path.join(__dirname, 'vscode.e2e.cjs'), extensionTestsEnv: { ARTS_TEST_DIR: dir }
        });
        console.log(await fs.readFile(path.join(dir, 'verified.txt'), 'utf8'));
    } finally {
        await fs.rm(dir, { recursive: true, force: true, maxRetries: 5 });
    }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
