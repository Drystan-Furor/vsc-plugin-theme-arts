export function object(value: unknown, path: string): asserts value is Record<string, unknown> {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(path + ' must be an object.');
}

export function color(value: unknown, path: string) {
    if (typeof value !== 'string' || !/^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(value)) {
        throw new Error(path + ' must be a HEX color.');
    }
}

export function style(value: unknown, path: string) {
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

export function validateRules(rules: unknown) {
    if (!Array.isArray(rules)) throw new Error('tokenColors must be an array, not a file reference.');
    rules.forEach((rule, index) => {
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

export function validateSemantic(data: object) {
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
}
