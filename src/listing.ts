import { validColorId } from './catalog';
import { parseTheme } from './import';
import { filename, Theme, validate } from './library';
import { selectorPattern } from './semanticRules';

export interface Listing {
    publisher: string;
    name: string;
    displayName: string;
    description: string;
    version: string;
}

export const fields = {
    publisher: 'Publisher ID', name: 'Extension name', displayName: 'Display name',
    description: 'Public description', version: 'Stable version'
};

export function problem(field: keyof Listing, value: string) {
    if (!value || value !== value.trim() || value.length > 512 || /[\p{C}\p{Zl}\p{Zp}]/u.test(value)) {
        return 'Enter a single line of text, up to 512 characters, without surrounding spaces.';
    }
    if (/[<>\[\]]/.test(value)) return 'Use plain text without HTML, links or images.';
    if (field === 'publisher' && !/^[a-zA-Z0-9][a-zA-Z0-9-]*$/.test(value)) return 'Enter your exact publisher ID.';
    if (field === 'name' && (!/^[a-z0-9][a-z0-9-]*$/.test(value) || value.length > 230)) {
        return 'Use up to 230 lowercase letters, digits and hyphens.';
    }
    if (field === 'version' && (!/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(value) ||
        value.split('.').some(part => !Number.isSafeInteger(Number(part))))) return 'Enter a stable version such as 0.1.0.';
}

function only(data: object, allowed: string[], path: string) {
    const key = Object.keys(data).find(key => !allowed.includes(key));
    if (key !== undefined) throw new Error('Review unsupported field ' + path + key + ' before packaging.');
}

export function reviewTheme(bytes: Buffer) {
    const theme = parseTheme(bytes) as Theme;
    if (!theme.name) throw new Error('Missing theme label.');
    validate(theme, filename(theme.name));
    only(theme, ['name', 'type', 'colors', 'tokenColors', 'semanticHighlighting', 'semanticTokenColors'], '');
    for (const id of Object.keys(theme.colors ?? {})) {
        if (!validColorId(id)) throw new Error('Review unsupported color ID ' + id);
    }
    const flags = ['bold', 'italic', 'underline', 'strikethrough'];
    function checkStyle(style: string | undefined, path: string) {
        if (style?.split(/\s+/).some(word => word && !flags.includes(word))) {
            throw new Error('Review unsupported fontStyle in ' + path + '. Use Plain or a supported style.');
        }
    }
    theme.tokenColors?.forEach((rule, index) => {
        const path = 'tokenColors[' + index + ']';
        only(rule, ['name', 'scope', 'settings'], path + '.');
        only(rule.settings, ['foreground', 'fontStyle'], path + '.settings.');
        checkStyle(rule.settings.fontStyle, path);
    });
    for (const [id, value] of Object.entries(theme.semanticTokenColors ?? {})) {
        const path = 'semanticTokenColors.' + id;
        if (!selectorPattern.test(id)) throw new Error('Review unsupported selector ' + id);
        const style = typeof value === 'string' ? { foreground: value } : value;
        only(style, ['foreground', 'fontStyle', ...flags], path + '.');
        checkStyle(style.fontStyle, path);
        if (style.foreground && !/^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(style.foreground)) {
            throw new Error('Use an opaque foreground for ' + id);
        }
    }
    return theme;
}

export function readme(theme: Theme, listing: Listing) {
    return '# ' + listing.displayName + '\n\n' + listing.description +
        '\n\nOpen **Preferences: Color Theme** in VS Code and select **' + theme.name + '**.\n';
}
