# Theme files and compatibility

## Synthetic round-trip fixture

Save this UTF-8 example outside the managed library. Import it, change only `editor.background` to `#172334`, reopen and deep-compare with a copy containing exactly that substitution. Undo in the same session and verify structural equality. The source bytes must stay identical throughout.

```json
{
  "name": "Harbor",
  "type": "dark",
  "colors": {
    "editor.background": "#202833",
    "activityBar.inactiveForeground": "#ffffff66",
    "sideBarSectionHeader.background": "#00000000"
  },
  "tokenColors": [
    { "name": "Sample", "scope": "comment", "settings": { "fontStyle": "italic" } },
    { "name": "Sample", "scope": ["string", "constant"], "settings": { "foreground": "#83c69a" } }
  ],
  "semanticHighlighting": true,
  "semanticTokenColors": { "variable.constant": { "bold": false, "foreground": "#ffc66d" } }
}
```

For the performance fixture, generate 245 keys named `fixture.color0` through `fixture.color244`. Give the first 60 value `#11223344` and the remainder `#123456`. Add `editor.background` set to `#191b20`. Generate 241 numbered rules with foreground `#aaccee`. The first 58 use two-element scope arrays, the rest string scopes. Enable semantic highlighting and add string colors for variable, function and type.

## Editing contract

- Create new standalone UTF-8 JSON with display name, type, colors, ordered token rules and semantic settings. Standard starts with empty collections. [Colored starters](editor.md) supply explicit workbench and syntax overrides. Imports retain absent collections. Keep publisher information, history, file paths and preview metadata outside the document.
- Accept standalone strict JSON. Detect duplicate object keys before lossy parsing. Diagnose JSON with comments, trailing commas, unsupported bases, external `include` references and path-valued `tokenColors` explicitly. Never resolve a reference automatically. Allow absent optional collections and ask for a missing base or name. Do not silently downgrade high-contrast variants.
- Limit inputs to 4 MiB and JSON nesting to 64 levels. Validate shapes before creating a copy. Report line and column for parse errors and property paths for invalid values. Preserve unknown data inertly and block Apply and packaging for unsupported fields or styles. Managed formatting may differ. All untouched values, order-sensitive arrays and string representations must survive.
- Identify a TextMate rule by a session identity tied to its position and revision. Names and scopes need not be unique. Preserve compound strings, arrays, blank styles, flags and missing fields. A reset on one field never removes another.
- Support semantic selectors with type, modifiers and optional language qualifier. Keep string styles or object properties unless a deliberate edit requires conversion. Semantic highlighting depends on token providers and user settings. Show sample matches separately from the real **Developer: Inspect Editor Tokens and Scopes** workflow.
- Pin a reviewed list of documented color IDs and constraints to the chosen VS Code target. Track source version and compare each release against the reference. Include extension-defined IDs through manual entry and imports. The 246 sample keys are a test case, never the limit of the product. Do not depend on private workbench services.

References — [Color theme guide](https://code.visualstudio.com/api/extension-guides/color-theme) · [Workbench IDs](https://code.visualstudio.com/api/references/theme-color) · [TextMate highlighting](https://code.visualstudio.com/api/language-extensions/syntax-highlight-guide) · [Semantic highlighting](https://code.visualstudio.com/api/language-extensions/semantic-highlight-guide)
