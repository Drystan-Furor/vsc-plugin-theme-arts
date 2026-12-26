// Sample defaults are approximations, scoped to the preview.
const palette = {
    'tab.border': ['#454545', '#d4d4d4'],
    'tab.activeBorderTop': ['#67baff', '#1265a1'],
    'tab.activeBorder': ['#00000000', '#00000000'],
    'editorGroupHeader.tabsBorder': ['#454545', '#d4d4d4'],
    'activityBar.border': ['#373737', '#dddddd'],
    'activityBar.activeBorder': ['#ffffff', '#20242a'],
    'sideBar.border': ['#373737', '#dddddd'],
    'titleBar.border': ['#454545', '#d4d4d4'],
    'panel.border': ['#454545', '#d4d4d4'],
    'panelTitle.activeBorder': ['#d8dce2', '#333333'],
    'statusBar.border': ['#00000000', '#00000000'],
    'scrollbar.shadow': ['#00000077', '#00000022'],
    'widget.shadow': ['#00000055', '#00000033'],
    'notificationToast.border': ['#505050', '#bbbbbb'],
    'input.border': ['#555555', '#cccccc'],
    'button.border': ['#00000000', '#00000000'],
    'diffEditor.border': ['#555555', '#cccccc'],
    'titleBar.activeBackground': ['#323439', '#e7e9ed'],
    'titleBar.activeForeground': ['#d8dce2', '#31333a'],
    'activityBar.background': ['#27292e', '#e6e8ed'],
    'activityBar.foreground': ['#ffffff', '#20242a'],
    'activityBar.inactiveForeground': ['#a1a5ae', '#626871'],
    'sideBar.background': ['#202227', '#f4f5f8'],
    'sideBar.foreground': ['#c7cbd4', '#414653'],
    'list.activeSelectionBackground': ['#254263', '#cce4ff'],
    'list.activeSelectionForeground': ['#ffffff', '#192a3f'],
    'editorGroupHeader.tabsBackground': ['#181a1e', '#eceef2'],
    'tab.activeBackground': ['#191b20', '#ffffff'],
    'tab.activeForeground': ['#ffffff', '#151821'],
    'tab.inactiveBackground': ['#25272d', '#edeff2'],
    'tab.inactiveForeground': ['#afb5c1', '#595e68'],
    'breadcrumb.background': ['#191b20', '#ffffff'],
    'breadcrumb.foreground': ['#b2b9c5', '#555a64'],
    'editor.background': ['#191b20', '#ffffff'],
    'editor.foreground': ['#dce1ea', '#282c34'],
    'editorLineNumber.foreground': ['#8691a3', '#616875'],
    'editor.selectionBackground': ['#294e74', '#c5ddff'],
    'editorError.foreground': ['#ff7979', '#c02030'],
    'scrollbarSlider.background': ['#787d8855', '#88888855'],
    'panel.background': ['#1c1e23', '#fafafa'],
    'panelTitle.activeForeground': ['#e7eaf0', '#242734'],
    'terminal.background': ['#1c1e23', '#fafafa'],
    'terminal.foreground': ['#d5d9e2', '#343641'],
    'terminal.ansiCyan': ['#54b8bf', '#006970'],
    'terminal.ansiBrightCyan': ['#7fe4e7', '#007984'],
    'statusBar.background': ['#1265a1', '#116eac'],
    'statusBar.foreground': ['#ffffff', '#ffffff'],
    'statusBar.debuggingBackground': ['#ad461c', '#ad461c'],
    'statusBar.noFolderBackground': ['#674196', '#674196'],
    'input.background': ['#363941', '#ffffff'],
    'input.foreground': ['#e3e5ea', '#242634'],
    'button.background': ['#176eb2', '#1165a2'],
    'button.foreground': ['#ffffff', '#ffffff'],
    'notifications.background': ['#30333b', '#f2f3f5'],
    'notifications.foreground': ['#e4e6eb', '#383a40'],
    'diffEditor.insertedTextBackground': ['#439a563d', '#3ca34440'],
    'diffEditor.removedTextBackground': ['#d04f613d', '#e5484840']
};

export const targets = [...Object.keys(palette), 'editor.selectionForeground'];

export function workbench(dark: boolean) {
    const defaults = Object.fromEntries(Object.entries(palette).map(([id, pair]) => [id, pair[dark ? 0 : 1]]));
    const edge = (id: string, side: string, cell = '') =>
        `<span class="edge ${side}" data-edge="${id}" data-cell="${cell}" aria-hidden="true"></span>`;
    const icon = (path: string) => `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;
    return `
<div id="preview">
    <div class="tools">
        <span id="candidate">Workbench preview</span>
        <select id="scene" aria-label="Sample state">
            <option>Normal</option><option>Debugging</option><option>Empty window</option>
            <option>Search</option><option>Diff</option><option>Notification</option>
        </select>
    </div>
    <div id="frame" data-base="${dark ? 'dark' : 'light'}" data-defaults='${JSON.stringify(defaults)}'>
        <button class="title" data-bg="titleBar.activeBackground" data-fg="titleBar.activeForeground">←　→　　 palette.ts — studio</button>
        <div class="rail">
            <button data-fg="activityBar.foreground" aria-label="Files">${icon('M8 3h8l4 4v11H8z M15 3v5h5 M4 7v15h12')}</button>
            <button data-fg="activityBar.inactiveForeground" aria-label="Search icon">${icon('M18 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0 M16 16l6 6')}</button>
            <button data-bg="activityBar.background" aria-label="Activity bar"></button>
        </div>
        <div class="tree">
            <button data-bg="sideBar.background" data-fg="sideBar.foreground">EXPLORER<br><br>⌄　STUDIO<br>　⌄　src</button>
            <button data-bg="list.activeSelectionBackground" data-fg="list.activeSelectionForeground">　　 <b>TS</b> palette.ts</button>
            <button data-bg="sideBar.background" data-fg="sideBar.foreground">　　 <b>TS</b> index.ts<br>▸ test<br>◇ README.md</button>
        </div>
        <div class="tabs">
            <div class="activeTab">
                <button data-bg="tab.activeBackground" data-fg="tab.activeForeground"><b>TS</b> palette.ts　×</button>
                ${edge('tab.activeBorderTop', 'top')}${edge('tab.activeBorder', 'bottom')}${edge('tab.border', 'right')}
            </div>
            <button data-bg="tab.inactiveBackground" data-fg="tab.inactiveForeground"><b>TS</b> index.ts</button>
            <button data-bg="editorGroupHeader.tabsBackground" aria-label="Tab strip"></button>
        </div>
        <button class="crumb" data-bg="breadcrumb.background" data-fg="breadcrumb.foreground">src　›　<b>TS</b> palette.ts　›　◇ paint</button>
        <div class="code">
            <button class="gutter" data-fg="editorLineNumber.foreground">1<br>2<br>3<br>4<br>5<br>6<br>7<br>8<br>9</button>
            <pre tabindex="0" role="group" aria-label="Code. Enter selects editor colors. Left and right arrows explore sample tokens." data-bg="editor.background" data-fg="editor.foreground"><i>// Map a sample to a color</i>
<em>type</em> <strong>Swatch</strong> = { hex: <strong>string</strong> }

<em>function</em> <u>paint</u>(tone: <strong>Swatch</strong>) {
  <em>return</em> <span data-bg="editor.selectionBackground" data-fg="editor.selectionForeground">tone.hex</span>
}

<em>const</em> <var>blue</var> = <q>'#7289da'</q>
<u>paint</u>({ hex: <span class="diagnostic" data-fg="editorError.foreground">42</span> })</pre>
            <button class="scroll" data-bg="scrollbarSlider.background" aria-label="Scrollbar"></button>
            <div class="overlay" id="searchBox" hidden>
                <div class="fieldSample"><button data-bg="input.background" data-fg="input.foreground">tone　　 1 of 2</button>${edge('input.border', 'bottom')}</div>
                <div class="fieldSample"><button data-bg="button.background" data-fg="button.foreground">Find</button>${edge('button.border', 'bottom')}</div>
            </div>
            <div class="overlay" id="diff" hidden><button data-bg="diffEditor.removedTextBackground">− hex: 'red'</button><button data-bg="diffEditor.insertedTextBackground">+ hex: 'blue'</button>${edge('diffEditor.border', 'bottom')}</div>
            <div class="overlay" id="notice" hidden>
                <button data-bg="notifications.background" data-fg="notifications.foreground">✓　Build complete</button>
                ${edge('notificationToast.border', 'top')}${edge('widget.shadow', 'bottom shadow')}
            </div>
        </div>
        <button class="panel" data-bg="panel.background" data-fg="panelTitle.activeForeground">TERMINAL　　　OUTPUT　　　PROBLEMS</button>
        <div class="terminal">
            <button data-bg="terminal.background" data-fg="terminal.foreground">❯　npm run build</button>
            <button data-fg="terminal.ansiCyan">studio</button>
            <button data-fg="terminal.ansiBrightCyan">✓ Ready in 82 ms</button>
        </div>
        <button class="status" data-bg="statusBar.background" data-fg="statusBar.foreground">⑂ main　 ⊗ 1　<span>Ln 5, Col 9　 UTF-8　 TypeScript</span></button>
        ${edge('titleBar.border', 'bottom', 'title')}
        ${edge('activityBar.activeBorder', 'left', 'rail')}
        ${edge('activityBar.border', 'right', 'rail')}
        ${edge('sideBar.border', 'right', 'tree')}
        ${edge('editorGroupHeader.tabsBorder', 'top', 'crumb')}
        ${edge('scrollbar.shadow', 'top shadow', 'code')}
        ${edge('panel.border', 'top', 'panel')}
        ${edge('panelTitle.activeBorder', 'bottom', 'panel')}
        ${edge('statusBar.border', 'top', 'status')}
    </div>
</div>`;
}
