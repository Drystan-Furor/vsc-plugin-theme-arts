import { selectorOf } from './semanticRules';
import type { Theme } from './library';

export function ruleIndex(target: string) {
    const match = typeof target === 'string' && /^tokenColors\[(0|[1-9]\d*)\]$/.exec(target);
    return match ? Number(match[1]) : -1;
}

export function foreground(theme: Theme, target: string) {
    const selector = selectorOf(target);
    if (selector !== undefined) {
        const style = theme.semanticTokenColors?.[selector];
        return typeof style === 'string' ? style : style?.foreground;
    }
    const index = ruleIndex(target);
    return index < 0 ? theme.colors?.[target] : theme.tokenColors?.[index]?.settings.foreground;
}

export function describeRule(theme: Theme, target: string) {
    const index = ruleIndex(target);
    const selector = selectorOf(target);
    if (selector !== undefined) {
        return 'Highlighting ' + (theme.semanticHighlighting ?? 'inherited') + ' · ' +
            (JSON.stringify(theme.semanticTokenColors?.[selector]) ?? 'No selector');
    }
    if (index < 0) return;
    const rules = theme.tokenColors ?? [];
    const rule = rules[index];
    return rules.length + ' rules · ' + (rule ? JSON.stringify(rule) : 'No rule');
}

export function changeRule(theme: Theme, index: number, field: string, value: unknown) {
    const rules = theme.tokenColors ?? [];
    if (field === 'add') {
        if (index !== rules.length || typeof value !== 'string' || /[\p{C}\p{Zl}\p{Zp}]/u.test(value)
            || value.split(',').some(scope => !scope.trim())) return;
        return { scope: value.trim(), settings: {} };
    }
    const rule = rules[index];
    if (!rule) return;
    if (field === 'remove') return null;
    const settings = { ...rule.settings };
    if (field !== 'foreground' && field !== 'fontStyle') return;
    if (value === null) delete settings[field];
    else {
        if (typeof value !== 'string') return;
        if (field === 'fontStyle' && value) {
            const flags = value.split(' ');
            if (new Set(flags).size !== flags.length ||
                flags.some(flag => !['bold', 'italic', 'underline', 'strikethrough'].includes(flag))) return;
        }
        settings[field] = value;
    }
    return { ...rule, settings };
}
