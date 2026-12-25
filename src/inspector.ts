function inspector(select: (id: string) => boolean) {
    const frame = document.getElementById('frame')!;
    const defaults: Record<string, string> = JSON.parse(frame.dataset.defaults!);
    const overlays = frame.dataset.overlays!.split(' ');
    const colors: Record<string, string> = {};
    const roles = document.getElementById('roles')!;
    const search = document.querySelector<HTMLInputElement>('#search')!;
    const matches = document.getElementById('matches')!;
    const scene = document.querySelector<HTMLSelectElement>('#scene')!;
    const preview = document.getElementById('preview')!;
    const toggle = document.getElementById('toggle')!;
    const caption = document.getElementById('candidate')!;
    const regions = Array.from(frame.querySelectorAll<HTMLElement>('[data-bg],[data-fg]'));
    const status = frame.querySelector<HTMLElement>('.status')!;
    const dark = frame.dataset.base === 'dark';
    const accents = dark ? ['#67baff','#c99ef4','#62d5c2','#8aa687','#f4dd97','#eda58a']
        : ['#1265a1','#84329b','#08746f','#42733f','#865d00','#a33618'];
    ['ts','keyword','type','comment','fn','str'].forEach((name, i) => frame.style.setProperty('--' + name, accents[i]));
    const scenes: Record<string, string> = {
        'statusBar.debuggingBackground': 'Debugging', 'statusBar.noFolderBackground': 'Empty window',
        'statusBar.background': 'Normal', input: 'Search', button: 'Search', notifications: 'Notification', diffEditor: 'Diff'
    };
    let current = 'editor.background';
    let selected: HTMLElement;
    const ids = (node: HTMLElement) => [node.dataset.bg, node.dataset.fg].filter((id): id is string => !!id);
    const label = (id: string) => {
        const words = id.replace('.', ' ').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
        const natural = words.replace(/^tab (active|inactive) /, '$1 tab ');
        return natural[0].toUpperCase() + natural.slice(1);
    };
    const value = (id: string) => colors[id] || defaults[id];

    function paint() {
        for (const node of regions) {
            const { bg, fg } = node.dataset;
            if (bg) node.style.backgroundColor = value(bg);
            if (fg) node.style.color = value(fg);
            node.title = ids(node).map(label).join(' / ');
        }
        frame.style.setProperty('--editor', value('editor.background'));
        frame.style.setProperty('--ink', value('editor.foreground'));
        frame.style.setProperty('--rail', value('activityBar.background'));
        frame.style.setProperty('--tree', value('sideBar.background'));
        frame.style.setProperty('--terminal', value('terminal.background'));
        document.getElementById('chip')!.style.backgroundColor = value(current);
    }

    function state() {
        status.dataset.bg = scene.value === 'Debugging' ? 'statusBar.debuggingBackground'
            : scene.value === 'Empty window' ? 'statusBar.noFolderBackground' : 'statusBar.background';
        document.getElementById('searchBox')!.hidden = scene.value !== 'Search';
        document.getElementById('diff')!.hidden = scene.value !== 'Diff';
        document.getElementById('notice')!.hidden = scene.value !== 'Notification';
        paint();
    }

    function collapse(hidden: boolean) {
        preview.hidden = hidden;
        toggle.setAttribute('aria-expanded', String(!hidden));
        toggle.textContent = hidden ? 'Show preview' : 'Hide preview';
    }

    function locate() {
        collapse(false);
        selected.focus();
        caption.textContent = label(current);
    }

    function choose(id: string, origin?: HTMLElement, focus = true) {
        if (!select(id)) return;
        current = id;
        const mode = scenes[id] || scenes[id.split('.')[0]];
        if (mode && !origin) scene.value = mode;
        state();
        frame.querySelector('.candidate')?.classList.remove('candidate');
        selected?.classList.remove('selected');
        selected = origin ?? regions.find(node => ids(node).includes(id))!;
        selected.classList.add('selected');
        caption.textContent = label(id);
        document.getElementById('label')!.textContent = label(id);
        roles.replaceChildren();
        for (const key of ids(selected)) {
            const button = document.createElement('button');
            button.textContent = key;
            button.setAttribute('aria-pressed', String(key === id));
            button.onclick = () => choose(key, selected);
            roles.append(button);
        }
        search.value = '';
        matches.replaceChildren();
        if (focus) roles.querySelector<HTMLButtonElement>('[aria-pressed=true]')!.focus();
    }

    for (const node of regions) {
        const describe = () => caption.textContent = ids(node).map(label).join(' / ');
        node.onfocus = describe;
        node.onpointermove = event => {
            event.stopPropagation();
            describe();
        };
        node.onmouseleave = () => caption.textContent = label(current);
        node.onclick = event => {
            event.stopPropagation();
            choose(ids(node)[0], node);
        };
        if (node.tagName !== 'BUTTON') {
            if (node.tagName === 'SPAN') {
                node.tabIndex = -1;
                node.setAttribute('role', 'button');
            }
            node.onkeydown = event => {
                if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    event.stopPropagation();
                    node.click();
                }
            };
        }
    }
    scene.onchange = () => {
        state();
        if (selected === status || selected.closest('[hidden]')) {
            choose(status.dataset.bg!, status, false);
        }
    };
    toggle.onclick = () => collapse(!preview.hidden);
    matchMedia('(max-width:880px)').onchange = () => collapse(false);
    document.getElementById('locate')!.onclick = locate;
    roles.onkeydown = event => { if (event.key === 'Escape') locate(); };
    search.oninput = () => {
        matches.replaceChildren();
        const query = search.value.trim().toLowerCase();
        if (!query) return;
        for (const key of Object.keys(defaults)) {
            if (!(key + ' ' + label(key)).toLowerCase().includes(query)) continue;
            const button = document.createElement('button');
            button.textContent = key;
            button.onfocus = () => {
                const region = regions.find(node => ids(node).includes(key));
                region?.classList.add('candidate');
                button.onblur = () => region?.classList.remove('candidate');
            };
            button.onclick = () => choose(key);
            matches.append(button);
        }
        if (!matches.childElementCount) matches.textContent = 'No matching sample';
    };
    search.onkeydown = event => {
        if (event.key === 'Enter') matches.querySelector('button')?.click();
    };

    const split = document.getElementById('split')!;
    const main = split.parentElement!;
    function resize(width: number) {
        const max = Math.max(300, Math.min(520, main.clientWidth - 460));
        const size = Math.max(220, Math.min(max, width));
        main.style.setProperty('--width', size + 'px');
        split.setAttribute('aria-valuemin', '220');
        split.setAttribute('aria-valuemax', String(max));
        split.setAttribute('aria-valuenow', String(size));
    }
    resize(300);
    window.addEventListener('resize', () => resize(Number(split.getAttribute('aria-valuenow'))));
    split.onpointerdown = event => split.setPointerCapture(event.pointerId);
    split.onpointermove = event => {
        if (split.hasPointerCapture(event.pointerId)) resize(event.clientX - main.getBoundingClientRect().left);
    };
    split.onkeydown = event => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault();
            resize(Number(split.getAttribute('aria-valuenow')) + (event.key === 'ArrowLeft' ? -10 : 10));
        }
    };
    return {
        load(values: Record<string, string>, target: string) {
            for (const key of Object.keys(defaults)) colors[key] = values[key] || '';
            choose(target, undefined, false);
        },
        preview(id: string, color: string) {
            colors[id] = color;
            paint();
        },
        overlay(id: string) { return overlays.includes(id); },
        fallback(id: string) { return defaults[id]; },
        get(id: string) { return colors[id]; }
    };
}
