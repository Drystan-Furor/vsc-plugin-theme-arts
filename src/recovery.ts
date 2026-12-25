import { selectorOf } from './semanticRules';
import { createHash } from 'node:crypto';
import * as fs from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import { describeRule, ruleIndex } from './rules';
import { validColorId } from './catalog';
import { Conflict, filename, persist, read, readBase, serialize, stage, Theme, validate } from './library';

function fingerprint(bytes: Buffer) {
    return createHash('sha256').update(bytes).digest('hex');
}

export const memoryWarning = 'Draft only in memory. Closing VS Code risks losing it.';

interface Draft {
    theme: Theme;
    revision: number;
    target: string;
    base: string;
    candidate: string;
}

export class Recovery {
    private readonly memory = new Map<string, Draft>();

    constructor(readonly dir: string, private storage: string) {}

    private async load(file: string) {
        const pending = this.memory.get(file);
        if (pending) return pending;
        const path = join(this.storage, file);
        try {
            if (!(await fs.lstat(this.storage)).isDirectory()) throw new Error('Invalid recovery directory.');
            const stat = await fs.lstat(path);
            if (!stat.isFile() || stat.size > 5 * 1024 * 1024) throw new Error('Invalid recovery file.');
            const draft: Draft = JSON.parse(await fs.readFile(path, 'utf8'));
            validate(draft.theme, file);
            draft.target ??= 'editor.background';
            const index = ruleIndex(draft.target);
            if (!validColorId(draft.target) && selectorOf(draft.target) === undefined
                && (index < 0 || index >= Math.max(1, draft.theme.tokenColors?.length ?? 0))) throw new Error('Invalid recovery target.');
            if (draft.candidate !== fingerprint(serialize(draft.theme)) || !Number.isSafeInteger(draft.revision)) {
                throw new Error('Invalid recovery snapshot.');
            }
            return draft;
        } catch (error) {
            if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
        }
    }

    async drafts() {
        const files = new Set(this.memory.keys());
        try {
            for (const name of await fs.readdir(this.storage)) {
                if (name.endsWith('.json')) files.add(name);
            }
        } catch (error) {
            if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
        }
        const themes: Theme[] = [];
        for (const file of files) {
            try {
                const draft = await this.load(file);
                if (draft) themes.push(draft.theme);
            } catch {
                // A damaged snapshot must not hide independent drafts.
            }
        }
        return themes;
    }

    async clear(file: string) {
        this.memory.delete(file);
        await fs.rm(join(this.storage, file), { force: true });
    }

    async open(file: string, readonly = false) {
        const draft = readonly ? undefined : await this.load(file);
        const memoryOnly = this.memory.has(file);
        let disk;
        try {
            disk = await read(this.dir, file);
        } catch (error) {
            if (!draft) throw error;
            return { ...draft, memoryOnly, disk: 'Missing or unreadable', conflict: true };
        }
        const base = fingerprint(disk.bytes);
        if (draft && draft.candidate === base) await this.clear(file);
        else if (draft) {
            return { ...draft, memoryOnly, disk: describeRule(disk.theme, draft.target) ?? disk.theme.colors?.[draft.target] ?? 'Inherited', conflict: draft.base !== base };
        }
        return { theme: disk.theme, target: 'editor.background', base, revision: 0, disk: undefined, conflict: false, memoryOnly: false };
    }

    async snapshot(theme: Theme, base: string, revision: number, target: string) {
        const file = filename(theme.name);
        const candidate = fingerprint(serialize(theme));
        const draft = { theme, base, revision, candidate, target };
        this.memory.set(file, draft);
        const path = join(this.storage, file);
        const bytes = Buffer.from(JSON.stringify(draft));
        try {
            await fs.mkdir(this.storage, { recursive: true, mode: 0o700 });
            if (!(await fs.lstat(this.storage)).isDirectory()) throw new Error('Invalid recovery directory.');
            await stage(this.storage, bytes, temp => fs.rename(temp, path));
            if (!(await fs.readFile(path)).equals(bytes)) throw new Error('Draft verification failed.');
        } catch (error) {
            throw new Error(memoryWarning + ' ' + String(error));
        }
        this.memory.delete(file);
        return draft;
    }

    async save(theme: Theme, base: string, revision: number, target: string) {
        const file = filename(theme.name);
        const { candidate } = await this.snapshot(theme, base, revision, target);
        const current = await readBase(this.dir, file);
        const actual = fingerprint(current.bytes);
        if (actual !== candidate) {
            if (actual !== base) throw new Conflict('Theme changed on disk.');
            await persist(this.dir, file, theme, current.bytes);
        }
        await this.clear(file);
        return candidate;
    }

    async exportCopy(theme: Theme, path: string) {
        const name = basename(path).normalize().toLowerCase();
        if (name === filename(theme.name) && await fs.realpath(dirname(path)) === await fs.realpath(this.dir)) {
            throw new Error('Choose a different filename from the original.');
        }
        const bytes = serialize(theme);
        await stage(dirname(path), bytes, temp => fs.link(temp, path));
        if (!(await fs.readFile(path)).equals(bytes)) throw new Error('Export verification failed.');
    }
}
