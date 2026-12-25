import { validateRules, validateSemantic } from './validation';
import { randomUUID } from 'node:crypto';
import * as fs from 'node:fs/promises';
import { join } from 'node:path';

export interface TextMateRule {
    name?: string;
    scope?: string | string[];
    settings: { foreground?: string; fontStyle?: string };
}

export interface SemanticStyle {
    foreground?: string;
    fontStyle?: string;
    bold?: boolean;
    italic?: boolean;
    underline?: boolean;
    strikethrough?: boolean;
}

export interface Theme {
    name: string;
    type: 'light' | 'dark';
    colors?: Record<string, string>;
    tokenColors?: TextMateRule[];
    semanticHighlighting?: boolean;
    semanticTokenColors?: Record<string, string | SemanticStyle>;
}

export function filename(name: string) {
    const slug = name.trim().normalize().toLowerCase().replace(/\s+/gu, '-');
    if (/\p{C}|\p{Zl}|\p{Zp}/u.test(name) || !/^[\p{L}\p{M}\p{Nd}_-]+$/u.test(slug)
        || /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/.test(slug)) {
        throw new Error('Use letters, numbers, spaces, underscores or hyphens. Avoid reserved device names.');
    }
    if (Buffer.byteLength(slug) > 250 || name.length > 250) {
        throw new Error('Shorten the name to fit a 255-byte filename.');
    }
    return slug + '.json';
}

async function checkLibrary(dir: string) {
    if (!(await fs.lstat(dir)).isDirectory()) {
        throw new Error('Use a regular theme-arts folder, not a symbolic link.');
    }
}

export async function readBytes(dir: string, file: string) {
    await checkLibrary(dir);
    return readJsonBytes(join(dir, file));
}

export async function readJsonBytes(path: string) {
    const stat = await fs.lstat(path);
    if (!stat.isFile() || stat.size > 4 * 1024 * 1024) {
        throw new Error('Expected a regular theme file up to 4 MiB.');
    }
    return fs.readFile(path);
}

export class Conflict extends Error {}

export async function readBase(dir: string, file: string) {
    try {
        return await read(dir, file);
    } catch (error) {
        const code = (error as NodeJS.ErrnoException).code;
        if (code && code !== 'ENOENT' && code !== 'ERR_ENCODING_INVALID_ENCODED_DATA') throw error;
        throw new Conflict('Original file is missing or invalid. ' + String(error));
    }
}

export async function read(dir: string, file: string) {
    const bytes = await readBytes(dir, file);
    const theme: Theme = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    validate(theme, file);
    return { theme, bytes };
}

export function validate(theme: Theme, file: string) {
    if (filename(theme.name) !== file || !['light', 'dark'].includes(theme.type)
        || ('colors' in theme && (!theme.colors || typeof theme.colors !== 'object' || Array.isArray(theme.colors)
            || !Object.values(theme.colors).every(value => typeof value === 'string')))
        || 'include' in theme) {
        throw new Error('Invalid managed theme.');
    }
    validateSemantic(theme);
    if ('tokenColors' in theme) validateRules(theme.tokenColors);
}

export async function list(dir: string): Promise<Theme[]> {
    await fs.mkdir(dir, { recursive: true });
    await checkLibrary(dir);
    const themes: Theme[] = [];
    for (const file of await fs.readdir(dir)) {
        if (!file.endsWith('.json')) continue;
        try {
            themes.push((await read(dir, file)).theme);
        } catch {
            // An unreadable or incomplete file must not hide other themes.
        }
    }
    return themes;
}

export async function create(dir: string, name: string, type: Theme['type'],
    source: Partial<Theme> = { colors: {}, tokenColors: [], semanticTokenColors: {} }) {
    const file = filename(name);
    await fs.mkdir(dir, { recursive: true });
    await checkLibrary(dir);
    const theme: Theme = { ...source, name: name.trim().normalize(), type };
    return (await persist(dir, file, theme)).theme;
}

export function serialize(theme: Theme) {
    return Buffer.from(JSON.stringify(theme, null, 2) + '\n');
}

export async function persist(dir: string, file: string, theme: Theme, base?: Buffer) {
    const bytes = serialize(theme);
    if (bytes.length > 4 * 1024 * 1024) throw new Error('Theme exceeds 4 MiB.');
    const target = join(dir, file);
    await checkLibrary(dir);
    await stage(dir, bytes, async temp => {
        await checkLibrary(dir);
        if (base) {
            if (!(await readBase(dir, file)).bytes.equals(base)) throw new Conflict('Theme changed on disk.');
            await fs.rename(temp, target);
        } else {
            // Linking publishes the complete file only if no target exists.
            await fs.link(temp, target);
        }
    });
    const verified = await read(dir, file);
    if (!verified.bytes.equals(bytes)) throw new Error('Theme verification failed.');
    return verified;
}

export async function stage(dir: string, bytes: Buffer, promote: (temp: string) => Promise<void>) {
    const temp = join(dir, '.' + randomUUID() + '.tmp');
    const handle = await fs.open(temp, 'wx', 0o600);
    try {
        try {
            await handle.writeFile(bytes);
            await handle.sync();
        } finally {
            await handle.close();
        }
        const staged = await fs.readFile(temp);
        JSON.parse(staged.toString());
        if (!staged.equals(bytes)) throw new Error('Staged theme verification failed.');
        await promote(temp);
        if (process.platform !== 'win32') {
            const folder = await fs.open(dir, 'r');
            try { await folder.sync(); } finally { await folder.close(); }
        }
    } finally {
        await fs.rm(temp, { force: true });
    }
}
