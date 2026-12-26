import * as fs from 'node:fs/promises';
import { join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { workspace } from 'vscode';
import { stage } from './library';
import { reviewTheme } from './listing';
import { acquire } from './writer';

const selection = 'workbench.colorTheme';
const colors = 'workbench.colorCustomizations';
const syntax = 'editor.tokenColorCustomizations';
const semantic = 'editor.semanticTokenColorCustomizations';

interface Change {
    key: string;
    scope?: string;
    before?: unknown;
    absent: boolean;
    applied: unknown;
    previous?: unknown;
}

function read(key: string) {
    return workspace.getConfiguration().inspect<Record<string, unknown>>(key)?.globalValue;
}

async function write(change: Change, value: unknown) {
    const { key, scope, absent } = change;
    if (scope) {
        const settings = { ...read(key) };
        if (value === undefined) delete settings[scope];
        else settings[scope] = value;
        value = absent && !Object.keys(settings).length ? undefined : settings;
    }
    await workspace.getConfiguration().update(key, value, true);
}

export class ThemeSession {
    private lock?: Awaited<ReturnType<typeof acquire>>;
    private changes: Change[] = [];
    private readonly file: string;
    private readonly saved: string;
    private pending: Promise<unknown> = Promise.resolve();

    constructor(private dir: string) {
        this.file = join(dir, 'session.json');
        this.saved = join(dir, 'previous-settings.json');
    }

    apply(bytes: Buffer, mode: 'session' | 'settings') {
        return this.pending = this.pending.catch(() => {}).then(async () => {
            const theme = reviewTheme(bytes);
            if (workspace.getConfiguration().inspect(selection)?.workspaceValue !== undefined) {
                throw new Error('A workspace theme overrides your profile. Remove that override before applying.');
            }
            await fs.mkdir(this.dir, { recursive: true });
            if (!this.lock) await this.recover();
            if (!this.lock) throw new Error('Another window is using this profile for Theme Arts.');
            const label = theme.type === 'dark' ? 'Theme Arts Dark' : 'Theme Arts Light';
            const scope = '[' + label + ']';
            const values: Record<string, unknown> = {
                [colors]: theme.colors ?? {},
                [syntax]: { textMateRules: theme.tokenColors ?? [] },
                [semantic]: { ...(theme.semanticHighlighting === undefined ? {} : { enabled: theme.semanticHighlighting }),
                    rules: theme.semanticTokenColors ?? {} },
                [selection]: label
            };
            try {
                // A temporary preview must never become the persistent undo point.
                if (mode === 'settings' && this.changes.length) await this.reset(false);
                const updates: Change[] = [];
                for (const [key, applied] of Object.entries(values)) {
                    const target = key === selection ? undefined : scope;
                    const current = read(key);
                    const before = target ? current?.[target] : current;
                    let change = this.changes.find(item => item.key === key && item.scope === target);
                    if (change) {
                        if (!isDeepStrictEqual(before, change.applied)) throw new Error('Profile settings changed during preview.');
                        change.previous = change.applied;
                        change.applied = applied;
                    } else {
                        change = { key, scope: target, before, absent: current === undefined, applied };
                        this.changes.push(change);
                    }
                    updates.push(change);
                }
                if (mode === 'settings' && updates.every(change => isDeepStrictEqual(change.before, change.applied))) {
                    this.changes = [];
                    return this.release();
                }
                // Record both revisions before writing so interrupted updates can be undone.
                await stage(this.dir, Buffer.from(JSON.stringify(this.changes)), temp => fs.rename(temp, this.file));
                for (const change of updates) await write(change, change.applied);
                for (const change of updates) delete change.previous;
                if (mode === 'settings') {
                    // Only a fully applied snapshot survives startup recovery.
                    await fs.rename(this.file, this.saved);
                    this.changes = [];
                    await this.release();
                }
            } catch (error) {
                await this.reset();
                throw error;
            }
        });
    }

    restorePrevious() {
        return this.pending = this.pending.catch(() => {}).then<string>(async () => {
            const temporary = !!this.lock;
            if (!temporary) {
                try {
                    await fs.stat(this.saved);
                } catch (error) {
                    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return 'No Theme Arts theme to restore in this window.';
                    throw error;
                }
                await this.recover();
                if (!this.lock) throw new Error('Another window is using this profile for Theme Arts.');
            }
            try {
                if (!temporary) this.changes = await this.readChanges(this.saved);
                const original = this.changes.find(change => change.key === selection);
                const selected = read(selection) === original?.applied;
                await this.reset(false, temporary ? this.file : this.saved);
                return selected ? 'Previous theme restored.' : 'Kept your manually selected theme.';
            } finally {
                if (!temporary) this.changes = [];
                if (!this.changes.length) await this.release();
            }
        });
    }

    async restore() {
        await this.pending.catch(() => {});
        if (!this.lock) {
            try {
                await fs.stat(this.file);
            } catch (error) {
                if ((error as NodeJS.ErrnoException).code === 'ENOENT') return;
                throw error;
            }
            await this.recover();
            return this.release();
        }
        await this.reset();
    }

    private async release() {
        await this.lock?.release();
        this.lock = undefined;
    }

    private async recover() {
        this.lock = await acquire(this.dir, 'session', async () => true);
        if (!this.lock) return;
        try {
            this.changes = await this.readChanges(this.file);
            await this.reset(false);
        } catch (error) {
            if ((error as NodeJS.ErrnoException).code === 'ENOENT') return;
            await this.release();
            throw error;
        }
    }

    private async readChanges(file: string) {
        const changes: Change[] = JSON.parse(await fs.readFile(file, 'utf8'));
        for (const { key, scope } of changes) {
            if (key === selection ? scope !== undefined :
                ![colors, syntax, semantic].includes(key) || !['[Theme Arts Dark]', '[Theme Arts Light]'].includes(scope!)) {
                throw new Error('Invalid Theme Arts settings record.');
            }
        }
        return changes;
    }

    private async reset(release = true, file = this.file) {
        try {
            for (const change of [...this.changes].reverse()) {
                const current = read(change.key);
                const value = change.scope ? current?.[change.scope] : current;
                if (isDeepStrictEqual(value, change.applied) ||
                    (change.previous !== undefined && isDeepStrictEqual(value, change.previous))) {
                    await write(change, change.before);
                }
            }
            await fs.rm(file, { force: true });
            this.changes = [];
        } finally {
            if (release) await this.release();
        }
    }
}
