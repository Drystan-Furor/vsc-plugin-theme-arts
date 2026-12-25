function colorSearch(label: (id: string) => string, select: (id: string) => void,
    highlight: (id: string) => void, overridden: (id: string) => boolean) {
    const catalog = document.getElementById('catalog')!;
    const areas: Record<string, string[]> = JSON.parse(catalog.dataset.areas!);
    const customId = new RegExp(catalog.dataset.custom!);
    const search = document.querySelector<HTMLInputElement>('#search')!;
    const area = document.querySelector<HTMLSelectElement>('#area')!;
    const changed = document.querySelector<HTMLInputElement>('#changed')!;
    const matches = document.getElementById('matches')!;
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

    function options() {
        const prior = area.value;
        const counts = new Map<string, number>();
        for (const entry of entries.values()) counts.set(entry.area, (counts.get(entry.area) ?? 0) + 1);
        area.replaceChildren(new Option('All areas (' + entries.size + ')', ''));
        for (const [name, count] of counts) area.add(new Option(name + ' (' + count + ')', name));
        area.value = counts.has(prior) ? prior : '';
    }

    function clear() {
        search.value = '';
        changed.checked = false;
        area.value = '';
        matches.replaceChildren();
        highlight('');
    }

    function results() {
        matches.replaceChildren();
        highlight('');
        const query = search.value.trim();
        const lower = query.toLowerCase();
        const terms = lower.split(/\s+/).map(term => aliases.get(term) ?? term);
        const groups = new Map<string, string[]>();
        let exact = false;
        for (const [id, entry] of entries) {
            if (area.value && area.value !== entry.area) continue;
            if (changed.checked && !overridden(id)) continue;
            if (id === query || (!entries.has(query) && id.toLowerCase() === lower)) {
                groups.clear();
                groups.set(entry.area, [id]);
                exact = true;
                break;
            }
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
                const row = document.createElement('button');
                row.dataset.id = id;
                row.tabIndex = first ? 0 : -1;
                first = false;
                const origin = document.createElement('span');
                origin.textContent = overridden(id) ? 'Overridden' : 'Inherited';
                const key = document.createElement('small');
                key.textContent = id;
                const title = document.createElement('span');
                title.textContent = label(id);
                row.append(title, origin, key);
                row.onfocus = () => highlight(id);
                row.onblur = () => highlight('');
                row.onclick = () => select(id);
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
    matches.onkeydown = event => {
        if (!(event.target instanceof HTMLButtonElement)) return;
        const buttons = Array.from(matches.querySelectorAll('button'));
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
        if (next < 0) return search.focus();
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
        selected(id: string) {
            if (!entries.has(id)) {
                index(id, extra);
                options();
            }
            clear();
        },
        overlay(id: string) { return overlays.has(id); }
    };
}
