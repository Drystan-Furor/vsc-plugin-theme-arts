import { printParseErrorCode, visit } from 'jsonc-parser';
import { readJsonBytes, Theme } from './library';

function parse(text: string): unknown {
    const keys: Set<string>[] = [];
    function fail(message: string, line: number, column: number): never {
        throw new Error(message + ' at line ' + (line + 1) + ', column ' + (column + 1) + '.');
    }
    function checkDepth(offset: number, length: number, line: number, column: number, path: () => unknown[]) {
        if (path().length >= 64) fail('Maximum JSON depth exceeded', line, column);
    }
    visit(text, {
        onObjectBegin(...args) {
            checkDepth(...args);
            keys.push(new Set());
        },
        onArrayBegin: checkDepth,
        onObjectProperty(key, offset, length, line, column) {
            const current = keys[keys.length - 1];
            if (current.has(key)) fail('Duplicate key ' + JSON.stringify(key), line, column);
            current.add(key);
        },
        onObjectEnd() { keys.pop(); },
        onLiteralValue(value, offset, length, line, column) {
            if (typeof value === 'number' && (!Number.isFinite(value) ||
                (Number.isInteger(value) && !Number.isSafeInteger(value)))) {
                fail('Number outside supported range', line, column);
            }
        },
        onComment(offset, length, line, column) {
            fail('Remove JSON comments', line, column);
        },
        onError(code, offset, length, line, column) {
            if (/[}\]]/.test(text[offset]) && text.slice(0, offset).trimEnd().endsWith(',')) {
                fail('Remove trailing comma', line, column);
            }
            fail('Invalid JSON (' + printParseErrorCode(code) + ')', line, column);
        }
    });
    // Native parsing preserves keys such as "__proto__" as inert own properties.
    return JSON.parse(text);
}

function object(value: unknown, path: string): asserts value is Record<string, unknown> {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(path + ' must be an object.');
}

function color(value: unknown, path: string) {
    if (typeof value !== 'string' || !/^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(value)) {
        throw new Error(path + ' must be a HEX color.');
    }
}

function style(value: unknown, path: string) {
    object(value, path);
    for (const key of ['foreground', 'background']) {
        if (key in value) color(value[key], path + '.' + key);
    }
    if ('fontStyle' in value && typeof value.fontStyle !== 'string') {
        throw new Error(path + '.fontStyle must be a string.');
    }
    for (const key of ['bold', 'italic', 'underline', 'strikethrough']) {
        if (key in value && typeof value[key] !== 'boolean') throw new Error(path + '.' + key + ' must be boolean.');
    }
}

export async function readImport(path: string) {
    const bytes = await readJsonBytes(path);
    const data = parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    object(data, 'Theme');
    if ('include' in data) throw new Error('External include references are unsupported. Select standalone JSON.');
    if ('name' in data && typeof data.name !== 'string') throw new Error('name must be a string.');
    if ('type' in data && data.type !== 'light' && data.type !== 'dark') {
        throw new Error('Unsupported type. Only light and dark themes can be imported.');
    }
    if ('colors' in data) {
        object(data.colors, 'colors');
        for (const [id, value] of Object.entries(data.colors)) color(value, 'colors.' + id);
    }
    if ('tokenColors' in data) {
        if (!Array.isArray(data.tokenColors)) throw new Error('tokenColors must be an array, not a file reference.');
        data.tokenColors.forEach((rule, index) => {
            const path = 'tokenColors[' + index + ']';
            object(rule, path);
            if ('name' in rule && typeof rule.name !== 'string') throw new Error(path + '.name must be a string.');
            if ('scope' in rule && typeof rule.scope !== 'string' &&
                !(Array.isArray(rule.scope) && rule.scope.every(item => typeof item === 'string'))) {
                throw new Error(path + '.scope must be a string or array of strings.');
            }
            style(rule.settings, path + '.settings');
        });
    }
    if ('semanticHighlighting' in data && typeof data.semanticHighlighting !== 'boolean') {
        throw new Error('semanticHighlighting must be boolean.');
    }
    if ('semanticTokenColors' in data) {
        object(data.semanticTokenColors, 'semanticTokenColors');
        for (const [id, value] of Object.entries(data.semanticTokenColors)) {
            const path = 'semanticTokenColors.' + id;
            if (typeof value === 'string') color(value, path);
            else style(value, path);
        }
    }
    return data as Partial<Theme>;
}
