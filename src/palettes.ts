import type { Theme } from './library';

const palettes = {
    Gruvbox: {
        dark: {
            background: '#282828', foreground: '#ebdbb2', panel: '#1d2021', surface: '#3c3836', selection: '#504945',
            muted: '#a89984', keyword: '#fb4934', string: '#b8bb26', fn: '#fabd2f', type: '#8ec07c', variable: '#83a598'
        },
        light: {
            background: '#fbf1c7', foreground: '#3c3836', panel: '#f2e5bc', surface: '#ebdbb2', selection: '#d5c4a1',
            muted: '#766957', keyword: '#9d0006', string: '#666600', fn: '#935400', type: '#076678', variable: '#8f3f71'
        }
    },
    Darcula: {
        dark: {
            background: '#2b2b2b', foreground: '#a9b7c6', panel: '#313335', surface: '#3c3f41', selection: '#214283',
            muted: '#939393', keyword: '#cc7832', string: '#82a66b', fn: '#ffc66d', type: '#a9b7c6', variable: '#9876aa'
        },
        light: {
            background: '#f7f8fa', foreground: '#252a31', panel: '#edf0f3', surface: '#e2e5e9', selection: '#c4dcff',
            muted: '#596676', keyword: '#a34a08', string: '#407329', fn: '#814f00', type: '#245a92', variable: '#773f91'
        }
    }
};

function starter(p: typeof palettes.Gruvbox.dark): Partial<Theme> {
    return {
        colors: {
            'editor.background': p.background, 'editor.foreground': p.foreground,
            'editor.selectionBackground': p.selection, 'editorLineNumber.foreground': p.muted,
            'titleBar.activeBackground': p.surface, 'titleBar.activeForeground': p.foreground,
            'activityBar.background': p.surface, 'activityBar.foreground': p.variable,
            'activityBar.inactiveForeground': p.muted,
            'sideBar.background': p.panel, 'sideBar.foreground': p.foreground,
            'list.activeSelectionBackground': p.selection, 'list.activeSelectionForeground': p.foreground,
            'editorGroupHeader.tabsBackground': p.surface,
            'tab.activeBackground': p.background, 'tab.activeForeground': p.foreground,
            'tab.inactiveBackground': p.surface, 'tab.inactiveForeground': p.muted,
            'breadcrumb.background': p.background, 'breadcrumb.foreground': p.muted,
            'panel.background': p.panel, 'panelTitle.activeForeground': p.foreground,
            'terminal.background': p.panel, 'terminal.foreground': p.foreground,
            'statusBar.background': p.surface, 'statusBar.noFolderBackground': p.surface,
            'statusBar.foreground': p.foreground, 'input.background': p.background, 'input.foreground': p.foreground,
            'button.background': p.variable, 'button.foreground': p.background,
            'notifications.background': p.panel, 'notifications.foreground': p.foreground
        },
        tokenColors: [
            { name: 'Comments', scope: 'comment', settings: { foreground: p.muted } },
            { name: 'Keywords', scope: ['keyword', 'storage'], settings: { foreground: p.keyword } },
            { name: 'Strings', scope: 'string', settings: { foreground: p.string } },
            { name: 'Functions', scope: ['entity.name.function', 'support.function'], settings: { foreground: p.fn } },
            { name: 'Types', scope: ['entity.name.type', 'support.type'], settings: { foreground: p.type } },
            { name: 'Variables', scope: ['variable', 'constant'], settings: { foreground: p.variable } }
        ],
        semanticTokenColors: {}
    };
}

export function startingPalettes(type: Theme['type']) {
    return [
        { label: 'VS Code Standard', description: 'Inherit the VS Code base colors', theme: undefined },
        { label: 'Gruvbox', description: 'Warm earth tones with red and green accents', theme: starter(palettes.Gruvbox[type]) },
        { label: 'Darcula', description: type === 'dark' ? 'Charcoal with orange and violet accents' :
            'Light adaptation with orange and violet accents', theme: starter(palettes.Darcula[type]) }
    ];
}
