// Site colour scheme (shared across homepage & blog): follow the system
// preference by default. Clicking the toggle overrides it only while the
// system theme stays unchanged; toggling back to the system theme or any
// subsequent system theme change automatically returns to system-following.
// Loaded synchronously in <head> so pages never flash the wrong theme.
(() => {
    const root = document.documentElement;
    const KEY = 'blog-theme';
    const media = window.matchMedia('(prefers-color-scheme: dark)');

    const getSystemTheme = () => (media.matches ? 'dark' : 'light');

    const clearSaved = () => {
        try { localStorage.removeItem(KEY); } catch (error) { /* storage blocked */ }
    };

    const readOverride = (systemTheme) => {
        try {
            const raw = localStorage.getItem(KEY);
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            if (
                parsed &&
                (parsed.theme === 'dark' || parsed.theme === 'light') &&
                parsed.base === systemTheme &&
                parsed.theme !== systemTheme
            ) {
                return parsed.theme;
            }
            // Discard stale override (system changed since last click or legacy value).
            localStorage.removeItem(KEY);
            return null;
        } catch (error) {
            // Legacy plain 'dark'/'light' string or malformed value: reset to system.
            clearSaved();
            return null;
        }
    };

    const resolveTheme = () => {
        const systemTheme = getSystemTheme();
        return readOverride(systemTheme) || systemTheme;
    };

    const applyTheme = (theme) => {
        root.dataset.theme = theme;
        const button = document.getElementById('theme-toggle');
        if (button) button.setAttribute('aria-pressed', String(theme === 'dark'));
    };

    applyTheme(resolveTheme());

    const onMediaChange = (event) => {
        clearSaved();
        applyTheme(event.matches ? 'dark' : 'light');
    };
    if (typeof media.addEventListener === 'function') {
        media.addEventListener('change', onMediaChange);
    } else if (typeof media.addListener === 'function') {
        media.addListener(onMediaChange);
    }

    // Paper is white: print the light palette whatever theme is on screen.
    window.addEventListener('beforeprint', () => { root.dataset.theme = 'light'; });
    window.addEventListener('afterprint', () => applyTheme(resolveTheme()));

    window.addEventListener('storage', (event) => {
        if (event.key !== null && event.key !== KEY) return;
        applyTheme(resolveTheme());
    });

    document.addEventListener('DOMContentLoaded', () => {
        const button = document.getElementById('theme-toggle');
        if (button) {
            button.setAttribute('aria-pressed', String(root.dataset.theme === 'dark'));
            button.addEventListener('click', () => {
                const systemTheme = getSystemTheme();
                const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
                applyTheme(next);
                if (next === systemTheme) {
                    clearSaved();
                } else {
                    try {
                        localStorage.setItem(KEY, JSON.stringify({ theme: next, base: systemTheme }));
                    } catch (error) { /* storage blocked */ }
                }
            });
        }

        const header = document.querySelector('body > header');
        if (header) {
            const syncHeader = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
            syncHeader();
            window.addEventListener('scroll', syncHeader, { passive: true });
        }
    });
})();
