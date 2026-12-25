// Composite in encoded sRGB, retaining fractional channels until the WCAG luminance step.
function contrastRatio(foreground: string, backgrounds: string[]) {
    function composite(hex: string, under?: number[]) {
        if (!/^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(hex)) return;
        const digits = hex.length < 6 ? hex.slice(1).replace(/./g, '$&$&') : hex.slice(1);
        const channels = digits.match(/../g)!.map(pair => parseInt(pair, 16) / 255);
        const alpha = channels[3] ?? 1;
        if (alpha < 1 && !under) return;
        return channels.slice(0, 3).map((channel, i) => channel * alpha + (under?.[i] ?? 0) * (1 - alpha));
    }

    function luminance(rgb: number[]) {
        const [r, g, b] = rgb.map(c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    }

    let background: number[] | undefined;
    for (const layer of backgrounds) background = composite(layer, background);
    if (!background) return;
    const text = composite(foreground, background);
    if (!text) return;
    const a = luminance(text), b = luminance(background);
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

function contrastAdvice(ratio: number) {
    if (ratio >= 4.5) return 'Meets 4.5:1 for normal and large text';
    if (ratio >= 3) return 'Meets 3:1 for large text only';
    return 'Low contrast · below 3:1 for large text and 4.5:1 for normal text';
}
