import type { TextMateRule, Theme } from './library';

type Semantic = Pick<Theme, 'semanticHighlighting' | 'semanticTokenColors'>;

type Change = {
    target: string;
    before: Semantic;
    after: Semantic;
} | {
    index: number;
    before?: TextMateRule;
    after?: TextMateRule;
    hadRules: boolean;
} | {
    key: string;
    before?: string;
    after?: string;
    hadColors: boolean;
};

export class ColorHistory {
    private past: Change[] = [];
    private future: Change[] = [];

    get canUndo() { return this.past.length > 0; }
    get canRedo() { return this.future.length > 0; }

    edit(theme: Theme, key: string, after?: string) {
        const before = theme.colors?.[key];
        if (before === after) return theme;
        this.past.push({ key, before, after, hadColors: theme.colors !== undefined });
        this.future = [];
        return apply(theme, key, after);
    }

    syntax(theme: Theme, index: number, after?: TextMateRule) {
        const before = theme.tokenColors?.[index];
        if (JSON.stringify(before) !== JSON.stringify(after)) {
            this.past.push({ index, before, after, hadRules: theme.tokenColors !== undefined });
            this.future = [];
        }
        return spliceRule(theme, index, before, after);
    }

    semantic(theme: Theme, next: Theme, target: string) {
        const snapshot = ({ semanticHighlighting, semanticTokenColors }: Theme) => ({ semanticHighlighting, semanticTokenColors });
        const before = snapshot(theme);
        const after = snapshot(next);
        if (JSON.stringify(before) !== JSON.stringify(after)) {
            this.past.push({ target, before, after });
            this.future = [];
        }
    }

    move(theme: Theme, direction: 'undo' | 'redo') {
        const undo = direction === 'undo';
        const change = (undo ? this.past : this.future).pop();
        if (!change) return;
        (undo ? this.future : this.past).push(change);
        if ('target' in change) {
            const next = { ...theme, ...(undo ? change.before : change.after) };
            if (next.semanticHighlighting === undefined) delete next.semanticHighlighting;
            if (next.semanticTokenColors === undefined) delete next.semanticTokenColors;
            return { theme: next, target: change.target };
        }
        if ('index' in change) {
            const { index, before, after } = change;
            const result = undo ? spliceRule(theme, index, after, before) : spliceRule(theme, index, before, after);
            if (undo && !change.hadRules) delete result.theme.tokenColors;
            return result;
        }
        const { key, before, after, hadColors } = change;
        const next = apply(theme, key, undo ? before : after);
        if (undo && !hadColors) delete next.colors;
        return { theme: next, target: key };
    }
}

function apply(theme: Theme, key: string, value?: string): Theme {
    const colors = { ...theme.colors };
    if (value === undefined) delete colors[key];
    else colors[key] = value;
    return { ...theme, colors };
}

function spliceRule(theme: Theme, index: number, from?: TextMateRule, to?: TextMateRule): { theme: Theme; target: string } {
    const tokenColors = [...(theme.tokenColors ?? [])];
    tokenColors.splice(index, from ? 1 : 0, ...(to ? [to] : []));
    const selected = Math.max(0, Math.min(index, tokenColors.length - 1));
    return { theme: { ...theme, tokenColors }, target: 'tokenColors[' + selected + ']' };
}
