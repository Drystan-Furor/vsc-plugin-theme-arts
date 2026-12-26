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
#candidate { overflow-wrap:anywhere }
#frame { display:grid; grid-template-columns:42px 152px minmax(0,1fr); grid-template-rows:33px 36px 29px minmax(238px,1fr) 36px 88px 25px;
    height:clamp(510px,calc(100vh - 180px),850px); border:1px solid var(--line); border-radius:5px; overflow:hidden;
    grid-template-areas:'title title title' 'rail tree tabs' 'rail tree crumb' 'rail tree code' 'rail tree panel' 'rail tree terminal' 'status status status';
    font-size:12px; background:linear-gradient(var(--editor),var(--editor)),var(--base); color:var(--ink) }
#frame button { display:block; border:0; border-radius:0; color:inherit; background:none; padding:0 10px;
    overflow:hidden; text-align:left; white-space:nowrap; text-overflow:ellipsis }
#frame [data-bg],#frame [data-fg] { cursor:pointer }
#frame .selected { box-shadow:inset 0 0 0 2px var(--accent) }
#frame .candidate,#frame [data-bg]:hover,#frame [data-fg]:hover,#frame :focus-visible { outline:2px dashed var(--accent); outline-offset:-3px }
#frame b { font-size:10px; color:var(--ts) }
#frame .title { grid-area:title; text-align:center }
.rail { grid-area:rail; display:flex; flex-direction:column; background:var(--rail) }
.rail button { min-height:46px }

.rail button:last-child,.tree button:last-child,.tabs button:last-child { flex:1 }
.tree { grid-area:tree; display:flex; flex-direction:column; background:var(--tree) }
#frame .tree button { display:flex; line-height:24px; align-items:baseline; gap:4px; padding:0 5px }
.tree button:first-child { margin-top:8px }
.tabs { grid-area:tabs; display:flex; overflow:auto; background:var(--tabs) }
.tabs button { flex-shrink:0 }
.activeTab,.fieldSample { position:relative; flex:none }
.activeTab > button:first-child { height:100% }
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
.crumb { grid-area:crumb }
.code { grid-area:code; display:flex; position:relative; background:var(--base); overflow:hidden }
pre,#frame .gutter,.terminal { font:13px/24px var(--mono) }
pre { margin:0; padding:9px; flex:1; overflow:auto; tab-size:2 }
#frame .gutter { background:var(--editor); display:flex; justify-content:center; padding-top:9px; width:40px; flex:none }
#frame .scroll { padding:0; flex:0 0 24px; height:45% }
pre em,pre i,pre q,pre u { font-style:normal; text-decoration:none }
pre em { color:var(--keyword) }
pre strong { font-weight:400; color:var(--type) }
pre i { color:var(--comment) }
pre u { color:var(--fn) }
pre q { color:var(--str); quotes:none }
.diagnostic { text-decoration:underline wavy }
.overlay { position:absolute; top:6px; right:12px; box-shadow:0 3px 12px var(--shadow); display:flex; background:linear-gradient(var(--editor),var(--editor)),var(--base) }
#frame .overlay, #frame .overlay button { padding:7px }
#frame .overlay { z-index:3 }
#frame #notice { padding:0 }
#diff { flex-direction:column }
.panel { grid-area:panel; font-size:11px }
.terminal { grid-area:terminal; background:var(--terminal); padding:3px 0 }
#frame .terminal button { width:100% }
.status { grid-area:status; font-size:11px }
.status span { float:right }
@media (max-width:880px) {
    main { display:flex; flex-direction:column-reverse; gap:15px; margin:12px 0 }
    aside,article { padding:0 }
    #split { display:none }
    #toggle { display:block; margin-bottom:8px }
    #frame { height:495px; grid-template-columns:36px 120px minmax(0,1fr) }
}
@media (max-width:600px) {
    #frame { grid-template-columns:32px minmax(0,1fr); grid-template-rows:28px 32px 26px 26px 214px 30px 80px 24px;
        grid-template-areas:'title title' 'rail tree' 'rail tabs' 'rail crumb' 'rail code' 'rail panel' 'rail terminal' 'status status'; height:auto }
    .tree { flex-direction:row; overflow:auto }
    #frame .tree button { display:block; margin:0; min-width:85px }
    .tree br,.status span { display:none }
    #frame .tree button { min-width:max-content }
    .tree { scrollbar-width:thin }
    #frame .rail button { padding:0 5px }
    pre,#frame .gutter,.terminal { font:12px/21px var(--mono) }
    header { gap:6px; padding:8px 0 }
    .tools { gap:5px }
}
@media (forced-colors:active) {
    #frame .selected,#roles [aria-pressed=true] { outline:2px solid Highlight; outline-offset:-2px }
    :focus-visible { outline-color:Highlight !important }
}
`;
