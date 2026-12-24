declare function acquireVsCodeApi(): { postMessage(message: unknown): void };

(() => {
    const host = acquireVsCodeApi();
    const input = document.querySelector('input')!;
    const sample = document.querySelector('pre')!;
    const status = document.querySelector('output')!;
    const error = document.getElementById('error')!;
    let session = '';
    let revision = 0;
    let committed = '';
    let saving = false;
    let dirty = false;
    let failed = false;

    function preview() {
        const valid = !dirty || input.validity.valid;
        input.setAttribute('aria-invalid', String(!valid));
        error.textContent = valid ? '' : 'Enter # followed by 3, 4, 6 or 8 hex digits. Escape cancels.';
        sample.style.backgroundColor = valid ? input.value : committed;
        status.value = dirty ? 'Editing' : saving ? 'Saving…' : 'Saved';
    }

    function complete() {
        if (!dirty || failed || !input.validity.valid) return;
        dirty = false;
        if (input.value !== committed) {
            committed = input.value;
            saving = true;
            const base = revision++;
            host.postMessage({ kind: 'edit', session, base, id: revision, value: committed });
        }
        preview();
    }

    input.addEventListener('input', event => {
        dirty = true;
        if ((event as InputEvent).inputType === 'insertFromPaste') complete();
        preview();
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

    window.addEventListener('message', ({ data }) => {
        if (failed || (session && session !== data.session)) return;
        if (!session) {
            session = data.session;
            revision = data.id;
            input.value = committed = data.value;
            input.disabled = false;
            input.focus();
        }
        if (data.kind === 'failed' || data.kind === 'rejected') {
            failed = true;
            input.readOnly = true;
            status.value = 'Not saved';
            error.textContent = data.failure || 'Edit rejected. Copy your value before reopening.';
            return;
        }
        if (data.id !== revision) return;
        if (data.kind === 'saved') {
            saving = false;
            committed = data.value;
            if (!dirty) input.value = committed;
        }
        preview();
    });
    host.postMessage({ kind: 'ready' });
})();
