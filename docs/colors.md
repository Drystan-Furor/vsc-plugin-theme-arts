# Color input and accessibility

## One value, several controls

Use four integer sRGB bytes, red, green, blue and opacity. Treat an absent override as a distinct state. A transparent color still has meaningful RGB bytes. Retain the original string for unchanged imports.

- Default to HEX. Accept `#RGB`, `#RGBA`, `#RRGGBB` and `#RRGGBBAA` where allowed. Expand short form by duplicating each nibble. New values serialize as lowercase six digits when opaque or eight when translucent, with a leading hash. Alpha comes last.
- RGB mode provides three numeric inputs and linked sliders from 0 to 255. Reject out-of-range values and incomplete input on completion. Never silently clamp typed data. Switching presentation does not mutate the bytes.
- Provide a circular hue wheel, saturation/brightness pad with a circular handle, separate labeled sliders and circular recent swatches. Remember up to six unique recent colors after verified saves. Failed writes do not add swatches. Keep the last meaningful hue while gray so increasing saturation feels predictable. Round once when converting a user gesture into bytes. Never regenerate the model just to redraw controls.
- Show a checkerboard and an **Opacity** slider with a numeric equivalent. Zero means transparent, 100% opaque. Calculate the byte as round(percent × 255 / 100). Display derived percentages without writing them back. Allow direct byte precision in HEX.
- Honor per-key constraints. Disable transparency for semantic foregrounds. For workbench overlays documented as requiring non-opaque colors, identify the reason and reject new opaque values. Preserve imported exceptions with a warning until explicitly edited. Distinguish guidance from hard schema failures.
- Reset removes the property. “Inherited” identifies the fallback. Returning to an absent value through undo restores absence. See [autosave](autosave.md) for action boundaries.

| Input or action | Expected result |
| --- | --- |
| `#1234` | `#11223344`, RGB 17, 34, 51 and opacity byte 68 |
| `#ffffff66` | RGB 255, 255, 255 and 40% opacity |
| `#007acc00` | Preserve blue even at zero opacity |
| RGB 0, 122, 204 at 50% | `#007acc80` |
| RGB 256 or `#12` on blur | Inline error, previous revision retained |
| Toggle modes with alpha 1 | No rounding loss, history entry or disk write |

## Readability

Provide native number and range inputs alongside any custom picker. Label each channel, expose min, max and current values, allow arrows for one step and Home/End for bounds. Supply numeric alternatives to wheel and pad. Use visible outlines and text labels instead of relying on swatch differences. Announce errors and final values without narrating every pointer frame.

For a known foreground/background pair, first composite translucent layers in drawing order through an opaque base. Convert the resulting sRGB channels to relative luminance using the WCAG definition. Divide the lighter luminance plus 0.05 by the darker plus 0.05. Compare unrounded ratios. Advise 4.5:1 for normal text and 3:1 for large text. State the assumed background. Unknown background means no score. The result is a design aid, never an automatic correction or a claim that the entire theme is accessible.

References — [Theme Color](https://code.visualstudio.com/api/references/theme-color#color-formats) · [Semantic styling](https://code.visualstudio.com/api/language-extensions/semantic-highlight-guide#theming) · [WCAG contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) · [Slider keys](https://www.w3.org/WAI/ARIA/apg/patterns/slider/)
