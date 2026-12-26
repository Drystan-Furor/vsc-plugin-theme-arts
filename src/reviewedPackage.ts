import { fromBufferPromise } from 'yauzl';
import { createHash } from 'node:crypto';
import * as fs from 'node:fs/promises';
import { Memento } from 'vscode';
import { filename } from './library';
import { reviewTheme } from './listing';

export interface Receipt {
    id: string;
    version: string;
    path: string;
    digest: string;
    revision: string;
}

export type Snapshot = () => Promise<Buffer>;

export function digest(bytes: Buffer) {
    return createHash('sha256').update(bytes).digest('hex');
}

export async function packageFiles(archive: Buffer) {
    const files = [];
    const zip = await fromBufferPromise(archive, { strictFileNames: true });
    for await (const entry of zip.eachEntry()) files.push(entry.fileName);
    return files;
}

export class PackageRequired extends Error {}

export async function reviewedPackage(snapshot: Snapshot, state: Memento) {
    const bytes = await snapshot();
    const theme = reviewTheme(bytes);
    const receipt = state.get<Receipt>('latest.' + filename(theme.name));
    if (!receipt || receipt.revision !== digest(bytes)) throw new PackageRequired('Run Package Theme for this saved revision first.');

    const read = async () => {
        const stat = await fs.lstat(receipt.path).catch(error => {
            if (error.code === 'ENOENT') throw new PackageRequired('The exported VSIX is missing. Run Package Theme again.');
            throw error;
        });
        if (!stat.isFile() || stat.size > 8 * 1024 * 1024) throw new PackageRequired('Choose a regular VSIX. Run Package Theme again.');
        const archive = await fs.readFile(receipt.path);
        if (digest(archive) !== receipt.digest) throw new PackageRequired('Package changed. Run Package Theme again.');
        return archive;
    };

    await read();
    return { ...receipt, theme, async recheck() {
        if (!(await snapshot()).equals(bytes)) throw new Error('Theme changed. Review a new package.');
        return read();
    } };
}
