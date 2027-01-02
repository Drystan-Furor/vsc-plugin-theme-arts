export const styles = `
* { box-sizing:border-box }
[hidden] { display:none !important }
body { margin:0; padding:0 clamp(10px,2vw,32px) 76px; color:var(--vscode-foreground,#ced3dc);
    background:var(--vscode-editor-background,#181a1f); font:13px/1.5 var(--vscode-font-family,system-ui);
    --accent:var(--vscode-focusBorder,#62a8ed); --line:var(--vscode-contrastBorder,var(--vscode-panel-border,#85858555));
    --mono:var(--vscode-editor-font-family,monospace) }
header,.tools,.field { display:flex; align-items:center; gap:12px }
main * { scroll-margin-top:70px; scroll-margin-bottom:70px }
footer { position:fixed; bottom:0; right:0; left:0; z-index:6; display:flex; align-items:center;
    justify-content:flex-end; gap:12px; padding:10px 14px; background:inherit; border-top:1px solid var(--line) }
#publish { margin-right:auto }
#applyStatus { overflow-wrap:anywhere; max-height:4.5em; overflow:auto }
#apply { flex:none; background:var(--vscode-button-background,#005a9e); color:var(--vscode-button-foreground,white) }
#apply:hover { background:var(--vscode-button-hoverBackground,#004578) }
#restore,#applySession { flex:none }
@media (max-width:820px) {
    footer { flex-wrap:wrap; gap:4px 8px }
    #publish { width:100% }
    #applyStatus:not(:empty) { width:100%; max-height:3em; text-align:right }
    body { padding-bottom:168px }
    main * { scroll-margin-bottom:168px }
}
@media (max-width:480px) {
    #publish { width:auto }
    #applyStatus:not(:empty) { order:-1 }
    #applySession,#apply { width:calc(50% - 4px); padding-inline:2px }
}
footer button:disabled { opacity:.6; cursor:default }
header { position:sticky; top:0; background:inherit; z-index:5; border-bottom:1px solid var(--line); padding:14px 0; flex-wrap:wrap }
h1,h2 { margin:0; font-size:18px; font-weight:550; overflow-wrap:anywhere }
h1 { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; max-width:55% }
h2 { font-size:16px; margin:12px 0 8px }
.history { display:flex; gap:4px; margin-left:auto }
.history button { padding:4px 9px }
.history button:disabled { opacity:.55; cursor:default }
output { min-width:6em; text-align:right; font-weight:600 }
@media (max-width:480px) {
    .history { order:1; width:100%; margin:0 }
    output { margin-left:auto }
    main * { scroll-margin-top:100px }
}
main { display:grid; grid-template-columns:var(--width,300px) 22px minmax(0,1fr); margin:20px auto; max-width:1600px }
aside, article { min-width:0 }
aside { padding-right:12px; overflow-wrap:anywhere }
article { padding-left:12px }
#split { cursor:col-resize; touch-action:none; background:linear-gradient(var(--line),var(--line)) center / 1px 100% no-repeat }
#split:hover { background-size:3px 100% }
button,input,select { color:inherit; font:inherit; border:1px solid var(--line); padding:6px 9px; border-radius:3px;
    background:var(--vscode-input-background,#30343b); max-width:100% }
button { cursor:pointer }
button:hover,.tools select:hover { border-color:var(--accent) }
:focus-visible,#roles button:focus { outline:2px solid var(--accent); outline-offset:2px }
label { display:block; font-weight:550; margin-bottom:6px }
input { width:100%; min-width:0; color:var(--vscode-input-foreground,inherit) }
.filters { display:flex; gap:9px; align-items:center; margin:9px 0; flex-wrap:wrap }
.filters label { display:flex; align-items:center; font-size:12px; margin:0; gap:5px; font-weight:400 }
#rules,#selectors { width:100% }
#semantic label { display:flex; align-items:center; justify-content:space-between; gap:4px; flex-wrap:wrap }
#newSelector,#semanticFlags,#fallbackRule { margin:8px 0 }
#fallbackRule { display:block; text-align:left; overflow-wrap:anywhere }
#semanticMatch { font:12px/1.5 var(--mono) }
pre var { font-style:normal }
#semanticActions,
#ruleActions { padding:0; border:0; min-width:0; margin:10px 0 }
#scopeLabel,#styleLabel { font:12px/1.5 var(--mono); margin-top:5px }
#ruleSample { color:var(--ink); padding:8px; font:14px var(--mono); margin-top:4px }
#changed,#font input { margin:0; width:auto; accent-color:var(--accent) }
#area { min-width:90px; flex:1; font-size:12px; padding:5px }
#area option { color:var(--vscode-dropdown-foreground,inherit); background:var(--vscode-dropdown-background,#30343b) }
#origin,#noSample { font-size:12px; margin:4px 0 8px; color:var(--vscode-descriptionForeground,inherit) }
#noSample { margin-top:-12px }
#sections { border-block:1px solid var(--line) }
#sections summary { cursor:pointer; padding:8px 6px; font-weight:550; overflow-wrap:anywhere }
#sections summary::marker { color:var(--accent) }
#groups { max-height:clamp(170px,30vh,330px); overflow:auto; scrollbar-width:thin; overscroll-behavior:contain }
#groups summary { border-top:1px solid var(--line); font-weight:400 }
#groups summary span { float:right; font:11px/1.6 var(--mono); color:var(--vscode-descriptionForeground,inherit) }
#groups details[open] summary { position:sticky; top:0; background:var(--vscode-editor-background,#181a1f); z-index:1 }
#sections summary:is(:hover,:focus-visible) { background:var(--vscode-list-hoverBackground,#85858522); outline-offset:-2px }
#componentFilter { font-size:12px; color:var(--vscode-textLink-foreground,inherit); background:none; border:none;
    padding:3px 0; margin-bottom:5px; text-decoration:underline; text-underline-offset:3px }
#related { width:100%; margin:0 0 8px; font-size:12px }
#matches { max-height:230px; overflow:auto; scrollbar-width:thin; overscroll-behavior:contain }
#matches h3 { font-size:12px; margin:8px 0 4px; font-weight:600 }
#catalog button[data-id] { display:grid; width:100%; text-align:left; overflow-wrap:anywhere;
    grid-template-columns:24px minmax(0,1fr) auto; gap:2px 6px; font:inherit;
    border-radius:0; background:transparent; border-width:0 0 1px; align-items:baseline; padding:7px 4px }
#catalog button[data-id]:is(:hover,:focus-visible) { background:var(--vscode-list-hoverBackground,#85858522); outline-offset:-2px }
#catalog .swatch { grid-row:1 / 3; align-self:center; width:22px; height:22px; border-radius:4px;
    border:1px solid var(--line); background:linear-gradient(var(--color,transparent),var(--color,transparent)),repeating-conic-gradient(#888 0 25%,#eee 0 50%) 0 0/8px 8px }
#catalog button small { grid-column:2 / -1; font:11px/1.5 var(--mono); color:var(--vscode-descriptionForeground,inherit) }
#catalog button span:nth-child(3) { font-size:11px; color:var(--vscode-descriptionForeground,inherit) }
#matches button,#roles button { display:block; width:100%; text-align:left; font:12px/1.6 var(--mono); overflow-wrap:anywhere }
#roles { margin:0 0 6px }
#contrast { height:9.5em; overflow:auto; scrollbar-width:thin; margin:0 0 14px; padding:9px 10px; font-size:12px; border:1px solid var(--line); border-radius:4px }
#ratio { font-size:13px; font-variant-numeric:tabular-nums }
#pair { color:var(--vscode-descriptionForeground,inherit); margin-top:4px; overflow-wrap:anywhere }
#pair:empty { display:none }
#roles button { margin-bottom:5px; user-select:text }
#roles [aria-pressed=true] { border-left:3px solid var(--accent); background:var(--vscode-list-activeSelectionBackground,#214974);
    color:var(--vscode-list-activeSelectionForeground,#fff) }
#chip { display:block; height:100% }
.checker { background:repeating-conic-gradient(#888 0 25%,#eee 0 50%) 0 0/10px 10px;
    width:32px; height:32px; padding:0; flex:none; border:1px solid var(--line); border-radius:4px; overflow:hidden }
#reset { flex:none; white-space:nowrap }
#hex { flex:1 }
#announcement { position:absolute; width:1px; height:1px; clip-path:inset(50%); overflow:hidden }
#reset:disabled { opacity:.55; cursor:default }
#summary { font:13px var(--mono); flex:1; min-width:0 }
#recent { margin:12px 0; font-size:12px }
#swatches { display:flex; flex-wrap:wrap; gap:7px; margin-top:5px }
#swatches button { border-radius:50%; width:26px; height:26px }
#swatches button::after { content:""; display:block; height:100%; background:var(--swatch) }
.field { gap:7px }

#hex { font:14px/1.5 var(--mono) }
.modes { display:flex; gap:3px; margin-bottom:8px }
.modes button { flex:1; font-weight:550; padding:4px }
.modes [aria-pressed=true] { border-color:var(--accent); color:var(--vscode-list-activeSelectionForeground,#fff);
    background:var(--vscode-list-activeSelectionBackground,#214974) }
#mix { border:0; margin:0; padding:0; min-width:0 }
.channel { display:grid; grid-template-columns:86px minmax(36px,1fr) 56px; gap:7px; align-items:center; margin:5px 0 }
.channel label { font-size:12px; margin:0 }
.channel input { margin:0; padding:3px; font-size:12px }
.channel [type=range] { padding:0; accent-color:var(--accent); cursor:pointer; touch-action:none }
#opacityRange,#hueRange { appearance:none; border-radius:12px; height:15px; border:1px solid var(--line) }
#opacityRange { background:linear-gradient(to right,transparent,var(--solid)),repeating-conic-gradient(#888 0 25%,#eee 0 50%) 0 0/10px 10px }
#hueRange { background:linear-gradient(to right,red,yellow,lime,cyan,blue,magenta,red) }
#opacityRange::-webkit-slider-thumb,#hueRange::-webkit-slider-thumb { appearance:none; width:15px; height:15px;
    background:transparent; border-radius:50%; border:2px solid white; box-shadow:0 0 0 1px #222 }
.picker { width:min(190px,100%); aspect-ratio:1; position:relative; margin:14px auto }
#wheel,#pad { position:absolute; cursor:crosshair; touch-action:none; user-select:none }
#wheel { inset:0; border-radius:50%; background:conic-gradient(red,yellow,lime,cyan,blue,magenta,red) }
#wheel::before { content:""; position:absolute; inset:10%; background:var(--vscode-editor-background,#181a1f); border-radius:50% }
#pad { inset:23%; background:linear-gradient(transparent,black),linear-gradient(to right,white,var(--tone)) }
#wheel::after,#pad::after { content:""; position:absolute; width:12px; height:12px; border-radius:50%;
    border:2px solid white; box-shadow:0 0 0 1px #222; pointer-events:none }
#wheel::after { left:50%; top:5%; transform-origin:50% calc(50% + 45cqw); transform:translate(-50%,-50%) rotate(var(--angle)) }
#wheel { container-type:inline-size }
#pad::after { left:var(--x); top:var(--y); transform:translate(-50%,-50%) }
@media (min-width:881px) { article { position:sticky; top:70px; align-self:start } }
@media (forced-colors:active) {
    .picker,.checker { forced-color-adjust:none }
    #hueRange,#opacityRange { appearance:auto; background:Canvas }
    #swatches button:focus-visible { outline:2px solid Highlight }
}

#hint,#error,#comparison { margin:8px 0; font-size:12px }
#error { color:var(--vscode-errorForeground,#ff9999) }
#locate,section button { margin-top:12px }
#toggle { display:none }
.tools { justify-content:space-between; margin-bottom:12px; flex-wrap:wrap }
#states { display:flex; gap:3px }
#colorEditor #states { margin-bottom:8px }
#states button { padding:4px 8px; font-size:12px }
#states [aria-pressed=true] { border-color:var(--accent); background:var(--vscode-list-activeSelectionBackground,#214974);
    color:var(--vscode-list-activeSelectionForeground,#fff) }
#candidate { flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap }
#frame { position:relative; container-type:inline-size; display:grid; grid-template-columns:46px clamp(148px,20%,240px) minmax(0,1fr);
    grid-template-rows:36px 36px 28px minmax(238px,1fr) 36px 108px 25px;
    height:clamp(530px,calc(100vh - 180px),850px); border:1px solid var(--line); border-radius:7px; overflow:hidden;
    grid-template-areas:'title title title' 'rail tree tabs' 'rail tree crumb' 'rail tree code' 'rail tree panel' 'rail tree terminal' 'status status status';
    font-size:12px; background:linear-gradient(var(--editor),var(--editor)),var(--base); color:var(--ink) }
#frame button { display:block; border:0; border-radius:0; color:inherit; background:none; padding:0 10px;
    overflow:hidden; text-align:left; white-space:nowrap; text-overflow:ellipsis }
#frame [data-bg],#frame [data-fg],#frame [role=button] { cursor:pointer }
#frame [data-border] { border:1px solid }
#frame .selected { box-shadow:inset 0 0 0 1px var(--accent) }
#frame [data-border].selected { box-shadow:none; outline:1px dashed var(--accent); outline-offset:1px }
#frame .candidate,#frame :is([data-bg],[data-fg],[role=button]):hover:not(:has(:hover:is(button,[role=button]))),#frame :focus-visible {
    outline:1px dashed var(--accent); outline-offset:-2px }
#frame [data-hover-bg]:is(:hover,[data-state=hover]) { background-color:var(--hoverBg) !important }
#frame [data-hover-fg]:is(:hover,[data-state=hover]) { color:var(--hoverFg) !important }
#frame [data-hover-border]:is(:hover,[data-state=hover]) { border-color:var(--hoverBorder) !important }
#frame [data-press]:is(:active,[data-state=press]) { background-color:var(--press) !important }
#frame [data-press-fg]:is(:active,[data-state=press]) { color:var(--pressFg) !important }
#frame [data-focus]:is(:focus-visible,[data-state=focus]) { outline:2px solid var(--focus); outline-offset:-2px }
#frame button:active { transform:translateY(1px) }
#frame b { font-size:10px; color:var(--ts) }
#frame .space { flex:1; min-width:18px; min-height:16px; padding:0 }
#frame .bar,.title,.activeTab,.panel,.tabs,.crumb,.status { display:flex; align-items:stretch }
#frame .tool { display:grid; place-items:center; padding:0; min-width:26px }
#frame .tool svg,.command svg { width:16px; height:16px }
#frame .title { grid-area:title; justify-content:center; gap:3px; align-items:center; padding:0 10px }
.title .tool:first-child { margin-right:auto }
.title .tool { height:24px }
.title .tool:last-child { margin-left:auto }
#frame .command { width:42%; height:24px; text-align:center; border-radius:6px; margin-inline:5px }
.command svg { vertical-align:middle; margin-right:4px }
.rail { grid-area:rail; position:relative; display:flex; flex-direction:column; background:var(--sample-activityBar-background) }
#frame .rail button:not(.badge,.space) { display:grid; place-items:center; height:46px; padding:0; flex:none }
#frame .badge { padding:0; width:24px; height:24px; border:3px solid transparent; background-clip:padding-box; border-radius:50%; text-align:center; font-size:11px; flex:none; align-self:center }
.rail .badge { position:absolute; top:116px; right:3px; z-index:1 }
.tree { grid-area:tree; display:flex; flex-direction:column; background:var(--sample-sideBar-background); overflow:auto }
#frame .tree button:not(.space) { height:24px; padding:0 6px; flex:none }
#frame .tree .bar button { height:36px; font-size:11px }
.tree .bar button:first-child { flex:1 }
#frame .tree .bar { background:var(--sample-sideBarTitle-background) }
#frame .tree .heading { font-size:11px; font-weight:600; border-width:1px 0 0 }
.files button { width:100% }
.tabs { grid-area:tabs; overflow:auto; background:var(--sample-editorGroupHeader-tabsBackground) }
.tabs button,.panel button,.status button,.crumb button { flex-shrink:0 }
.activeTab { position:relative; flex:none; background:transparent }
#frame .activeTab button:first-child { padding-right:38px }
#frame .activeTab .tool { position:absolute; right:9px; top:6px; height:24px }
#frame .tabs [data-hover-border] { border-bottom:1px solid transparent }
#frame .edge { padding:0; position:absolute; z-index:2; overflow:visible; cursor:pointer }
#frame .edge[data-cell]:not([data-cell=""]) { position:relative }
#frame .edge:is(.top,.bottom) { height:6px; justify-self:stretch; left:0; right:0 }
#frame .edge:is(.left,.right) { width:9px; align-self:stretch; top:0; bottom:0 }
#frame .edge.top { align-self:start; top:0 }
#frame .edge.bottom { align-self:end; bottom:0 }
#frame .edge.right { justify-self:end; right:0 }
#frame .edge.left { justify-self:start; left:0 }
#frame .edge::before { content:''; position:absolute; background:currentColor; pointer-events:none }
.edge.top::before,.edge.bottom::before { left:0; right:0; height:1px }
.edge.left::before,.edge.right::before { top:0; bottom:0; width:1px }
.edge.top::before { top:0 }
.edge.bottom::before { bottom:0 }
.edge.left::before { left:0 }
.edge.right::before { right:0 }
#frame .edge.shadow::before { background:none }
#frame .edge[data-edge="scrollbar.shadow"]::before { height:8px; background:linear-gradient(currentColor,transparent) }
#frame .edge[data-edge="widget.shadow"] { bottom:-8px }
#frame .edge[data-edge="activityBar.activeBorder"] { height:46px; align-self:start }
#frame .edge[data-edge="panelTitle.activeBorder"] { width:66px; margin-left:9px }
#frame .edge[data-edge="editorGroupHeader.tabsBorder"] { height:5px }
#frame .edge[data-edge="statusBar.border"] { transform:translateY(-5px) }
#frame .edge[data-edge="statusBar.border"]::before { top:5px }

#frame .edge:is(:hover,:focus-visible,.selected,.candidate) { box-shadow:none; outline:1px dashed var(--accent); outline-offset:-1px }
#frame .edge.selected { outline-style:solid; outline-offset:0 }
#detailSample { padding:14px 18px; margin-bottom:12px; border-radius:4px; font-size:12px }
#detailSample span { display:block; padding:6px; background:var(--surface); text-align:center }
#detailSample[data-kind=border] span { border:2px solid var(--detail) }
#detailSample[data-kind=separator] span { border-bottom:3px solid var(--detail) }
#detailSample[data-kind=shadow] span { box-shadow:0 3px 10px 3px var(--detail) }
.crumb { grid-area:crumb; background:var(--sample-breadcrumb-background); overflow:auto }
#frame .crumb button { padding:0 6px }
.code { grid-area:code; display:flex; position:relative; background:var(--base); overflow:hidden; --row:24px }
pre,#frame .gutter,.terminal { font:13px/var(--row,24px) var(--mono) }
pre { margin:0; padding:9px; flex:1; overflow:auto; tab-size:2 }
#frame .gutter { position:relative; padding-top:9px; width:50px; flex:none }
#frame .gutter button { width:100%; text-align:right; padding-right:8px; height:var(--row) }
#frame .gutter .change { position:absolute; left:0; width:24px; padding:0; background-clip:content-box; border-right:21px solid transparent }
.gutter .modified { top:calc(9px + var(--row)*3) }
.gutter .added { top:calc(9px + var(--row)*7) }
#frame .track { order:1; flex:0 0 24px; display:flex; flex-direction:column; background:var(--sample-scrollbar-background); margin-right:3px }
#frame .track button { padding:0; min-width:0; width:100% }
#frame .scroll { height:45% }
.minimap { position:relative; flex:0 0 68px }
#frame .minimap button { position:absolute; inset:0; width:100%; padding:0 }
#frame .map::before { content:''; position:absolute; inset:10px 4px auto; height:65px; opacity:.65;
    background:repeating-linear-gradient(transparent 0 3px,var(--type) 3px 4px,transparent 4px 7px,var(--keyword) 7px 8px);
    clip-path:polygon(0 0,85% 0,85% 18%,0 18%,0 29%,95% 29%,95% 38%,62% 38%,62% 48%,30% 48%,30% 58%,0 58%,0 72%,75% 72%,75% 100%,0 100%) }
#frame .slider { height:32% }
#frame .mark { inset:39px 0 auto auto; height:24px; border-block:9px solid transparent; background-clip:content-box; width:60%; min-width:24px }
#frame .mark.error { top:68px; width:25% }
#frame .cursor { display:inline-block; width:2px; height:1.2em; vertical-align:middle }
pre em,pre i,pre q,pre u { font-style:normal; text-decoration:none }
pre em { color:var(--keyword) }
pre strong { font-weight:400; color:var(--type) }
pre i { color:var(--comment) }
pre u { color:var(--fn) }
pre q { color:var(--str); quotes:none }
#frame .diagnostic { text-decoration:underline wavy; border-width:0 0 1px }
.overlay { cursor:pointer; position:absolute; top:8px; right:24px; box-shadow:0 3px 12px var(--sample-widget-shadow); display:flex; gap:5px;
    background:var(--sample-editorWidget-background); z-index:3; border-radius:5px; max-width:calc(100% - 34px); padding:7px }
#frame .overlay button { padding:4px 8px; border-radius:3px; min-height:26px }
#frame .overlay .action { text-align:center; padding:4px 12px }
#frame .overlay .action:hover { outline:none }
#frame .overlay .bar { gap:6px }
#frame #notice { top:auto; bottom:35px; right:12px; width:270px; max-width:calc(100% - 24px);
    background:var(--sample-notifications-background); border:1px solid var(--sample-notificationToast-border); padding:6px 9px 10px }
#notice .bar { align-items:center }
#frame #notice .bar:first-child button:nth-child(2) { flex:1; padding-left:0 }
#frame #notice [data-fg="notificationLink.foreground"] { margin-right:auto }
#frame #notice .splitButton { position:relative; gap:0 }
#frame .splitButton button:first-child { border-radius:3px 0 0 3px }
#frame .splitButton .arrow { border-radius:0 3px 3px 0; width:24px; padding:0 }
#frame .splitButton .edge { left:auto; right:19px }
#frame .splitButton .edge::before { left:4px; top:4px; bottom:4px }
#searchBox,#controls { border:1px solid var(--sample-editorWidget-border) }
#searchBox .input { min-width:50px; width:120px }
#debug { background:var(--sample-debugToolBar-background); border:1px solid var(--sample-debugToolBar-border) }
#debug,#controls,[data-scene="Command Palette"] { right:50%; transform:translateX(50%) }
.overlay:not(#searchBox,#debug) { flex-direction:column }
#diff { background:var(--editor) }
[data-scene="Context Menu"] { background:var(--sample-menu-background); border:1px solid var(--sample-menu-border) }
[data-scene="Command Palette"] { background:var(--sample-quickInput-background) }
#controls .bar:last-of-type { justify-content:flex-end }
.panel { grid-area:panel; font-size:11px; background:var(--sample-panel-background); overflow:auto }
.terminal { grid-area:terminal; position:relative; background:var(--sample-terminal-background); padding:9px 12px }
#frame .terminal button { padding:0 4px; min-width:24px }
#frame .terminal .space { position:absolute; inset:0; width:100%; height:100% }
#frame .terminal .bar { position:relative; z-index:1; width:max-content }
.status { grid-area:status; font-size:11px; background:var(--status); overflow:auto }
#frame .status button { padding:0 7px }
#localIndicator { min-inline-size:24px }
@container (max-width:680px) {
    .minimap { flex-basis:26px }
    #frame .panel button { padding-inline:5px }
    #frame #notice { width:243px }
    #frame #notice button { padding-inline:5px }
}
#preview { container-type:inline-size }
@container (max-width:680px) {
    #frame:has(#notice:not([hidden])) { grid-template-areas:'title title title' 'rail tree tabs' 'rail tree crumb'
        'rail tree code' 'rail tree panel' 'rail tree terminal' 'rail tree toast' 'status status status';
        grid-template-rows:36px 36px 28px minmax(238px,1fr) 36px 90px 102px 25px; min-height:595px }
    #frame #notice { grid-area:toast; top:4px; bottom:auto; right:5px; max-width:calc(100% - 10px) }
    #frame .terminal { padding-top:5px }
}
@media (max-width:880px) {
    main { display:flex; flex-direction:column-reverse; gap:15px; margin:12px 0 }
    aside,article { padding:0 }
    #split { display:none }
    #toggle { display:block; margin-bottom:8px }
    #frame { height:545px; grid-template-columns:36px 140px minmax(0,1fr) }
}
@media (max-width:600px) {
    #frame { grid-template-columns:32px minmax(0,1fr); grid-template-rows:28px 32px 26px 26px 214px 30px 100px 24px;
        grid-template-areas:'title title' 'rail tree' 'rail tabs' 'rail crumb' 'rail code' 'rail panel' 'rail terminal' 'status status'; height:auto }
    #frame:has(#notice:not([hidden])) { grid-template-areas:'title title' 'rail tree' 'rail tabs' 'rail crumb' 'rail code'
        'rail panel' 'rail terminal' 'rail toast' 'status status';
        grid-template-rows:28px 32px 26px 26px 225px 30px 80px 102px 24px; min-height:0 }
    .tree { flex-direction:row; overflow:auto }
    #frame .tree button { display:block; margin:0; min-width:max-content }
    .files { display:flex }
    #frame .tree .bar button { height:26px }
    .code { --row:21px }
    .tree { scrollbar-width:thin }
    pre,#frame .gutter,.terminal { font:12px/21px var(--mono) }
    header { gap:6px; padding:8px 0 }
    .tools { gap:5px }
}
@media (forced-colors:active) {
    #frame .selected,#roles [aria-pressed=true] { outline:2px solid Highlight; outline-offset:-2px }
    :focus-visible { outline-color:Highlight !important }
}
`;
