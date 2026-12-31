function colorSearch(label: (id: string) => string, select: (id: string) => void,
    highlight: (id: string) => void, override: (id: string) => string | undefined, value: (id: string) => string | undefined) {
    const catalog = document.getElementById('catalog')!;
    const areas: Record<string, string[]> = JSON.parse(catalog.dataset.areas!);
    const customId = new RegExp(catalog.dataset.custom!);
    const search = document.querySelector<HTMLInputElement>('#search')!;
    const area = document.querySelector<HTMLSelectElement>('#area')!;
    const changed = document.querySelector<HTMLInputElement>('#changed')!;
    const matches = document.getElementById('matches')!;
    const sections = document.querySelector<HTMLDetailsElement>('#sections')!;
    const groups = document.getElementById('groups')!;
    const componentFilter = document.getElementById('componentFilter')!;
    const related = document.querySelector<HTMLSelectElement>('#related')!;
    const entries = new Map<string, { area: string; words: string }>();
    const extra = 'Custom colors';
    const overlays = new Set(catalog.dataset.overlays!.split(' '));
    const aliases = new Map([
        ['bg', 'background'], ['fg', 'foreground'], ['tabs', 'tab'], ['explorer', 'side'], ['console', 'terminal']
    ]);

    function index(id: string, group: string) {
        const words = [id, label(id), group].join(' ').toLowerCase();
        entries.set(id, { area: group, words });
    }
    for (const [group, ids] of Object.entries(areas)) {
        for (const id of ids) index(id, group);
    }

    function rowFor(id: string) {
        const row = document.createElement('button');
        row.dataset.id = id;
        const swatch = document.createElement('span');
        swatch.className = 'swatch';
        const color = value(id);
        if (color) swatch.style.setProperty('--color', color);
        const title = document.createElement('span');
        title.textContent = label(id);
        const origin = document.createElement('span');
        origin.textContent = override(id) || 'Inherited';
        const key = document.createElement('small');
        key.textContent = id;
        row.append(swatch, title, origin, key);
        row.onfocus = () => highlight(id);
        row.onblur = () => highlight('');
        row.onclick = () => select(id);
        return row;
    }

    function options() {
        const prior = area.value;
        const byArea = new Map<string, string[]>();
        for (const [id, entry] of entries) {
            if (!byArea.has(entry.area)) byArea.set(entry.area, []);
            byArea.get(entry.area)!.push(id);
        }
        area.replaceChildren(new Option('All areas (' + entries.size + ')', ''));
        groups.replaceChildren();
        for (const [name, ids] of byArea) {
            area.add(new Option(name + ' (' + ids.length + ')', name));
            const section = document.createElement('details');
            section.setAttribute('name', 'workbench-area');
            const summary = document.createElement('summary');
            const count = document.createElement('span');
            count.textContent = String(ids.length);
            summary.append(name, count);
            summary.onclick = () => {
                if (section.open) return;
                const rows = ids.map(rowFor);
                rows.forEach((row, i) => row.tabIndex = i ? -1 : 0);
                section.querySelectorAll('button').forEach(row => row.remove());
                section.append(...rows);
                requestAnimationFrame(() => groups.scrollTop += summary.getBoundingClientRect().top - groups.getBoundingClientRect().top);
            };
            section.append(summary);
            groups.append(section);
        }
        area.value = byArea.has(prior) ? prior : '';
    }

    function clear() {
        search.value = '';
        changed.checked = false;
        area.value = '';
        sections.hidden = false;
        matches.replaceChildren();
        highlight('');
    }

    function results() {
        sections.hidden = true;
        matches.replaceChildren();
        highlight('');
        const query = search.value.trim();
        const lower = query.toLowerCase();
        const terms = lower.split(/\s+/).map(term => aliases.get(term) ?? term);
        const groups = new Map<string, string[]>();
        let exact = false;
        for (const [id, entry] of entries) {
            if (area.value && area.value !== entry.area) continue;
            if (changed.checked && !override(id)) continue;
            if (id === query || (!entries.has(query) && id.toLowerCase() === lower)) {
                groups.clear();
                groups.set(entry.area, [id]);
                exact = true;
                break;
            }
            if (query.endsWith('.') && !id.toLowerCase().startsWith(lower)) continue;
            if (!terms.every(term => entry.words.includes(term))) continue;
            if (label(id).toLowerCase() === terms.join(' ')) {
                groups.clear();
                groups.set(entry.area, [id]);
                break;
            }
            if (!groups.has(entry.area)) groups.set(entry.area, []);
            groups.get(entry.area)!.push(id);
        }

        let first = true;
        for (const [name, ids] of groups) {
            const group = document.createElement('div');
            group.setAttribute('role', 'group');
            group.setAttribute('aria-label', name);
            const heading = document.createElement('h3');
            heading.textContent = name + ' · ' + ids.length;
            group.append(heading);
            for (const id of ids) {
                const row = rowFor(id);
                row.tabIndex = first ? 0 : -1;
                first = false;
                group.append(row);
            }
            matches.append(group);
        }
        if (!exact && !changed.checked && (!area.value || area.value === extra) && customId.test(query)) {
            const add = document.createElement('button');
            add.textContent = 'Add custom ID · ' + query;
            add.tabIndex = first ? 0 : -1;
            add.onclick = () => select(query);
            matches.append(add);
        }
        if (!matches.childElementCount) matches.textContent = 'No matching colors';
        matches.scrollTop = 0;
    }

    search.oninput = area.onchange = changed.onchange = () => {
        if (search.value || area.value || changed.checked) results();
        else clear();
    };
    search.onkeydown = event => {
        if (event.key === 'Enter') matches.querySelector<HTMLButtonElement>('button[data-id]')?.click();
        if (event.key === 'ArrowDown') {
            event.preventDefault();
            if (!matches.childElementCount) results();
            matches.querySelector<HTMLButtonElement>('button[tabindex="0"]')?.focus();
        }
    };
    matches.onkeydown = groups.onkeydown = event => {
        if (!(event.target instanceof HTMLButtonElement)) return;
        const section = event.target.closest('#groups details');
        const buttons = Array.from((section ?? matches).querySelectorAll('button'));
        const pos = buttons.indexOf(event.target);
        let next: number;
        switch (event.key) {
            case 'Home': next = 0; break;
            case 'End': next = buttons.length - 1; break;
            case 'ArrowDown': next = Math.min(pos + 1, buttons.length - 1); break;
            case 'ArrowUp': next = pos - 1; break;
            default: return;
        }
        event.preventDefault();
        if (next < 0) return (section?.querySelector('summary') ?? search).focus();
        event.target.tabIndex = -1;
        buttons[next].tabIndex = 0;
        buttons[next].focus();
    };
    catalog.onkeydown = event => {
        if (event.key === 'Escape') {
            clear();
            search.focus();
        }
    };
    return {
        load(keys: string[]) {
            for (const [key, entry] of entries) if (entry.area === extra) entries.delete(key);
            for (const key of keys) if (!entries.has(key)) index(key, extra);
            options();
        },
        selected(id: string, collapse: boolean, context?: {
            name: string; local: string[]; groups: [string, string[]][]; choose: (key: string) => void;
        }) {
            if (!entries.has(id)) {
                index(id, extra);
                options();
            }
            clear();
            if (collapse) {
                sections.open = false;
                groups.querySelector('details[open]')?.removeAttribute('open');
            }
            const prefix = id.split('.')[0] + '.';
            const siblings = [...entries.keys()].filter(key => key.startsWith(prefix));
            componentFilter.hidden = !context || !siblings.some(key => !context.local.includes(key));
            componentFilter.textContent = 'All ' + prefix.slice(0, -1) + ' colors (' + siblings.length + ')';
            componentFilter.onclick = () => {
                clear();
                search.value = prefix;
                results();
                search.focus();
            };
            const name = context?.name ?? entries.get(id)!.area;
            related.replaceChildren(new Option(name + ' · Choose property', ''));
            if (context) {
                for (const [heading, keys] of context.groups) {
                    if (!keys.length) continue;
                    const group = document.createElement('optgroup');
                    group.label = heading;
                    for (const key of keys) group.append(new Option(key, key));
                    related.append(group);
                }
            } else {
                for (const [key, entry] of entries) {
                    if (entry.area === name && (!siblings.length || key.startsWith(prefix))) related.add(new Option(key, key));
                }
            }
            related.onchange = () => {
                const key = related.value;
                related.value = '';
                if (key) (context?.choose ?? select)(key);
            };
        },
        overlay(id: string) { return overlays.has(id); }
    };
}
