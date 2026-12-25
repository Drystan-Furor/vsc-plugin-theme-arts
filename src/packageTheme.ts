import { execFile } from 'node:child_process';
import * as fs from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buffer } from 'node:stream/consumers';
import { promisify } from 'node:util';
import { parseStringPromise } from 'xml2js';
import { fromBufferPromise } from 'yauzl';
import { fields, Listing, problem, readme, reviewTheme } from './listing';

type XmlElement = { $: Record<string, string> };

const engine = '^1.74.0';

async function verify(archive: Buffer, files: Map<string, Buffer>, listing: Listing) {
    const zip = await fromBufferPromise(archive, { strictFileNames: true });
    const expected = new Set(['extension.vsixmanifest', '[Content_Types].xml',
        ...Array.from(files.keys(), path => 'extension/' + path)]);
    const invalid = new Error('VSIX verification failed. Check the packaging tool and rebuild.');
    for await (const entry of zip.eachEntry()) {
        const path = entry.fileName;
        const source = files.get(path.slice('extension/'.length));
        if (!expected.delete(path) || entry.uncompressedSize > (source?.length ?? 16384) ||
            (entry.externalFileAttributes >>> 28) === 10) throw invalid;
        const header = await zip.readLocalFileHeaderPromise(entry);
        if (!header.fileName.equals(Buffer.from(path))) throw invalid;
        const bytes = await buffer(await zip.openReadStreamPromise(entry));
        if (source) {
            if (!bytes.equals(source)) throw invalid;
            continue;
        }
        const xml = await parseStringPromise(bytes.toString(), { explicitArray: false });
        if (path === '[Content_Types].xml') {
            const types = xml.Types.Default.map(({ $ }: XmlElement) => $.Extension + ':' + $.ContentType).sort();
            if (types.join() !== '.json:application/json,.md:text/markdown,.txt:text/plain,.vsixmanifest:text/xml') throw invalid;
            continue;
        }
        const { Metadata, Assets, Dependencies, Installation } = xml.PackageManifest;
        const identity = Metadata.Identity.$;
        const paths = Assets.Asset.map((item: XmlElement) => item.$.Path).sort();
        const properties: XmlElement[] = Metadata.Properties.Property;
        if (identity.Id !== listing.name || identity.Version !== listing.version || identity.Publisher !== listing.publisher ||
            Metadata.DisplayName !== listing.displayName || Metadata.Description._ !== listing.description ||
            Metadata.Categories !== 'Themes' || Dependencies !== '' || Installation.InstallationTarget.$.Id !== 'Microsoft.VisualStudio.Code' ||
            paths.join() !== 'extension/LICENSE.txt,extension/package.json,extension/readme.md' ||
            properties.some(({ $ }) => /\.(ExtensionDependencies|ExtensionPack|EnabledApiProposals)$/.test($.Id) && $.Value) ||
            !properties.some(({ $ }) => $.Id === 'Microsoft.VisualStudio.Code.Engine' && $.Value === engine)) {
            throw invalid;
        }
    }
    if (expected.size) throw invalid;
}

export async function packagingTool() {
    const tool = join(__dirname, '..', 'node_modules', '@vscode', 'vsce');
    const cli = join(tool, 'vsce');
    if (Number(process.versions.node.split('.')[0]) < 22) throw new Error('Update VS Code to a release with Node 22 or newer.');
    if (!(await fs.lstat(cli)).isFile() || JSON.parse(await fs.readFile(join(tool, 'package.json'), 'utf8')).version !== '4.1.1') {
        throw new Error('Reinstall Theme Arts to restore vsce 4.1.1.');
    }
    return cli;
}

export async function build(bytes: Buffer, listing: Listing, license = 'All rights reserved.\n') {
    for (const field of Object.keys(fields) as (keyof Listing)[]) {
        const error = problem(field, listing[field]);
        if (error) throw new Error(fields[field] + ' — ' + error);
    }
    const theme = reviewTheme(bytes);
    const { publisher, name, displayName, description, version } = listing;
    const path = 'themes/' + name + '-color-theme.json';
    const manifest = {
        publisher, name, displayName, description, version, license: 'SEE LICENSE IN LICENSE.txt',
        engines: { vscode: engine }, categories: ['Themes'],
        contributes: { themes: [{ label: theme.name, uiTheme: theme.type === 'light' ? 'vs' : 'vs-dark', path: './' + path }] }
    };
    const files = new Map([
        ['package.json', Buffer.from(JSON.stringify(manifest, null, 2) + '\n')],
        ['readme.md', Buffer.from(readme(theme, listing))], ['LICENSE.txt', Buffer.from(license)], [path, bytes]
    ]);
    const cli = await packagingTool();
    const dir = await fs.mkdtemp(join(tmpdir(), 'theme-arts-'));
    try {
        const cwd = join(dir, 'listing');
        await fs.mkdir(join(cwd, 'themes'), { recursive: true });
        for (const [file, content] of files) await fs.writeFile(join(cwd, file), content, { flag: 'wx' });
        const output = join(dir, 'theme.vsix');
        try {
            await promisify(execFile)(process.execPath, [cli, 'package', '--no-dependencies', '--allow-missing-repository',
                '--no-rewrite-relative-links', '--out', output], {
                cwd, timeout: 60000, windowsHide: true,
                env: { ELECTRON_RUN_AS_NODE: '1', HOME: dir, USERPROFILE: dir, SystemRoot: process.env.SystemRoot }
            });
        } catch {
            throw new Error('vsce could not package the theme. Check listing files for secrets or invalid metadata and update VS Code.');
        }
        const archive = await fs.readFile(output);
        await verify(archive, files, listing);
        return archive;
    } finally {
        await fs.rm(dir, { recursive: true, force: true });
    }
}
