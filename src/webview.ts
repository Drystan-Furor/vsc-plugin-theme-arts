declare function acquireVsCodeApi(): { postMessage(message: unknown): void };

(() => {
    const host = acquireVsCodeApi();
    const input = document.querySelector<HTMLInputElement>('#hex')!;
    const status = document.querySelector('output')!;
    const error = document.getElementById('error')!;
    const actions = document.querySelector('section')!;
    const retry = document.querySelector<HTMLButtonElement>('#retry')!;
    const result = document.getElementById('result')!;
    const hint = document.getElementById('hint')!;
    const reload = document.getElementById('reload')!;
    const keepBoth = document.getElementById('keepBoth')!;
    const compare = document.getElementById('compare')!;
    const exportButton = document.getElementById('export')!;
    let session = '';
    let revision = 0;
    let committed = '';
    let saving = false;
    let dirty = false;
    let failed = false;

    let target = 'editor.background';
    const sample = inspector(id => {
        if (dirty && !input.validity.valid) {
            input.focus();
            return false;
        }
        target = id;
        input.setAttribute('aria-label', id + ' HEX');
        input.value = committed = sample.get(id) || '';
        input.setCustomValidity('');
        input.setAttribute('aria-invalid', 'false');
        if (!failed) error.textContent = overlayWarning();
        return true;
    });

    function overlayWarning() {
        const hex = input.value.toLowerCase();
        if (!sample.overlay(target) || !hex || input.validity.patternMismatch) return '';
        if ((hex.length === 5 && !hex.endsWith('f')) || (hex.length === 9 && !hex.endsWith('ff'))) return '';
        return 'Use a transparent overlay so the text remains visible. Include an alpha below FF.';
    }

    function preview() {
        const warning = overlayWarning();
        input.setCustomValidity(dirty ? warning : '');
        const valid = !dirty || input.validity.valid;
        input.setAttribute('aria-invalid', String(!valid));
        error.textContent = warning || (valid ? '' : 'Enter # followed by 3, 4, 6 or 8 hex digits. Escape cancels.');
        sample.preview(target, valid ? input.value : committed);
        status.value = dirty ? 'Editing' : saving ? 'Saving…' : 'Saved';
    }

    function complete() {
        if (!dirty || failed || !input.validity.valid) return;
        dirty = false;
        if (input.value !== committed) {
            committed = input.value;
            saving = true;
            const base = revision++;
            host.postMessage({ kind: 'edit', session, target, base, id: revision, value: committed });
        }
        preview();
    }

    input.addEventListener('input', event => {
        dirty = true;
        preview();
        if ((event as InputEvent).inputType === 'insertFromPaste') complete();
    });
    input.addEventListener('blur', complete);
    input.addEventListener('keydown', event => {
        if (event.isComposing || failed) return;
        if (event.key === 'Enter') complete();
        if (event.key === 'Escape') {
            dirty = false;
            input.value = committed;
            preview();
        }
    });

    retry.addEventListener('click', () => {
        retry.disabled = true;
        status.value = 'Saving…';
        host.postMessage({ session, kind: retry.dataset.action });
    });
    for (const button of [exportButton, reload, compare, keepBoth]) {
        button.addEventListener('click', () => {
            result.textContent = '';
            host.postMessage({ session, kind: button.id });
        });
    }

    window.addEventListener('message', ({ data }) => {
        const reloaded = session && data.previousSession === session;
        if (session && session !== data.session && !reloaded) return;
        if (!session || reloaded) {
            result.textContent = '';
            failed = dirty = saving = false;
            session = data.session;
            revision = data.id;
            sample.load(data.colors ?? { 'editor.background': data.value }, data.target ?? 'editor.background');
            input.disabled = false;
            input.focus();
        }
        if (['exported', 'exportFailed', 'actionFailed', 'copied'].includes(data.kind)) {
            if (data.kind === 'copied') {
                status.value = 'Copy saved';
                error.textContent = '';
                keepBoth.hidden = compare.hidden = exportButton.hidden = true;
            }
            result.textContent = data.detail;
            return;
        }
        if (['failed', 'draft', 'conflict', 'rejected', 'readonly'].includes(data.kind)) {
            const readonly = data.kind === 'readonly';
            const conflict = data.kind === 'conflict';
            if (readonly || data.kind === 'draft') {
                revision = data.id;
                input.value = committed = data.value;
            }
            failed = true;
            input.readOnly = true;
            status.value = readonly ? 'Read-only' : 'Not saved';
            error.textContent = readonly ? 'Another window may be editing this theme. Reload to check write access.'
                : data.failure || 'Edit rejected. Copy your value before reopening.';
            hint.hidden = true;
            actions.hidden = data.kind === 'rejected';
            retry.hidden = readonly || conflict;
            reload.hidden = !readonly && !conflict;
            keepBoth.hidden = compare.hidden = !conflict;
            exportButton.hidden = readonly;
            retry.disabled = false;
            retry.dataset.action = data.kind === 'draft' ? 'recover' : 'retry';
            retry.textContent = data.kind === 'draft' ? 'Recover' : 'Retry';
            document.getElementById('comparison')!.textContent =
                readonly ? '' : (data.disk === undefined ? '' : 'On disk: ' + data.disk + ' · ') + 'Draft: ' + data.value + ' (' + (data.target ?? target) + ')';
            sample.preview(data.target ?? 'editor.background', data.value);
            return;
        }
        if (data.id !== revision || (failed && !retry.disabled)) return;
        if (data.kind === 'saved') {
            failed = false;
            input.readOnly = false;
            actions.hidden = true;
            hint.hidden = false;
            result.textContent = '';
            saving = false;
            const key = data.target ?? 'editor.background';
            if (key !== target) sample.preview(key, data.value);
            else {
                committed = data.value;
                if (!dirty) input.value = committed;
            }
        }
        preview();
    });
    host.postMessage({ kind: 'ready' });
})();
