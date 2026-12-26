function inspector(select: (id: string) => boolean, edit: Parameters<typeof syntaxInspector>[1]) {
    const frame = document.getElementById('frame')!;
    const defaults: Record<string, string> = Object.assign(Object.create(null), JSON.parse(frame.dataset.defaults!));
    const colors: Record<string, string> = Object.create(null);
    const roles = document.getElementById('roles')!;
    const locateButton = document.getElementById('locate')!;
    const noSample = document.getElementById('noSample')!;
    const scene = document.querySelector<HTMLSelectElement>('#scene')!;
    const preview = document.getElementById('preview')!;
    const toggle = document.getElementById('toggle')!;
    const caption = document.getElementById('candidate')!;
    const detail = document.getElementById('detailSample')!;
    const regions = Array.from(frame.querySelectorAll<HTMLElement>('[data-bg],[data-fg],[data-edge]'));
    const status = frame.querySelector<HTMLElement>('.status')!;
    const dark = frame.dataset.base === 'dark';
    const accents = dark ? ['#67baff','#c99ef4','#62d5c2','#8aa687','#f4dd97','#eda58a']
        : ['#1265a1','#84329b','#08746f','#42733f','#865d00','#a33618'];
    ['ts','keyword','type','comment','fn','str'].forEach((name, i) => frame.style.setProperty('--' + name, accents[i]));
    const scenes: Record<string, string> = {
        'statusBar.debuggingBackground': 'Debugging', 'statusBar.noFolderBackground': 'Empty window',
        'statusBar.background': 'Normal', input: 'Search', button: 'Search', notifications: 'Notification', diffEditor: 'Diff',
        widget: 'Notification', notificationToast: 'Notification'
    };
    let current = 'editor.background';
    let selected: HTMLElement | undefined;
    const ids = (node: HTMLElement) => [node.dataset.bg, node.dataset.fg, node.dataset.edge].filter((id): id is string => !!id);
    const label = (id: string) => {
        if (id === 'tab.border') return 'Tab separator';
        const words = id.replace(/\./g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
        const natural = words.replace(/^tab (active|inactive) /, '$1 tab ');
        return (natural[0].toUpperCase() + natural.slice(1)).replace(/\bansi\b/g, 'ANSI');
    };
    const value = (id: string): string => colors[id] ||
        (id === 'editor.selectionForeground' ? value('editor.foreground') : defaults[id]);

    const syntax = syntaxInspector(id => choose(id, undefined, false), edit);
    const catalog = colorSearch(label, choose, key => {
        frame.querySelector('.candidate')?.classList.remove('candidate');
        regions.find(node => ids(node).includes(key))?.classList.add('candidate');
    }, key => colors[key], value);

    const ruleSample = document.getElementById('ruleSample')!;
    const ratio = document.getElementById('ratio')!;
    const base = defaults['editor.background'];
    frame.style.setProperty('--base', base);
    const advice = document.getElementById('advice')!;
    const pair = document.getElementById('pair')!;

    function updateContrast() {
        const region = regions.find(node => ids(node).includes(current));
        let fg = region?.dataset.fg;
        let bg = region?.dataset.bg;
        if (/^terminal\.ansi(?:Bright)?(?:Black|Red|Green|Yellow|Blue|Magenta|Cyan|White)$/.test(current)) {
            fg = current;
            bg = 'terminal.background';
        } else if (current === 'editorLineNumber.foreground' || current === 'editorError.foreground') {
            bg = 'editor.background';
        } else if (current === 'editor.selectionBackground' || current === 'editor.selectionForeground') {
            fg = colors['editor.selectionForeground'] ? 'editor.selectionForeground' : 'editor.foreground';
            bg = 'editor.selectionBackground';
        } else if (current.startsWith('diffEditor.') && region) {
            fg = 'editor.foreground';
        }
        const layers: string[] = [];
        if (bg === 'list.activeSelectionBackground') layers.push('sideBar.background');
        if (bg === 'tab.activeBackground' || bg === 'tab.inactiveBackground') layers.push('editorGroupHeader.tabsBackground');
        if (bg) layers.push(bg);
        if (bg !== 'editor.background') layers.unshift('editor.background');
        const score = fg && bg ? contrastRatio(value(fg), [base, ...layers.map(value)]) : undefined;
        if (score === undefined) {
            ratio.textContent = 'Text contrast';
            advice.textContent = 'Background unknown';
            pair.textContent = '';
            return;
        }
        const display = Number(score.toFixed(2));
        const below = (display === 3 || display === 4.5) && score < display;
        ratio.textContent = 'Contrast · ' + (below ? '< ' : '') + display + ':1';
        advice.textContent = contrastAdvice(score);
        const visible: string[] = [];
        for (const layer of layers.reverse()) {
            const hex = value(layer);
            visible.push(layer + ' ' + hex);
            if (hex.length === 4 || hex.length === 7 || (hex.length === 5 && /f$/i.test(hex))
                || (hex.length === 9 && /ff$/i.test(hex))) break;
            if (layer === 'editor.background') visible.push('sample base ' + base);
        }
        pair.textContent = fg + ' on ' + visible.join(' over ');
    }

    const stripBackgrounds = new Set(['activityBar.background', 'sideBar.background',
        'editorGroupHeader.tabsBackground', 'terminal.background']);

    function paint() {
        if (!syntax.isRule(current)) updateContrast();
        for (const node of regions) {
            const { bg, fg, edge } = node.dataset;
            if (edge) node.style.color = value(edge);
            // These buttons select the strip behind them. Paint each translucent layer once.
            if (bg && !stripBackgrounds.has(bg)) node.style.backgroundColor = value(bg);
            if (fg) node.style.color = value(fg);
            node.title = ids(node).map(label).join(' / ');
        }
        frame.style.setProperty('--editor', value('editor.background'));
        frame.style.setProperty('--ink', value('editor.foreground'));
        frame.style.setProperty('--rail', value('activityBar.background'));
        frame.style.setProperty('--tabs', value('editorGroupHeader.tabsBackground'));
        frame.style.setProperty('--tree', value('sideBar.background'));
        frame.style.setProperty('--terminal', value('terminal.background'));
        frame.style.setProperty('--shadow', value('widget.shadow'));
        detail.hidden = syntax.isRule(current) || !/border|separator|shadow/i.test(current);
        if (!detail.hidden) {
            detail.dataset.kind = /shadow/i.test(current) ? 'shadow' : current === 'tab.border' || /separator/i.test(current) ? 'separator' : 'border';
            detail.style.setProperty('--detail', value(current) || 'transparent');
            detail.style.backgroundColor = value('editor.background');
            detail.style.color = value('editor.foreground');
            detail.style.setProperty('--surface', value('sideBar.background'));
        }
        ruleSample.style.backgroundColor = value('editor.background');
        ruleSample.style.setProperty('--ink', value('editor.foreground'));
        const chip = syntax.isRule(current) ? syntax.get(current) : value(current);
        document.getElementById('chip')!.style.backgroundColor = chip || 'transparent';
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
        if (!selected) return;
        collapse(false);
        if (selected.dataset.edge) {
            selected.scrollIntoView({ block: 'nearest' });
            document.querySelector<HTMLSelectElement>('#related')!.focus({ preventScroll: true });
        } else selected.focus();
        caption.textContent = label(current);
    }

    function choose(id: string, origin?: HTMLElement, focus = true) {
        if (!select(id)) return false;
        syntax.select(id);
        current = id;
        const mode = scenes[id] || scenes[id.split('.')[0]];
        if (mode && !origin && id in defaults) scene.value = mode;
        state();
        frame.querySelector('.candidate')?.classList.remove('candidate');
        selected?.classList.remove('selected');
        selected = origin ?? regions.find(node => ids(node).includes(id));
        selected?.classList.add('selected');
        if (syntax.isRule(id)) {
            noSample.hidden = locateButton.hidden = true;
            caption.textContent = syntax.semantic.active ? 'Semantic · sample preview' : 'TextMate · approximate preview';
            document.getElementById('label')!.textContent = syntax.semantic.active ? 'Semantic foreground' : 'Syntax foreground';
            return true;
        }
        noSample.hidden = !!selected || !detail.hidden;
        locateButton.hidden = !selected;
        caption.textContent = label(id);
        document.getElementById('label')!.textContent = label(id);
        roles.replaceChildren();
        for (const key of selected ? ids(selected) : [id]) {
            const button = document.createElement('button');
            button.textContent = key;
            button.setAttribute('aria-pressed', String(key === id));
            button.onclick = () => choose(key, selected);
            roles.append(button);
        }
        catalog.selected(id, focus);
        if (focus) roles.querySelector<HTMLButtonElement>('[aria-pressed=true]')!.focus();
        return true;
    }

    for (const node of regions) {
        if (node.dataset.cell) node.style.gridArea = node.dataset.cell;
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
        if (!node.dataset.edge && node.tagName !== 'BUTTON') {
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
    const code = frame.querySelector('pre')!;
    const tokens = [code, ...code.querySelectorAll<HTMLElement>('[role="button"]')];
    code.addEventListener('keydown', event => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        const index = tokens.indexOf(event.target as HTMLElement);
        const delta = event.key === 'ArrowLeft' ? -1 : 1;
        tokens[(index + delta + tokens.length) % tokens.length].focus();
    });
    scene.onchange = () => {
        state();
        if (selected === status || selected?.closest('[hidden]')) {
            choose(status.dataset.bg!, status, false);
        }
    };
    toggle.onclick = () => collapse(!preview.hidden);
    matchMedia('(max-width:880px)').onchange = () => collapse(false);
    locateButton.onclick = locate;
    roles.onkeydown = event => { if (event.key === 'Escape') locate(); };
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
        syntax,
        load(values: Record<string, string>, target: string) {
            for (const key of Object.keys(colors)) delete colors[key];
            Object.assign(colors, values);
            catalog.load(Object.keys(values));
            choose(target, undefined, false);
        },
        restore(id: string, color: string) {
            if (syntax.isRule(id)) syntax.preview(id, color);
            else colors[id] = color;
            choose(id, undefined, false);
        },
        preview(id: string, color: string) {
            if (syntax.isRule(id)) syntax.preview(id, color);
            else colors[id] = color;
            paint();
        },
        overlay(id: string) { return catalog.overlay(id); },
        fallback(id: string) { return syntax.isRule(id) || id === 'editor.selectionForeground' ? value('editor.foreground') : defaults[id] || '#000000'; },
        get(id: string) { return syntax.isRule(id) ? syntax.get(id) : colors[id]; }
    };
}
