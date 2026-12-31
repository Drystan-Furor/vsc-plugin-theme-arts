function inspector(select: (id: string) => boolean, edit: Parameters<typeof syntaxInspector>[1]) {
    const frame = document.getElementById('frame')!;
    const defaults: Record<string, string> = Object.assign(Object.create(null), JSON.parse(frame.dataset.defaults!));
    const inherits: Record<string, string> = Object.assign(Object.create(null), JSON.parse(frame.dataset.inherits!));
    const colors: Record<string, string> = Object.create(null);
    const states = document.getElementById('states')!;
    const roles = document.getElementById('roles')!;
    const locateButton = document.getElementById('locate')!;
    const noSample = document.getElementById('noSample')!;
    const scene = document.querySelector<HTMLSelectElement>('#scene')!;
    const preview = document.getElementById('preview')!;
    const toggle = document.getElementById('toggle')!;
    const caption = document.getElementById('candidate')!;
    const detail = document.getElementById('detailSample')!;
    const regions = Array.from(frame.querySelectorAll<HTMLElement>('[data-bg],[data-fg],[data-edge]'));
    const status = frame.querySelector<HTMLElement>('.status .space')!;
    const localIndicator = document.getElementById('localIndicator')!;
    const remoteIndicator = document.getElementById('remoteIndicator')!;
    const indicatorHint = document.getElementById('indicatorHint')!;
    const statusItems = regions.filter(node => node !== localIndicator && node.dataset.fg === 'statusBar.foreground');
    const statusBorder = frame.querySelector<HTMLElement>('[data-edge="statusBar.border"]')!;
    const overlays = frame.querySelectorAll<HTMLElement>('[data-scene]');
    const dark = frame.dataset.base === 'dark';
    const accents = dark ? ['#67baff','#c99ef4','#62d5c2','#8aa687','#f4dd97','#eda58a']
        : ['#1265a1','#84329b','#08746f','#42733f','#865d00','#a33618'];
    ['ts','keyword','type','comment','fn','str'].forEach((name, i) => frame.style.setProperty('--' + name, accents[i]));
    let current = 'editor.background';
    let selected: HTMLElement | undefined;
    const stateKeys = ['hoverBg', 'hoverFg', 'hoverBorder', 'press', 'pressFg', 'focus'];
    const ids = (node: HTMLElement) => [node.dataset.bg, node.dataset.fg, node.dataset.edge].filter((id): id is string => !!id);
    const allIds = (node: HTMLElement) => [...ids(node), node.dataset.border, ...stateKeys.map(key => node.dataset[key])]
        .filter((id): id is string => !!id);
    const visible = (node: HTMLElement) => !node.hidden && !node.closest('[data-scene][hidden]');
    function findRegion(id: string, scope = regions) {
        const matches = scope.filter(node => allIds(node).includes(id));
        return matches.find(node => visible(node) && ids(node).includes(id))
            ?? matches.find(visible) ?? matches[0];
    }
    function part(node: HTMLElement) {
        const surface = node.dataset.cell ? frame.querySelector<HTMLElement>('.' + node.dataset.cell) : node;
        return surface?.closest<HTMLElement>('[data-part]') ?? node;
    }
    const adjacent: Record<string, string[]> = {
        'Command Center': ['titleBar.activeBackground', 'titleBar.activeForeground', 'titleBar.border'],
        'Activity badge': ['activityBar.background', 'activityBar.foreground'],
        'Explorer row': ['sideBar.background', 'sideBar.foreground', 'sideBar.border'],
        'Explorer section': ['sideBar.background', 'sideBar.border'],
        'Explorer title': ['sideBar.background', 'sideBar.border'],
        'Editor tabs': ['editorGroupHeader.tabsBorder', 'editorGroup.border'],
        'Breadcrumbs': ['editorGroupHeader.tabsBorder', 'editor.background'],
        'Editor': ['editor.selectionBackground', 'editor.selectionForeground', 'editorLineNumber.foreground', 'editorGroup.border'],
        'Gutter': ['editor.background', 'editor.foreground'],
        'Selection': ['editor.background', 'editor.foreground', 'editorCursor.foreground'],
        'Error': ['editor.background', 'editor.foreground'],
        'Scrollbar': ['scrollbar.shadow', 'editor.background'],
        'Terminal': ['panel.background', 'panel.border', 'panelTitle.activeForeground']
    };
    function context(node: HTMLElement) {
        const surface = part(node);
        const name = surface.dataset.part ?? label(ids(node)[0]);
        const widget = node.closest<HTMLElement>('[data-scene]');
        const family = [node, ...regions.filter(item => item !== node && part(item) === surface)];
        const local = [...new Set(family.flatMap(allIds))];
        const other = node === localIndicator ? remoteIndicator : node === remoteIndicator ? localIndicator : undefined;
        const groups: [string, string[]][] = [[name, local]];
        if (other) {
            // Both states share the focus border. Only list it for the current indicator.
            const alternate = allIds(other).filter(key => !local.includes(key));
            groups.push([other.dataset.part!, alternate], ['Surrounding colors', ids(statusBorder)]);
            return { name, local, groups, choose(key: string) {
                if (alternate.includes(key)) choose(key, other);
                else choose(key, local.includes(key) ? node : statusBorder, true, node);
            } };
        }
        const around = widget ? regions.filter(item => widget.contains(item) && part(item) === widget) : [];
        const nearby = [...new Set([...(adjacent[name] ?? []), ...around.flatMap(allIds)])].filter(key => !local.includes(key));
        groups.push(['Surrounding colors', nearby]);
        return { name, local, groups, choose(key: string) {
            choose(key, findRegion(key, [...family, ...around]) ?? findRegion(key), true, node);
        } };
    }
    const label = (id: string) => {
        if (id === 'tab.border') return 'Tab separator';
        const words = id.replace(/\./g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
        const natural = words.replace(/^tab (active|inactive) /, '$1 tab ');
        return (natural[0].toUpperCase() + natural.slice(1)).replace(/\bansi\b/g, 'ANSI');
    };
    const value = (id: string): string => colors[id] ||
        (inherits[id] ? value(inherits[id]) : defaults[id]);

    const syntax = syntaxInspector(id => choose(id, undefined, false), edit);
    const catalog = colorSearch(label, choose, key => {
        frame.querySelector('.candidate')?.classList.remove('candidate');
        findRegion(key)?.classList.add('candidate');
    }, key => colors[key], value);

    const ruleSample = document.getElementById('ruleSample')!;
    const ratio = document.getElementById('ratio')!;
    const base = defaults['editor.background'];
    frame.style.setProperty('--base', base);
    const advice = document.getElementById('advice')!;
    const pair = document.getElementById('pair')!;

    function updateContrast() {
        const region = selected;
        let fg = region?.dataset.fg;
        let bg = region?.dataset.bg;
        if (region?.dataset.hoverBg === current || region?.dataset.hoverFg === current) {
            fg = region.dataset.hoverFg ?? fg;
            bg = region.dataset.hoverBg ?? bg;
        } else if (region?.dataset.border === current || region?.dataset.focus === current || region?.dataset.hoverBorder === current) {
            fg = undefined;
        }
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

    // Bind each state once. Live edits only update the shared color variables.
    const variable = (id: string) => '--sample-' + id.replace(/\./g, '-');
    const strips = new Set(['activityBar.background', 'sideBar.background', 'editorGroupHeader.tabsBackground',
        'breadcrumb.background', 'terminal.background', 'panel.background', 'notifications.background']);
    function bind(node: HTMLElement) {
        const { bg, fg, edge, border } = node.dataset;
        if (edge || fg) node.style.color = 'var(' + variable(edge || fg!) + ')';
        if (bg && !strips.has(bg) && node !== status && node !== localIndicator) node.style.backgroundColor = 'var(' + variable(bg) + ')';
        if (border) node.style.borderColor = 'var(' + variable(border) + ')';
        for (const key of stateKeys) {
            const id = node.dataset[key];
            if (id) node.style.setProperty('--' + key, 'var(' + variable(id) + ')');
        }
        node.title = ids(node).map(label).join(' / ');
    }
    for (const node of regions) bind(node);
    const mapped = [...Object.keys(defaults), ...Object.keys(inherits)];
    function paint() {
        if (!syntax.isRule(current)) updateContrast();
        for (const id of mapped) frame.style.setProperty(variable(id), value(id));
        frame.style.setProperty('--editor', value('editor.background'));
        frame.style.setProperty('--ink', value('editor.foreground'));
        frame.style.setProperty('--status', value(status.dataset.bg!));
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
        const prefix = scene.value === 'Debugging' ? 'debugging' : scene.value === 'Empty window' ? 'noFolder' : '';
        const statusKey = (role: string) => 'statusBar.' + (prefix ? prefix + role : role[0].toLowerCase() + role.slice(1));
        // VS Code only assigns the remote style when the indicator has a connection label.
        localIndicator.hidden = scene.value === 'Remote';
        remoteIndicator.hidden = !localIndicator.hidden;
        localIndicator.dataset.bg = status.dataset.bg = statusKey('Background');
        statusBorder.dataset.edge = statusKey('Border');
        for (const item of [localIndicator, ...statusItems]) item.dataset.fg = statusKey('Foreground');
        for (const item of [status, statusBorder, localIndicator, ...statusItems]) bind(item);
        for (const overlay of overlays) {
            overlay.hidden = overlay.dataset.scene !== scene.value && !(overlay.id === 'notice' && scene.value === 'Normal');
        }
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

    function stateShortcuts(node?: HTMLElement) {
        states.replaceChildren();
        states.hidden = true;
        if (!node) return;
        const { bg, fg, hoverBg, hoverFg, press, pressFg, focus, state } = node.dataset;
        const shortcuts = [
            ['Rest', bg ?? fg], ['Hover', hoverBg ?? hoverFg], ['Pressed', press ?? pressFg], ['Focus', focus]
        ];
        for (const [name, key] of shortcuts) {
            if (!key || !name) continue;
            const button = document.createElement('button');
            button.textContent = name;
            button.title = key;
            button.setAttribute('aria-pressed', String(name.toLowerCase() === (state === 'press' ? 'pressed' : state ?? 'rest')));
            button.onclick = () => choose(key, node);
            states.append(button);
        }
        states.hidden = states.childElementCount < 2;
    }

    function choose(id: string, origin?: HTMLElement, focus = true, anchor = origin) {
        if (!select(id)) return false;
        syntax.select(id);
        current = id;
        if (origin === remoteIndicator) scene.value = 'Remote';
        else if (origin === localIndicator && scene.value === 'Remote') scene.value = 'Normal';
        else if (!origin) {
            const overlay = findRegion(id)?.closest<HTMLElement>('[data-scene]');
            if (id.startsWith('statusBarItem.remote')) scene.value = 'Remote';
            else if (/^statusBar\.debugging/.test(id)) scene.value = 'Debugging';
            else if (/^statusBar\.noFolder/.test(id)) scene.value = 'Empty window';
            else if (/^statusBar\.(background|foreground|border)$/.test(id)) scene.value = 'Normal';
            else if (id === 'widget.shadow') scene.value = 'Notification';
            else if (overlay) scene.value = overlay.dataset.scene!;
        }
        state();
        frame.querySelector('.candidate')?.classList.remove('candidate');
        selected?.classList.remove('selected');
        selected?.removeAttribute('data-state');
        selected = origin ?? findRegion(id);
        if (selected) {
            selected.classList.add('selected');
            const { dataset } = selected;
            const stateKey = stateKeys.find(key => dataset[key] === id);
            if (stateKey) selected.dataset.state = stateKey === 'focus' ? 'focus' : stateKey.startsWith('press') ? 'press' : 'hover';
        }
        indicatorHint.hidden = selected !== localIndicator && selected !== remoteIndicator;
        indicatorHint.textContent = selected === remoteIndicator
            ? 'Connected windows only. Choose a Local indicator property to return to the local bar.'
            : 'This icon shares the local bar colors. Choose a Remote indicator property below to preview a connection.';
        stateShortcuts(selected);
        paint();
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
        const direct = selected ? ids(selected) : [];
        for (const key of direct.includes(id) ? direct : [id, ...direct]) {
            const button = document.createElement('button');
            button.textContent = key;
            button.setAttribute('aria-pressed', String(key === id));
            button.onclick = () => choose(key, selected, true, anchor);
            roles.append(button);
        }
        catalog.selected(id, focus, selected ? context(anchor ?? selected) : undefined);
        if (focus) roles.querySelector<HTMLButtonElement>('[aria-pressed=true]')!.focus();
        return true;
    }

    function hitsBorder(node: HTMLElement, event: MouseEvent) {
        if (!event.detail) return false;
        const rect = node.getBoundingClientRect();
        return Math.min(event.clientX - rect.left, rect.right - event.clientX,
            event.clientY - rect.top, rect.bottom - event.clientY) < 4;
    }

    for (const widget of overlays) {
        const { surface, outline } = widget.dataset;
        const children = regions.filter(item => widget.contains(item));
        widget.onclick = event => {
            const id = outline && hitsBorder(widget, event) ? outline : surface!;
            choose(id, findRegion(id, children) ?? findRegion(id));
        };
    }

    for (const node of regions) {
        if (node.dataset.cell) node.style.gridArea = node.dataset.cell;
        const describe = () => {
            const hover = node.dataset.hoverBg ?? node.dataset.hoverFg;
            const active = node.dataset.press ?? node.dataset.pressFg;
            const applied = node.matches(':active') && active || node.matches(':hover') && hover;
            caption.textContent = applied ? label(applied) : ids(node).map(label).join(' / ');
        };
        node.onfocus = node.onpointerdown = node.onpointerup = describe;
        node.onpointermove = event => {
            event.stopPropagation();
            describe();
        };
        node.onmouseleave = () => caption.textContent = label(current);
        node.onclick = event => {
            event.stopPropagation();
            const { primary, border } = node.dataset;
            choose(border && hitsBorder(node, event) ? border : primary ?? ids(node)[0], node);
        };
        if (!node.dataset.edge && node.tagName !== 'BUTTON') {
            if (node.tagName === 'SPAN') {
                node.tabIndex = -1;
                node.setAttribute('role', 'button');
            }
            node.onkeydown = event => {
                if (event.target === node && (event.key === 'Enter' || event.key === ' ')) {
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
        const foreground = current === selected?.dataset.fg;
        state();
        if (selected === localIndicator || selected === remoteIndicator) {
            const indicator = localIndicator.hidden ? remoteIndicator : localIndicator;
            choose(foreground ? indicator.dataset.fg! : indicator.dataset.bg!, indicator, false);
        } else if (selected && (selected === status || selected === statusBorder || statusItems.includes(selected) || !visible(selected))) {
            choose(status.dataset.bg!, status, false);
        } else paint();
    };
    toggle.onclick = () => collapse(!preview.hidden);
    const narrow = matchMedia('(max-width:880px)');
    function placeShortcuts() {
        if (narrow.matches) roles.before(states);
        else {
            scene.before(states);
            collapse(false);
        }
    }
    narrow.onchange = placeShortcuts;
    placeShortcuts();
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
        fallback(id: string) {
            if (syntax.isRule(id)) return value('editor.foreground');
            return inherits[id] ? value(inherits[id]) : defaults[id] || '#000000';
        },
        get(id: string) { return syntax.isRule(id) ? syntax.get(id) : colors[id]; }
    };
}
