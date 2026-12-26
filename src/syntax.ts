type Rule = import('./library').TextMateRule;

function syntaxInspector(choose: (id: string) => boolean, edit: TokenEdit) {
    const semantic = semanticInspector(choose, edit);
    const panel = document.getElementById('syntax')!;
    const list = document.querySelector<HTMLSelectElement>('#rules')!;
    const scope = document.querySelector<HTMLInputElement>('#scope')!;
    const actions = document.querySelector<HTMLFieldSetElement>('#ruleActions')!;
    const flags = Array.from(actions.querySelectorAll<HTMLInputElement>('[type=checkbox]'));
    const sample = document.getElementById('ruleSample')!;
    const syntax = document.getElementById('syntaxMode')!;
    const workbench = document.getElementById('workbenchMode')!;
    const key = (index: number) => 'tokenColors[' + index + ']';
    const isRule = (id: string) => id.startsWith('tokenColors[');
    const index = (id: string) => Number(id.slice('tokenColors['.length, -1));
    let rules: Rule[] = [];
    let last = 'editor.background';
    const scopes: Record<string, string> = {
        VAR: 'variable.other.constant.ts', I: 'comment.line.double-slash.ts', EM: 'keyword.control.ts', STRONG: 'entity.name.type.ts',
        U: 'entity.name.function.ts', Q: 'string.quoted.single.ts'
    };
    const tokens = Array.from(document.querySelectorAll<HTMLElement>('pre var,pre i,pre em,pre strong,pre u,pre q'));
    const matches = new Map<string, number[]>();
    for (const token of tokens) {
        const name = scopes[token.tagName];
        token.onclick = event => {
            event.stopPropagation();
            if (semantic.active) return semantic.inspect(token.tagName);
            const hits = matches.get(name)!;
            const selected = hits[hits.length - 1];
            if (choose(key(selected ?? Math.max(0, list.selectedIndex)))) {
                if (selected === undefined) {
                    scope.value = name;
                    scope.focus();
                } else list.focus();
            }
        };
        token.onkeydown = event => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                event.stopPropagation();
                token.click();
            }
        };
        token.setAttribute('role', 'button');
        token.tabIndex = -1;
    }

    function paint(node: HTMLElement, settings: Rule['settings']) {
        const style = settings.fontStyle?.split(/\s+/) ?? [];
        node.style.color = settings.foreground || '';
        node.style.fontWeight = style.includes('bold') ? 'bold' : '';
        node.style.fontStyle = style.includes('italic') ? 'italic' : '';
        node.style.textDecorationLine = [style.includes('underline') && 'underline',
            style.includes('strikethrough') && 'line-through'].filter(Boolean).join(' ');
    }

    function render() {
        for (const token of tokens) {
            const settings: Rule['settings'] = {};
            for (const i of matches.get(scopes[token.tagName])!) {
                const { foreground, fontStyle } = rules[i].settings;
                if (foreground !== undefined) settings.foreground = foreground;
                if (fontStyle !== undefined) settings.fontStyle = fontStyle;
            }
            semantic.apply(token.tagName, settings);
            paint(token, settings);
        }
        paint(sample, rules[list.selectedIndex]?.settings ?? {});
    }

    syntax.onclick = () => choose(key(Math.max(0, list.selectedIndex)));
    workbench.onclick = () => choose(last);
    list.onchange = () => { if (!choose(list.value)) list.selectedIndex = Number(list.dataset.selected); };
    for (const flag of flags) {
        flag.onchange = () => edit(list.value, 'fontStyle', flags.filter(item => item.checked).map(item => item.value).join(' '));
    }
    document.getElementById('inheritStyle')!.onclick = () => edit(list.value, 'fontStyle', null);
    document.getElementById('plainStyle')!.onclick = () => edit(list.value, 'fontStyle', '');
    document.getElementById('removeRule')!.onclick = () => edit(list.value, 'remove');
    scope.oninput = () => scope.setCustomValidity('');
    document.querySelector<HTMLFormElement>('#newRule')!.onsubmit = event => {
        event.preventDefault();
        if (/[\p{C}\p{Zl}\p{Zp}]/u.test(scope.value) || scope.value.split(',').some(part => !part.trim())) {
            scope.setCustomValidity('Enter a non-empty scope without control characters.');
            scope.reportValidity();
            return;
        }
        edit(key(rules.length), 'add', scope.value);
        scope.value = '';
    };

    return {
        semantic, actions,
        isRule(id: string) { return isRule(id) || semantic.isSemantic(id); },
        loadSemantic(values: SemanticData) {
            semantic.load(values);
            render();
        },
        load(values: Rule[]) {
            rules = values;
            list.replaceChildren();
            for (const name of Object.values(scopes)) matches.set(name, []);
            rules.forEach((rule, i) => {
                const selectors = [rule.scope ?? ''].flat().flatMap(item => item.split(',').map(part => part.trim()));
                list.add(new Option((i + 1) + ' · ' + (rule.name || selectors.join(', ') || 'Global'), key(i)));
                for (const [name, hits] of matches) {
                    if (selectors.some(s => !s || name === s || name.startsWith(s + '.'))) hits.push(i);
                }
            });
            for (const token of tokens) {
                const name = scopes[token.tagName];
                const hits = matches.get(name)!;
                token.title = name + (hits.length ? ' · Rules ' + hits.map(i => i + 1).join(', ') : ' · Add scope');
            }
            render();
        },
        select(id: string) {
            const active = isRule(id);
            semantic.select(id, scopes, matches);
            panel.hidden = !active;
            const editing = active || semantic.active;
            syntax.setAttribute('aria-pressed', String(active));
            workbench.setAttribute('aria-pressed', String(!editing));
            for (const name of ['catalog', 'contrast', 'roles', 'related']) document.getElementById(name)!.hidden = editing;
            if (semantic.active) return;
            document.getElementById('colorEditor')!.hidden = active && !rules.length;
            if (!active) {
                last = id;
                return;
            }
            list.value = id;
            list.dataset.selected = String(list.selectedIndex);
            const rule = rules[list.selectedIndex];
            list.hidden = sample.hidden = document.getElementById('font')!.hidden = !rule;
            document.getElementById('scopeLabel')!.textContent = rule
                ? [rule.scope].flat().join(', ') || 'Global' : 'No rules yet. Add a scope to get started.';
            const style = rule?.settings.fontStyle;
            const words = style?.split(/\s+/).filter(Boolean) ?? [];
            const unsupported = words.some(word => !flags.some(flag => flag.value === word));
            document.getElementById('styleLabel')!.textContent = style === undefined ? 'Inherited style'
                : unsupported ? style + ' · Unsupported in preview' : style || 'Plain';
            for (const flag of flags) flag.checked = words.includes(flag.value);
            paint(sample, rule?.settings ?? {});
        },
        get(id: string) { return semantic.isSemantic(id) ? semantic.get(id) : rules[index(id)]?.settings.foreground; },
        preview(id: string, color: string) {
            if (semantic.isSemantic(id)) {
                semantic.preview(id, color);
                return render();
            }
            const rule = rules[index(id)];
            if (!rule) return;
            if (color) rule.settings.foreground = color;
            else delete rule.settings.foreground;
            render();
        }
    };
}
