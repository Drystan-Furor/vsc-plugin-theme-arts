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
    const reset = document.querySelector<HTMLButtonElement>('#reset')!;
    const summary = document.getElementById('summary')!;
    const undo = document.querySelector<HTMLButtonElement>('#undo')!;
    const redo = document.querySelector<HTMLButtonElement>('#redo')!;
    const publish = document.querySelector<HTMLButtonElement>('#publish')!;
    const apply = document.querySelector<HTMLButtonElement>('#apply')!;
    const applySession = document.querySelector<HTMLButtonElement>('#applySession')!;
    const restore = document.querySelector<HTMLButtonElement>('#restore')!;
    const applyStatus = document.getElementById('applyStatus')!;
    let applying = false;
    let pending = false;
    let session = '';
    let revision = 0;
    let committed = '';
    let saving = false;
    let dirty = false;
    let failed = false;

    let target = 'editor.background';
    let numericError = '';
    const mix = colorMixer(input, (value, message = '') => {
        if (failed) return;
        numericError = message;
        input.value = value;
        dirty = true;
        preview();
    }, complete, cancel);
    const sample = inspector(id => {
        if (pending) return false;
        if (dirty && !input.validity.valid) {
            if (!input.hidden) input.focus();
            return false;
        }
        target = id;
        mix.opaque(semantic.isSemantic(id));
        input.setAttribute('aria-label', id + ' HEX');
        input.value = committed = sample.get(id) || '';
        mix.load(committed || sample.fallback(id));
        mix.remember();
        input.setCustomValidity('');
        input.setAttribute('aria-invalid', 'false');
        if (!failed) error.textContent = colorWarning();
        refreshField();
        return true;
    }, (target, field, value) => {
        if (dirty || failed || pending) return;
        request({ kind: semantic.isSemantic(target) ? 'semantic' : 'syntax', target, field, value });
    });

    const semantic = sample.syntax.semantic;

    function colorWarning() {
        const hex = input.value.toLowerCase();
        if (semantic.isSemantic(target) &&
            ((hex.length === 5 && !hex.endsWith('f')) || (hex.length === 9 && !hex.endsWith('ff')))) {
            return 'Semantic foregrounds must be opaque. Use #RGB or #RRGGBB.';
        }
        if (!sample.overlay(target) || !hex || input.validity.patternMismatch) return '';
        if ((hex.length === 5 && !hex.endsWith('f')) || (hex.length === 9 && !hex.endsWith('ff'))) return '';
        return 'Use a transparent overlay so the text remains visible. Include an alpha below FF.';
    }

    function refreshField() {
        document.getElementById('origin')!.textContent = committed ? 'Overridden' : 'Inherited';
        reset.disabled = pending || failed || !committed;
        summary.textContent = input.value || 'Inherited';
    }

    function unfinishedRule() {
        return ['scope', 'selector'].some(id => document.querySelector<HTMLInputElement>('#' + id)!.value);
    }

    function updateApply() {
        restore.disabled = !session || applying;
        applySession.disabled = apply.disabled = !session || applying || failed || pending || (dirty && !input.validity.valid) || unfinishedRule();
        publish.disabled = apply.disabled || dirty || saving;
    }

    publish.onclick = () => host.postMessage({ session, kind: 'publish', id: revision });

    restore.onclick = () => {
        applying = true;
        updateApply();
        applyStatus.textContent = 'Restoring…';
        host.postMessage({ session, kind: 'restore' });
    };

    apply.onclick = () => applyTheme('settings');
    applySession.onclick = () => applyTheme('session');
    function applyTheme(mode: 'settings' | 'session') {
        complete();
        applying = true;
        updateApply();
        applyStatus.textContent = 'Applying…';
        host.postMessage({ session, kind: 'apply', mode, id: revision });
    }
    document.addEventListener('input', updateApply);

    function preview() {
        refreshField();
        const warning = numericError || colorWarning();
        input.setCustomValidity(dirty ? warning : '');
        const valid = !dirty || input.validity.valid;
        semantic.actions.disabled = sample.syntax.actions.disabled = pending || failed || !valid;
        input.setAttribute('aria-invalid', String(!valid));
        error.textContent = warning || (valid ? '' : 'Enter # followed by 3, 4, 6 or 8 hex digits. Escape cancels.');
        sample.preview(target, valid ? input.value : committed);
        updateApply();
        if (!applying && (dirty || saving)) applyStatus.textContent = '';
        const next = dirty ? 'Editing' : saving ? 'Saving…' : 'Saved';
        if (status.value !== next) status.value = next;
    }

    function navigate(button: HTMLButtonElement) {
        if (button.disabled || dirty || failed || pending) return;
        request({ kind: button.id });
    }

    function request(message: object) {
        pending = saving = true;
        input.readOnly = mix.controls.disabled = true;
        undo.disabled = redo.disabled = true;
        const base = revision++;
        host.postMessage({ ...message, session, base, id: revision });
        preview();
    }

    undo.onclick = () => navigate(undo);
    redo.onclick = () => navigate(redo);
    document.addEventListener('keydown', event => {
        if (event.isComposing || event.altKey || !(event.ctrlKey || event.metaKey)) return;
        if (event.target instanceof HTMLInputElement && !['range', 'checkbox'].includes(event.target.type)) return;
        const key = event.key.toLowerCase();
        if (key !== 'z' && !(event.ctrlKey && key === 'y')) return;
        event.preventDefault();
        event.stopPropagation();
        navigate(event.shiftKey || key === 'y' ? redo : undo);
    });

    function submit(value: string) {
        redo.disabled = true;
        committed = value;
        saving = true;
        const base = revision++;
        const kind = semantic.isSemantic(target) ? 'semantic' : sample.syntax.isRule(target) ? 'syntax' : 'edit';
        host.postMessage({ kind, session, target, base, id: revision, field: 'foreground', value: value || null });
    }

    reset.onclick = () => {
        if (failed || !committed) return;
        submit('');
        cancel();
    };

    function complete() {
        if (!dirty || failed || !input.validity.valid) return;
        dirty = false;
        mix.remember();
        if (input.value !== committed) submit(input.value);
        preview();
    }

    function cancel() {
        if (failed) return;
        numericError = '';
        dirty = false;
        input.value = committed;
        mix.restore(committed || sample.fallback(target));
        preview();
    }

    input.addEventListener('input', event => {
        numericError = '';
        dirty = true;
        mix.load(input.value);
        preview();
        if ((event as InputEvent).inputType === 'insertFromPaste') complete();
    });
    input.addEventListener('blur', complete);
    input.addEventListener('keydown', event => {
        if (event.isComposing || failed) return;
        if (event.key === 'Enter') complete();
        if (event.key === 'Escape') cancel();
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
        if (data.kind === 'restored') {
            applyStatus.textContent = data.detail;
            return;
        }
        if (data.kind === 'packageCheck') {
            const clean = !!session && !dirty && !saving && !failed && !pending && !unfinishedRule();
            host.postMessage({ kind: 'packageCheck', session, nonce: data.nonce, id: revision, clean });
            return;
        }
        const reloaded = session && data.previousSession === session;
        if (session && session !== data.session && !reloaded) return;
        if (!session || reloaded) {
            result.textContent = '';
            pending = failed = dirty = saving = false;
            session = data.session;
            revision = data.id;
            sample.syntax.load(data.rules ?? []);
            sample.syntax.loadSemantic(data.semantic ?? { colors: {} });
            sample.load(data.colors ?? { 'editor.background': data.value }, data.target ?? 'editor.background');
            input.disabled = false;
            const focus = semantic.isSemantic(target) ? 'semanticMode' : sample.syntax.isRule(target) ? 'syntaxMode' : 'search';
            document.getElementById(focus)!.focus();
        }
        if (data.kind === 'applyResult' || data.kind === 'restoreResult') {
            applying = false;
            applyStatus.textContent = data.kind === 'restoreResult' || (data.id === revision && !dirty) ? data.detail : '';
            updateApply();
            return;
        }
        if (data.recent && data.id === revision) mix.swatches(data.recent);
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
            updateApply();
            pending = false;
            undo.disabled = redo.disabled = true;
            reset.disabled = true;
            semantic.actions.disabled = sample.syntax.actions.disabled = mix.controls.disabled = true;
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
                readonly ? '' : (data.disk === undefined ? '' : 'On disk: ' + data.disk + ' · ') + 'Draft: ' + (data.draft || data.value || 'Inherited') + ' (' + (data.target ?? target) + ')';
            sample.preview(data.target ?? 'editor.background', data.value);
            return;
        }
        if (data.id !== revision || (failed && !retry.disabled)) return;
        if (data.kind !== 'saved' && data.kind !== 'accepted') return;
        undo.disabled = !data.canUndo;
        redo.disabled = !data.canRedo;
        if (pending) {
            pending = false;
            input.readOnly = mix.controls.disabled = false;
            if (data.rules) sample.syntax.load(data.rules);
            if (data.semantic) sample.syntax.loadSemantic(data.semantic);
            sample.restore(data.target, data.value);
        }
        if (data.kind === 'saved') {
            failed = false;
            mix.controls.disabled = false;
            input.readOnly = false;
            actions.hidden = true;
            hint.hidden = false;
            result.textContent = '';
            if (saving) {
                document.getElementById('announcement')!.textContent =
                    (data.target ?? target) + ' saved as ' + (data.value || 'inherited');
            }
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
