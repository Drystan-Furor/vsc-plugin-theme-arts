declare function acquireVsCodeApi(): { postMessage(message: unknown): void };

(() => {
    const host = acquireVsCodeApi();
    const input = document.querySelector('input')!;
    const sample = document.querySelector('pre')!;
    const status = document.querySelector('output')!;
    const error = document.getElementById('error')!;
    const actions = document.querySelector('section')!;
    const retry = document.querySelector<HTMLButtonElement>('#retry')!;
    const result = document.getElementById('result')!;
    const hint = document.getElementById('hint')!;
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

    retry.addEventListener('click', () => {
        retry.disabled = true;
        status.value = 'Saving…';
        host.postMessage({ session, kind: retry.dataset.action });
    });
    document.getElementById('export')!.addEventListener('click', () => {
        result.textContent = '';
        host.postMessage({ session, kind: 'export' });
    });

    window.addEventListener('message', ({ data }) => {
        if (session && session !== data.session) return;
        if (!session) {
            session = data.session;
            revision = data.id;
            input.value = committed = data.value;
            input.disabled = false;
            input.focus();
        }
        if (data.kind === 'exported' || data.kind === 'exportFailed') {
            result.textContent = data.detail;
            return;
        }
        if (['failed', 'draft', 'conflict', 'rejected'].includes(data.kind)) {
            failed = true;
            input.readOnly = true;
            status.value = 'Not saved';
            error.textContent = data.failure || 'Edit rejected. Copy your value before reopening.';
            hint.hidden = true;
            actions.hidden = data.kind === 'rejected';
            retry.hidden = data.kind === 'conflict';
            retry.disabled = false;
            retry.dataset.action = data.kind === 'draft' ? 'recover' : 'retry';
            retry.textContent = data.kind === 'draft' ? 'Recover' : 'Retry';
            document.getElementById('comparison')!.textContent =
                (data.disk === undefined ? '' : 'On disk: ' + data.disk + ' · ') + 'Draft: ' + data.value;
            sample.style.backgroundColor = data.value;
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
            committed = data.value;
            if (!dirty) input.value = committed;
        }
        preview();
    });
    host.postMessage({ kind: 'ready' });
})();
