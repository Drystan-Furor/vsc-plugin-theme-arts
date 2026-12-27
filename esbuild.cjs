const { buildSync } = require('esbuild');
const { copyFileSync, existsSync, readdirSync, readFileSync, writeFileSync } = require('node:fs');

const options = {
    bundle: true,
    minify: true,
    platform: 'node',
    // The UMD entry hides require calls behind a factory parameter.
    alias: { 'jsonc-parser': 'jsonc-parser/lib/esm/main.js' }
};

buildSync({
    ...options,
    entryPoints: ['src/extension.ts'],
    outfile: 'dist/host/extension.js',
    target: 'node16',
    external: ['vscode']
});

// The editor reads these scripts as text and runs them in a shared webview scope.
for (const name of ['search', 'contrast', 'semantic', 'syntax', 'inspector', 'mixer', 'webview']) {
    copyFileSync(`out/${name}.js`, `dist/host/${name}.js`);
}

// packageTheme launches the pinned CLI in a child process and checks its adjacent manifest.
const vsce = 'node_modules/@vscode/vsce';
buildSync({
    ...options,
    entryPoints: [`${vsce}/vsce`],
    outfile: `dist/${vsce}/vsce`,
    target: 'node22',
    // Only vsce's interactive credential store needs a native keyring.
    external: ['@napi-rs/keyring']
});
copyFileSync(`${vsce}/package.json`, `dist/${vsce}/package.json`);

// vsce imports these ESM rules by package name at runtime.
for (const rule of ['preset-recommend', 'no-dotenv']) {
    const dir = `node_modules/@secretlint/secretlint-rule-${rule}`;
    buildSync({
        ...options,
        entryPoints: [`${dir}/module/index.js`],
        outfile: `dist/${dir}/module/index.js`,
        target: 'node22',
        format: 'esm'
    });
    copyFileSync(`${dir}/package.json`, `dist/${dir}/package.json`);
}

const notices = [];
for (const [dir, pkg] of Object.entries(require('./package-lock.json').packages)) {
    if (!dir || pkg.dev || !existsSync(dir)) continue;
    for (const file of readdirSync(dir).filter(name => /^(license|notice|thirdpartynotices)/i.test(name))) {
        notices.push(`${dir}/${file}\n${readFileSync(`${dir}/${file}`, 'utf8')}`);
    }
}
writeFileSync('dist/ThirdPartyNotices.txt', notices.join('\n\n'));
