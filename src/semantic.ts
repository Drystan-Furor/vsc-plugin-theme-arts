type SemanticData = { enabled?: boolean; colors: NonNullable<import('./library').Theme['semanticTokenColors']> };
type TokenEdit = (target: string, field: string, value?: string | boolean | null) => void;

function semanticInspector(choose: (id: string) => boolean, edit: TokenEdit) {
    const panel = document.getElementById('semantic')!;
    const actions = document.querySelector<HTMLFieldSetElement>('#semanticActions')!;
    const mode = document.getElementById('semanticMode')!;
    const list = document.querySelector<HTMLSelectElement>('#selectors')!;
    const enabled = document.querySelector<HTMLSelectElement>('#highlighting')!;
    const input = document.querySelector<HTMLInputElement>('#selector')!;
    const pattern = new RegExp(input.dataset.pattern!);
    const flags = Array.from(panel.querySelectorAll<HTMLSelectElement>('#semanticFlags select'));
    const key = (selector: string) => 'semanticTokenColors[' + selector + ']';
    const name = (id: string) => id.slice('semanticTokenColors['.length, -1);
    const isSemantic = (id: string) => id.startsWith('semanticTokenColors[');
    const types: Record<string, string> = {
        VAR: 'variable.constant', U: 'function', STRONG: 'type', I: 'comment', EM: 'keyword', Q: 'string'
    };
    let current = 'VAR';
    let data: SemanticData = { colors: {} };
    let matches = new Map<string, string[]>();

    function style(selector: string) {
        if (!selector || !Object.prototype.hasOwnProperty.call(data.colors, selector)) return;
        const value = data.colors[selector];
        return typeof value === 'string' ? { foreground: value } : value;
    }

    function score(selector: string, token: string) {
        const [scope, language] = selector.split(':');
        if (language && language !== 'typescript') return -1;
        const [type, ...modifiers] = scope.split('.');
        const [actual, ...traits] = token.split('.');
        if (type !== '*' && type !== actual || !modifiers.every(mod => traits.includes(mod))) return -1;
        return (language ? 10 : 0) + (type === '*' ? 0 : 100) + modifiers.length * 100;
    }

    function inspect(tag: string) {
        const hits = matches.get(tag) ?? [];
        const selector = hits[hits.length - 1];
        const id = key(selector ?? '');
        const previous = current;
        current = tag;
        if (!choose(id)) {
            current = previous;
            return;
        }
        input.setCustomValidity('');
        if (selector) list.focus();
        else {
            input.value = types[tag];
            input.focus();
        }
    }

    mode.onclick = () => choose(list.value || key(''));
    list.onchange = () => { if (!choose(list.value)) list.value = list.dataset.selected!; };
    const flagValue = (value: string) => value === '' ? null : value === 'true';
    enabled.onchange = () => edit(list.value || key(''), 'enabled', flagValue(enabled.value));
    for (const flag of flags) flag.onchange = () => edit(list.value, flag.id.slice('semantic-'.length), flagValue(flag.value));
    input.oninput = () => input.setCustomValidity('');
    document.querySelector<HTMLFormElement>('#newSelector')!.onsubmit = event => {
        event.preventDefault();
        const selector = input.value.trim();
        if (!pattern.test(selector) || Object.prototype.hasOwnProperty.call(data.colors, selector)) {
            input.setCustomValidity('Enter a unique selector such as variable.constant:typescript.');
            input.reportValidity();
            return;
        }
        edit(key(selector), 'add');
        input.value = '';
    };
    document.getElementById('removeSelector')!.onclick = () => edit(list.value, 'remove');

    return {
        actions, isSemantic, inspect,
        get active() { return !panel.hidden; },
        load(values: SemanticData) {
            data = values;
            enabled.value = String(data.enabled ?? '');
            const selectors = Object.keys(data.colors).filter(id => pattern.test(id));
            list.replaceChildren(new Option('Choose a selector', key('')));
            for (const id of selectors) list.add(new Option(id, key(id)));
            const initial = selectors.find(selector => selector === types[current]) ?? selectors[0];
            if (initial) list.value = key(initial);
            matches = new Map(Object.entries(types).map(([tag, token]) => [tag, selectors
                .filter(id => score(id, token) >= 0).sort((a, b) => score(a, token) - score(b, token))]));
        },
        select(id: string, scopes: Record<string, string>, fallback: Map<string, number[]>) {
            panel.hidden = !isSemantic(id);
            mode.setAttribute('aria-pressed', String(!panel.hidden));
            if (panel.hidden) return;
            list.value = id;
            if (list.selectedIndex < 0) list.selectedIndex = 0;
            list.dataset.selected = list.value;
            list.hidden = list.length === 1;
            document.getElementById('semanticFlags')!.hidden = document.getElementById('colorEditor')!.hidden = list.selectedIndex === 0;
            const settings = style(name(list.value));
            for (const flag of flags) {
                const field = flag.id.slice('semantic-'.length) as keyof import('./library').SemanticStyle;
                flag.value = String(settings?.[field] ?? '');
            }
            const hits = matches.get(current) ?? [];
            document.getElementById('semanticMatch')!.textContent = types[current] + ':typescript · Semantic match · ' +
                (hits[hits.length - 1] ?? 'None') + (data.enabled ? '' : ' (preview off)');
            const scope = scopes[current];
            const rules = fallback.get(scope) ?? [];
            const index = rules[rules.length - 1];
            const button = document.querySelector<HTMLButtonElement>('#fallbackRule')!;
            button.textContent = 'TextMate fallback · ' + scope + (index === undefined ? ' · No rule' : ' · Rule ' + (index + 1));
            button.disabled = index === undefined;
            button.onclick = () => choose('tokenColors[' + index + ']');
        },
        apply(tag: string, settings: Rule['settings']) {
            if (!data.enabled) return;
            for (const selector of matches.get(tag) ?? []) {
                const override = style(selector);
                if (!override) continue;
                if (override.foreground) settings.foreground = override.foreground;
                const words = new Set((override.fontStyle ?? settings.fontStyle ?? '').split(/\s+/).filter(Boolean));
                for (const flag of ['bold', 'italic', 'underline', 'strikethrough'] as const) {
                    if (override[flag] === true) words.add(flag);
                    if (override[flag] === false) words.delete(flag);
                }
                settings.fontStyle = [...words].join(' ');
            }
        },
        get(id: string) { return style(name(id))?.foreground; },
        preview(id: string, color: string) {
            const selector = name(id);
            const settings = style(selector);
            if (!settings) return;
            if (color) settings.foreground = color;
            else delete settings.foreground;
            data.colors[selector] = settings;
        }
    };
}
