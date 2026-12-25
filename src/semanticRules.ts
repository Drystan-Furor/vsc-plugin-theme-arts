import type { Theme } from './library';

export const selectorPattern = /^(?!(?:__proto__|constructor|prototype)$)(?:\*|[\w-]+)(?:\.[\w-]+)*(?::[\w-]+)?$/;

export function selectorOf(target: string) {
    const match = typeof target === 'string' && /^semanticTokenColors\[(.*)\]$/.exec(target);
    if (match && (!match[1] || selectorPattern.test(match[1]))) return match[1];
}

export function changeSemantic(theme: Theme, target: string, field: string, value: unknown) {
    const selector = selectorOf(target);
    if (selector === undefined) return;
    if (field === 'enabled') {
        if (typeof value !== 'boolean' && value !== null) return;
        const next = { ...theme };
        if (value === null) delete next.semanticHighlighting;
        else next.semanticHighlighting = value;
        return next;
    }
    if (!selector) return;
    const colors = { ...theme.semanticTokenColors };
    const previous = Object.prototype.hasOwnProperty.call(colors, selector) ? colors[selector] : undefined;
    if (field === 'add') {
        if (previous !== undefined) return;
        colors[selector] = {};
    } else if (previous === undefined) return;
    else if (field === 'remove') delete colors[selector];
    else {
        const style = typeof previous === 'string' ? { foreground: previous } : { ...previous };
        if (field === 'foreground') {
            if (value === null) delete style.foreground;
            else if (typeof value === 'string' && /^#[\da-f]{6}$/.test(value)) style.foreground = value;
            else return;
        } else if (field === 'bold' || field === 'italic' || field === 'underline' || field === 'strikethrough') {
            if (value === null) delete style[field];
            else if (typeof value === 'boolean') style[field] = value;
            else return;
        } else return;
        colors[selector] = typeof previous === 'string' && field === 'foreground' && style.foreground
            ? style.foreground : style;
    }
    return { ...theme, semanticTokenColors: colors };
}
