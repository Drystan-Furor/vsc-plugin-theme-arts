import type { Theme } from './library';

interface Change {
    key: string;
    before?: string;
    after?: string;
    hadColors: boolean;
}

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

    move(theme: Theme, direction: 'undo' | 'redo') {
        const undo = direction === 'undo';
        const change = (undo ? this.past : this.future).pop();
        if (!change) return;
        (undo ? this.future : this.past).push(change);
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
