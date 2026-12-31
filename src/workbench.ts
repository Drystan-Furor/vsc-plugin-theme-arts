// Sample defaults are approximations, scoped to the preview.
const palette: Record<string, [string, string]> = {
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
    'focusBorder': ['#007fd4', '#005fb8'],
    'commandCenter.background': ['#ffffff0d', '#00000008'],
    'commandCenter.border': ['#ffffff30', '#00000026'],
    'commandCenter.activeBorder': ['#ffffff55', '#00000044'],
    'commandCenter.activeBackground': ['#ffffff1a', '#00000012'],
    'toolbar.hoverBackground': ['#ffffff1a', '#00000012'],
    'toolbar.activeBackground': ['#ffffff2b', '#00000020'],
    'activityBar.activeBackground': ['#ffffff05', '#00000005'],
    'activityBarBadge.background': ['#1069ad', '#005fa8'],
    'activityBarBadge.foreground': ['#ffffff', '#ffffff'],
    'sideBarTitle.border': ['#ffffff00', '#00000000'],
    'sideBarSectionHeader.background': ['#ffffff08', '#00000006'],
    'sideBarSectionHeader.border': ['#ffffff19', '#00000019'],
    'list.hoverBackground': ['#ffffff0f', '#0000000d'],
    'list.focusOutline': ['#007fd4', '#005fb8'],
    'gitDecoration.modifiedResourceForeground': ['#e2c08d', '#805000'],
    'gitDecoration.untrackedResourceForeground': ['#83c994', '#176736'],
    'tab.hoverBackground': ['#303238', '#e3e5e8'],
    'tab.hoverBorder': ['#82868e', '#82868e'],
    'editorGroup.border': ['#47494f', '#cacdd2'],
    'editorGutter.modifiedBackground': ['#2590ce', '#2181bd'],
    'editorGutter.addedBackground': ['#54a85b', '#489451'],
    'editorCursor.foreground': ['#eeeef0', '#20242a'],
    'editorError.background': ['#ff000000', '#ff000000'],
    'editorError.border': ['#ff000000', '#ff000000'],
    'scrollbarSlider.hoverBackground': ['#85889290', '#73788288'],
    'scrollbarSlider.activeBackground': ['#90939eae', '#686d77aa'],
    'minimapSlider.background': ['#787d881f', '#88888822'],
    'minimapSlider.hoverBackground': ['#787d8855', '#88888855'],
    'minimapSlider.activeBackground': ['#787d8888', '#88888888'],
    'minimap.selectionHighlight': ['#3675b5', '#85b9e8'],
    'minimap.errorHighlight': ['#ff6767', '#ce2121'],
    'panelTitle.inactiveForeground': ['#b1b5bf', '#50535c'],
    'panelTitleBadge.background': ['#444950', '#d2d6dc'],
    'panelTitleBadge.foreground': ['#ffffff', '#20242a'],
    'terminal.ansiGreen': ['#78c583', '#21652e'],
    'statusBarItem.hoverBackground': ['#ffffff26', '#ffffff20'],
    'statusBarItem.activeBackground': ['#ffffff38', '#ffffff38'],
    'statusBarItem.remoteBackground': ['#16734e', '#16734e'],
    'statusBarItem.remoteForeground': ['#ffffff', '#ffffff'],
    'notificationsInfoIcon.foreground': ['#65b9ff', '#006bb6'],
    'notificationLink.foreground': ['#7bc6ff', '#005ba1'],
    'button.border': ['#00000000', '#00000000'],
    'button.hoverBackground': ['#287cc0', '#07538c'],
    'button.secondaryBackground': ['#454852', '#dce0e6'],
    'button.secondaryForeground': ['#ffffff', '#22252c'],
    'button.secondaryHoverBackground': ['#525762', '#c8cdd5'],
    'button.separator': ['#ffffff66', '#ffffff66'],
    'inputOption.activeBackground': ['#007fd455', '#005fb822'],
    'inputOption.activeBorder': ['#007fd4', '#005fb8'],
    'inputOption.hoverBackground': ['#ffffff19', '#00000014'],
    'editorWidget.background': ['#27292e', '#f3f4f6'],
    'editorWidget.border': ['#484b53', '#c8cbd0'],
    'checkbox.background': ['#3b3e45', '#ffffff'],
    'radio.activeBackground': ['#254263', '#cce4ff'],
    'radio.inactiveHoverBackground': ['#ffffff12', '#0000000d'],
    'debugIcon.stopForeground': ['#f68686', '#b91d2b'],
    'debugIcon.restartForeground': ['#89cf96', '#186025'],
    'debugIcon.continueForeground': ['#79bfff', '#0062ac'],
    'debugIcon.stepOverForeground': ['#79bfff', '#0062ac'],
    'menu.selectionBackground': ['#144f84', '#cce4ff'],
    'diffEditor.insertedTextBackground': ['#439a563d', '#3ca34440'],
    'diffEditor.removedTextBackground': ['#d04f613d', '#e5484840']
};

// Follow the enclosing surface until a theme overrides the more specific role.
const inherits: Record<string, string> = {
    'commandCenter.foreground': 'titleBar.activeForeground', 'commandCenter.activeForeground': 'titleBar.activeForeground',
    'activityBar.activeFocusBorder': 'focusBorder', 'sideBarTitle.background': 'sideBar.background',
    'sideBarTitle.foreground': 'sideBar.foreground', 'sideBarSectionHeader.foreground': 'sideBar.foreground',
    'list.hoverForeground': 'sideBar.foreground', 'tab.hoverForeground': 'tab.activeForeground',
    'breadcrumb.focusForeground': 'editor.foreground', 'breadcrumb.activeSelectionForeground': 'editor.foreground',
    'editor.selectionForeground': 'editor.foreground', 'editorLineNumber.activeForeground': 'editor.foreground',
    'editorGutter.background': 'editor.background', 'scrollbar.background': 'editor.background',
    'minimap.background': 'editor.background', 'terminalCursor.foreground': 'terminal.foreground',
    'statusBar.debuggingForeground': 'statusBar.foreground', 'statusBar.debuggingBorder': 'statusBar.border',
    'statusBar.noFolderForeground': 'statusBar.foreground', 'statusBar.noFolderBorder': 'statusBar.border',
    'statusBarItem.hoverForeground': 'statusBar.foreground', 'statusBarItem.focusBorder': 'focusBorder',
    'statusBarItem.remoteHoverBackground': 'statusBarItem.hoverBackground',
    'statusBarItem.remoteHoverForeground': 'statusBarItem.hoverForeground',
    'button.secondaryBorder': 'button.border', 'editorWidget.foreground': 'editor.foreground',
    'inputOption.activeForeground': 'input.foreground', 'debugToolBar.background': 'editorWidget.background',
    'debugToolBar.border': 'editorWidget.border', 'checkbox.foreground': 'input.foreground', 'checkbox.border': 'input.border',
    'dropdown.background': 'input.background', 'dropdown.foreground': 'input.foreground', 'dropdown.border': 'input.border',
    'radio.activeForeground': 'editor.foreground', 'radio.activeBorder': 'focusBorder',
    'radio.inactiveBackground': 'editorWidget.background', 'radio.inactiveForeground': 'editor.foreground',
    'radio.inactiveBorder': 'input.border', 'menu.background': 'editorWidget.background', 'menu.foreground': 'editor.foreground',
    'menu.border': 'editorWidget.border', 'menu.selectionForeground': 'editor.foreground',
    'menu.selectionBorder': 'focusBorder', 'menu.separatorBackground': 'editorWidget.border',
    'quickInput.background': 'editorWidget.background', 'quickInput.foreground': 'editor.foreground',
    'quickInputList.focusBackground': 'list.activeSelectionBackground', 'quickInputList.focusForeground': 'list.activeSelectionForeground',
    'pickerGroup.foreground': 'editor.foreground', 'pickerGroup.border': 'editorWidget.border'
};

export const targets = [...Object.keys(palette), ...Object.keys(inherits)];

export function workbench(dark: boolean) {
    const defaults = Object.fromEntries(Object.entries(palette).map(([id, pair]) => [id, pair[dark ? 0 : 1]]));
    const edge = (id: string, side: string, cell = '') =>
        `<span class="edge ${side}" data-edge="${id}" data-cell="${cell}" aria-hidden="true"></span>`;
    const icon = (path: string) => `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;
    const tool = (name: string, path: string, fg = 'titleBar.activeForeground') =>
        `<button class="tool" aria-label="${name}" data-fg="${fg}" data-hover-bg="toolbar.hoverBackground"
            data-press="toolbar.activeBackground">${icon(path)}</button>`;
    const rail = (name: string, path: string) =>
        `<button aria-label="${name}" data-fg="activityBar.inactiveForeground" data-hover-fg="activityBar.foreground">${icon(path)}</button>`;
    const row = (text: string, fg = 'sideBar.foreground') =>
        `<button data-fg="${fg}" data-hover-bg="list.hoverBackground" data-hover-fg="list.hoverForeground" data-focus="list.focusOutline">${text}</button>`;
    const heading = (text: string) =>
        `<button class="heading" data-part="Explorer section" data-bg="sideBarSectionHeader.background" data-fg="sideBarSectionHeader.foreground"
            data-border="sideBarSectionHeader.border">${text}</button>`;
    const tabHover = 'data-hover-bg="tab.hoverBackground" data-hover-fg="tab.hoverForeground" data-hover-border="tab.hoverBorder"';
    const crumb = (text: string) =>
        `<button data-fg="breadcrumb.foreground" data-hover-fg="breadcrumb.focusForeground" data-press-fg="breadcrumb.activeSelectionForeground">${text}</button>`;
    const lines = Array.from({ length: 9 }, (_, i) =>
        `<button data-fg="editorLineNumber.${i === 4 ? 'activeForeground' : 'foreground'}" aria-label="Line ${i + 1}">${i + 1}</button>`).join('');
    const action = (text: string, secondary = false) => secondary
        ? `<button class="action" data-part="Secondary button" data-bg="button.secondaryBackground" data-fg="button.secondaryForeground"
            data-border="button.secondaryBorder" data-hover-bg="button.secondaryHoverBackground" data-focus="focusBorder">${text}</button>`
        : `<button class="action" data-bg="button.background" data-fg="button.foreground" data-border="button.border"
            data-hover-bg="button.hoverBackground" data-focus="focusBorder">${text}</button>`;
    const field = (text: string) => `<button class="input" data-part="Input" data-bg="input.background" data-fg="input.foreground"
        data-border="input.border" data-focus="focusBorder">${text}</button>`;
    const statusItem = (text: string) => `<button data-fg="statusBar.foreground" data-hover-bg="statusBarItem.hoverBackground"
        data-hover-fg="statusBarItem.hoverForeground" data-press="statusBarItem.activeBackground" data-focus="statusBarItem.focusBorder">${text}</button>`;
    return `
<div id="preview">
    <div class="tools">
        <span id="candidate">Workbench preview</span>
        <div id="states" role="group" aria-label="Preview state" hidden></div>
        <select id="scene" aria-label="Sample state">
            <option>Normal</option><option>Editor</option><option>Remote</option><option>Debugging</option><option>Empty window</option>
            <option>Search</option><option>Diff</option><option>Notification</option>
            <option>Controls</option><option>Command Palette</option><option>Context Menu</option>
        </select>
    </div>
    <div id="frame" data-base="${dark ? 'dark' : 'light'}" data-defaults='${JSON.stringify(defaults)}' data-inherits='${JSON.stringify(inherits)}'>
        <div class="title" data-part="Title bar" data-bg="titleBar.activeBackground" data-fg="titleBar.activeForeground" tabindex="0" aria-label="Title bar" role="group">
            ${tool('Main menu', 'M3 5h18M3 12h18M3 19h18')}
            ${tool('Back', 'M20 12H4m7-7-7 7 7 7')}${tool('Forward', 'M4 12h16m-7-7 7 7-7 7')}
            <button class="command" data-part="Command Center" data-bg="commandCenter.background" data-fg="commandCenter.foreground"
                data-border="commandCenter.border" data-hover-bg="commandCenter.activeBackground" data-hover-fg="commandCenter.activeForeground"
                data-hover-border="commandCenter.activeBorder">${icon('M16 10a6 6 0 1 1-12 0 6 6 0 1 1 12 0 M15 15l5 5')} studio</button>
            ${tool('Layout', 'M3 4h18v16H3z M9 4v16 M9 14h12')}
        </div>
        <div class="rail" data-part="Activity bar">
            <button data-fg="activityBar.foreground" data-bg="activityBar.activeBackground" data-focus="activityBar.activeFocusBorder" aria-label="Files">${icon('M8 3h8l4 4v11H8z M15 3v5h5 M4 7v15h12')}</button>
            ${rail('Search icon', 'M18 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0 M16 16l6 6')}
            ${rail('Source control', 'M7 8v8m0-4c10 0 10-2 10-4 M9 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M19 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M9 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0')}
            <button class="badge" data-part="Activity badge" aria-label="2 changes" data-bg="activityBarBadge.background" data-fg="activityBarBadge.foreground">2</button>
            ${rail('Run and debug', 'M4 4v16l11-8z M16 14l5 5m0-5-5 5')}
            ${rail('Extensions', 'M3 4h7v7H3z M3 14h7v7H3z M13 14h7v7h-7z M17 2l5 5-5 5-5-5z')}
            <button class="space" data-bg="activityBar.background" aria-label="Activity bar"></button>
            ${rail('Accounts', 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M16 10a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M5 19q7-9 14 0')}
            ${rail('Manage', 'M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0 M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2')}
        </div>
        <div class="tree" data-part="Explorer">
            <div class="bar" data-part="Explorer title">
                <button data-fg="sideBarTitle.foreground" data-bg="sideBarTitle.background" data-border="sideBarTitle.border">EXPLORER</button>
                ${tool('More actions', 'M4 12h1m6 0h1m6 0h1', 'sideBarTitle.foreground')}
            </div>
            ${heading('⌄　STUDIO')}
            <div class="files" data-part="Explorer row">
                ${row('　⌄　src')}
                <button data-bg="list.activeSelectionBackground" data-fg="list.activeSelectionForeground" data-focus="list.focusOutline">　　 <b>TS</b> palette.ts</button>
                ${row('　　 <b>TS</b> index.ts　M', 'gitDecoration.modifiedResourceForeground')}
                ${row('　　 <b>TS</b> colors.ts　U', 'gitDecoration.untrackedResourceForeground')}
                ${row('　›　test')}${row('　◇　README.md')}
            </div>
            <button class="space" data-bg="sideBar.background" data-fg="sideBar.foreground" aria-label="Explorer background"></button>
            ${heading('›　OUTLINE')}${heading('›　TIMELINE')}
        </div>
        <div class="tabs" data-part="Editor tabs">
            <div class="activeTab">
                <button data-bg="tab.activeBackground" data-fg="tab.activeForeground" ${tabHover}><b>TS</b> palette.ts</button>
                ${tool('Close tab', 'M6 6l12 12M18 6 6 18', 'tab.activeForeground')}
                ${edge('tab.activeBorderTop', 'top')}${edge('tab.activeBorder', 'bottom')}${edge('tab.border', 'right')}
            </div>
            <button data-bg="tab.inactiveBackground" data-fg="tab.inactiveForeground" ${tabHover}><b>TS</b> index.ts</button>
            <button class="space" data-bg="editorGroupHeader.tabsBackground" aria-label="Tab strip"></button>
            ${tool('Split editor', 'M3 4h18v16H3z M12 4v16', 'tab.inactiveForeground')}
            ${tool('More editor actions', 'M4 12h1m6 0h1m6 0h1', 'tab.inactiveForeground')}
        </div>
        <div class="crumb" data-part="Breadcrumbs">
            ${crumb('src')}${crumb('›　<b>TS</b> palette.ts')}${crumb('›　◇ paint')}
            <button class="space" data-bg="breadcrumb.background" aria-label="Breadcrumb background"></button>
        </div>
        <div class="code">
            <div class="gutter" data-part="Gutter" data-bg="editorGutter.background" tabindex="0" role="group" aria-label="Editor gutter">
                ${lines}
                <button class="change modified" data-bg="editorGutter.modifiedBackground" aria-label="Modified lines"></button>
                <button class="change added" data-bg="editorGutter.addedBackground" aria-label="Added lines"></button>
            </div>
            <pre tabindex="0" role="group" aria-label="Code. Enter selects editor colors. Left and right arrows explore sample tokens." data-part="Editor" data-bg="editor.background" data-fg="editor.foreground"><i>// Map a sample to a color</i>
<em>type</em> <strong>Swatch</strong> = { hex: <strong>string</strong> }

<em>function</em> <u>paint</u>(tone: <strong>Swatch</strong>) {
  <em>return</em> <span data-part="Selection" data-bg="editor.selectionBackground" data-fg="editor.selectionForeground">tone.hex</span><span class="cursor" data-bg="editorCursor.foreground" aria-label="Editor cursor"></span>
}

<em>const</em> <var>blue</var> = <q>'#7289da'</q>
<u>paint</u>({ hex: <span class="diagnostic" data-part="Error" data-primary="editorError.foreground" data-fg="editorError.foreground" data-bg="editorError.background" data-border="editorError.border">42</span> })</pre>
            <div class="track" data-part="Scrollbar">
                <button class="scroll" data-bg="scrollbarSlider.background" data-hover-bg="scrollbarSlider.hoverBackground" data-press="scrollbarSlider.activeBackground" aria-label="Scrollbar"></button>
                <button class="space" data-bg="scrollbar.background" aria-label="Scrollbar track"></button>
            </div>
            <div class="minimap" data-part="Minimap">
                <button class="map" data-bg="minimap.background" aria-label="Minimap"></button>
                <button class="slider" data-bg="minimapSlider.background" data-hover-bg="minimapSlider.hoverBackground" data-press="minimapSlider.activeBackground" aria-label="Minimap slider"></button>
                <button class="mark selection" data-bg="minimap.selectionHighlight" aria-label="Minimap selection"></button>
                <button class="mark error" data-bg="minimap.errorHighlight" aria-label="Minimap error"></button>
            </div>
            <div class="overlay" id="searchBox" data-scene="Search" data-surface="editorWidget.background" data-outline="editorWidget.border" data-part="Find widget" hidden>
                <button data-bg="editorWidget.background" data-fg="editorWidget.foreground" data-border="editorWidget.border" aria-label="Find widget">⌄</button>
                ${field('tone')}
                <button data-part="Find option" data-bg="inputOption.activeBackground" data-fg="inputOption.activeForeground"
                    data-border="inputOption.activeBorder" data-hover-bg="inputOption.hoverBackground">Aa</button>
                <div class="bar" data-part="Primary button">${action('Find')}</div>
                ${edge('widget.shadow', 'bottom shadow')}
            </div>
            <div class="overlay" id="diff" data-scene="Diff" data-surface="editor.background" data-outline="diffEditor.border" data-part="Diff" hidden>
                <button data-bg="diffEditor.removedTextBackground">− hex: 'red'</button><button data-bg="diffEditor.insertedTextBackground">+ hex: 'blue'</button>
                ${edge('diffEditor.border', 'bottom')}
            </div>
            <div class="overlay" id="debug" data-scene="Debugging" data-surface="debugToolBar.background" data-outline="debugToolBar.border" data-part="Debug toolbar" hidden>
                <button data-bg="debugToolBar.background" data-border="debugToolBar.border" aria-label="Debug toolbar">⠿</button>
                ${tool('Continue', 'M6 4v16l12-8z', 'debugIcon.continueForeground')}
                ${tool('Step over', 'M3 13q9-16 18 0m-6 0h6V7M12 17v1', 'debugIcon.stepOverForeground')}
                ${tool('Restart', 'M5 9a8 8 0 1 1 0 7M5 3v6h6', 'debugIcon.restartForeground')}
                ${tool('Stop', 'M5 5h14v14H5z', 'debugIcon.stopForeground')}
                ${edge('widget.shadow', 'bottom shadow')}
            </div>
            <div class="overlay" id="controls" data-scene="Controls" data-surface="editorWidget.background" data-outline="editorWidget.border" data-part="Controls" hidden>
                <button data-bg="editorWidget.background" data-fg="editorWidget.foreground" data-border="editorWidget.border">Format document</button>
                ${field('Indentation')}
                <button data-part="Dropdown" data-bg="dropdown.background" data-fg="dropdown.foreground" data-border="dropdown.border" data-focus="focusBorder">Spaces　　 ⌄</button>
                <div class="bar" data-part="Radio buttons">
                    <button data-bg="radio.activeBackground" data-fg="radio.activeForeground" data-border="radio.activeBorder">2 spaces</button>
                    <button data-bg="radio.inactiveBackground" data-fg="radio.inactiveForeground" data-border="radio.inactiveBorder" data-hover-bg="radio.inactiveHoverBackground">4 spaces</button>
                </div>
                <div class="bar" data-part="Checkbox">
                    <button data-bg="checkbox.background" data-fg="checkbox.foreground" data-border="checkbox.border" data-focus="focusBorder">✓</button>
                    <button data-fg="editorWidget.foreground">Format on save</button>
                </div>
                <div class="bar">${action('Cancel', true)}<div class="bar" data-part="Primary button">${action('Apply')}</div></div>
                ${edge('widget.shadow', 'bottom shadow')}
            </div>
            <div class="overlay" data-scene="Command Palette" data-surface="quickInput.background" data-part="Command Palette" hidden>
                ${field('> theme')}
                <button data-bg="quickInput.background" data-fg="quickInput.foreground">Preferences: Color Theme</button>
                <button data-bg="quickInputList.focusBackground" data-fg="quickInputList.focusForeground">Theme Arts: Open Theme</button>
                <button data-fg="pickerGroup.foreground" data-border="pickerGroup.border">Other commands</button>
                ${edge('widget.shadow', 'bottom shadow')}
            </div>
            <div class="overlay" data-scene="Context Menu" data-surface="menu.background" data-outline="menu.border" data-part="Context menu" hidden>
                <button data-bg="menu.background" data-fg="menu.foreground" data-border="menu.border">Go to Definition</button>
                <button data-bg="menu.selectionBackground" data-fg="menu.selectionForeground" data-border="menu.selectionBorder">Find All References</button>
                ${edge('menu.separatorBackground', 'bottom')}${edge('widget.shadow', 'bottom shadow')}
            </div>
        </div>
        <div class="panel" data-part="Panel tabs">
            <button data-fg="panelTitle.activeForeground">TERMINAL</button>
            <button data-fg="panelTitle.inactiveForeground">OUTPUT</button>
            <button data-fg="panelTitle.inactiveForeground">PROBLEMS</button>
            <button class="badge" data-bg="panelTitleBadge.background" data-fg="panelTitleBadge.foreground" aria-label="1 problem">1</button>
            <button class="space" data-bg="panel.background" aria-label="Panel background"></button>
            ${tool('New terminal', 'M4 12h16M12 4v16', 'panelTitle.activeForeground')}
            ${tool('Close panel', 'M6 6l12 12M18 6 6 18', 'panelTitle.activeForeground')}
        </div>
        <div class="terminal" data-part="Terminal">
            <div class="bar"><button data-fg="terminal.ansiGreen">❯</button><button data-fg="terminal.foreground">npm run build</button></div>
            <div class="bar"><button data-fg="terminal.ansiCyan">studio</button><button data-fg="terminal.ansiBrightCyan">✓ Ready in 82 ms</button></div>
            <div class="bar"><button data-fg="terminal.ansiGreen">❯</button><button data-fg="terminalCursor.foreground" aria-label="Terminal cursor">▏</button></div>
            <button class="space" data-bg="terminal.background" aria-label="Terminal background"></button>
        </div>
        <div class="status" data-part="Status bar">
            <button id="localIndicator" data-part="Local indicator" data-bg="statusBar.background" data-fg="statusBar.foreground"
                data-hover-bg="statusBarItem.hoverBackground" data-hover-fg="statusBarItem.hoverForeground"
                data-press="statusBarItem.activeBackground" data-focus="statusBarItem.focusBorder" aria-label="Open a remote window">›‹</button>
            <button id="remoteIndicator" data-part="Remote indicator" data-bg="statusBarItem.remoteBackground" data-fg="statusBarItem.remoteForeground"
                data-hover-bg="statusBarItem.remoteHoverBackground" data-hover-fg="statusBarItem.remoteHoverForeground"
                data-focus="statusBarItem.focusBorder" hidden>›‹ SSH: studio</button>
            ${statusItem('⑂ main')}${statusItem('⊗ 1　△ 0')}
            <button class="space" data-bg="statusBar.background" aria-label="Status background"></button>
            ${statusItem('Ln 5, Col 9')}${statusItem('Spaces: 2')}${statusItem('UTF-8')}${statusItem('TypeScript')}
            ${tool('Notifications', 'M4 17h16l-2-4V9a6 6 0 0 0-12 0v4zM10 20h4', 'statusBar.foreground')}
        </div>
        ${edge('titleBar.border', 'bottom', 'title')}
        ${edge('activityBar.activeBorder', 'left', 'rail')}
        ${edge('activityBar.border', 'right', 'rail')}
        ${edge('sideBar.border', 'right', 'tree')}
        ${edge('editorGroupHeader.tabsBorder', 'top', 'crumb')}
        ${edge('scrollbar.shadow', 'top shadow', 'code')}
        ${edge('editorGroup.border', 'right', 'code')}
        ${edge('panel.border', 'top', 'panel')}
        ${edge('panelTitle.activeBorder', 'bottom', 'panel')}
        ${edge('statusBar.border', 'top', 'status')}
        <div class="overlay" id="notice" data-scene="Notification" data-surface="notifications.background" data-outline="notificationToast.border" data-part="Notification">
            <div class="bar">
                <button data-fg="notificationsInfoIcon.foreground" aria-label="Information">${icon('M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 11v6 M12 7v1')}</button>
                <button data-bg="notifications.background" data-fg="notifications.foreground">Build complete</button>
                ${tool('Dismiss notification', 'M6 6l12 12M18 6 6 18', 'notifications.foreground')}
            </div>
            <div class="bar">
                <button data-fg="notificationLink.foreground">Details</button>
                ${action('Dismiss', true)}
                <div class="bar splitButton" data-part="Primary button">
                    ${action('Open')}
                    ${edge('button.separator', 'left')}
                    <button class="action arrow" data-focus="focusBorder" data-border="button.border" data-bg="button.background" data-fg="button.foreground" data-hover-bg="button.hoverBackground" aria-label="More button actions">⌄</button>
                </div>
            </div>
            ${edge('notificationToast.border', 'top')}${edge('widget.shadow', 'bottom shadow')}
        </div>
    </div>
</div>`;
}
