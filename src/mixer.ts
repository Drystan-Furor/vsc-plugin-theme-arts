function colorMixer(hex: HTMLInputElement, update: (value: string, error?: string) => void,
    commit: () => void, cancel: () => void) {
    const controls = document.querySelector<HTMLFieldSetElement>('#mix')!;
    const rgb = document.getElementById('rgb')!;
    const hexMode = document.getElementById('hexMode')!;
    const rgbMode = document.getElementById('rgbMode')!;
    const wheel = document.getElementById('wheel')!;
    const pad = document.getElementById('pad')!;
    const fields = Array.from(controls.querySelectorAll('input'));
    const opacity = document.getElementById('opacity')!.closest<HTMLElement>('.channel')!;
    let bytes = [0, 0, 0, 255];
    let hue = 0, saturation = 0, brightness = 0;
    let savedHue = 0;
    let drag: HTMLElement | undefined;
    let invalid: HTMLInputElement | undefined;

    function mode(showRgb: boolean) {
        if (invalid || hex.getAttribute('aria-invalid') === 'true') return;
        rgb.hidden = !showRgb;
        hex.hidden = showRgb;
        document.getElementById('summary')!.hidden = !showRgb;
        hexMode.setAttribute('aria-pressed', String(!showRgb));
        rgbMode.setAttribute('aria-pressed', String(showRgb));
    }
    hexMode.onclick = () => mode(false);
    rgbMode.onclick = () => mode(true);

    function fromRgb() {
        const [r, g, b] = bytes;
        const max = Math.max(r, g, b);
        const delta = max - Math.min(r, g, b);
        brightness = max / 255;
        saturation = max ? delta / max : 0;
        if (!delta) return;
        const sector = max === r ? (g - b) / delta : max === g ? 2 + (b - r) / delta : 4 + (r - g) / delta;
        hue = (sector * 60 + 360) % 360;
    }

    function fromHsv() {
        // Each channel follows the same six-sector curve, offset by 120 degrees.
        for (const [index, offset] of [5, 3, 1].entries()) {
            const k = (offset + hue / 60) % 6;
            const weight = Math.max(0, Math.min(1, k, 4 - k));
            bytes[index] = Math.round(255 * brightness * (1 - saturation * weight));
        }
    }

    function format() {
        return '#' + bytes.slice(0, opacity.hidden || bytes[3] === 255 ? 3 : 4).map(n => n.toString(16).padStart(2, '0')).join('');
    }

    function draw(active?: HTMLInputElement) {
        const values: Record<string, number> = {
            red: bytes[0], green: bytes[1], blue: bytes[2], opacity: bytes[3] * 100 / 255,
            hue, saturation: saturation * 100, brightness: brightness * 100
        };
        for (const field of fields) {
            if (field !== active) field.value = String(Math.round(values[field.id.replace(/Range$/, '')]));
        }
        controls.style.setProperty('--tone', 'hsl(' + hue + ' 100% 50%)');
        controls.style.setProperty('--solid', format().slice(0, 7));
        wheel.style.setProperty('--angle', hue + 'deg');
        pad.style.setProperty('--x', saturation * 100 + '%');
        pad.style.setProperty('--y', (1 - brightness) * 100 + '%');
    }

    function load(value: string) {
        if (!/^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(value)) return;
        const digits = value.length < 6 ? value.slice(1).replace(/./g, '$&$&') : value.slice(1);
        bytes = digits.padEnd(8, 'f').match(/../g)!.map(pair => parseInt(pair, 16));
        invalid?.removeAttribute('aria-invalid');
        invalid = undefined;
        fromRgb();
        draw();
    }

    function change(field: HTMLInputElement) {
        if (!field.validity.valid) {
            invalid = field;
            field.setAttribute('aria-invalid', 'true');
            update(hex.value, 'Enter a whole number from 0 to ' + field.max + '. Escape cancels.');
            return;
        }
        invalid?.removeAttribute('aria-invalid');
        invalid = undefined;
        const key = field.id.replace(/Range$/, '');
        const n = field.valueAsNumber;
        const index = ['red', 'green', 'blue'].indexOf(key);
        if (index >= 0) {
            bytes[index] = n;
            fromRgb();
        } else if (key === 'opacity') {
            bytes[3] = Math.round(n * 255 / 100);
        } else {
            if (key === 'hue') hue = n;
            if (key === 'saturation') saturation = n / 100;
            if (key === 'brightness') brightness = n / 100;
            fromHsv();
        }
        draw(field);
        update(format());
    }

    for (const field of fields) {
        field.oninput = () => change(field);
        field.onblur = () => { if (!drag) commit(); };
        field.onkeydown = event => {
            if (event.key === 'Enter') commit();
            if (field.type === 'number' && ['Home', 'End'].includes(event.key)) {
                event.preventDefault();
                field.value = event.key === 'Home' ? field.min : field.max;
                change(field);
            }
        };
        field.onkeyup = event => {
            const keys = field.type === 'range' ? /^(Arrow|Home|End|Page)/ : /^(ArrowUp|ArrowDown|Home|End)$/;
            if (keys.test(event.key)) commit();
        };
    }

    function point(event: PointerEvent) {
        if (!drag) return;
        const rect = drag.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width;
        const y = (event.clientY - rect.top) / rect.height;
        if (drag instanceof HTMLInputElement) {
            const fraction = Math.max(0, Math.min(1, x));
            drag.value = String(Math.round(fraction * Number(drag.max)));
            change(drag);
            return;
        }
        if (drag === wheel) {
            hue = (Math.atan2(x - .5, .5 - y) * 180 / Math.PI + 360) % 360;
        } else {
            saturation = Math.max(0, Math.min(1, x));
            brightness = Math.max(0, Math.min(1, 1 - y));
        }
        fromHsv();
        draw();
        update(format());
    }

    for (const control of [wheel, pad, ...fields.filter(field => field.type === 'range')]) {
        control.onpointerdown = event => {
            if (controls.disabled || !event.isPrimary || event.button !== 0) return;
            // Own pointer gestures so native slider movement cannot resume after Escape.
            event.preventDefault();
            if (document.activeElement instanceof HTMLInputElement) document.activeElement.blur();
            if (control instanceof HTMLInputElement) control.focus({ preventScroll: true });
            drag = control;
            control.setPointerCapture(event.pointerId);
            point(event);
        };
        control.onpointermove = event => {
            if (!event.isPrimary || drag !== control) return;
            if (!control.hasPointerCapture(event.pointerId)) {
                drag = undefined;
                cancel();
                return;
            }
            point(event);
        };
        control.onpointerup = event => {
            if (!event.isPrimary || drag !== control) return;
            point(event);
            drag = undefined;
            commit();
        };
        control.onpointercancel = control.onlostpointercapture = () => {
            if (drag === control) {
                drag = undefined;
                cancel();
            }
        };
    }
    document.addEventListener('keydown', event => {
        if (event.key !== 'Escape' || (!drag && !controls.contains(document.activeElement))) return;
        drag = undefined;
        cancel();
    });
    function swatches(recent: string[]) {
        document.getElementById('recent')!.hidden = !recent.length;
        const row = document.getElementById('swatches')!;
        const focused = row.contains(document.activeElement) ? document.activeElement?.getAttribute('title') : null;
        row.replaceChildren();
        for (const value of recent) {
            const button = document.createElement('button');
            button.title = 'Use ' + value;
            button.setAttribute('aria-label', button.title);
            button.className = 'checker';
            button.style.setProperty('--swatch', value);
            button.onclick = () => {
                load(value);
                update(opacity.hidden ? format() : value);
                commit();
            };
            row.append(button);
            if (button.title === focused) button.focus({ preventScroll: true });
        }
    }

    return {
        controls, load, swatches,
        opaque(value: boolean) {
            opacity.hidden = value;
            for (const field of opacity.querySelectorAll('input')) field.disabled = value;
        },
        remember() { savedHue = hue; },
        restore(value: string) {
            hue = savedHue;
            load(value);
        }
    };
}
