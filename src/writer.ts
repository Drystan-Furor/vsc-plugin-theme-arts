import { createHash, randomUUID } from 'node:crypto';
import * as fs from 'node:fs/promises';
import { hostname } from 'node:os';
import { join } from 'node:path';

function digest(value: string) {
    return createHash('sha256').update(value).digest('hex');
}

function dead(owner: string) {
    const [machine, pid, token] = owner.split('.');
    if (machine !== digest(hostname()) || !token || !/^[1-9]\d*$/.test(pid)) return false;
    try {
        process.kill(Number(pid), 0);
        return false;
    } catch (error) {
        return (error as NodeJS.ErrnoException).code === 'ESRCH';
    }
}

// Publish a nonempty directory atomically. Only the exact observed owner can be removed.
export async function acquire(dir: string, file: string, confirm: () => Promise<boolean>) {
    if (!(await fs.lstat(dir)).isDirectory()) throw new Error('Invalid theme library.');
    const lock = join(dir, '.' + digest(file) + '.lock');
    const token = randomUUID();
    const owner = [digest(hostname()), process.pid, token].join('.');
    const temp = join(dir, '.' + token);
    await fs.mkdir(temp, { mode: 0o700 });
    try {
        await fs.writeFile(join(temp, owner), '', { flag: 'wx' });
        for (let attempt = 0; attempt < 2; attempt++) {
            try {
                await fs.rename(temp, lock);
                return {
                    async check() {
                        await fs.lstat(join(lock, owner));
                    },
                    async release() {
                        await remove(lock, owner);
                    }
                };
            } catch (error) {
                const code = (error as NodeJS.ErrnoException).code;
                if (!['EEXIST', 'ENOTEMPTY', 'EPERM', 'EACCES'].includes(code ?? '')) throw error;
            }
            if (attempt) return;
            let entries: string[];
            try {
                if (!(await fs.lstat(lock)).isDirectory()) return;
                entries = await fs.readdir(lock);
            } catch (error) {
                // A competing writer can release the lock between rename and inspection.
                if ((error as NodeJS.ErrnoException).code === 'ENOENT') continue;
                throw error;
            }
            const prior = entries[0];
            if (entries.length !== 1 || !dead(prior) || !await confirm() || !dead(prior)) return;
            await remove(lock, prior);
        }
    } finally {
        await fs.rm(temp, { recursive: true, force: true });
    }
}

async function remove(lock: string, owner: string) {
    try {
        await fs.unlink(join(lock, owner));
        await fs.rmdir(lock);
    } catch (error) {
        const code = (error as NodeJS.ErrnoException).code;
        if (code !== 'ENOENT' && code !== 'ENOTEMPTY') throw error;
    }
}
