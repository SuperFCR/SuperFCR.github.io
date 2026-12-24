// Article reading enhancements: desktop sticky TOC + ScrollSpy, code copy buttons,
// reading progress bar, image lightbox, anchor copy, back-to-top, hash-preserving lang switch,
// self-hosted KaTeX math rendering, equation / statement previews, inline citation hover cards,
// and Appreciate Button likes.
(() => {
    const isZh = document.documentElement.lang === 'zh-CN';
    const L = isZh
        ? {
            copy: '复制',
            copied: '已复制',
            top: '返回顶部',
            contents: '目录',
            linkCopied: '已复制链接',
            openSource: '访问原文 ↗',
            jumpRef: '定位引用 ↓',
            close: '关闭',
            refLabel: '参考资料',
            citeCard: '参考文献预览',
            eqPrefix: (n) => `式 (${n})`,
            jumpEq: '定位原文 ↕',
            eqCard: '内容预览',
            viewer: '查看大图',
            apprRegion: '文章点赞',
            apprLabel: '为本文点赞',
        }
        : {
            copy: 'Copy',
            copied: 'Copied',
            top: 'Back to top',
            contents: 'Contents',
            linkCopied: 'Copied',
            openSource: 'Open source ↗',
            jumpRef: 'References ↓',
            close: 'Close',
            refLabel: 'Reference',
            citeCard: 'Reference preview',
            eqPrefix: (n) => `Eq. (${n})`,
            jumpEq: 'Jump to source ↕',
            eqCard: 'Preview',
            viewer: 'Image viewer',
            apprRegion: 'Post appreciation',
            apprLabel: 'Appreciate this post',
        };

    // Smooth scrolling helps across a few screens. Past that, go straight to the target.
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isFar = (distance) => Math.abs(distance) > window.innerHeight * 3;
    const scrollMode = (distance) => (calm || isFar(distance) ? 'instant' : 'smooth');
    document.addEventListener('click', (event) => {
        const link = event.target.closest?.('a[href^="#"]');
        const target = link && document.getElementById(decodeURIComponent(link.hash.slice(1)));
        if (!target || !isFar(target.getBoundingClientRect().top)) return;
        // Plain links follow the stylesheet's smooth scrolling, so suspend it for this one jump.
        document.documentElement.style.scrollBehavior = 'auto';
        window.setTimeout(() => { document.documentElement.style.scrollBehavior = ''; }, 200);
    }, true);

    // Targets inside a closed fold have no position until every fold around them opens.
    const openFolds = (el) => {
        for (let fold = el?.closest('details.fold'); fold; fold = fold.parentElement.closest('details.fold')) fold.open = true;
    };

    const copyText = async (text) => {
        if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(text);
            return;
        }
        const area = document.createElement('textarea');
        area.value = text;
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        document.execCommand('copy');
        area.remove();
    };

    // 1. Reading progress bar inside sticky header
    const header = document.querySelector('body > header');
    const content = document.querySelector('.post-content');
    let progressEl = null;
    if (header && content) {
        progressEl = document.createElement('div');
        progressEl.className = 'read-progress';
        progressEl.setAttribute('aria-hidden', 'true');
        header.appendChild(progressEl);
    }

    // 2. Desktop sticky TOC auto-open, ScrollSpy & auto-accordion
    const toc = document.querySelector('details.toc');
    const desktopMq = window.matchMedia('(min-width: 1160px)');
    const syncToc = () => {
        if (!toc) return;
        toc.open = desktopMq.matches;
    };
    syncToc();
    desktopMq.addEventListener('change', syncToc);

    const tocLinks = toc ? Array.from(toc.querySelectorAll('a[href^="#"]')) : [];
    const topBranches = toc ? Array.from(toc.querySelectorAll('.inner > ul > li')) : [];
    if (toc && tocLinks.length > 14) toc.classList.add('toc-collapsible');
    const sections = tocLinks
        .map((a) => ({ a, el: document.getElementById(a.getAttribute('href').slice(1)) }))
        .filter((s) => s.el);

    let currentId = '';
    let activeLink = null;
    let lastY = window.scrollY;
    // While the pointer is over the TOC, open branches but close none, so entries stay under it.
    const syncBranch = () => {
        const branch = activeLink?.closest('.inner > ul > li');
        const hold = toc.matches(':hover');
        for (const li of topBranches) {
            li.classList.toggle('is-branch-open', li === branch || (hold && li.classList.contains('is-branch-open')));
        }
    };
    // A long side TOC scrolls on its own; keep the active entry in view.
    const followActive = () => {
        if (!activeLink || !desktopMq.matches || toc.matches(':hover') || toc.scrollHeight <= toc.clientHeight) return;
        const box = toc.getBoundingClientRect();
        const row = activeLink.getBoundingClientRect();
        if (row.top < box.top + 24 || row.bottom > box.bottom - 24) {
            toc.scrollTop += row.top - box.top - box.height / 2;
        }
    };
    toc?.addEventListener('mouseleave', syncBranch);
    toc?.addEventListener('transitionend', followActive);
    const updateScrollState = () => {
        const headerH = header ? Math.ceil(header.getBoundingClientRect().height) : 0;
        const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24;
        if (progressEl && content) {
            const rect = content.getBoundingClientRect();
            const total = Math.max(1, content.offsetHeight - window.innerHeight * 0.65);
            const passed = Math.min(total, Math.max(0, -rect.top + headerH + 24));
            progressEl.style.width = `${(passed / total) * 100}%`;
        }
        if (sections.length) {
            const offset = headerH + 40;
            let active = sections[0];
            for (const s of sections) {
                if (s.el.getBoundingClientRect().top <= offset) active = s;
                else break;
            }
            if (atEnd) active = sections[sections.length - 1];
            if (active.el.id !== currentId) {
                currentId = active.el.id;
                activeLink = active.a;
                for (const s of sections) s.a.classList.toggle('is-active', s === active);
                syncBranch();
                followActive();
            }
        }
        // On narrow screens the floating buttons cover text. They leave while reading down and
        // return when scrolling up, after a jump, or at the end.
        const moved = window.scrollY - lastY;
        if (Math.abs(moved) > 6) {
            document.documentElement.classList.toggle('is-reading', moved > 0 && moved < window.innerHeight && !atEnd);
            lastY = window.scrollY;
        }
        if (backTop) backTop.classList.toggle('is-visible', window.scrollY > 420);
        if (tocOpen) tocOpen.classList.toggle('is-visible', toc.getBoundingClientRect().bottom < headerH);
    };

    // 3. Back-to-top button
    const backTop = document.createElement('button');
    backTop.type = 'button';
    backTop.className = 'back-top';
    backTop.setAttribute('aria-label', L.top);
    backTop.title = L.top;
    backTop.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
    backTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: scrollMode(window.scrollY) }));
    document.body.appendChild(backTop);

    // 3b. Contents sheet for phones and tablets, once the inline TOC has scrolled away
    let tocOpen = null;
    if (toc && tocLinks.length && typeof HTMLDialogElement === 'function') {
        const sheet = document.createElement('dialog');
        sheet.className = 'toc-sheet';
        sheet.setAttribute('aria-label', L.contents);
        const start = toc.closest('[data-sec-start]')?.dataset.secStart;
        if (start) sheet.dataset.secStart = start;

        const head = document.createElement('div');
        head.className = 'toc-sheet-head';
        head.textContent = L.contents;
        const close = document.createElement('button');
        close.type = 'button';
        close.setAttribute('aria-label', L.close);
        close.textContent = '×';
        close.addEventListener('click', () => sheet.close());
        head.appendChild(close);

        const list = toc.querySelector('.inner > ul').cloneNode(true);
        list.className = 'toc-list';
        for (const el of list.querySelectorAll('[class]')) el.removeAttribute('class');
        sheet.append(head, list);
        document.body.appendChild(sheet);

        tocOpen = document.createElement('button');
        tocOpen.type = 'button';
        tocOpen.className = 'back-top toc-open';
        tocOpen.setAttribute('aria-label', L.contents);
        tocOpen.setAttribute('aria-haspopup', 'dialog');
        tocOpen.title = L.contents;
        tocOpen.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/></svg>';
        tocOpen.addEventListener('click', () => {
            let current = null;
            for (const a of list.querySelectorAll('a')) {
                const on = a.getAttribute('href') === `#${currentId}`;
                a.toggleAttribute('aria-current', on);
                if (on) { a.setAttribute('aria-current', 'location'); current = a; }
            }
            sheet.showModal();
            if (current) {
                current.focus({ preventScroll: true });
                list.scrollTop = current.offsetTop - list.offsetTop - list.clientHeight / 2;
            }
        });
        document.body.appendChild(tocOpen);

        // The dialog itself is the click target only when the backdrop is hit.
        sheet.addEventListener('click', (event) => {
            if (event.target === sheet || event.target.closest?.('.toc-list a')) sheet.close();
        });
        desktopMq.addEventListener('change', () => sheet.close());
    }

    let ticking = false;
    const onScroll = () => {
        if (ticking) return;
        ticking = true;
        window.requestAnimationFrame(() => {
            updateScrollState();
            ticking = false;
        });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    updateScrollState();

    // 4. Code block Copy buttons
    for (const pre of document.querySelectorAll('.post-content pre')) {
        const wrap = document.createElement('div');
        wrap.className = 'code-block';
        pre.parentNode.insertBefore(wrap, pre);
        wrap.appendChild(pre);

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'copy-btn';
        btn.textContent = L.copy;
        btn.addEventListener('click', async () => {
            try {
                await copyText(pre.textContent || '');
                btn.textContent = L.copied;
                btn.classList.add('is-copied');
                window.setTimeout(() => {
                    btn.textContent = L.copy;
                    btn.classList.remove('is-copied');
                }, 1600);
            } catch (_) { /* clipboard blocked */ }
        });
        wrap.appendChild(btn);
    }

    // 5. Heading # anchor copy permalink
    for (const anchor of document.querySelectorAll('.post-content a.anchor')) {
        anchor.addEventListener('click', async () => {
            const href = anchor.getAttribute('href') || '';
            if (!href.startsWith('#')) return;
            const url = `${window.location.origin}${window.location.pathname}${href}`;
            try {
                await copyText(url);
                const prev = anchor.textContent;
                anchor.textContent = L.linkCopied;
                anchor.classList.add('is-copied');
                window.setTimeout(() => {
                    anchor.textContent = prev;
                    anchor.classList.remove('is-copied');
                }, 1400);
            } catch (_) { /* ignore */ }
        });
    }

    // 6. Figure image viewer. An image that would stay about as small as on the page (phones) or
    //    too small to read (tall figures) can open at reading size and be panned.
    const openViewer = (img, event) => {
        const viewer = document.createElement('dialog');
        viewer.className = 'lightbox';
        viewer.setAttribute('aria-label', L.viewer);

        const close = document.createElement('button');
        close.type = 'button';
        close.className = 'lightbox-close';
        close.setAttribute('aria-label', L.close);
        close.textContent = '×';

        const stage = document.createElement('div');
        stage.className = 'lightbox-stage';
        const big = document.createElement('img');
        big.src = img.currentSrc || img.src;
        big.alt = img.alt;
        stage.append(big);
        viewer.append(stage, close);

        const figcap = img.closest('figure')?.querySelector('figcaption');
        if (figcap) {
            // Copy the rendered nodes: textContent would spell each formula three times.
            const cap = document.createElement('div');
            cap.className = 'lightbox-caption';
            cap.append(...figcap.cloneNode(true).childNodes);
            for (const a of cap.querySelectorAll('a')) {
                if (/^(Open full size|查看原图)$/.test(a.textContent.trim())) a.remove();
            }
            viewer.append(cap);
        }
        document.body.append(viewer);
        viewer.showModal();

        const inline = img.getBoundingClientRect();
        let full = 0;
        let canZoom = false;
        // Centre the point the reader picked, given as fractions of the image.
        const setZoom = (on, x = 0.5, y = 0.5) => {
            viewer.classList.toggle('is-zoomed', on);
            big.style.width = on ? `${full}px` : '';
            if (!on) return;
            stage.scrollLeft = big.offsetWidth * x - stage.clientWidth / 2;
            stage.scrollTop = big.offsetHeight * y - stage.clientHeight / 2;
        };
        const pointIn = (rect, e) => [(e.clientX - rect.left) / rect.width, (e.clientY - rect.top) / rect.height];
        const start = () => {
            const fitted = big.getBoundingClientRect().width;
            // Reading size: 1000px on small screens, at most the screen width on large ones.
            full = Math.min(big.naturalWidth, Math.max(1000, window.innerWidth - 40));
            canZoom = full > fitted * 1.6;
            viewer.classList.toggle('can-zoom', canZoom);
            if (canZoom && fitted < inline.width * 1.3) setZoom(true, ...(event.detail ? pointIn(inline, event) : []));
        };
        if (big.complete && big.naturalWidth) start();
        else big.addEventListener('load', start, { once: true });

        viewer.addEventListener('click', (e) => {
            if (e.target === big && canZoom) {
                setZoom(!viewer.classList.contains('is-zoomed'), ...pointIn(big.getBoundingClientRect(), e));
            } else if (!e.target.closest('a') || e.target.closest('a[href^="#"]')) {
                viewer.close();
            }
        });
        viewer.addEventListener('close', () => viewer.remove());
    };
    for (const img of document.querySelectorAll('.post-content figure img')) {
        img.classList.add('is-zoomable');
        img.tabIndex = 0;
        img.setAttribute('role', 'button');
        img.setAttribute('aria-haspopup', 'dialog');
        img.addEventListener('click', (event) => openViewer(img, event));
        img.addEventListener('keydown', (event) => {
            if (event.key !== 'Enter' && event.key !== ' ') return;
            event.preventDefault();
            img.click();
        });
    }

    // 7. Preserve section anchor when toggling EN <-> ZH
    for (const link of document.querySelectorAll('.lang-switch a:not([aria-current])')) {
        link.addEventListener('click', () => {
            const hash = window.location.hash || (currentId ? `#${currentId}` : '');
            if (hash) {
                const base = link.getAttribute('href').split('#')[0];
                link.setAttribute('href', `${base}${hash}`);
            }
        });
    }

    // Keep a fold title in one flex item, so inline math does not pick up the gap after the label.
    for (const summary of document.querySelectorAll('.fold > summary')) {
        const title = document.createElement('span');
        title.append(...summary.childNodes);
        summary.append(title);
    }

    // 8. Self-hosted KaTeX math rendering
    if (typeof window.renderMathInElement === 'function' && content) {
        window.renderMathInElement(content, {
            delimiters: [
                { left: '$$', right: '$$', display: true },
                { left: '\\[', right: '\\]', display: true },
                { left: '$', right: '$', display: false },
                { left: '\\(', right: '\\)', display: false },
            ],
            ignoredTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code'],
            throwOnError: false,
        });
    }

    // 8b. Equation anchors (#eq-N), clickable 式 (N) / Eq. (N) jumps, and off-screen glass preview
    if (content) {
        const eqMap = new Map();
        for (const kd of content.querySelectorAll('.katex-display')) {
            const tagEl = kd.querySelector('.katex-tag, .tag');
            const line = tagEl?.parentElement;
            if (line && !line.querySelector('.katex-newline')) line.classList.add('is-numbered');
            const host = kd.closest('.eq-block') || kd;
            let num = '';
            if (tagEl) {
                const m = (tagEl.textContent || '').trim().match(/^\((\d+[a-z]?)\)$/i);
                if (m) num = m[1];
            }
            if (!num && host.id && host.id.startsWith('eq-')) {
                num = host.id.slice(3);
            }
            if (!num) continue;
            const eqId = `eq-${num}`;
            if (!host.id) host.id = eqId;
            eqMap.set(host.id, { id: host.id, label: L.eqPrefix(num), host, preview: () => [kd.cloneNode(true)] });

            if (tagEl) {
                tagEl.dataset.eqId = host.id;
                tagEl.title = `#${host.id}`;
                tagEl.addEventListener('click', async () => {
                    const url = `${window.location.origin}${window.location.pathname}#${host.id}`;
                    window.history.replaceState(null, '', `#${host.id}`);
                    try { await copyText(url); } catch (_) { /* ignore */ }
                });
            }
        }

        // Numbered statements (definition, theorem, …) use the same jump and preview.
        for (const host of content.querySelectorAll('.thm[id]')) {
            const label = host.querySelector('.thm-label');
            if (!label) continue;
            const preview = () => {
                const copy = host.cloneNode(true);
                copy.querySelector('.thm-label').remove();
                for (const el of copy.querySelectorAll('.fold, .proof')) el.remove();
                for (const el of copy.querySelectorAll('[id]')) el.removeAttribute('id');
                return Array.from(copy.children);
            };
            eqMap.set(host.id, { id: host.id, label: label.textContent.trim(), host, preview });
        }
        for (const a of content.querySelectorAll('a[href^="#thm-"]')) a.classList.add('eq-ref');

        // Progressively auto-link plain-text 式 (N) / 公式 (N) / Eq. (N) across posts when #eq-N exists
        if (eqMap.size) {
            const eqTextRe = /(?:公?式|Eqs?\.|Equations?)\s*\((\d+[a-z]?)\)/g;
            const walker = document.createTreeWalker(content, NodeFilter.SHOW_TEXT, {
                acceptNode(node) {
                    if (!node.nodeValue || !/(?:式|Eq|Equation)/.test(node.nodeValue)) return NodeFilter.FILTER_REJECT;
                    const p = node.parentElement;
                    if (!p || p.closest('a, code, pre, script, style, .katex, h1, h2, h3, h4, .ngpt-viz, .opt-viz, ol.references')) {
                        return NodeFilter.FILTER_REJECT;
                    }
                    return NodeFilter.FILTER_ACCEPT;
                },
            });
            const textNodes = [];
            let cur;
            while ((cur = walker.nextNode())) textNodes.push(cur);

            for (const tn of textNodes) {
                const text = tn.nodeValue;
                eqTextRe.lastIndex = 0;
                let match;
                let lastIdx = 0;
                let frag = null;
                while ((match = eqTextRe.exec(text)) !== null) {
                    const targetId = `eq-${match[1]}`;
                    if (!eqMap.has(targetId)) continue;
                    if (!frag) frag = document.createDocumentFragment();
                    if (match.index > lastIdx) {
                        frag.appendChild(document.createTextNode(text.slice(lastIdx, match.index)));
                    }
                    const a = document.createElement('a');
                    a.className = 'eq-ref';
                    a.href = `#${targetId}`;
                    a.textContent = match[0];
                    frag.appendChild(a);
                    lastIdx = match.index + match[0].length;
                }
                if (frag) {
                    if (lastIdx < text.length) frag.appendChild(document.createTextNode(text.slice(lastIdx)));
                    tn.parentNode.replaceChild(frag, tn);
                }
            }
        }

        const eqLinks = Array.from(content.querySelectorAll('a.eq-ref[href^="#"]'));
        if (eqLinks.length && eqMap.size) {
            const eqCard = document.createElement('aside');
            eqCard.className = 'eq-card';
            eqCard.setAttribute('role', 'dialog');
            eqCard.setAttribute('aria-label', L.eqCard);
            document.body.appendChild(eqCard);

            let eqHighlightTimer = null;
            let eqHideTimer = null;
            let activeEqLink = null;
            let eqOpenScrollY = 0;

            const clearEqHide = () => {
                if (eqHideTimer) {
                    window.clearTimeout(eqHideTimer);
                    eqHideTimer = null;
                }
            };

            const clearPeeks = () => {
                for (const el of content.querySelectorAll('.is-eq-peek')) el.classList.remove('is-eq-peek');
            };

            const closeEqCard = () => {
                clearEqHide();
                clearPeeks();
                if (activeEqLink) {
                    activeEqLink.classList.remove('is-active');
                    activeEqLink = null;
                }
                eqCard.classList.remove('is-open');
            };

            const highlightEquation = (host) => {
                for (const el of content.querySelectorAll('.is-eq-highlighted')) el.classList.remove('is-eq-highlighted');
                void host.offsetWidth;
                host.classList.add('is-eq-highlighted');
                if (eqHighlightTimer) window.clearTimeout(eqHighlightTimer);
                eqHighlightTimer = window.setTimeout(() => host.classList.remove('is-eq-highlighted'), 2400);
            };

            const jumpToEquation = (eqId) => {
                const entry = eqMap.get(eqId);
                if (!entry) return;
                closeEqCard();
                openFolds(entry.host);
                const behavior = scrollMode(entry.host.getBoundingClientRect().top);
                entry.host.scrollIntoView({ behavior, block: 'center' });
                window.history.pushState(null, '', `#${eqId}`);
                highlightEquation(entry.host);
                window.setTimeout(() => {
                    if (!isEqVisible(entry.host)) {
                        entry.host.scrollIntoView({ behavior, block: 'center' });
                    }
                    highlightEquation(entry.host);
                }, 550);
            };

            const positionEqCard = (trigger) => {
                const rect = trigger.getBoundingClientRect();
                const cw = eqCard.offsetWidth;
                const ch = eqCard.offsetHeight;
                const gap = 8;
                const pad = 12;
                const topPad = (header ? Math.ceil(header.getBoundingClientRect().height) : 0) + pad;

                let top = rect.top - gap - ch;
                if (top < topPad) {
                    top = Math.min(rect.bottom + gap, Math.max(topPad, window.innerHeight - ch - pad));
                }
                const left = Math.min(
                    Math.max(pad, window.innerWidth - cw - pad),
                    Math.max(pad, rect.left + rect.width / 2 - cw / 2),
                );
                eqCard.style.left = `${Math.round(left)}px`;
                eqCard.style.top = `${Math.round(top)}px`;
            };

            const isEqVisible = (host) => {
                const r = host.getBoundingClientRect();
                const topBound = (header ? Math.ceil(header.getBoundingClientRect().height) : 0) + 12;
                return r.top >= topBound && r.bottom <= window.innerHeight - 16;
            };

            const previewEquation = (trigger) => {
                if (window.matchMedia('(hover: none) and (pointer: coarse)').matches) return;
                const eqId = (trigger.getAttribute('href') || '').slice(1);
                const entry = eqMap.get(eqId);
                if (!entry) return;
                clearEqHide();
                clearPeeks();

                if (isEqVisible(entry.host)) {
                    eqCard.classList.remove('is-open');
                    entry.host.classList.add('is-eq-peek');
                    return;
                }

                if (activeEqLink && activeEqLink !== trigger) activeEqLink.classList.remove('is-active');
                activeEqLink = trigger;
                activeEqLink.classList.add('is-active');
                eqOpenScrollY = window.scrollY;

                eqCard.textContent = '';
                const head = document.createElement('div');
                head.className = 'eq-card-head';
                const badge = document.createElement('span');
                badge.className = 'eq-card-badge';
                badge.textContent = entry.label;
                head.appendChild(badge);

                const jump = document.createElement('a');
                jump.className = 'eq-card-jump';
                jump.href = `#${entry.id}`;
                jump.textContent = L.jumpEq;
                jump.addEventListener('click', (ev) => {
                    ev.preventDefault();
                    jumpToEquation(entry.id);
                });
                head.appendChild(jump);
                eqCard.appendChild(head);

                const body = document.createElement('div');
                body.className = 'eq-card-body';
                body.append(...entry.preview());
                eqCard.appendChild(body);

                eqCard.classList.add('is-open');
                positionEqCard(trigger);
            };

            const scheduleEqClose = () => {
                clearEqHide();
                clearPeeks();
                eqHideTimer = window.setTimeout(closeEqCard, 150);
            };

            for (const a of eqLinks) {
                const eqId = (a.getAttribute('href') || '').slice(1);
                if (!eqMap.has(eqId)) continue;
                a.addEventListener('click', (ev) => {
                    ev.preventDefault();
                    jumpToEquation(eqId);
                });
                a.addEventListener('mouseenter', () => previewEquation(a));
                a.addEventListener('mouseleave', scheduleEqClose);
                a.addEventListener('focus', () => previewEquation(a));
                a.addEventListener('blur', scheduleEqClose);
            }

            eqCard.addEventListener('mouseenter', clearEqHide);
            eqCard.addEventListener('mouseleave', scheduleEqClose);
            window.addEventListener('scroll', () => {
                if (eqCard.classList.contains('is-open') && Math.abs(window.scrollY - eqOpenScrollY) > 36) {
                    closeEqCard();
                }
            }, { passive: true });
        }

        const initEq = eqMap.get(window.location.hash.slice(1));
        if (initEq) {
            window.requestAnimationFrame(() => {
                initEq.host.classList.add('is-eq-highlighted');
                window.setTimeout(() => initEq.host.classList.remove('is-eq-highlighted'), 2400);
            });
        }
    }

    // 8c. Keep short inline groups together without measuring the rendered page.
    if (content) {
        const skip = 'pre, script, style, textarea, svg, .katex-display, .pflow, .ngpt-viz, .opt-viz, .nowrap-tail, .inline-tail';
        const punctuation = /^[。，；：！？）、】》」』”’.,;:!?)\]]+/;
        for (const el of content.querySelectorAll('.katex, code, a.eq-ref, a.cite')) {
            if (el.closest(skip) || el.parentElement.closest('code, .katex, .cite')) continue;
            // Leave long snippets and equations free to break at their own opportunities.
            const label = el.querySelector('.katex-html') || el;
            if (label.textContent.length > 24) continue;
            let start = el;
            while (!start.previousSibling && !start.nextSibling && start.parentElement !== content &&
                   start.parentElement.matches('span:not([class]), a, strong, em')) {
                start = start.parentElement;
            }
            const previous = start.previousSibling;
            const bindTitle = el.matches('a.cite') && previous?.matches?.('strong, em, a') &&
                previous.textContent.length <= 20;
            let end = start;
            if (bindTitle) start = previous;
            while (end.nextSibling?.matches?.('a.cite')) end = end.nextSibling;
            const next = end.nextSibling;
            const marks = next?.nodeValue?.match(punctuation);
            const prefix = start.previousSibling;
            const opening = prefix?.nodeType === Node.TEXT_NODE && /[（【《「『“(]$/.test(prefix.data);
            // A citation also holds on to the word before it, so it never starts a line.
            const word = el.matches('a.cite') && !bindTitle && prefix?.nodeType === Node.TEXT_NODE && prefix.data.match(
                /(?:[\u3400-\u9fff]{1,2}|[^\s\u3000-\u9fff\uff00-\uffef]+)[”’）】》」』]*[ \u00a0]?$/);
            const held = opening ? 1 : word && word[0].length <= 26 ? word[0].length : 0;
            if (!marks && !held && start === end) continue;
            if (held) start = prefix.length === held ? prefix : prefix.splitText(prefix.length - held);

            // Move the existing nodes so links and event listeners stay intact.
            const group = document.createElement('span');
            group.className = 'inline-tail';
            start.before(group);
            if (marks) {
                if (marks[0].length < next.length) next.splitText(marks[0].length);
                end = next;
            }
            while (group.nextSibling !== end) group.append(group.nextSibling);
            group.append(end);
        }

        // Chinese has no italics; browsers would slant the glyphs.
        for (const em of content.querySelectorAll('em')) {
            if (/[\u3400-\u9fff]/.test(em.textContent)) em.classList.add('em-cjk');
        }

        // Break Chinese section titles, and their entries in the contents, between words.
        if (isZh && typeof Intl.Segmenter === 'function') {
            const words = new Intl.Segmenter('zh', { granularity: 'word' });
            const titles = '.post-content h2[id], .post-content h3[id], .toc a, .toc-list a';
            for (const title of document.querySelectorAll(titles)) {
                for (const node of Array.from(title.childNodes)) {
                    if (node.nodeType !== Node.TEXT_NODE) continue;
                    node.replaceWith(...Array.from(words.segment(node.data), ({ segment }) => {
                        if (!/^[\u3400-\u9fff]{2,}$/.test(segment)) return segment;
                        const span = document.createElement('span');
                        span.className = 'nowrap-tail';
                        span.textContent = segment;
                        return span;
                    }));
                }
            }
        }

        // Count visible characters only. KaTeX also carries a duplicate MathML tree.
        for (const cell of content.querySelectorAll('tbody > tr > td:first-child')) {
            if (cell.closest(skip) || cell.querySelector('br, p, ul, ol, pre, table, .katex-display')) continue;
            let label = cell.textContent;
            for (const math of cell.querySelectorAll('.katex-mathml')) label = label.replace(math.textContent, '');
            const length = label.trim().replace(/\s+/g, ' ').replace(/[\u3000-\u9fff\uff01-\uff60]/g, 'xx').length;
            if (length && length <= 24) cell.classList.add('row-label');
        }

        // Walk nested emphasis and table cells once, pruning math, code and widgets.
        const walker = document.createTreeWalker(content, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
            acceptNode(node) {
                if (node.nodeType === Node.ELEMENT_NODE) {
                    return node.matches(skip + ', code, .katex, .cite, .eq-ref')
                        ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP;
                }
                return node.parentElement.closest('p, li, figcaption, td, th')
                    ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
            },
        });
        const texts = [];
        for (let node = walker.nextNode(); node; node = walker.nextNode()) texts.push(node);

        // Only replace existing spaces. Keep unspaced Chinese quantities and short
        // endings together with spans so copying/searching adds no hidden characters.
        const unitSpace = /(\b\d+(?:,\d{3})*(?:\.\d+)?[km]?) +(?=(?:tok(?:ens?)?|fps|px|ms|s|[kmg]?hz|[kmgt]?b|frames?|steps?|rounds?)\b|[轮步秒帧张次倍个层])/gi;
        const interval = /\b\d+(?:\.\d+)?%?[–~]\d+(?:\.\d+)?%?(?:\u00a0(?:[a-zA-Z]+|[轮步秒帧张次倍个层]))?/;
        const quantity = /\b\d{1,7}(?:\.\d+)?[轮步秒帧张次倍个层]/;
        const note = /（(?:[\u3400-\u9fff]{1,6}|[+~≈]?\d+(?:\.\d+)?[kKmM]?[ \u00a0]?[\u3400-\u9fff]{1,3})）/;
        const tail = /[\u3400-\u9fff]{2}(?:[）】》」』”’)]+|(?=[。！？]|[，；：、]*\s*$))/;
        const prose = new RegExp([interval.source, quantity.source, tail.source].join('|'), 'g');
        const table = new RegExp([note.source, prose.source].join('|'), 'g');
        for (const node of texts) {
            const text = node.data.replace(unitSpace, '$1\u00a0');
            if (text !== node.data) node.data = text;
            if (!/[\u3400-\u9fff–~]/.test(text)) continue;
            const pattern = node.parentElement.closest('td, th') ? table : prose;
            const matches = Array.from(text.matchAll(pattern));
            // Split from the right so offsets in the original text remain valid.
            for (const match of matches.reverse()) {
                // A text node may end in the middle of a sentence (e.g. before emphasis).
                const end = match.index + match[0].length;
                if (end === text.length && node.nextSibling && !node.nextSibling.matches?.('br, .cell-note') &&
                    /^[\u3400-\u9fff]{2}$/.test(match[0])) continue;
                if (end < node.length) node.splitText(end);
                const part = match.index ? node.splitText(match.index) : node;
                const span = document.createElement('span');
                span.className = 'nowrap-tail';
                part.before(span);
                span.append(part);
            }
        }
    }

    // 8d. Folds: open for in-page links and printing
    if (content) {
        const openHashTarget = () => {
            const el = document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
            if (!el?.closest('details.fold:not([open])')) return;
            openFolds(el);
            el.scrollIntoView({ block: 'center' });
        };
        window.addEventListener('hashchange', openHashTarget);
        openHashTarget();

        let printed = [];
        window.addEventListener('beforeprint', () => {
            printed = Array.from(content.querySelectorAll('details.fold:not([open])'));
            for (const fold of printed) fold.open = true;
        });
        window.addEventListener('afterprint', () => {
            for (const fold of printed) fold.open = false;
        });
    }

    // 8e. Code, tables and equations sit in the reading column and widen like figures only when they
    //     do not fit; equations may also shrink by up to 10%. Fade the cut edge of what still scrolls.
    if (content && typeof ResizeObserver === 'function') {
        const wide = Array.from(content.querySelectorAll('.table-wrap, .katex-display'));
        const markCut = (els) => {
            const state = els.map((el) => [el, el.scrollLeft, el.scrollWidth - el.clientWidth]);
            for (const [el, left, max] of state) {
                el.classList.toggle('is-cut-left', max > 4 && left > 4);
                el.classList.toggle('is-cut-right', max > 4 && left < max - 4);
            }
        };
        const watcher = new ResizeObserver((entries) => markCut(entries.map((entry) => entry.target)));
        for (const el of wide) {
            watcher.observe(el);
            el.addEventListener('scroll', () => markCut([el]), { passive: true });
        }
        const equations = wide.filter((el) => el.matches('.katex-display'));
        const inColumn = new Set(equations.filter((el) =>
            !el.closest('li, td, figure, blockquote, .callout, .fold, .thm')));
        const blocks = Array.from(content.querySelectorAll(':scope > .code-block > pre, :scope > .table-wrap'));
        for (const el of blocks) inColumn.add(el);
        let fitted = [];
        const fitWide = () => {
            for (const el of fitted) {
                el.classList.remove('is-wide');
                el.style.removeProperty('--fit');
            }
            // Read every natural width in one layout, then decide by arithmetic.
            const ruler = document.createElement('i');
            ruler.style.cssText = 'position:absolute;width:var(--outset)';
            content.append(ruler);
            const outset = ruler.offsetWidth;
            const sizes = [...equations, ...blocks].map((el) => [el, el.scrollWidth, el.clientWidth]);
            ruler.remove();
            fitted = [];
            for (const [el, need, have] of sizes) {
                if (need - have <= 1) continue;
                const room = have + (inColumn.has(el) ? outset * 2 : 0);
                const fit = room / need - 0.004;
                const box = el.closest('.code-block') || el;
                box.classList.toggle('is-wide', room > have);
                if (box.matches('.katex-display') && fit < 1 && fit >= 0.9) box.style.setProperty('--fit', fit.toFixed(3));
                fitted.push(box);
            }
            window.requestAnimationFrame(() => markCut(wide));
        };
        // Formula widths are final only once the KaTeX fonts are in, so wait for a pending load.
        let columnWidth = 0;
        new ResizeObserver(() => {
            if (content.clientWidth === columnWidth) return;
            columnWidth = content.clientWidth;
            if (document.fonts.status !== 'loading') fitWide();
        }).observe(content);
        document.fonts.addEventListener('loadingdone', fitWide);
        // Equations in a closed fold have no size until it opens.
        content.addEventListener('toggle', (event) => { if (event.target.matches('.fold')) fitWide(); }, true);
    }

    // 9. Inline citation hover cards & direct source access
    const citeLinks = content
        ? Array.from(content.querySelectorAll('a.cite[href^="#ref-"]'))
        : [];
    if (citeLinks.length) {
        const cleanText = (s) => (s || '').replace(/\s+/g, ' ').trim();
        const refMap = new Map();

        for (const li of content.querySelectorAll('ol.references > li[id^="ref-"]')) {
            const id = li.id;
            const num = id.replace(/^ref-/, '');
            const brief = cleanText(li.getAttribute('data-brief') || '');
            const anchors = Array.from(li.querySelectorAll('a[href]'));
            const anchor = anchors.find((a) => /^https?:\/\//i.test(a.getAttribute('href') || '')) || anchors[0] || null;
            const url = anchor ? anchor.getAttribute('href') : '';

            let source = cleanText(li.getAttribute('data-source') || '');
            if (!source && url) {
                const arxivMatch = url.match(/arxiv\.org\/abs\/([^/?#]+)/i);
                if (arxivMatch) {
                    source = `arXiv:${arxivMatch[1]}`;
                } else {
                    try {
                        source = new URL(url, window.location.href).hostname.replace(/^www\./, '');
                    } catch (_) {
                        source = L.refLabel;
                    }
                }
            }
            if (!source) source = L.refLabel;

            let title = cleanText(li.getAttribute('data-title') || '');
            let meta = '';
            if (title) {
                meta = cleanText(li.textContent);
            } else if (anchor) {
                title = cleanText(anchor.textContent);
                const clone = li.cloneNode(true);
                const idx = anchors.indexOf(anchor);
                const cloneAnchor = idx >= 0 ? clone.querySelectorAll('a[href]')[idx] : null;
                if (cloneAnchor) cloneAnchor.remove();
                meta = cleanText(clone.textContent)
                    .replace(/\.\s*\./g, '.')
                    .replace(/\s+([.,;:，。；：])/g, '$1')
                    .replace(/^[.,;:，。：\s]+/, '')
                    .trim();
            } else {
                const full = cleanText(li.textContent);
                const split = full.match(/^(.{4,90}?)(?:：\s*|\.\s+)(.+)$/);
                if (split) {
                    title = cleanText(split[1]);
                    meta = cleanText(split[2]);
                } else {
                    title = full;
                }
            }

            refMap.set(id, { id, num, url, source, title, meta, brief });
        }

        const card = document.createElement('aside');
        card.className = 'cite-card';
        card.setAttribute('role', 'dialog');
        card.setAttribute('aria-label', L.citeCard);
        document.body.appendChild(card);

        let activeTrigger = null;
        let hideTimer = null;
        let highlightTimer = null;
        let lastPointerType = '';
        let isDemoPinned = false;
        let openScrollY = 0;

        const clearTimers = () => {
            if (hideTimer) {
                window.clearTimeout(hideTimer);
                hideTimer = null;
            }
        };

        const closeCard = () => {
            clearTimers();
            isDemoPinned = false;
            if (activeTrigger) {
                activeTrigger.classList.remove('is-active');
                activeTrigger = null;
            }
            card.classList.remove('is-open');
        };

        const jumpToRef = (refId) => {
            closeCard();
            const target = document.getElementById(refId);
            if (!target) return;
            target.scrollIntoView({ behavior: scrollMode(target.getBoundingClientRect().top), block: 'center' });
            for (const item of content.querySelectorAll('ol.references > li.is-highlighted')) {
                item.classList.remove('is-highlighted');
            }
            void target.offsetWidth;
            target.classList.add('is-highlighted');
            if (highlightTimer) window.clearTimeout(highlightTimer);
            highlightTimer = window.setTimeout(() => {
                target.classList.remove('is-highlighted');
            }, 2400);
        };

        const renderCard = (ref) => {
            card.textContent = '';

            const head = document.createElement('div');
            head.className = 'cite-card-head';

            const num = document.createElement('span');
            num.className = 'cite-card-num';
            num.textContent = `[${ref.num}]`;
            head.appendChild(num);

            const src = document.createElement('span');
            src.className = 'cite-card-source';
            src.textContent = ref.source;
            head.appendChild(src);

            const closeBtn = document.createElement('button');
            closeBtn.type = 'button';
            closeBtn.className = 'cite-card-close';
            closeBtn.setAttribute('aria-label', L.close);
            closeBtn.textContent = '×';
            closeBtn.addEventListener('click', (event) => {
                event.preventDefault();
                event.stopPropagation();
                closeCard();
            });
            head.appendChild(closeBtn);
            card.appendChild(head);

            if (ref.url) {
                const titleLink = document.createElement('a');
                titleLink.className = 'cite-card-title';
                titleLink.href = ref.url;
                titleLink.target = '_blank';
                titleLink.rel = 'noopener';
                titleLink.textContent = ref.title;
                card.appendChild(titleLink);
            } else {
                const titleDiv = document.createElement('div');
                titleDiv.className = 'cite-card-title';
                titleDiv.textContent = ref.title;
                card.appendChild(titleDiv);
            }

            if (ref.meta) {
                const metaEl = document.createElement('p');
                metaEl.className = 'cite-card-meta';
                metaEl.textContent = ref.meta;
                card.appendChild(metaEl);
            }

            if (ref.brief) {
                const briefEl = document.createElement('p');
                briefEl.className = 'cite-card-brief';
                briefEl.textContent = ref.brief;
                card.appendChild(briefEl);
            }

            const foot = document.createElement('div');
            foot.className = 'cite-card-foot';

            if (ref.url) {
                const openLink = document.createElement('a');
                openLink.className = 'cite-card-open';
                openLink.href = ref.url;
                openLink.target = '_blank';
                openLink.rel = 'noopener';
                openLink.textContent = L.openSource;
                foot.appendChild(openLink);
            }

            const jumpLink = document.createElement('a');
            jumpLink.className = 'cite-card-jump';
            jumpLink.href = `#${ref.id}`;
            jumpLink.textContent = L.jumpRef;
            jumpLink.addEventListener('click', (event) => {
                event.preventDefault();
                jumpToRef(ref.id);
            });
            foot.appendChild(jumpLink);
            card.appendChild(foot);
        };

        const positionCard = (trigger) => {
            if (window.innerWidth <= 768) {
                card.style.left = '';
                card.style.top = '';
                return;
            }
            const rect = trigger.getBoundingClientRect();
            const cw = card.offsetWidth;
            const ch = card.offsetHeight;
            const gap = 8;
            const pad = 12;
            const topPad = (header ? Math.ceil(header.getBoundingClientRect().height) : 0) + pad;

            let top = rect.bottom + gap;
            if (top + ch > window.innerHeight - pad && rect.top - gap - ch >= topPad) {
                top = rect.top - gap - ch;
            } else {
                top = Math.min(Math.max(topPad, top), Math.max(topPad, window.innerHeight - ch - pad));
            }
            const left = Math.min(
                Math.max(pad, window.innerWidth - cw - pad),
                Math.max(pad, rect.left - cw * 0.18),
            );
            card.style.left = `${Math.round(left)}px`;
            card.style.top = `${Math.round(top)}px`;
        };

        const openCard = (trigger, pinDemo = false) => {
            const ref = refMap.get(trigger.dataset.ref || '');
            if (!ref) return;
            clearTimers();
            if (activeTrigger && activeTrigger !== trigger) {
                activeTrigger.classList.remove('is-active');
            }
            activeTrigger = trigger;
            activeTrigger.classList.add('is-active');
            isDemoPinned = pinDemo;
            openScrollY = window.scrollY;
            renderCard(ref);
            card.classList.add('is-open');
            positionCard(trigger);
        };

        const scheduleClose = () => {
            if (isDemoPinned) return;
            clearTimers();
            hideTimer = window.setTimeout(closeCard, 160);
        };

        const isCoarsePointer = () => window.matchMedia('(hover: none) and (pointer: coarse)').matches;

        for (const a of citeLinks) {
            const refId = (a.getAttribute('href') || '').slice(1);
            const ref = refMap.get(refId);
            if (!ref) continue;
            a.dataset.ref = refId;
            a.setAttribute('aria-haspopup', 'dialog');
            if (ref.url) {
                a.setAttribute('href', ref.url);
                a.setAttribute('target', '_blank');
                a.setAttribute('rel', 'noopener');
            }

            a.addEventListener('pointerdown', (event) => {
                lastPointerType = event.pointerType || '';
            });
            a.addEventListener('mouseenter', () => openCard(a));
            a.addEventListener('focus', () => openCard(a));
            a.addEventListener('mouseleave', scheduleClose);
            a.addEventListener('blur', () => {
                window.setTimeout(() => {
                    if (!card.contains(document.activeElement) && document.activeElement !== a && !isDemoPinned) {
                        closeCard();
                    }
                }, 100);
            });
            a.addEventListener('click', (event) => {
                if (lastPointerType === 'touch' || isCoarsePointer()) {
                    event.preventDefault();
                    if (activeTrigger === a && card.classList.contains('is-open')) closeCard();
                    else openCard(a);
                } else if (!ref.url) {
                    event.preventDefault();
                    jumpToRef(ref.id);
                }
            });
        }

        card.addEventListener('mouseenter', clearTimers);
        card.addEventListener('mouseleave', scheduleClose);

        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && card.classList.contains('is-open')) closeCard();
        });
        document.addEventListener('click', (event) => {
            if (!card.classList.contains('is-open')) return;
            if (card.contains(event.target)) return;
            if (event.target instanceof Element && event.target.closest('a.cite')) return;
            closeCard();
        });
        window.addEventListener('resize', () => {
            if (activeTrigger && card.classList.contains('is-open')) positionCard(activeTrigger);
        }, { passive: true });
        window.addEventListener('scroll', () => {
            if (!activeTrigger || !card.classList.contains('is-open') || isDemoPinned) return;
            if (Math.abs(window.scrollY - openScrollY) > 40) closeCard();
            else positionCard(activeTrigger);
        }, { passive: true });

        const demoParam = new URLSearchParams(window.location.search).get('cite_demo');
        if (demoParam && /^[1-9]\d*$/.test(demoParam)) {
            const target = citeLinks.find((el) => el.dataset.ref === `ref-${demoParam}`) || citeLinks[0];
            if (target) {
                const showDemo = () => {
                    const r = target.getBoundingClientRect();
                    if (r.top < 72 || r.bottom > window.innerHeight - 180) {
                        const targetTop = window.scrollY + r.top - Math.max(96, window.innerHeight * 0.28);
                        window.scrollTo({ top: Math.max(0, targetTop), behavior: 'instant' });
                    }
                    openCard(target, true);
                };
                if (document.readyState === 'complete') window.requestAnimationFrame(showDemo);
                else window.addEventListener('load', () => window.requestAnimationFrame(showDemo), { once: true });
            }
        }
    }

    // 10. End-of-article Appreciate Button (MIT widget by Medhat Dawoud,
    //     https://github.com/medhatdawoud/appreciate-button, Copyright (c) 2026 Medhat Dawoud)
    //     bridged to the public OpenHeart counter API (https://api.oh.dddddddddzzzz.org).
    if (content && typeof customElements !== 'undefined') {
        const slugMatch = window.location.pathname.match(/\/blogs\/([^/]+)(?:\/|$)/);
        const slug = slugMatch ? decodeURIComponent(slugMatch[1]) : '';
        if (slug && slug !== 'example' && slug !== 'zh' && !slug.endsWith('.html')) {
            const AppreciateButton=(()=>{var S=Object.defineProperty;var Pt=Object.getOwnPropertyDescriptor;var Et=Object.getOwnPropertyNames;var _t=Object.prototype.hasOwnProperty;var Mt=(t,n,e)=>n in t?S(t,n,{enumerable:!0,configurable:!0,writable:!0,value:e}):t[n]=e;var Bt=(t,n)=>{for(var e in n)S(t,e,{get:n[e],enumerable:!0})},Lt=(t,n,e,i)=>{if(n&&typeof n=="object"||typeof n=="function")for(let r of Et(n))!_t.call(t,r)&&r!==e&&S(t,r,{get:()=>n[r],enumerable:!(i=Pt(n,r))||i.enumerable});return t};var Rt=t=>Lt(S({},"__esModule",{value:!0}),t);var a=(t,n,e)=>Mt(t,typeof n!="symbol"?n+"":n,e);var ae={};Bt(ae,{ApiClient:()=>g,ApiError:()=>d,AppreciateButton:()=>p,BURST_MS:()=>J,BURST_PARTICLES:()=>L,PULSE_MS:()=>B,ROLL_MS:()=>y,TAG_NAME:()=>Tt,THANKS_MS:()=>K,apiBaseFromScriptSrc:()=>I,autoMount:()=>N,define:()=>Q,getDefaultApi:()=>wt,mount:()=>oe,setDefaultApi:()=>R,stateIcon:()=>At});var d=class extends Error{constructor(e,i,r,o){super(r);a(this,"status");a(this,"code");a(this,"retryAfter");this.name="ApiError",this.status=e,this.code=i,this.retryAfter=o}};function It(t){let n=Number(t.headers.get("retry-after"));return Number.isFinite(n)&&n>=0?n:void 0}async function Nt(t){try{let n=await t.json();return typeof n=="object"&&n!==null?n:{}}catch{return{}}}var g=class{constructor(n,e){a(this,"base");this.base=`${n.replace(/\/+$/,"")}/v1/buttons/${encodeURIComponent(e)}`}getConfig(){return this.request(`${this.base}/config`)}getState(n){let e=new URLSearchParams({item:n});return this.request(`${this.base}/state?${e.toString()}`)}click(n){return this.request(`${this.base}/click`,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({item:n})})}async request(n,e={}){let i;try{i=await fetch(n,{...e,mode:"cors",credentials:"omit"})}catch{throw new d(0,"network_error",`Could not reach ${n}`)}if(!i.ok){let r=await Nt(i);throw new d(i.status,typeof r.error=="string"?r.error:"request_failed",typeof r.message=="string"?r.message:`Request failed with status ${i.status}`,It(i))}return await i.json()}};function tt(t){let{viewBox:n,box:e,bbox:i,strokeWidth:r}=t;if(n.width<=0||n.height<=0||e.width<=0||e.height<=0||!(i.height>0))return null;let o=Math.min(e.width/n.width,e.height/n.height),s=(e.height-n.height*o)/2,l=Math.max(0,r)/2,u=Math.max(n.y,i.y-l),c=Math.min(n.y+n.height,i.y+i.height+l);if(c<=u)return null;let h=s+(u-n.y)*o,m=s+(c-n.y)*o;return{top:$(h/e.height*100),bottom:$(100-m/e.height*100)}}function et(t,n){if(t<=0)return 100;let{top:e,bottom:i}=n??{top:0,bottom:0},r=100-e-i;return $(e+r*(1-Math.min(100,t)/100))}function $(t){return Math.round(t*100)/100}var $t=new Set(["script","foreignobject","iframe","embed","object","set"]),zt=/^\s*(javascript:|data:\s*text\/html)/i,x="data-appreciate-button-style";function Ot(t){return t.replace(/<[^>]+>/g,n=>n.replace(/(\s)style(\s*=)/gi,`$1${x}$2`))}function Dt(t){for(let n of[t,...Array.from(t.querySelectorAll(`[${x}]`))]){let e=n.getAttribute(x);e!==null&&(n.removeAttribute(x),n.style.cssText=e)}}function f(t,n=document){let e;try{e=new DOMParser().parseFromString(Ot(t),"image/svg+xml")}catch{return null}let i=e.documentElement;if(i===null||i.localName!=="svg"||e.getElementsByTagName("parsererror").length>0)return null;for(let o of[i,...Array.from(i.querySelectorAll("*"))]){if($t.has(o.localName.toLowerCase())){o.remove();continue}for(let s of Array.from(o.attributes)){let l=s.name.toLowerCase();(l.startsWith("on")||l.endsWith("href")&&zt.test(s.value))&&o.removeAttribute(s.name)}}let r=n.importNode(i,!0);return Dt(r),r.setAttribute("aria-hidden","true"),r.setAttribute("focusable","false"),r}function it(t,n){return n?"clicked":t?.maxed?"full":"default"}function z(t){return t!==null&&!t.maxed}function rt(t){return t===null||t.maxClicks<=0?0:Math.min(100,Math.max(0,Math.round(100*t.visitorCount/t.maxClicks)))}var nt=10;function ot(t){if(t===null||t.maxClicks<=0||t.visitorCount<=0)return 0;let n=Math.min(1,t.visitorCount/t.maxClicks);return Math.round(nt+(100-nt)*n)}function O(t){if(t.maxed)return t;let n=t.visitorCount+1,e=Math.max(t.maxClicks-n,0);return{...t,totalCount:t.totalCount+1,visitorCount:n,visitorRemaining:e,maxed:e===0}}var H=new Set,at=!1;function D(){for(let t of H)t()}function Ht(){at=!0;let t=window.navigation;if(t!==void 0&&typeof t.addEventListener=="function"){t.addEventListener("currententrychange",D);return}for(let n of["pushState","replaceState"]){let e=history[n];history[n]=function(...i){e.apply(this,i),D()}}window.addEventListener("popstate",D)}function st(t){return at||Ht(),H.add(t),()=>{H.delete(t)}}var U;function Ut(){if(U!==void 0)return U;let t=typeof window>"u"?{}:window,n=t.AudioContext??t.webkitAudioContext,e;try{e=n===void 0?null:new n}catch{e=null}return U=e,e}function q(t){let n=Ut();if(n!==null)try{n.state==="suspended"&&n.resume();let e=n.currentTime;for(let i of t){let r=e+i.at,o=r+i.length,s=n.createOscillator(),l=n.createGain();s.type=i.type,s.frequency.setValueAtTime(i.from,r),s.frequency.exponentialRampToValueAtTime(i.to,r+i.length*.5),l.gain.setValueAtTime(1e-4,r),l.gain.exponentialRampToValueAtTime(i.volume,r+.005),l.gain.exponentialRampToValueAtTime(1e-4,o),s.connect(l).connect(n.destination),s.start(r),s.stop(o+.02)}}catch{}}var w=520,lt=360;function ut(t){let n=w+lt*Math.min(1,Math.max(0,t));q([{at:0,from:n,to:n*1.5,length:.09,volume:.12,type:"triangle"}])}function ct(){let t=w+lt;q([{at:0,from:t,to:t,length:.16,volume:.1,type:"sine"},{at:.07,from:t*1.5,to:t*1.5,length:.22,volume:.1,type:"sine"}])}function dt(){q([{at:0,from:w*.75,to:w,length:.07,volume:.06,type:"triangle"}])}var qt=3,Gt=500,Vt=1e4;function jt(t){return t instanceof d&&(t.status===0||t.status===429||t.status>=500)}function Wt(t,n,e=Math.random){let i=t instanceof d?t.retryAfter:void 0,r=i!==void 0?i*1e3:1e3*2**n*(.8+.4*e());return Math.min(Vt,Math.max(Gt,Math.round(r)))}async function G(t,n){for(let e=0;;e+=1)try{return await t()}catch(i){if(e>=qt||!jt(i)||n()||(await new Promise(r=>setTimeout(r,Wt(i,e))),n()))throw i}}var Ft="appreciate-button:counts:";function A(){try{return globalThis.localStorage??null}catch{return null}}function ht(t,n){return`${Ft}${t}:${n}`}function Yt(t){if(typeof t!="object"||t===null)return!1;let n=t;return typeof n.totalCount=="number"&&typeof n.maxClicks=="number"&&typeof n.visitorCount=="number"&&typeof n.visitorRemaining=="number"&&typeof n.maxed=="boolean"}function ft(t,n,e=A()){if(e===null)return null;try{let i=e.getItem(ht(t,n));if(i===null)return null;let r=JSON.parse(i);return Yt(r)?r:null}catch{return null}}function V(t,n,e,i=A()){if(i!==null)try{i.setItem(ht(t,n),JSON.stringify(e))}catch{}}var Xt="appreciate-button:config:";function mt(t){return`${Xt}${t}`}var Jt=["default","hover","clicked","full"];function pt(t){if(typeof t!="object"||t===null)return!1;let n=t;return Jt.every(e=>typeof n[e]=="string")}function Kt(t){if(typeof t!="object"||t===null)return!1;let n=t;return typeof n.maxClicks=="number"&&typeof n.svgSource=="string"&&pt(n.colors)&&(n.svgSources===void 0||pt(n.svgSources))&&(n.urlNormalization==="pathname"||n.urlNormalization==="full")}function gt(t,n=A()){if(n===null)return null;try{let e=n.getItem(mt(t));if(e===null)return null;let i=JSON.parse(e);return Kt(i)?i:null}catch{return null}}function vt(t,n,e=A()){if(e!==null)try{e.setItem(mt(t),JSON.stringify(n))}catch{}}var B=350,J=450,y=320,K=1500,T=8,P=.08,bt=.35,Y=.6,b=.55,X=.3,L=5,Zt={right:0,bottom:Math.PI/2,left:Math.PI,top:-Math.PI/2},xt=["default","hover","clicked","full"],_={default:.45,hover:.6},M="defs, defs *, mask *, clipPath *, pattern *, marker *, symbol *",yt=.3,Ct=`
/* inline-flex, not inline-block: no line box, so no room left under the
   button for descenders, and the host ends where the button does. */
:host { display: inline-flex; line-height: 1; position: relative; }
:host([hidden]) { display: none; }
button {
  all: unset;
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  gap: calc(var(--appreciate-size, 1.5em) / 2);
  cursor: pointer;
  font: inherit;
  color: inherit;
  -webkit-tap-highlight-color: transparent;
  /* Quick taps are clicks: no double-tap zoom on phones, and no selecting
     the count or opening a callout when it is tapped repeatedly. */
  touch-action: manipulation;
  -webkit-user-select: none;
  user-select: none;
  -webkit-touch-callout: none;
}
button:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; border-radius: 4px; }
button:disabled { cursor: default; }
/* Read-only takes no pointer events at all, the element included: the pointer
   goes straight to whatever holds it, such as a link around a post card, for
   clicks, hover and the cursor alike. */
:host([data-readonly]:not([data-readonly="false"])) { pointer-events: none; }
:host([data-count="left"]) button { flex-direction: row-reverse; }
:host([data-count="top"]) button {
  flex-direction: column-reverse;
  gap: calc(var(--appreciate-size, 1.5em) / 4);
}
:host([data-count="bottom"]) button {
  flex-direction: column;
  gap: calc(var(--appreciate-size, 1.5em) / 4);
}
:host([data-ring]) button { gap: calc(var(--appreciate-size, 1.5em) * 0.75); }
:host([data-ring][data-count="top"]) button,
:host([data-ring][data-count="bottom"]) button {
  gap: calc(var(--appreciate-size, 1.5em) / 2);
}
/* The count is text on the page: it takes the page's text colour in every
   state, unless the page sets --appreciate-count. */
[part="count"] {
  color: var(--appreciate-count, inherit);
  font-size: calc(var(--appreciate-size, 1.5em) * 0.65);
  display: inline-grid;
  overflow: hidden;
  justify-items: start;
}
:host([data-count="left"]) [part="count"] { justify-items: end; }
:host([data-count="top"]) [part="count"],
:host([data-count="bottom"]) [part="count"] { justify-items: center; }
[part="count"] > span { grid-area: 1 / 1; }
[part="count"] > .roll-out {
  animation: appreciate-roll-out ${y}ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
}
[part="count"] > .roll-in {
  animation: appreciate-roll-in ${y}ms cubic-bezier(0.22, 1, 0.36, 1);
}
/* Holds the icon and, beside it rather than inside, the burst: the icon's
   pulse and hover scale must not carry the flying copies with them. */
.stage {
  display: inline-grid;
  position: relative;
}
[part="icon"] {
  display: inline-grid;
  transition: transform 150ms ease;
}
:host(:not([data-state="full"])) button:not(:disabled):hover [part="icon"] { transform: scale(1.08); }
:host([data-state="clicked"]) [part="icon"] {
  animation: appreciate-pulse ${B}ms ease-out;
}
[part="icon"] > svg {
  grid-area: 1 / 1;
  width: var(--appreciate-size, 1.5em);
  height: var(--appreciate-size, 1.5em);
}
svg[data-layer="base"] {
  --appr-fill: var(--appreciate-default, var(--_c-default));
  --appr-stroke: var(--appreciate-default, var(--_c-default));
  opacity: ${_.default};
  transition: opacity 150ms ease;
}
:host([data-own-colors]) svg[data-layer="base"] { filter: grayscale(1); }
:host(:not([data-state="full"])) button:not(:disabled):hover svg[data-layer="base"] {
  --appr-fill: var(--appreciate-hover, var(--_c-hover));
  --appr-stroke: var(--appreciate-hover, var(--_c-hover));
  opacity: ${_.hover};
}
svg[data-layer="fill"] {
  --appr-fill: var(--appreciate-full, var(--_c-full));
  --appr-stroke: var(--appreciate-full, var(--_c-full));
  clip-path: inset(100% 0 0 0);
  transition: clip-path 800ms cubic-bezier(0.22, 1, 0.36, 1);
}
:host([data-state="clicked"]) svg[data-layer="fill"] {
  --appr-fill: var(--appreciate-clicked, var(--_c-clicked));
  --appr-stroke: var(--appreciate-clicked, var(--_c-clicked));
}
:host([data-icons="states"]) [part="icon"] > svg { display: none; }
:host([data-icons="single"]:not([data-own-colors])) svg[data-layer] :not(${M}),
:host([data-icons="single"]:not([data-own-colors])) [part="burst"] svg :not(${M}) {
  fill: var(--appr-fill) !important;
  stroke: var(--appr-stroke) !important;
}
:host([data-icons="states"][data-state="default"]) svg[data-for="default"],
:host([data-icons="states"][data-state="clicked"]) svg[data-for="clicked"],
:host([data-icons="states"][data-state="full"]) svg[data-for="full"] {
  display: block;
}
:host([data-icons="states"][data-state="default"]) button:not(:disabled):hover svg[data-for="default"] {
  display: none;
}
:host([data-icons="states"][data-state="default"]) button:not(:disabled):hover svg[data-for="hover"] {
  display: block;
}
:host([data-ring]) [part="icon"] {
  --_ring: var(--appreciate-default, var(--_c-default));
  border: 1px solid var(--_ring);
  border-radius: 50%;
  padding: calc(var(--appreciate-size, 1.5em) * ${yt});
  transition: transform 150ms ease, border-color 300ms ease;
}
:host([data-ring][data-state="default"]) button:not(:disabled):hover [part="icon"] {
  --_ring: var(--appreciate-hover, var(--_c-hover));
}
:host([data-ring][data-state="clicked"]) [part="icon"] {
  --_ring: var(--appreciate-clicked, var(--_c-clicked));
}
:host([data-ring][data-state="full"]) [part="icon"] {
  --_ring: var(--appreciate-full, var(--_c-full));
}
[part="burst"] {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
:host([data-ring]) [part="burst"] { --_edge: ${.5+yt}; }
[part="burst"] > * {
  position: absolute;
  left: 50%;
  top: 50%;
  opacity: 0;
  visibility: hidden;
}
[part="burst"] svg {
  --appr-fill: var(--appreciate-clicked, var(--_c-clicked));
  --appr-stroke: var(--appreciate-clicked, var(--_c-clicked));
  width: calc(var(--appreciate-size, 1.5em) * ${b});
  height: calc(var(--appreciate-size, 1.5em) * ${b});
  margin: calc(var(--appreciate-size, 1.5em) * ${-b/2}) 0 0 calc(var(--appreciate-size, 1.5em) * ${-b/2});
}
[part="burst"] > .dash {
  width: calc(var(--appreciate-size, 1.5em) * 0.08);
  height: calc(var(--appreciate-size, 1.5em) * ${X});
  margin: calc(var(--appreciate-size, 1.5em) * ${-X/2}) 0 0 calc(var(--appreciate-size, 1.5em) * -0.04);
  border-radius: 999px;
  background: var(--appreciate-clicked, var(--_c-clicked));
}
:host([data-burst]) [part="burst"] > * {
  visibility: visible;
  animation: appreciate-burst 380ms cubic-bezier(0.33, 1, 0.68, 1) var(--delay, 0ms) both;
}
@keyframes appreciate-burst {
  0% { transform: translate(var(--sx), var(--sy)) rotate(var(--turn, 0deg)) scale(${Y}); opacity: 0; }
  10% { opacity: 1; }
  65% { opacity: 1; }
  100% { transform: translate(var(--dx), var(--dy)) rotate(var(--turn, 0deg)) scale(${Y}); opacity: 0; }
}
@keyframes appreciate-roll-out {
  to { transform: translateY(-100%); opacity: 0; }
}
@keyframes appreciate-roll-in {
  from { transform: translateY(100%); opacity: 0; }
}
@keyframes appreciate-pulse {
  0% { transform: scale(1); }
  40% { transform: scale(1.3); }
  100% { transform: scale(1); }
}
[part="thanks"] {
  position: absolute;
  left: 50%;
  --_gap: 0.8em;
  top: calc(100% + var(--_gap));
  transform: translate(calc(-50% + var(--_shift, 0px)), -0.25em);
  width: max-content;
  max-width: 11em;
  font-size: 0.8em;
  line-height: 1.3;
  text-align: center;
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  transition: opacity 300ms ease, transform 300ms ease, visibility 0s linear 300ms;
}
:host([data-ring]) [part="thanks"] { --_gap: 1.1em; }
:host([data-count="bottom"]) [part="thanks"] {
  top: auto;
  bottom: calc(100% + var(--_gap));
  transform: translate(calc(-50% + var(--_shift, 0px)), 0.25em);
}
:host([data-thanked]) [part="thanks"] {
  opacity: 0.8;
  visibility: visible;
  transform: translate(calc(-50% + var(--_shift, 0px)), 0);
  transition: opacity 300ms ease, transform 300ms ease;
}
@media (prefers-reduced-motion: reduce) {
  [part="icon"], svg, [part="thanks"] { transition: none; animation: none !important; }
  [part="burst"] { display: none; }
  [part="count"] > span { animation: none !important; }
  [part="count"] > .roll-out { display: none; }
}
`,E;function Qt(t){if("adoptedStyleSheets"in t&&typeof CSSStyleSheet<"u"&&"replaceSync"in CSSStyleSheet.prototype){E===void 0&&(E=new CSSStyleSheet,E.replaceSync(Ct)),t.adoptedStyleSheets=[E];return}let n=document.createElement("style");n.textContent=Ct,t.append(n)}var Z;function R(t){Z=t}function wt(){return Z}var p=class extends HTMLElement{constructor(){super();a(this,"button");a(this,"icon");a(this,"burstLayer");a(this,"countLabel");a(this,"thanks");a(this,"thanksMessage","");a(this,"ownsHostName",!1);a(this,"clickSound",!0);a(this,"api",null);a(this,"config",null);a(this,"counts",null);a(this,"key","");a(this,"item","");a(this,"pending",0);a(this,"draining",null);a(this,"pulsing",!1);a(this,"pulseTimer");a(this,"burstTimer");a(this,"thanksTimer");a(this,"skipCache",!1);a(this,"previewConfig",null);a(this,"stopNavigation");a(this,"painted",null);a(this,"iconOverride",null);a(this,"lastConfig",null);a(this,"shownTotal",null);a(this,"rollNext",!1);a(this,"bounds",null);a(this,"generation",0);a(this,"initScheduled",!1);a(this,"ready",Promise.resolve());let e=this.attachShadow({mode:"open"});Qt(e),this.button=document.createElement("button"),this.button.type="button",this.button.disabled=!0,this.button.setAttribute("part","button"),this.icon=document.createElement("span"),this.icon.setAttribute("part","icon"),this.burstLayer=document.createElement("span"),this.burstLayer.setAttribute("part","burst");let i=document.createElement("span");i.className="stage",i.append(this.icon,this.burstLayer),this.countLabel=document.createElement("span"),this.countLabel.setAttribute("part","count"),this.button.append(i,this.countLabel),this.thanks=document.createElement("span"),this.thanks.setAttribute("part","thanks"),this.thanks.setAttribute("role","status"),e.append(this.button,this.thanks),this.button.addEventListener("click",()=>this.handleClick())}whenReady(){return this.ready}whenIdle(){return this.draining??Promise.resolve()}refresh(){return this.skipCache=!0,this.scheduleInitialize(),this.ready}preview(e){return this.previewConfig=e,this.scheduleInitialize(),this.ready}get iconSource(){return this.iconOverride}set iconSource(e){if(this.iconOverride=e,this.lastConfig!==null){if(!this.applyConfig(this.lastConfig)){this.fail("invalid_svg","The button icon could not be parsed");return}this.getAttribute("data-error")==="invalid_svg"?this.scheduleInitialize():this.render()}}get currentCounts(){return this.displayedCounts()}connectedCallback(){this.stopNavigation??(this.stopNavigation=st(()=>this.handleNavigation())),this.scheduleInitialize()}disconnectedCallback(){this.stopNavigation?.(),this.stopNavigation=void 0,this.generation+=1,this.clearPulse(),this.clearBurst(),this.clearThanks()}attributeChangedCallback(e){this.isConnected&&(e==="data-readonly"?this.render():this.scheduleInitialize())}scheduleInitialize(){this.initScheduled||(this.initScheduled=!0,this.ready=Promise.resolve().then(()=>(this.initScheduled=!1,this.initialize())))}handleNavigation(){if(this.previewConfig!==null||this.api===null||this.dataset.item?.trim())return;let e=this.config?.urlNormalization??"pathname";St(window.location.href,e)!==St(this.item,e)&&this.scheduleInitialize()}reset(){this.config=null,this.pending=0,this.clearPulse(),this.clearBurst(),this.clearThanks(),this.removeAttribute("data-error")}async initialize(){let e=++this.generation;if(this.previewConfig!==null){this.startPreview(this.previewConfig);return}let{key:i,item:r}=this.dataset,o=this.dataset.api||Z;if(!o||!i){this.fail("missing_attributes","data-key is required, and data-api unless the widget was loaded from the Appreciate Button server");return}this.key=i,this.item=r?.trim()||window.location.href;let s=new g(o,i);this.api=s,this.reset(),this.counts=this.skipCache?null:ft(i,this.item),this.skipCache=!1;let l=gt(i);l!==null&&this.applyConfig(l),this.render();let u=()=>e!==this.generation,c=G(()=>s.getConfig(),u),h=this.item,m=G(()=>s.getState(h),u);m.catch(()=>{});let C;try{C=await c}catch(v){if(u())return;this.fail(W(v),F(v));return}if(u())return;if(!this.applyConfig(C)){this.fail("invalid_svg","The button icon could not be parsed");return}vt(i,C);let k;try{k=await m}catch(v){if(u())return;this.fail(W(v),F(v));return}u()||(this.config=C,this.counts=k,V(i,this.item,k),this.render(),this.emit("appreciate:ready",k))}startPreview(e){if(this.api=null,this.reset(),!this.applyConfig(e)){this.fail("invalid_svg","The button icon could not be parsed");return}this.config=e,this.counts={totalCount:0,maxClicks:e.maxClicks,visitorCount:0,visitorRemaining:e.maxClicks,maxed:e.maxClicks<=0},this.render(),this.emit("appreciate:ready",this.counts)}applyConfig(e){this.lastConfig=e;let i=this.iconOverride===null?e:{...e,svgSource:this.iconOverride,svgSources:void 0,keepIconColors:!1},r=JSON.stringify(i);if(r===this.painted)return!0;let o=te(i);if(o===null)return!1;this.icon.replaceChildren(...o),this.burstLayer.replaceChildren(...ee(i)),kt(this.burstLayer.children,this.dataset.count),this.bounds=null,this.setAttribute("data-icons",i.svgSources===void 0?"single":"states"),this.toggleAttribute("data-own-colors",i.svgSources===void 0&&i.keepIconColors===!0),this.toggleAttribute("data-ring",i.iconRing===!0),this.thanksMessage=i.thanksMessage?.trim()??"",this.clickSound=i.clickSound!==!1;for(let s of xt)this.button.style.setProperty(`--_c-${s}`,i.colors[s]);return this.painted=r,!0}fail(e,i){this.config=null,this.setAttribute("data-error",e),this.render(),this.emit("appreciate:error",{code:e,message:i})}handleClick(){let e=this.displayedCounts();if(this.config===null||e===null||this.readonly)return;if(!z(e)){this.emit("appreciate:burst",e),this.thank(),this.sounds&&dt();return}this.pending+=1,this.pulse(),this.rollNext=!0,this.burst();let i=this.displayedCounts();i?.maxed===!0&&this.thank(),this.sounds&&(i?.maxed===!0?ct():ut(i===null?0:i.visitorCount/Math.max(1,i.maxClicks))),this.render(),this.draining??(this.draining=this.drain().finally(()=>{this.draining=null}))}async drain(){let{api:e,generation:i}=this;if(!(e===null&&this.previewConfig===null))for(;this.pending>0&&i===this.generation;){let r=this.counts,o;if(e===null){if(r===null)return;o=await Promise.resolve(O(r))}else try{o=await e.click(this.item)}catch(s){if(i!==this.generation)return;this.pending=0,this.emit("appreciate:error",{code:W(s),message:F(s)}),o=await this.resync(e,r)}if(i!==this.generation)return;this.counts=o,this.pending=o.maxed?0:Math.max(this.pending-1,0),e!==null&&V(this.key,this.item,o),this.render(),this.emit("appreciate:change",o),o.maxed&&r?.maxed!==!0&&this.emit("appreciate:maxed",o)}}async resync(e,i){try{return await e.getState(this.item)}catch{return i??{totalCount:0,maxClicks:0,visitorCount:0,visitorRemaining:0,maxed:!0}}}displayedCounts(){let e=this.counts;for(let i=0;e!==null&&i<this.pending;i+=1)e=O(e);return e}pulse(){this.clearPulse(),this.pulsing=!0,this.removeAttribute("data-state"),this.button.offsetWidth,this.pulseTimer=setTimeout(()=>{this.pulseTimer=void 0,this.pulsing=!1,this.render()},B)}burst(){this.clearBurst(),this.removeAttribute("data-burst"),kt(this.burstLayer.children,this.dataset.count),this.button.offsetWidth,this.setAttribute("data-burst",""),this.burstTimer=setTimeout(()=>{this.burstTimer=void 0,this.removeAttribute("data-burst")},J),this.emit("appreciate:burst",this.displayedCounts())}thank(){this.clearThanks(),this.thanksMessage!==""&&(this.thanks.textContent=this.thanksMessage,this.keepThanksOnScreen(),this.setAttribute("data-thanked",""),this.thanksTimer=setTimeout(()=>{this.thanksTimer=void 0,this.removeAttribute("data-thanked")},K))}keepThanksOnScreen(){this.thanks.style.setProperty("--_shift","0px");let{left:e,right:i}=this.thanks.getBoundingClientRect(),r=document.documentElement.clientWidth||window.innerWidth,o=0;i>r-T&&(o=r-T-i),e+o<T&&(o=T-e),this.thanks.style.setProperty("--_shift",`${Math.round(o)}px`)}clearThanks(){this.thanksTimer!==void 0&&clearTimeout(this.thanksTimer),this.thanksTimer=void 0,this.removeAttribute("data-thanked"),this.thanks.textContent=""}clearBurst(){this.burstTimer!==void 0&&clearTimeout(this.burstTimer),this.burstTimer=void 0,this.removeAttribute("data-burst")}clearPulse(){this.pulseTimer!==void 0&&clearTimeout(this.pulseTimer),this.pulseTimer=void 0,this.pulsing=!1}render(){let e=this.displayedCounts();this.setAttribute("data-state",it(e,this.pulsing));let i=ot(e);this.setAttribute("data-progress",String(rt(e))),this.style.setProperty("--appr-progress",`${i}%`);let r=this.icon.querySelector('svg[data-layer="fill"]');r!==null&&(this.bounds??(this.bounds=ne(r)),r.style.setProperty("clip-path",`inset(${et(i,this.bounds)}% 0 0 0)`));let o=e?.totalCount??0;this.renderCount(o);let s=e!==null&&!z(e),l=this.readonly;this.button.disabled=this.config===null||e===null,s&&!l?this.button.setAttribute("aria-disabled","true"):this.button.removeAttribute("aria-disabled");let u=this.dataset.label??"Appreciate",c=e?.visitorRemaining,h=c===void 0||l?`${u}, ${o} total`:s?`${u}, ${o} total, all used`:`${u}, ${o} total, ${c} left for you`;this.button.setAttribute("aria-label",h),this.renderReadonly(l,h)}renderReadonly(e,i){if(this.button.toggleAttribute("data-readonly",e),e){this.button.tabIndex=-1,this.button.setAttribute("aria-hidden","true"),(this.ownsHostName||!this.hasAttribute("role"))&&(this.setAttribute("role","img"),this.setAttribute("aria-label",i),this.ownsHostName=!0);return}this.button.removeAttribute("tabindex"),this.button.removeAttribute("aria-hidden"),this.ownsHostName&&(this.removeAttribute("role"),this.removeAttribute("aria-label"),this.ownsHostName=!1)}renderCount(e){let i=this.rollNext&&this.shownTotal!==null&&e>this.shownTotal;if(this.rollNext=!1,e===this.shownTotal)return;this.shownTotal=e;let r=document.createElement("span");if(r.textContent=String(e),!i){this.countLabel.replaceChildren(r);return}for(let o of this.countLabel.querySelectorAll(".roll-out"))o.remove();for(let o of this.countLabel.querySelectorAll("span")){o.classList.remove("roll-in"),o.classList.add("roll-out"),o.setAttribute("aria-hidden","true");let s=()=>o.remove();o.addEventListener("animationend",s,{once:!0}),setTimeout(s,y+50)}r.classList.add("roll-in"),this.countLabel.append(r)}get sounds(){return this.clickSound&&this.dataset.sound!=="off"}get readonly(){let e=this.dataset.readonly;return e!==void 0&&e!=="false"}emit(e,i){this.dispatchEvent(new CustomEvent(e,{detail:i,bubbles:!0,composed:!0}))}};a(p,"observedAttributes",["data-api","data-key","data-item","data-readonly"]);function te(t){let{svgSources:n}=t;if(n===void 0){let i=f(t.svgSource),r=f(t.svgSource);return i===null||r===null?null:(i.setAttribute("data-layer","base"),r.setAttribute("data-layer","fill"),[i,r])}let e=[];for(let i of xt){let r=f(n[i]);if(r===null)return null;r.setAttribute("data-for",i),e.push(r)}return e}function ee(t){let n=t.burstStyle??"icons";if(n==="none")return[];let e=t.svgSources?.full??t.svgSource,i=[];for(let r=0;r<L;r+=1){let o;if(n==="dashes")o=document.createElement("span"),o.className="dash";else if(o=f(e),o===null)return[];o.style.setProperty("--delay",`${r*15}ms`),i.push(o)}return i}function kt(t,n){let e=(Zt[n??"right"]??0)+Math.PI,i=0;for(let r of t){let o=e+i*2*Math.PI/L,s=r.style,l=r.classList.contains("dash"),u=(l?X:b)*Y/2,c=(h,m)=>`calc(var(--appreciate-size, 1.5em) * (var(--_edge, 0.5) + ${j(h)}) * ${j(m(o))})`;s.setProperty("--sx",c(u+P,Math.cos)),s.setProperty("--sy",c(u+P,Math.sin)),s.setProperty("--dx",c(u+P+bt,Math.cos)),s.setProperty("--dy",c(u+P+bt,Math.sin)),l&&s.setProperty("--turn",`${j(o*180/Math.PI-90)}deg`),i+=1}}function St(t,n){if(n==="full")return t;try{let e=new URL(t);return e.origin+e.pathname}catch{return t}}function j(t){return Math.round(t*1e3)/1e3}function ne(t){try{let n=t.getBoundingClientRect(),e=t.getBBox(),i=t.viewBox?.baseVal,r=i!=null&&i.height>0;return tt({viewBox:r?{y:i.y,width:i.width,height:i.height}:{y:0,width:n.width,height:n.height},box:{width:n.width,height:n.height},bbox:{y:e.y,height:e.height},strokeWidth:Number.parseFloat(getComputedStyle(t).strokeWidth)||0})}catch{return null}}function W(t){return t instanceof d?t.code:"load_failed"}function F(t){return t instanceof Error?t.message:"Request failed"}var ie=["api","key","item","label","count","readonly","sound"];function I(t){if(t.length===0)return;let n;try{n=new URL(t,typeof document>"u"?void 0:document.baseURI)}catch{return}if(n.protocol!=="http:"&&n.protocol!=="https:")return;let e=n.pathname.replace(/\/[^/]*$/,"");return`${n.origin}${e}`}function re(t){document.readyState==="loading"?document.addEventListener("DOMContentLoaded",t,{once:!0}):t()}function N(t){if(!(t instanceof HTMLScriptElement))return;let n=t.dataset.key;if(n===void 0||n.length===0)return;let e=new p;for(let r of ie){let o=t.dataset[r];o!==void 0&&(e.dataset[r]=o)}let i=t.dataset.target;return i===void 0&&t.closest("head")===null?(t.insertAdjacentElement("afterend",e),e):(re(()=>{let r=i===void 0?document.body:document.querySelector(i);if(r===null){console.warn(`appreciate-button: no element matches data-target="${i}"`);return}r.append(e)}),e)}function At(t,n){if(t.svgSources!==void 0)return f(t.svgSources[n]);let e=f(t.svgSource);if(e===null)return null;let i=t.colors[n],r=e.style;if(r.setProperty("--appr-fill",i),r.setProperty("--appr-stroke",i),!t.keepIconColors)for(let o of e.querySelectorAll("*"))o.matches(M)||(o.style.setProperty("fill",i,"important"),o.style.setProperty("stroke",i,"important"));return(n==="default"||n==="hover")&&(r.setProperty("opacity",String(_[n])),t.keepIconColors&&r.setProperty("filter","grayscale(1)")),e}var Tt="appreciate-button";function Q(t=Tt){customElements.get(t)===void 0&&customElements.define(t,p)}function oe(t,n){Q();let e=new p;return n.api!==void 0&&(e.dataset.api=n.api),e.dataset.key=n.key,n.item!==void 0&&(e.dataset.item=n.item),n.readonly===!0&&(e.dataset.readonly=""),t.append(e),e}if(typeof customElements<"u"){Q();let t=typeof document>"u"?null:document.currentScript;if(t instanceof HTMLScriptElement){let n=I(t.src);n!==void 0&&R(n),N(t)}}return Rt(ae);})();

            const MAX_CLICKS = 1;
            const PUBLIC_KEY = 'appreciate_falcary_v2';
            const OH_BASE = 'https://api.oh.dddddddddzzzz.org';
            const host = window.location.hostname;
            const isProdHost = host === 'www.falcary.com' || host === 'falcary.com' || host.endsWith('.github.io');
            const ohDomain = isProdHost ? 'falcary.com' : 'preview.falcary.com';
            const canonicalItem = `blog-${slug}`;
            const HEART_EMOJI = '\u2764\uFE0F';

            const BUTTON_CONFIG = {
                maxClicks: MAX_CLICKS,
                svgSource: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="fill: var(--appr-fill, none); stroke: var(--appr-stroke, currentColor);"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>',
                colors: {
                    default: '#6b7280',
                    hover: '#374151',
                    clicked: '#f43f5e',
                    full: '#e11d48',
                },
                keepIconColors: false,
                iconRing: false,
                clickSound: true,
                burstStyle: 'icons',
                thanksMessage: '',
                urlNormalization: 'pathname',
            };

            const memLedger = new Map();
            const ledgerKey = (item) => `falcary:appreciate:v2:${ohDomain}:${item}`;

            const readLedger = (item) => {
                const mem = memLedger.get(item);
                let stored = null;
                try {
                    const raw = window.localStorage.getItem(ledgerKey(item));
                    if (raw) stored = JSON.parse(raw);
                } catch { /* storage blocked */ }
                const vRaw = Math.max(Number(mem?.v || 0), Number(stored?.v || 0));
                const v = Math.min(MAX_CLICKS, Math.max(0, Number.isFinite(vRaw) ? Math.floor(vRaw) : 0));
                const tRaw = Math.max(Number(mem?.t || 0), Number(stored?.t || 0), v);
                const t = Math.max(v, Number.isFinite(tRaw) ? Math.floor(tRaw) : v);
                const ts = Math.max(Number(mem?.ts || 0), Number(stored?.ts || 0));
                return { v, t, ts };
            };

            const writeLedger = (item, entry) => {
                memLedger.set(item, entry);
                try {
                    window.localStorage.setItem(ledgerKey(item), JSON.stringify(entry));
                } catch { /* storage blocked */ }
            };

            const toCounts = (totalCount, visitorCount) => {
                const v = Math.min(MAX_CLICKS, Math.max(0, visitorCount));
                const total = Math.max(v, totalCount);
                const remaining = Math.max(0, MAX_CLICKS - v);
                return {
                    totalCount: total,
                    maxClicks: MAX_CLICKS,
                    visitorCount: v,
                    visitorRemaining: remaining,
                    maxed: remaining === 0,
                };
            };

            const fetchWithTimeout = async (url, init, ms = 4500) => {
                const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
                const timer = ctrl ? window.setTimeout(() => ctrl.abort(), ms) : 0;
                try {
                    return await window.fetch(url, ctrl ? { ...init, signal: ctrl.signal } : init);
                } finally {
                    if (timer) window.clearTimeout(timer);
                }
            };

            const ohEndpoint = (item) => `${OH_BASE}/${ohDomain}/${encodeURIComponent(item)}`;

            AppreciateButton.ApiClient.prototype.getConfig = async function getConfig() {
                return BUTTON_CONFIG;
            };

            AppreciateButton.ApiClient.prototype.getState = async function getState(item) {
                const cur = readLedger(item);
                let remoteTotal = 0;
                try {
                    const res = await fetchWithTimeout(ohEndpoint(item), { method: 'GET' });
                    if (res.ok) {
                        const data = await res.json();
                        const val = Number(data?.[HEART_EMOJI] ?? data?.['\u2764'] ?? 0);
                        if (Number.isFinite(val) && val >= 0) remoteTotal = Math.floor(val);
                    }
                } catch {
                    // Offline or blocked: fall back to cached ledger smoothly.
                }
                const withinKvLag = Date.now() - cur.ts < 120000;
                const effectiveTotal = withinKvLag
                    ? Math.max(remoteTotal, cur.t, cur.v)
                    : Math.max(remoteTotal, cur.v);
                writeLedger(item, { v: cur.v, t: effectiveTotal, ts: cur.ts });
                return toCounts(effectiveTotal, cur.v);
            };

            AppreciateButton.ApiClient.prototype.click = async function click(item) {
                const cur = readLedger(item);
                if (cur.v >= MAX_CLICKS) {
                    return toCounts(cur.t, MAX_CLICKS);
                }
                const nextV = cur.v + 1;
                const nextT = Math.max(cur.t, cur.v) + 1;
                const nowTs = Date.now();
                writeLedger(item, { v: nextV, t: nextT, ts: nowTs });

                try {
                    await fetchWithTimeout(ohEndpoint(item), {
                        method: 'POST',
                        body: HEART_EMOJI,
                        keepalive: true,
                    });
                    await new Promise((resolve) => window.setTimeout(resolve, 140));
                } catch {
                    // Keep optimistic local appreciation even if network drops.
                }

                if (typeof window.gtag === 'function') {
                    try {
                        window.gtag('event', 'post_appreciate', {
                            post_slug: slug,
                            visitor_count: nextV,
                            total_count: nextT,
                        });
                    } catch { /* analytics optional */ }
                }
                return toCounts(nextT, nextV);
            };

            const bar = document.createElement('div');
            bar.className = 'post-appreciate';
            bar.setAttribute('role', 'region');
            bar.setAttribute('aria-label', L.apprRegion);

            const slot = document.createElement('div');
            slot.className = 'post-appreciate-slot';
            bar.appendChild(slot);

            const citationHeading = content.querySelector('#citation');
            if (citationHeading) {
                citationHeading.insertAdjacentElement('beforebegin', bar);
            } else {
                content.appendChild(bar);
            }

            const appBtn = AppreciateButton.mount(slot, {
                api: OH_BASE,
                key: PUBLIC_KEY,
                item: canonicalItem,
            });
            appBtn.dataset.label = L.apprLabel;

            slot.addEventListener('click', (event) => {
                if (event.target === slot) {
                    appBtn.shadowRoot?.querySelector('button')?.click();
                }
            });
        }
    }
})();
