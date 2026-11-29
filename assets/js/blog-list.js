// Optional topic filter (?tag=...) when arriving from a post's footer tag links.
(() => {
    const entries = Array.from(document.querySelectorAll('.post-entry'));
    if (!entries.length) return;

    const bar = document.querySelector('.list-tag-bar');
    const tagText = bar ? bar.querySelector('.active-tag-name') : null;
    const tagClear = bar ? bar.querySelector('.active-tag-clear') : null;
    const empty = document.querySelector('.list-empty');
    const emptyReset = empty ? empty.querySelector('button') : null;

    const meta = entries.map((entry) => {
        const tags = (entry.dataset.tags || '')
            .split(',')
            .map((s) => s.trim().toLowerCase())
            .filter(Boolean);
        return { entry, tags: new Set(tags) };
    });

    let activeTag = (new URLSearchParams(window.location.search).get('tag') || '').trim();

    const syncUrl = () => {
        const qs = activeTag ? `?tag=${encodeURIComponent(activeTag)}` : '';
        const url = `${window.location.pathname}${qs}${window.location.hash}`;
        try { window.history.replaceState(null, '', url); } catch (_) { /* ignore */ }
    };

    const render = () => {
        const tagLower = activeTag.toLowerCase();
        let shown = 0;
        for (const item of meta) {
            const match = !tagLower || item.tags.has(tagLower);
            item.entry.hidden = !match;
            if (match) shown += 1;
        }
        if (bar && tagText) {
            bar.hidden = !activeTag;
            tagText.textContent = activeTag;
        }
        if (empty) empty.hidden = shown > 0;
    };

    const clear = () => {
        activeTag = '';
        syncUrl();
        render();
    };

    if (tagClear) tagClear.addEventListener('click', clear);
    if (emptyReset) emptyReset.addEventListener('click', clear);

    render();
})();
