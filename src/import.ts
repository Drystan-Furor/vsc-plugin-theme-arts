import { color, object, style, validateRules } from './validation';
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
    if ('tokenColors' in data) validateRules(data.tokenColors);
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
