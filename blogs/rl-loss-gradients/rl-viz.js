// Multi-Act Interactive Storyboard Animations for /blogs/rl-loss-gradients/
//   1. [data-story="gae"]             -> 2 Acts: (1) Closed-form GAE(lambda) curves + sign-flip boundary lambda* = 0.4/(0.6*gamma),
//                                                (2) Backward geometric decay kernel (gamma*lambda)^j and bias/variance trade-off
//   2. [data-story="clip-ratios"]     -> 3 Acts: (1) PPO-Clip vs TIS/CISPO vs MIS surrogate and gradient weight c(rho),
//                                                (2) GRPO token-wise clipping vs GSPO geometric-mean sequence ratio ([2.0, 0.5]),
//                                                (3) Length normalization: GRPO vs Dr. GRPO vs DAPO per-token weights
//   3. [data-story="score-centering"] -> 2 Acts: (1) Reward-shift drift test across Uncorrected / Exact IS / TIS / SC / TIS+SC,
//                                                (2) Top-K tail reconstruction mu-hat, tail ratio kappa and TV(mu, mu-hat)
// Zero external dependencies; reactive to light/dark theme, bilingual (en / zh-CN), high-DPI and mobile aware.
(() => {
    'use strict';

    const ICON_PLAY = '<svg width="11" height="11" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><path d="M2.6 1.8L10.2 6L2.6 10.2Z"/></svg>';
    const ICON_PAUSE = '<svg width="11" height="11" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><rect x="2.3" y="1.9" width="2.5" height="8.2" rx="0.6"/><rect x="7.2" y="1.9" width="2.5" height="8.2" rx="0.6"/></svg>';
    const ICON_PREV = '<svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><rect x="1.7" y="2.1" width="1.5" height="7.8" rx="0.5"/><path d="M9.9 2.1L4.2 6L9.9 9.9Z"/></svg>';
    const ICON_NEXT = '<svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><path d="M2.1 2.1L7.8 6L2.1 9.9Z"/><rect x="8.8" y="2.1" width="1.5" height="7.8" rx="0.5"/></svg>';
    const ICON_REPLAY = '<svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 5.2A4.8 4.8 0 1 1 3.1 9.8"/><path d="M2.3 2.4v3.1h3.1"/></svg>';

    const MAX_PARAMS = 3;

    const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
    const lerp = (a, b, t) => a + (b - a) * t;
    const easeInOutCubic = (t) => {
        const x = clamp(t, 0, 1);
        return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    };

    function sig(v, d) {
        const q = Math.abs(v) < 0.5 * Math.pow(10, -d) ? 0 : v;
        return (q < 0 ? '\u2212' : '+') + Math.abs(q).toFixed(d);
    }
    function plain(v, d) {
        const q = Math.abs(v) < 0.5 * Math.pow(10, -d) ? 0 : v;
        return (q < 0 ? '\u2212' : '') + Math.abs(q).toFixed(d);
    }
    const pair = (a, b, d) => `(${sig(a, d)}, ${sig(b, d)})`;

    // -------------------------------------------------------------------------
    // Theme palette (reads the same light/dark design tokens as the site)
    // -------------------------------------------------------------------------
    function getThemeColors() {
        const dark = document.documentElement.dataset.theme === 'dark';
        const sans = '-apple-system, BlinkMacSystemFont, "SF Pro Text", Inter, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif';
        const mono = 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace';
        if (dark) {
            return {
                dark: true,
                sans,
                mono,
                ink: '#e8ecf2',
                titleInk: '#c8d1de',
                sub: '#8b95a5',
                dim: 'rgba(255, 255, 255, 0.34)',
                grid: 'rgba(255, 255, 255, 0.08)',
                axis: 'rgba(255, 255, 255, 0.20)',
                dash: 'rgba(255, 255, 255, 0.26)',
                panel: 'rgba(255, 255, 255, 0.035)',
                blue: '#7cc4fa',
                amber: '#f5d061',
                teal: '#5ed3c0',
                violet: '#c3a6f7',
                rose: '#f99fb0',
                slate: '#9aa6b8',
                green: '#86e0a3',
            };
        }
        return {
            dark: false,
            sans,
            mono,
            ink: '#111827',
            titleInk: '#1e293b',
            sub: '#64748b',
            dim: 'rgba(15, 23, 42, 0.46)',
            grid: 'rgba(15, 23, 42, 0.07)',
            axis: 'rgba(15, 23, 42, 0.20)',
            dash: 'rgba(15, 23, 42, 0.28)',
            panel: 'rgba(15, 23, 42, 0.028)',
            blue: '#2563eb',
            amber: '#d97706',
            teal: '#0f766e',
            violet: '#7c3aed',
            rose: '#be123c',
            slate: '#475569',
            green: '#15803d',
        };
    }

    function withAlpha(hex, a) {
        const h = hex.replace('#', '');
        const r = parseInt(h.slice(0, 2), 16);
        const g = parseInt(h.slice(2, 4), 16);
        const b = parseInt(h.slice(4, 6), 16);
        return `rgba(${r}, ${g}, ${b}, ${a})`;
    }

    function roundRectPath(ctx, x, y, w, h, r) {
        const rr = Math.max(0, Math.min(r, w * 0.5, h * 0.5));
        ctx.beginPath();
        ctx.moveTo(x + rr, y);
        ctx.arcTo(x + w, y, x + w, y + h, rr);
        ctx.arcTo(x + w, y + h, x, y + h, rr);
        ctx.arcTo(x, y + h, x, y, rr);
        ctx.arcTo(x, y, x + w, y, rr);
        ctx.closePath();
    }

    function resizeCanvas(canvas) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const rect = canvas.getBoundingClientRect();
        const w = Math.max(260, Math.round(rect.width));
        const h = Math.max(240, Math.round(rect.height));
        const pw = Math.round(w * dpr);
        const ph = Math.round(h * dpr);
        if (canvas.width !== pw || canvas.height !== ph) {
            canvas.width = pw;
            canvas.height = ph;
        }
        const ctx = canvas.getContext('2d');
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);
        return { ctx, w, h };
    }

    // -------------------------------------------------------------------------
    // Text + plotting primitives (all text is auto-shrunk so nothing overlaps)
    // -------------------------------------------------------------------------
    function fitFont(ctx, text, maxW, weight, size, family, minSize) {
        let s = size;
        const low = minSize || 8;
        ctx.font = `${weight} ${s}px ${family}`;
        while (s > low && ctx.measureText(text).width > maxW) {
            s -= 0.5;
            ctx.font = `${weight} ${s}px ${family}`;
        }
        return s;
    }

    function ellipsize(ctx, text, maxW) {
        if (ctx.measureText(text).width <= maxW) return text;
        let out = text;
        while (out.length > 1 && ctx.measureText(`${out}\u2026`).width > maxW) out = out.slice(0, -1);
        return `${out}\u2026`;
    }

    function drawFitText(ctx, text, x, y, maxW, weight, size, pal, color, align, baseline, minSize) {
        ctx.save();
        fitFont(ctx, text, maxW, weight, size, pal.sans, minSize);
        ctx.fillStyle = color;
        ctx.textAlign = align || 'left';
        ctx.textBaseline = baseline || 'top';
        ctx.fillText(ellipsize(ctx, text, maxW), x, y);
        ctx.restore();
    }

    function panelBoxes(w, h, ratio, stackRatio) {
        const pad = w < 520 ? 9 : 13;
        if (w >= 520) {
            const gap = 15;
            const inner = w - pad * 2 - gap;
            const w1 = inner * ratio;
            return [
                { x: pad, y: pad, w: w1, h: h - pad * 2 },
                { x: pad + w1 + gap, y: pad, w: inner - w1, h: h - pad * 2 },
            ];
        }
        const gap = 13;
        const inner = h - pad * 2 - gap;
        const h1 = inner * (stackRatio || 0.56);
        return [
            { x: pad, y: pad, w: w - pad * 2, h: h1 },
            { x: pad, y: pad + h1 + gap, w: w - pad * 2, h: inner - h1 },
        ];
    }

    function plotFrame(ctx, pal, box, cfg) {
        let titleH = 0;
        if (cfg.title) {
            const base = box.w < 320 ? 10 : 11.5;
            drawFitText(ctx, cfg.title, box.x, box.y, box.w, 600, base, pal, pal.titleInk, 'left', 'top', 8.5);
            titleH = base + 7;
        }
        const padL = cfg.padL != null ? cfg.padL : 34;
        const padR = cfg.padR != null ? cfg.padR : 10;
        const padB = cfg.padB != null ? cfg.padB : 20;
        const padT = (cfg.padT != null ? cfg.padT : 8) + titleH;
        const px = box.x + padL;
        const py = box.y + padT;
        const pw = Math.max(40, box.w - padL - padR);
        const ph = Math.max(36, box.h - padT - padB);
        const [x0, x1] = cfg.xr;
        const [y0, y1] = cfg.yr;
        const sx = (v) => px + ((v - x0) / (x1 - x0)) * pw;
        const sy = (v) => py + ph - ((v - y0) / (y1 - y0)) * ph;

        ctx.save();
        ctx.strokeStyle = pal.grid;
        ctx.lineWidth = 1;
        (cfg.yTicks || []).forEach((t) => {
            const y = Math.round(sy(t.v)) + 0.5;
            ctx.beginPath();
            ctx.moveTo(px, y);
            ctx.lineTo(px + pw, y);
            ctx.stroke();
        });
        (cfg.xTicks || []).forEach((t) => {
            if (!t.label) return;
            const x = Math.round(sx(t.v)) + 0.5;
            ctx.beginPath();
            ctx.moveTo(x, py);
            ctx.lineTo(x, py + ph);
            ctx.stroke();
        });
        ctx.restore();

        ctx.save();
        ctx.strokeStyle = pal.axis;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px, py + ph);
        ctx.lineTo(px + pw, py + ph);
        ctx.stroke();
        ctx.restore();

        const tickFont = box.w < 320 ? 8.5 : 9.5;
        ctx.save();
        ctx.font = `500 ${tickFont}px ${pal.sans}`;
        ctx.fillStyle = pal.dim;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        (cfg.yTicks || []).forEach((t) => {
            if (t.label == null) return;
            ctx.fillText(t.label, px - 5, sy(t.v));
        });
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        (cfg.xTicks || []).forEach((t) => {
            if (t.label == null) return;
            ctx.fillText(t.label, sx(t.v), py + ph + 5);
        });
        ctx.restore();

        if (cfg.xLabel) {
            drawFitText(ctx, cfg.xLabel, px + pw, py + ph + 5 + tickFont + 2, pw, 500, tickFont, pal, pal.dim, 'right', 'top', 8);
        }
        if (cfg.yLabel) {
            drawFitText(ctx, cfg.yLabel, box.x, py - 12, pw + padL - 4, 500, tickFont, pal, pal.dim, 'left', 'top', 8);
        }
        return { px, py, pw, ph, sx, sy };
    }

    function drawCurve(ctx, pts, color, width, dash) {
        if (pts.length < 2) return;
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        if (dash) ctx.setLineDash(dash);
        ctx.beginPath();
        let started = false;
        for (const p of pts) {
            if (!p) {
                started = false;
                continue;
            }
            if (!started) {
                ctx.moveTo(p[0], p[1]);
                started = true;
            } else {
                ctx.lineTo(p[0], p[1]);
            }
        }
        ctx.stroke();
        ctx.restore();
    }

    function drawDot(ctx, x, y, color, r, pal) {
        ctx.save();
        ctx.fillStyle = color;
        ctx.strokeStyle = pal.dark ? 'rgba(14,16,20,0.9)' : 'rgba(255,255,255,0.95)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
    }

    function drawVLine(ctx, x, y0, y1, color, dash, width) {
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = width || 1.2;
        if (dash) ctx.setLineDash(dash);
        ctx.beginPath();
        ctx.moveTo(Math.round(x) + 0.5, y0);
        ctx.lineTo(Math.round(x) + 0.5, y1);
        ctx.stroke();
        ctx.restore();
    }

    function drawBar(ctx, x, yTop, w, hh, color, radius) {
        ctx.save();
        ctx.fillStyle = color;
        roundRectPath(ctx, x, yTop, w, Math.max(1, hh), radius == null ? 3 : radius);
        ctx.fill();
        ctx.restore();
    }

    function drawGhostBar(ctx, x, yTop, w, hh, color, radius) {
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.2;
        ctx.setLineDash([3, 2.5]);
        roundRectPath(ctx, x + 0.5, yTop + 0.5, w - 1, Math.max(1.5, hh - 1), radius == null ? 3 : radius);
        ctx.stroke();
        ctx.restore();
    }

    function drawChip(ctx, pal, x, y, text, color, align) {
        ctx.save();
        const size = 9;
        ctx.font = `600 ${size}px ${pal.sans}`;
        const tw = ctx.measureText(text).width;
        const bw = tw + 11;
        const bh = size + 7;
        const bx = align === 'right' ? x - bw : align === 'center' ? x - bw / 2 : x;
        ctx.fillStyle = withAlpha(color, pal.dark ? 0.2 : 0.13);
        roundRectPath(ctx, bx, y, bw, bh, 999);
        ctx.fill();
        ctx.fillStyle = color;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, bx + 5.5, y + bh / 2 + 0.5);
        ctx.restore();
        return { w: bw, h: bh };
    }

    function niceTicks(lo, hi, count) {
        const span = hi - lo;
        if (!(span > 0)) return [{ v: lo, label: plain(lo, 2) }];
        const raw = span / Math.max(2, count);
        const mag = Math.pow(10, Math.floor(Math.log10(raw)));
        const norm = raw / mag;
        const step = (norm >= 5 ? 5 : norm >= 2 ? 2 : norm >= 1 ? 1 : 0.5) * mag;
        const dec = Math.max(0, Math.min(3, -Math.floor(Math.log10(step)) + (step < 1 ? 0 : 0)));
        const out = [];
        const start = Math.ceil(lo / step) * step;
        for (let v = start; v <= hi + 1e-9; v += step) {
            out.push({ v: Math.abs(v) < 1e-12 ? 0 : v, label: plain(Math.abs(v) < 1e-12 ? 0 : v, dec) });
        }
        return out;
    }

    function padRange(lo, hi, frac) {
        if (!(hi > lo)) {
            const c = hi || 1;
            return [c - 1, c + 1];
        }
        const p = (hi - lo) * (frac == null ? 0.14 : frac);
        return [lo - p, hi + p];
    }

    // =========================================================================
    // STORY 1: GAE(lambda) CREDIT ASSIGNMENT  (Worked Example 1)
    // =========================================================================
    function createGaeStory(zh) {
        const DELTA = [0.3, -0.4, 0.6];
        const LMAX = 8;
        const SWEEP = [0, 0.5, 2 / 3, 0.95, 1.0];

        const state = { lambda: 0.95, gamma: 1.0, manual: false };

        const advs = (gl) => {
            const a = [0, 0, 0];
            a[2] = DELTA[2];
            a[1] = DELTA[1] + gl * a[2];
            a[0] = DELTA[0] + gl * a[1];
            return a;
        };
        const lamStar = () => 0.4 / (0.6 * state.gamma);

        function sweepLambda(prog) {
            const n = SWEEP.length - 1;
            const u = clamp(prog, 0, 1) * n;
            const i = Math.min(n - 1, Math.floor(u));
            const t = easeInOutCubic(clamp((u - i - 0.12) / 0.72, 0, 1));
            return lerp(SWEEP[i], SWEEP[i + 1], t);
        }

        const stepShort = zh
            ? ['\u7b2c 0 \u6b65\uff1a\u5316\u7b80', '\u7b2c 1 \u6b65\uff1a\u51fa\u9519', '\u7b2c 2 \u6b65\uff1a\u7ea0\u9519']
            : ['Step 0 simplify', 'Step 1 error', 'Step 2 fix'];

        const paramLambda = {
            key: 'lambda',
            label: '\u03bb',
            min: 0,
            max: 1,
            step: 0.01,
            get: () => state.lambda,
            set: (v) => {
                state.lambda = v;
                state.manual = true;
            },
            format: (v) => v.toFixed(2),
            mode: 'pause-redraw',
        };
        const paramGamma = {
            key: 'gamma',
            label: '\u03b3',
            min: 0.8,
            max: 1,
            step: 0.01,
            get: () => state.gamma,
            set: (v) => {
                state.gamma = v;
            },
            format: (v) => v.toFixed(2),
        };

        function renderAct1(ctx, w, h, prog, pal, hooks) {
            if (!state.manual && !hooks.reduced) {
                state.lambda = sweepLambda(prog);
                hooks.syncParam('lambda', state.lambda);
            }
            const gl = state.gamma * state.lambda;
            const A = advs(gl);
            const ls = lamStar();
            const [bL, bR] = panelBoxes(w, h, 0.63, 0.58);

            // ---- left: continuous curves over lambda
            const yr = [-0.52, 0.78];
            const pf = plotFrame(ctx, pal, bL, {
                title: zh ? '\u00c2_t^\u03bb \u968f \u03bb \u8fde\u7eed\u53d8\u5316' : 'Continuous \u00c2_t^\u03bb vs. \u03bb',
                xr: [0, 1],
                yr,
                xTicks: [0, 0.25, 0.5, 0.75, 1].map((v) => ({ v, label: v.toFixed(2) })),
                yTicks: [-0.4, -0.2, 0, 0.2, 0.4, 0.6].map((v) => ({ v, label: plain(v, 1) })),
                xLabel: zh ? '\u8870\u51cf\u7cfb\u6570 \u03bb' : 'decay \u03bb',
                yLabel: zh ? '\u4f18\u52bf \u00c2_t^\u03bb' : 'advantage \u00c2_t^\u03bb',
                padL: bL.w < 300 ? 30 : 36,
            });

            // zero line
            drawCurve(ctx, [[pf.px, pf.sy(0)], [pf.px + pf.pw, pf.sy(0)]], pal.dash, 1.1, [4, 3]);

            // sign-flip band for step 1 (Â1 > 0)
            if (ls <= 1) {
                ctx.save();
                ctx.fillStyle = withAlpha(pal.amber, pal.dark ? 0.1 : 0.08);
                ctx.fillRect(pf.sx(ls), pf.py, pf.px + pf.pw - pf.sx(ls), pf.ph);
                ctx.restore();
            }

            const colors = [pal.blue, pal.amber, pal.teal];
            const series = [[], [], []];
            const N = 140;
            for (let i = 0; i <= N; i++) {
                const lam = i / N;
                const a = advs(state.gamma * lam);
                for (let k = 0; k < 3; k++) series[k].push([pf.sx(lam), pf.sy(a[k])]);
            }
            for (let k = 2; k >= 0; k--) drawCurve(ctx, series[k], colors[k], k === 1 ? 2.3 : 1.9);

            if (ls <= 1) {
                drawVLine(ctx, pf.sx(ls), pf.py, pf.py + pf.ph, withAlpha(pal.amber, 0.75), [5, 3], 1.3);
                drawFitText(
                    ctx,
                    `\u03bb* = ${ls.toFixed(3)}`,
                    clamp(pf.sx(ls) + 4, pf.px, pf.px + pf.pw - 54),
                    pf.py + 2,
                    60,
                    650,
                    9.5,
                    pal,
                    pal.amber,
                    'left',
                    'top'
                );
            }

            drawVLine(ctx, pf.sx(state.lambda), pf.py, pf.py + pf.ph, withAlpha(pal.slate, 0.55), [3, 3], 1.1);
            const labels = ['\u00c2\u2080', '\u00c2\u2081', '\u00c2\u2082'];
            for (let k = 0; k < 3; k++) {
                const x = pf.sx(state.lambda);
                const y = pf.sy(A[k]);
                drawDot(ctx, x, y, colors[k], 3.6, pal);
                const txt = `${labels[k]} ${sig(A[k], 2)}`;
                const right = x < pf.px + pf.pw * 0.62;
                drawFitText(
                    ctx,
                    txt,
                    right ? x + 7 : x - 7,
                    y - (k === 1 ? -4 : 12),
                    58,
                    650,
                    9.5,
                    pal,
                    colors[k],
                    right ? 'left' : 'right',
                    'top'
                );
            }

            // ---- right: per-step bars delta vs Â
            const pf2 = plotFrame(ctx, pal, bR, {
                title: zh ? '\u5f53\u524d \u03bb \u4e0b\u7684\u4e09\u6b65\u8f68\u8ff9' : 'Trajectory at current \u03bb',
                xr: [0, 3],
                yr: [-0.56, 0.8],
                xTicks: [],
                yTicks: [-0.4, -0.2, 0, 0.2, 0.4, 0.6].map((v) => ({ v, label: plain(v, 1) })),
                padL: bR.w < 220 ? 28 : 32,
                padB: 30,
            });
            drawCurve(ctx, [[pf2.px, pf2.sy(0)], [pf2.px + pf2.pw, pf2.sy(0)]], pal.axis, 1.1);
            const gw = pf2.pw / 3;
            const bw = Math.min(16, gw * 0.3);
            const zeroY = pf2.sy(0);
            for (let k = 0; k < 3; k++) {
                const cx = pf2.px + gw * (k + 0.5);
                const dY = pf2.sy(DELTA[k]);
                drawGhostBar(ctx, cx - bw - 2, Math.min(dY, zeroY), bw, Math.abs(dY - zeroY), withAlpha(pal.slate, 0.85));
                const aY = pf2.sy(A[k]);
                const col = A[k] >= 0 ? (k === 1 ? pal.amber : pal.blue) : pal.rose;
                drawBar(ctx, cx + 2, Math.min(aY, zeroY), bw, Math.abs(aY - zeroY), col);
                drawFitText(ctx, sig(A[k], 2), cx + 2 + bw / 2, A[k] >= 0 ? Math.min(aY, zeroY) - 11 : Math.max(aY, zeroY) + 2, gw - 4, 650, 9, pal, col, 'center', 'top');
                drawFitText(ctx, stepShort[k], cx, pf2.py + pf2.ph + 6, gw - 3, 550, 9, pal, pal.dim, 'center', 'top', 7.5);
            }
            drawFitText(
                ctx,
                zh ? '\u865a\u7ebf = \u03b4_t \u00b7 \u5b9e\u5fc3 = \u00c2_t^\u03bb' : 'dashed = \u03b4_t \u00b7 solid = \u00c2_t^\u03bb',
                pf2.px,
                pf2.py + pf2.ph + 18,
                pf2.pw,
                500,
                8.8,
                pal,
                pal.dim,
                'left',
                'top',
                7.5
            );

            const flipped = A[1] > 0;
            return [
                { label: zh ? '\u7b2c 0 \u6b65\uff08\u5316\u7b80\u6b63\u786e\uff09\u00c2\u2080' : 'Step 0 (correct) \u00c2\u2080', val: sig(A[0], 4), color: 'blue' },
                {
                    label: zh ? '\u7b2c 1 \u6b65\uff08\u79fb\u9879\u9519\u8bef\uff09\u00c2\u2081' : 'Step 1 (error) \u00c2\u2081',
                    val: sig(A[1], 4),
                    color: flipped ? 'amber' : 'teal',
                },
                {
                    label: zh ? '\u7b26\u53f7\u7ffb\u8f6c\u9608\u503c \u03bb*' : 'Sign-flip threshold \u03bb*',
                    val: ls <= 1 ? ls.toFixed(4) : zh ? `${ls.toFixed(3)}\uff08>1\uff0c\u4e0d\u7ffb\u8f6c\uff09` : `${ls.toFixed(3)} (>1, no flip)`,
                    color: 'slate',
                },
            ];
        }

        function renderAct2(ctx, w, h, prog, pal, hooks) {
            hooks.syncParam('lambda', state.lambda);
            const gl = state.gamma * state.lambda;
            const reveal = easeInOutCubic(clamp(prog * 1.25, 0, 1));
            const [bL, bR] = panelBoxes(w, h, 0.58, 0.56);

            const weights = [];
            for (let j = 0; j < LMAX; j++) weights.push(Math.pow(gl, j));
            const total = weights.reduce((s, v) => s + v, 0);

            const pf = plotFrame(ctx, pal, bL, {
                title: zh ? '\u56de\u4f20\u6838 (\u03b3\u03bb)\u02b2\uff1a\u672a\u6765\u6b8b\u5dee\u5bf9 t = 0 \u7684\u6743\u91cd' : 'Backward kernel (\u03b3\u03bb)\u02b2 onto step t = 0',
                xr: [-0.5, LMAX - 0.5],
                yr: [0, 1.12],
                xTicks: [],
                yTicks: [0, 0.25, 0.5, 0.75, 1].map((v) => ({ v, label: v.toFixed(2) })),
                padL: bL.w < 300 ? 30 : 34,
                padB: 30,
            });
            const gwj = pf.pw / LMAX;
            const bwj = Math.min(22, gwj * 0.56);
            let cum = 0;
            const cumPts = [];
            for (let j = 0; j < LMAX; j++) {
                const cx = pf.px + gwj * (j + 0.5);
                const shown = clamp(reveal * LMAX - j, 0, 1);
                const hh = (pf.sy(0) - pf.sy(weights[j])) * shown;
                const col = j === 0 ? pal.blue : withAlpha(pal.blue, pal.dark ? 0.62 : 0.5);
                drawBar(ctx, cx - bwj / 2, pf.sy(0) - hh, bwj, hh, col);
                cum += weights[j];
                cumPts.push([cx, pf.sy(total > 0 ? cum / total : 0)]);
                if (gwj > 24 || j % 2 === 0) {
                    drawFitText(ctx, `\u03b4${['\u2080', '\u2081', '\u2082', '\u2083', '\u2084', '\u2085', '\u2086', '\u2087'][j]}`, cx, pf.py + pf.ph + 5, gwj - 2, 550, 9, pal, pal.dim, 'center', 'top', 7.5);
                }
                if (j < 3 && shown > 0.9) {
                    drawFitText(ctx, weights[j].toFixed(2), cx, pf.sy(0) - hh - 11, gwj - 2, 650, 8.8, pal, pal.blue, 'center', 'top', 7.5);
                }
            }
            drawCurve(ctx, cumPts.slice(0, Math.max(2, Math.round(reveal * LMAX))), pal.violet, 1.8, [5, 3]);
            drawFitText(
                ctx,
                zh ? '\u7d2b\u865a\u7ebf\uff1a\u7d2f\u8ba1\u8d28\u91cf\u5360\u6bd4' : 'violet: cumulative mass share',
                pf.px,
                pf.py + pf.ph + 18,
                pf.pw,
                500,
                8.8,
                pal,
                pal.violet,
                'left',
                'top',
                7.5
            );

            // ---- right: bias / variance trade-off vs lambda
            const pf2 = plotFrame(ctx, pal, bR, {
                title: zh ? '\u504f\u5dee\uff08\u4f9d\u8d56 Critic\uff09vs. \u65b9\u5dee\uff08MC\uff09' : 'Bias (critic) vs. variance (MC)',
                xr: [0, 1],
                yr: [-0.05, 1.12],
                xTicks: [0, 0.5, 1].map((v) => ({ v, label: v.toFixed(1) })),
                yTicks: [0, 0.5, 1].map((v) => ({ v, label: v.toFixed(1) })),
                padL: bR.w < 220 ? 28 : 32,
                padB: 40,
            });
            const varMax = (() => {
                let s = 0;
                for (let j = 0; j < LMAX; j++) s += Math.pow(state.gamma * state.gamma, j);
                return s;
            })();
            const biasPts = [];
            const varPts = [];
            for (let i = 0; i <= 100; i++) {
                const lam = i / 100;
                const g = state.gamma * lam;
                let sum = 0;
                let sum2 = 0;
                for (let j = 0; j < LMAX; j++) {
                    sum += Math.pow(g, j);
                    sum2 += Math.pow(g * g, j);
                }
                biasPts.push([pf2.sx(lam), pf2.sy((1 - lam) * sum)]);
                varPts.push([pf2.sx(lam), pf2.sy(sum2 / varMax)]);
            }
            drawCurve(ctx, biasPts, pal.rose, 2);
            drawCurve(ctx, varPts, pal.teal, 2);
            drawVLine(ctx, pf2.sx(state.lambda), pf2.py, pf2.py + pf2.ph, withAlpha(pal.slate, 0.55), [3, 3], 1.1);
            let sumNow = 0;
            let sum2Now = 0;
            for (let j = 0; j < LMAX; j++) {
                sumNow += Math.pow(gl, j);
                sum2Now += Math.pow(gl * gl, j);
            }
            const biasNow = (1 - state.lambda) * sumNow;
            const varNow = sum2Now / varMax;
            drawDot(ctx, pf2.sx(state.lambda), pf2.sy(biasNow), pal.rose, 3.4, pal);
            drawDot(ctx, pf2.sx(state.lambda), pf2.sy(varNow), pal.teal, 3.4, pal);
            drawChip(ctx, pal, pf2.px, pf2.py + pf2.ph + 19, zh ? `\u504f\u5dee ${biasNow.toFixed(2)}` : `bias ${biasNow.toFixed(2)}`, pal.rose, 'left');
            drawChip(ctx, pal, pf2.px + pf2.pw, pf2.py + pf2.ph + 19, zh ? `\u65b9\u5dee ${varNow.toFixed(2)}` : `var ${varNow.toFixed(2)}`, pal.teal, 'right');

            return [
                { label: zh ? '\u6709\u6548\u56de\u4f20\u8de8\u5ea6 \u03a3(\u03b3\u03bb)\u02b2' : 'Effective span \u03a3(\u03b3\u03bb)\u02b2', val: sumNow.toFixed(3), color: 'blue' },
                { label: zh ? '\u03b4\u2083 \u7684\u56de\u4f20\u6743\u91cd (\u03b3\u03bb)\u00b3' : 'Weight on \u03b4\u2083: (\u03b3\u03bb)\u00b3', val: Math.pow(gl, 3).toFixed(4), color: 'violet' },
                { label: zh ? '\u65b9\u5dee\u4ee3\u7406\u91cf\uff08\u5f52\u4e00\u5316\uff09' : 'Variance proxy (norm.)', val: varNow.toFixed(3), color: 'teal' },
            ];
        }

        return {
            acts: [
                {
                    tab: zh ? '\u7b2c 1 \u5e55\uff1a\u7b26\u53f7\u7ffb\u8f6c' : 'Act 1 \u00b7 Sign flip',
                    title: zh ? 'GAE(\u03bb) \u8fde\u7eed\u4f18\u52bf\u66f2\u7ebf\u4e0e\u7b26\u53f7\u7ffb\u8f6c\u8fb9\u754c' : 'Continuous GAE(\u03bb) curves and the sign-flip boundary',
                    sub: zh
                        ? '\u7b97\u4f8b 1\uff1a\u03b4 = (+0.30, \u22120.40, +0.60)\uff0c\u62d6\u52a8 \u03bb \u89c2\u5bdf\u7b2c 1 \u6b65\u4f18\u52bf\u5728 \u03bb* = 0.4 / (0.6\u03b3) \u5904\u7531\u8d1f\u8f6c\u6b63\u3002'
                        : 'Worked Example 1 with \u03b4 = (+0.30, \u22120.40, +0.60); drag \u03bb and watch Step 1 flip sign at \u03bb* = 0.4 / (0.6\u03b3).',
                    duration: 13,
                    legend: [
                        { label: zh ? '\u00c2\u2080\uff08\u5316\u7b80\u6b63\u786e\uff09' : '\u00c2\u2080 (correct)', color: 'blue' },
                        { label: zh ? '\u00c2\u2081\uff08\u79fb\u9879\u9519\u8bef\uff09' : '\u00c2\u2081 (error)', color: 'amber' },
                        { label: zh ? '\u00c2\u2082\uff08\u9a8c\u7b97\u7ea0\u9519\uff09' : '\u00c2\u2082 (self-fix)', color: 'teal' },
                    ],
                    params: [paramLambda, paramGamma],
                    takeaway: zh
                        ? '<strong>\u03bb = 0 \u65f6\u7b2c 1 \u6b65\u7684\u4f18\u52bf\u4e3a \u22120.40</strong>\uff08\u5355\u6b65 TD \u51ed Critic \u4ef7\u503c\u4e0b\u964d\u8bc6\u522b\u51fa\u9519\u8bef\uff09\uff1b\u03b3 = 1 \u4e14 \u03bb > 2/3 \u540e\uff0c\u672b\u6b65\u7ea0\u9519\u7684 +0.60 \u56de\u4f20\u538b\u8fc7\u8be5\u6b65\u8d1f\u6b8b\u5dee\uff0c<strong>\u9519\u8bef\u6b65\u53cd\u800c\u83b7\u5f97\u6b63\u66f4\u65b0\uff08\u03bb = 0.95 \u65f6 +0.17\uff09</strong>\u3002'
                        : 'At <strong>\u03bb = 0 Step 1 reads \u22120.40</strong> (one-step TD sees the critic value drop); once \u03b3 = 1 and \u03bb > 2/3, the final +0.60 self-correction propagates back and <strong>rewards the erroneous step instead (+0.17 at \u03bb = 0.95)</strong>.',
                    onEnter: () => {
                        state.manual = false;
                    },
                    render: renderAct1,
                },
                {
                    tab: zh ? '\u7b2c 2 \u5e55\uff1a\u51e0\u4f55\u8870\u51cf\u6838' : 'Act 2 \u00b7 Decay kernel',
                    title: zh ? '\u6307\u6570\u8870\u51cf\u56de\u4f20\u6838 (\u03b3\u03bb)\u02b2 \u4e0e\u504f\u5dee\u2013\u65b9\u5dee\u6743\u8861' : 'Geometric backward kernel (\u03b3\u03bb)\u02b2 and the bias\u2013variance trade-off',
                    sub: zh
                        ? '\u672a\u6765\u7b2c j \u6b65 TD \u6b8b\u5dee \u03b4_(t+j) \u4ee5 (\u03b3\u03bb)\u02b2 \u7684\u6743\u91cd\u56de\u4f20\u81f3 t = 0\uff08\u89c6\u91ce L = 8\uff09\u3002'
                        : 'Future TD residuals \u03b4_(t+j) reach step t = 0 with weight (\u03b3\u03bb)\u02b2 over a horizon of L = 8.',
                    duration: 9,
                    legend: [
                        { label: zh ? '\u56de\u4f20\u6743\u91cd (\u03b3\u03bb)\u02b2' : 'kernel (\u03b3\u03bb)\u02b2', color: 'blue' },
                        { label: zh ? '\u7d2f\u8ba1\u8d28\u91cf' : 'cumulative mass', color: 'violet' },
                        { label: zh ? '\u504f\u5dee\u4ee3\u7406\u91cf' : 'bias proxy', color: 'rose' },
                        { label: zh ? '\u65b9\u5dee\u4ee3\u7406\u91cf' : 'variance proxy', color: 'teal' },
                    ],
                    params: [paramLambda, paramGamma],
                    onEnter: () => {
                        if (!state.manual) state.lambda = 0.95;
                    },
                    takeaway: zh
                        ? '\u03bb \u8d8a\u5927\uff0c\u56de\u4f20\u6838\u8870\u51cf\u8d8a\u6162\u3001<strong>\u8d8a\u63a5\u8fd1\u65e0\u504f\u7684\u8499\u7279\u5361\u6d1b\u56de\u62a5\uff08\u504f\u5dee\u2193\u3001\u65b9\u5dee\u2191\uff09</strong>\uff1b\u03bb \u8d8a\u5c0f\u5219\u8d8a\u4f9d\u8d56\u4e2d\u95f4\u6b65 Critic \u9884\u6d4b\uff0c<strong>\u65b9\u5dee\u964d\u4f4e\u4f46\u5f15\u5165\u4ef7\u503c\u51fd\u6570\u504f\u5dee</strong>\u3002'
                        : 'A larger \u03bb decays more slowly and <strong>approaches the unbiased Monte Carlo return (bias \u2193, variance \u2191)</strong>; a smaller \u03bb leans on intermediate critic predictions, <strong>cutting variance but injecting value-function bias</strong>.',
                    render: renderAct2,
                },
            ],
        };
    }

    // =========================================================================
    // STORY 2: CLIPPING, SEQUENCE RATIOS AND LENGTH NORMALIZATION
    // =========================================================================
    function createClipStory(zh) {
        const EPS = 0.2;
        const LO = 1 - EPS;
        const HI = 1 + EPS;
        const RHO0 = 0.05;
        const L0 = 8;

        const state = {
            rho: 2.0,
            adv: 1,
            cap: 2.0,
            rho1: 2.0,
            rho2: 0.5,
            t1: 2,
            t2: 8,
            manual: false,
        };

        const gate = (r, A) => (A > 0 ? (r <= HI ? 1 : 0) : r >= LO ? 1 : 0);
        const cPPO = (r, A) => A * r * gate(r, A);
        const cTIS = (r, A, C) => A * Math.min(r, C);
        const cMIS = (r, A, C) => (r >= 0.5 && r <= C ? A * r : 0);
        const cIS = (r, A) => A * r;

        const uPPO = (r, A) => (A > 0 ? A * (Math.min(r, HI) - RHO0) : r <= LO ? 0 : A * (r - LO));
        const uTIS = (r, A, C) => (r <= C ? A * (r - RHO0) : A * (C - RHO0) + A * C * Math.log(r / C));
        const uMIS = (r, A, C) => (r < 0.5 ? 0 : r <= C ? A * (r - 0.5) : A * (C - 0.5));
        const uIS = (r, A) => A * (r - RHO0);

        const advParam = {
            key: 'adv',
            label: zh ? '\u4f18\u52bf A' : 'advantage A',
            min: -1,
            max: 1,
            step: 2,
            get: () => state.adv,
            set: (v) => {
                state.adv = v >= 0 ? 1 : -1;
            },
            format: (v) => (v >= 0 ? 'A = +1' : 'A = \u22121'),
        };
        const capParam = {
            key: 'cap',
            label: zh ? '\u4e0a\u9650 C' : 'cap C',
            min: 1.2,
            max: 3,
            step: 0.05,
            get: () => state.cap,
            set: (v) => {
                state.cap = v;
            },
            format: (v) => v.toFixed(2),
        };
        const rhoParam = {
            key: 'rho',
            label: '\u03c1',
            min: 0.05,
            max: 3.5,
            step: 0.05,
            get: () => state.rho,
            set: (v) => {
                state.rho = v;
                state.manual = true;
            },
            format: (v) => v.toFixed(2),
            mode: 'pause-redraw',
        };

        function renderAct1(ctx, w, h, prog, pal, hooks) {
            if (!state.manual && !hooks.reduced) {
                const t = easeInOutCubic(clamp((prog - 0.05) / 0.9, 0, 1));
                state.rho = lerp(0.2, 3.4, t);
                hooks.syncParam('rho', state.rho);
            }
            const A = state.adv;
            const C = state.cap;
            const [bL, bR] = panelBoxes(w, h, 0.5, 0.5);
            const xr = [0, 3.5];
            const xTicks = [0, 1, 2, 3].map((v) => ({ v, label: v.toFixed(0) }));

            const samples = [];
            for (let i = 0; i <= 160; i++) samples.push(RHO0 + (3.5 - RHO0) * (i / 160));

            const uVals = samples.flatMap((r) => [uPPO(r, A), uTIS(r, A, C), uMIS(r, A, C), uIS(r, A)]);
            const cVals = samples.flatMap((r) => [cPPO(r, A), cTIS(r, A, C), cMIS(r, A, C), cIS(r, A)]);
            const uR = padRange(Math.min(0, ...uVals), Math.max(0, ...uVals), 0.12);
            const cR = padRange(Math.min(0, ...cVals), Math.max(0, ...cVals), 0.12);

            const panels = [
                {
                    box: bL,
                    title: zh ? '\u4ee3\u7406\u76ee\u6807 \u2212\u2112(\u03c1)' : 'Surrogate objective \u2212\u2112(\u03c1)',
                    fns: [uPPO, uTIS, uMIS, uIS],
                    yr: uR,
                },
                {
                    box: bR,
                    title: zh ? '\u6709\u6548\u68af\u5ea6\u6743\u91cd c(\u03c1) = \u2212\u2202\u2112/\u2202\u2113' : 'Gradient weight c(\u03c1) = \u2212\u2202\u2112/\u2202\u2113',
                    fns: [cPPO, cTIS, cMIS, cIS],
                    yr: cR,
                },
            ];

            let kpi = null;
            panels.forEach((p, pi) => {
                const pf = plotFrame(ctx, pal, p.box, {
                    title: p.title,
                    xr,
                    yr: p.yr,
                    xTicks,
                    yTicks: niceTicks(p.yr[0], p.yr[1], 4),
                    xLabel: zh ? '\u6bd4\u7387 \u03c1' : 'ratio \u03c1',
                    padL: p.box.w < 260 ? 30 : 34,
                    padB: 26,
                });
                // clip band + cap line
                ctx.save();
                ctx.fillStyle = withAlpha(pal.blue, pal.dark ? 0.12 : 0.09);
                ctx.fillRect(pf.sx(LO), pf.py, pf.sx(HI) - pf.sx(LO), pf.ph);
                ctx.restore();
                drawVLine(ctx, pf.sx(C), pf.py, pf.py + pf.ph, withAlpha(pal.amber, 0.6), [4, 3], 1.1);
                drawCurve(ctx, [[pf.px, pf.sy(0)], [pf.px + pf.pw, pf.sy(0)]], pal.dash, 1, [4, 3]);

                const cols = [pal.blue, pal.amber, pal.violet, pal.slate];
                const widths = [2.3, 2.3, 1.9, 1.3];
                const dashes = [null, null, null, [4, 3]];
                for (let k = 3; k >= 0; k--) {
                    const pts = samples.map((r) => [pf.sx(r), pf.sy(p.fns[k](r, A, C))]);
                    drawCurve(ctx, pts, cols[k], widths[k], dashes[k]);
                }
                drawVLine(ctx, pf.sx(state.rho), pf.py, pf.py + pf.ph, withAlpha(pal.slate, 0.5), [3, 3], 1.1);
                const vals = p.fns.map((fn) => fn(state.rho, A, C));
                for (let k = 0; k < 3; k++) drawDot(ctx, pf.sx(state.rho), pf.sy(vals[k]), cols[k], 3.3, pal);
                if (pi === 1) {
                    kpi = vals;
                    drawChip(ctx, pal, pf.px + pf.pw - 2, pf.py + 1, `\u03c1 = ${state.rho.toFixed(2)}`, pal.slate, 'right');
                }
            });

            return [
                { label: zh ? 'PPO-Clip \u68af\u5ea6\u7cfb\u6570 c' : 'PPO-Clip weight c', val: sig(kpi[0], 3), color: 'blue' },
                { label: zh ? 'TIS / CISPO \u68af\u5ea6\u7cfb\u6570 c' : 'TIS / CISPO weight c', val: sig(kpi[1], 3), color: 'amber' },
                { label: zh ? 'MIS \u68af\u5ea6\u7cfb\u6570 c' : 'MIS weight c', val: sig(kpi[2], 3), color: 'violet' },
            ];
        }

        function renderAct2(ctx, w, h, prog, pal) {
            const A = state.adv;
            const r1 = state.rho1;
            const r2 = state.rho2;
            const q = Math.sqrt(r1 * r2);
            const N = 1;
            const T = 2;
            const grpo = [((A / (N * T)) * r1 * gate(r1, A)), ((A / (N * T)) * r2 * gate(r2, A))];
            const gspo = [((A / (N * T)) * q * gate(q, A)), ((A / (N * T)) * q * gate(q, A))];
            const reveal = easeInOutCubic(clamp(prog * 1.4, 0, 1));
            const [bL, bR] = panelBoxes(w, h, 0.47, 0.46);

            // ---- left: log-scale ratio ladder
            const lo = Math.log(0.18);
            const hi = Math.log(3.3);
            const pf = plotFrame(ctx, pal, bL, {
                title: zh ? '\u6bd4\u7387\u6807\u5c3a\uff08\u5bf9\u6570\u5750\u6807\uff09\u4e0e\u88c1\u526a\u533a\u95f4' : 'Ratio ladder (log scale) and clip window',
                xr: [lo, hi],
                yr: [0, 1],
                xTicks: [0.2, 0.5, 0.8, 1, 1.2, 2, 3].map((v) => ({ v: Math.log(v), label: v.toString() })),
                yTicks: [],
                padL: 14,
                padR: 14,
                padB: 24,
            });
            ctx.save();
            ctx.fillStyle = withAlpha(pal.blue, pal.dark ? 0.13 : 0.1);
            ctx.fillRect(pf.sx(Math.log(LO)), pf.py, pf.sx(Math.log(HI)) - pf.sx(Math.log(LO)), pf.ph);
            ctx.restore();
            drawFitText(
                ctx,
                zh ? '\u88c1\u526a\u533a\u95f4 [0.8, 1.2]' : 'clip window [0.8, 1.2]',
                pf.sx(0),
                pf.py + 2,
                90,
                600,
                8.8,
                pal,
                pal.blue,
                'center',
                'top',
                7.5
            );

            const rows = [
                { v: r1, label: zh ? '\u4f4d\u7f6e 1 \u6bd4\u7387 \u03c1\u2081' : 'token 1 ratio \u03c1\u2081', color: pal.blue, m: gate(r1, A) },
                { v: r2, label: zh ? '\u4f4d\u7f6e 2 \u6bd4\u7387 \u03c1\u2082' : 'token 2 ratio \u03c1\u2082', color: pal.amber, m: gate(r2, A) },
                { v: q, label: zh ? '\u5e8f\u5217\u51e0\u4f55\u5e73\u5747 q' : 'sequence ratio q', color: pal.violet, m: gate(q, A) },
            ];
            rows.forEach((row, i) => {
                const y = pf.py + pf.ph * (0.3 + i * 0.26);
                ctx.save();
                ctx.strokeStyle = withAlpha(row.color, 0.42);
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.moveTo(pf.px, y);
                ctx.lineTo(pf.px + pf.pw, y);
                ctx.stroke();
                ctx.restore();
                const x = clamp(pf.sx(Math.log(clamp(row.v, 0.18, 3.3))), pf.px, pf.px + pf.pw);
                drawDot(ctx, x, y, row.color, 5, pal);
                drawFitText(ctx, `${row.label} = ${row.v.toFixed(2)}`, pf.px, y - 14, pf.pw * 0.68, 600, 9.2, pal, row.color, 'left', 'top', 7.5);
                const gateTxt = row.m === 1 ? 'm = 1' : 'm = 0';
                drawFitText(ctx, gateTxt, pf.px + pf.pw, y - 14, pf.pw * 0.3, 650, 9.2, pal, row.m === 1 ? pal.teal : pal.rose, 'right', 'top', 7.5);
            });

            // ---- right: per-token coefficients
            const all = [...grpo, ...gspo];
            const yr = padRange(Math.min(0, ...all), Math.max(0, ...all), 0.3);
            const pf2 = plotFrame(ctx, pal, bR, {
                title: zh ? '\u5355\u4f4d\u7f6e\u68af\u5ea6\u7cfb\u6570 c_it' : 'Per-token gradient coefficient c_it',
                xr: [0, 2],
                yr,
                xTicks: [],
                yTicks: niceTicks(yr[0], yr[1], 4),
                padL: bR.w < 230 ? 30 : 34,
                padB: 46,
            });
            drawCurve(ctx, [[pf2.px, pf2.sy(0)], [pf2.px + pf2.pw, pf2.sy(0)]], pal.axis, 1.1);
            const gw = pf2.pw / 2;
            const bw = Math.min(20, gw * 0.26);
            const zeroY = pf2.sy(0);
            for (let t = 0; t < 2; t++) {
                const cx = pf2.px + gw * (t + 0.5);
                const vals = [grpo[t], gspo[t]];
                const cols = [pal.blue, pal.violet];
                vals.forEach((v, k) => {
                    const target = pf2.sy(v);
                    const hh = Math.abs(target - zeroY) * reveal;
                    const top = v >= 0 ? zeroY - hh : zeroY;
                    const bx = cx + (k === 0 ? -bw - 3 : 3);
                    if (Math.abs(v) < 1e-9) {
                        drawGhostBar(ctx, bx, zeroY - 5, bw, 5, withAlpha(cols[k], 0.8));
                    } else {
                        drawBar(ctx, bx, top, bw, hh, cols[k]);
                    }
                });
                drawFitText(
                    ctx,
                    zh ? `\u4f4d\u7f6e ${t + 1}` : `token ${t + 1}`,
                    cx,
                    pf2.py + pf2.ph + 5,
                    gw - 4,
                    550,
                    9,
                    pal,
                    pal.dim,
                    'center',
                    'top',
                    7.5
                );
                drawFitText(ctx, `GRPO ${sig(grpo[t], 2)}`, cx, pf2.py + pf2.ph + 17, gw - 4, 650, 8.8, pal, pal.blue, 'center', 'top', 7.5);
                drawFitText(ctx, `GSPO ${sig(gspo[t], 2)}`, cx, pf2.py + pf2.ph + 28, gw - 4, 650, 8.8, pal, pal.violet, 'center', 'top', 7.5);
            }

            return [
                { label: zh ? '\u5e8f\u5217\u6bd4\u7387 q = \u221a(\u03c1\u2081\u03c1\u2082)' : 'Sequence ratio q = \u221a(\u03c1\u2081\u03c1\u2082)', val: q.toFixed(4), color: 'violet' },
                { label: zh ? 'GRPO (c\u2081, c\u2082)' : 'GRPO (c\u2081, c\u2082)', val: pair(grpo[0], grpo[1], 2), color: 'blue' },
                { label: zh ? 'GSPO (c\u2081, c\u2082)' : 'GSPO (c\u2081, c\u2082)', val: pair(gspo[0], gspo[1], 2), color: 'violet' },
            ];
        }

        function renderAct3(ctx, w, h, prog, pal) {
            const T1 = Math.round(state.t1);
            const T2 = Math.round(state.t2);
            const Ng = 2;
            const D = T1 + T2;
            const rows = [
                { name: 'GRPO', color: pal.blue, c1: 1 / (Ng * T1), c2: -1 / (Ng * T2) },
                { name: 'Dr. GRPO', color: pal.teal, c1: 0.5 / (Ng * L0), c2: -0.5 / (Ng * L0) },
                { name: 'DAPO', color: pal.amber, c1: 1 / D, c2: -1 / D },
            ];
            const reveal = easeInOutCubic(clamp(prog * 1.4, 0, 1));
            const [bL, bR] = panelBoxes(w, h, 0.5, 0.5);

            const maxTok = Math.max(...rows.map((r) => Math.max(Math.abs(r.c1), Math.abs(r.c2))));
            const pf = plotFrame(ctx, pal, bL, {
                title: zh ? '\u5355 Token \u6743\u91cd |c_it|' : 'Per-token weight |c_it|',
                xr: [0, 3],
                yr: [0, maxTok * 1.3],
                xTicks: [],
                yTicks: niceTicks(0, maxTok * 1.3, 4),
                padL: bL.w < 260 ? 34 : 40,
                padB: 44,
            });
            const gw = pf.pw / 3;
            const bw = Math.min(18, gw * 0.26);
            rows.forEach((r, i) => {
                const cx = pf.px + gw * (i + 0.5);
                [Math.abs(r.c1), Math.abs(r.c2)].forEach((v, k) => {
                    const hh = (pf.sy(0) - pf.sy(v)) * reveal;
                    const bx = cx + (k === 0 ? -bw - 3 : 3);
                    drawBar(ctx, bx, pf.sy(0) - hh, bw, hh, k === 0 ? r.color : withAlpha(r.color, pal.dark ? 0.45 : 0.38));
                });
                drawFitText(ctx, r.name, cx, pf.py + pf.ph + 5, gw - 3, 600, 9, pal, pal.dim, 'center', 'top', 7.5);
                drawFitText(
                    ctx,
                    `${Math.abs(r.c1).toFixed(4)} / ${Math.abs(r.c2).toFixed(4)}`,
                    cx,
                    pf.py + pf.ph + 17,
                    gw - 3,
                    650,
                    8.6,
                    pal,
                    r.color,
                    'center',
                    'top',
                    7
                );
            });
            drawFitText(
                ctx,
                zh
                    ? `\u5de6 = \u77ed\u6b63\u786e (T\u2081 = ${T1})\uff0c\u53f3 = \u957f\u9519\u8bef (T\u2082 = ${T2})`
                    : `left = short correct (T\u2081 = ${T1}), right = long wrong (T\u2082 = ${T2})`,
                pf.px,
                pf.py + pf.ph + 30,
                pf.pw,
                500,
                8.6,
                pal,
                pal.dim,
                'left',
                'top',
                7.2
            );

            const sums = rows.map((r) => [r.c1 * T1, r.c2 * T2]);
            const flat = sums.flat();
            const yr = padRange(Math.min(...flat), Math.max(...flat), 0.3);
            const pf2 = plotFrame(ctx, pal, bR, {
                title: zh ? '\u6574\u53e5\u7cfb\u6570\u4ee3\u6570\u548c \u03a3_t c_it' : 'Per-response coefficient sum \u03a3_t c_it',
                xr: [0, 3],
                yr,
                xTicks: [],
                yTicks: niceTicks(yr[0], yr[1], 4),
                padL: bR.w < 260 ? 32 : 38,
                padB: 32,
            });
            drawCurve(ctx, [[pf2.px, pf2.sy(0)], [pf2.px + pf2.pw, pf2.sy(0)]], pal.axis, 1.1);
            const gw2 = pf2.pw / 3;
            const bw2 = Math.min(18, gw2 * 0.26);
            const zy = pf2.sy(0);
            rows.forEach((r, i) => {
                const cx = pf2.px + gw2 * (i + 0.5);
                sums[i].forEach((v, k) => {
                    const hh = Math.abs(pf2.sy(v) - zy) * reveal;
                    const top = v >= 0 ? zy - hh : zy;
                    const bx = cx + (k === 0 ? -bw2 - 3 : 3);
                    drawBar(ctx, bx, top, bw2, hh, k === 0 ? r.color : withAlpha(r.color, pal.dark ? 0.45 : 0.38));
                });
                drawFitText(ctx, r.name, cx, pf2.py + pf2.ph + 5, gw2 - 3, 600, 9, pal, pal.dim, 'center', 'top', 7.5);
                drawFitText(
                    ctx,
                    `${sig(sums[i][0], 2)} / ${sig(sums[i][1], 2)}`,
                    cx,
                    pf2.py + pf2.ph + 17,
                    gw2 - 3,
                    650,
                    8.6,
                    pal,
                    r.color,
                    'center',
                    'top',
                    7
                );
            });

            return [
                { label: zh ? 'GRPO \u5355 token\uff08\u77ed, \u957f\uff09' : 'GRPO per token (short, long)', val: pair(rows[0].c1, rows[0].c2, 4), color: 'blue' },
                { label: zh ? 'Dr. GRPO \u5355 token' : 'Dr. GRPO per token', val: pair(rows[1].c1, rows[1].c2, 5), color: 'teal' },
                { label: zh ? 'DAPO \u5355 token' : 'DAPO per token', val: pair(rows[2].c1, rows[2].c2, 4), color: 'amber' },
            ];
        }

        return {
            acts: [
                {
                    tab: zh ? '\u7b2c 1 \u5e55\uff1a\u88c1\u526a\u4e0e\u622a\u65ad' : 'Act 1 \u00b7 Clip vs. cap',
                    title: zh ? 'PPO-Clip\u3001TIS / CISPO \u4e0e MIS \u7684\u68af\u5ea6\u95e8\u63a7' : 'Gradient gating: PPO-Clip vs. TIS / CISPO vs. MIS',
                    sub: zh
                        ? '\u5de6\u56fe\u4e3a\u4ee3\u7406\u76ee\u6807\uff0c\u53f3\u56fe\u4e3a\u5bf9 logprob \u7684\u6709\u6548\u8d1f\u68af\u5ea6\u6743\u91cd c(\u03c1) = \u2212\u2202\u2112/\u2202\u2113\uff08PPO \u03b5 = 0.2\uff0cMIS \u7a97\u53e3 [0.5, C]\uff09\u3002'
                        : 'Left: surrogate objective. Right: effective negative gradient weight on the logprob, c(\u03c1) = \u2212\u2202\u2112/\u2202\u2113 (PPO \u03b5 = 0.2, MIS window [0.5, C]).',
                    duration: 12,
                    legend: [
                        { label: 'PPO-Clip', color: 'blue' },
                        { label: 'TIS / CISPO', color: 'amber' },
                        { label: 'MIS', color: 'violet' },
                        { label: zh ? '\u7cbe\u786e IS' : 'Exact IS', color: 'slate' },
                    ],
                    params: [rhoParam, advParam, capParam],
                    takeaway: zh
                        ? '\u8d8a\u8fc7\u4e0a\u754c\u540e\uff0c<strong>PPO-Clip \u7684\u68af\u5ea6\u7cfb\u6570\u76f4\u63a5\u5f52\u96f6</strong>\uff08\u8be5 token \u5f7b\u5e95\u505c\u6b62\u5b66\u4e60\uff09\uff0c\u800c <strong>TIS / CISPO \u628a\u622a\u65ad\u6743\u91cd\u653e\u5165 stop-gradient\uff0c\u4ecd\u4ee5\u6052\u5b9a\u5e45\u5ea6 \u00b1C \u6301\u7eed\u66f4\u65b0</strong>\uff1bMIS \u5219\u76f4\u63a5\u4e22\u5f03\u7a97\u53e3\u5916\u6837\u672c\u3002'
                        : 'Past the upper bound, <strong>PPO-Clip drives the coefficient to exactly zero</strong> (that token stops learning), whereas <strong>TIS / CISPO keep the capped weight inside stop-gradient and keep updating at a constant \u00b1C</strong>; MIS simply discards out-of-window samples.',
                    onEnter: () => {
                        state.manual = false;
                    },
                    render: renderAct1,
                },
                {
                    tab: zh ? '\u7b2c 2 \u5e55\uff1aGRPO vs. GSPO' : 'Act 2 \u00b7 GRPO vs. GSPO',
                    title: zh ? '\u9010 Token \u88c1\u526a\u4e0e\u5e8f\u5217\u51e0\u4f55\u5e73\u5747\u6bd4\u7387' : 'Token-wise clipping vs. the geometric-mean sequence ratio',
                    sub: zh
                        ? '\u7b97\u4f8b 3\uff1a\u5355\u6761\u4e24\u6b65\u56de\u7b54 (N = 1, T = 2)\uff0c\u9ed8\u8ba4 \u03c1\u2081 = 2.0\u3001\u03c1\u2082 = 0.5\uff0c\u5e8f\u5217\u6bd4\u7387 q = \u221a(\u03c1\u2081\u03c1\u2082) \u6070\u597d\u62b5\u6d88\u4e3a 1\u3002'
                        : 'Worked Example 3: one two-token response (N = 1, T = 2) with \u03c1\u2081 = 2.0, \u03c1\u2082 = 0.5, whose geometric mean q = \u221a(\u03c1\u2081\u03c1\u2082) cancels to exactly 1.',
                    duration: 8,
                    legend: [
                        { label: zh ? 'GRPO\uff08\u9010 token \u6bd4\u7387\uff09' : 'GRPO (per-token ratio)', color: 'blue' },
                        { label: zh ? 'GSPO\uff08\u5e8f\u5217\u6bd4\u7387 q\uff09' : 'GSPO (sequence ratio q)', color: 'violet' },
                        { label: zh ? '\u4f4d\u7f6e 2 \u6bd4\u7387' : 'token 2 ratio', color: 'amber' },
                    ],
                    params: [
                        {
                            key: 'rho1',
                            label: '\u03c1\u2081',
                            min: 0.2,
                            max: 3,
                            step: 0.05,
                            get: () => state.rho1,
                            set: (v) => {
                                state.rho1 = v;
                            },
                            format: (v) => v.toFixed(2),
                        },
                        {
                            key: 'rho2',
                            label: '\u03c1\u2082',
                            min: 0.2,
                            max: 3,
                            step: 0.05,
                            get: () => state.rho2,
                            set: (v) => {
                                state.rho2 = v;
                            },
                            format: (v) => v.toFixed(2),
                        },
                        advParam,
                    ],
                    takeaway: zh
                        ? '\u9ed8\u8ba4\u503c\u4e0b\uff08A = +1\uff09\uff1a<strong>GRPO \u5f97\u5230 (0, +0.25)</strong>\u2014\u2014\u4f4d\u7f6e 1 \u56e0 \u03c1\u2081 = 2.0 > 1.2 \u88ab\u88c1\u6389\u68af\u5ea6\uff1b\u800c <strong>GSPO \u56e0 q = 1.0 \u843d\u5728\u533a\u95f4\u5185\uff0c\u5168\u53e5\u7b49\u6743\u5f97\u5230 (+0.50, +0.50)</strong>\u3002'
                        : 'At the defaults (A = +1), <strong>GRPO gives (0, +0.25)</strong>\u2014token 1 is clipped away because \u03c1\u2081 = 2.0 > 1.2\u2014while <strong>GSPO sees q = 1.0 inside the window and updates the whole sentence evenly: (+0.50, +0.50)</strong>.',
                    render: renderAct2,
                },
                {
                    tab: zh ? '\u7b2c 3 \u5e55\uff1a\u957f\u5ea6\u5f52\u4e00\u5316' : 'Act 3 \u00b7 Length norm',
                    title: zh ? 'GRPO\u3001Dr. GRPO \u4e0e DAPO \u7684\u957f\u5ea6\u5f52\u4e00\u5316\u504f\u5dee' : 'Length-normalization bias: GRPO vs. Dr. GRPO vs. DAPO',
                    sub: zh
                        ? '\u540c\u4e00\u63d0\u793a\u91c7\u6837 N = 2\uff1a\u77ed\u56de\u7b54\u6b63\u786e (R\u2081 = 1)\u3001\u957f\u56de\u7b54\u9519\u8bef (R\u2082 = 0)\uff0c\u53d6 \u03c1_it = 1\u3001\u957f\u5ea6\u9884\u7b97 L\u2080 = 8\u3002'
                        : 'Two sampled responses per prompt: a short correct one (R\u2081 = 1) and a long wrong one (R\u2082 = 0), with \u03c1_it = 1 and length budget L\u2080 = 8.',
                    duration: 8,
                    legend: [
                        { label: 'GRPO', color: 'blue' },
                        { label: 'Dr. GRPO', color: 'teal' },
                        { label: 'DAPO', color: 'amber' },
                    ],
                    params: [
                        {
                            key: 't1',
                            label: zh ? '\u77ed\u56de\u7b54 T\u2081' : 'short T\u2081',
                            min: 1,
                            max: 12,
                            step: 1,
                            get: () => state.t1,
                            set: (v) => {
                                state.t1 = Math.round(v);
                            },
                            format: (v) => String(Math.round(v)),
                        },
                        {
                            key: 't2',
                            label: zh ? '\u957f\u56de\u7b54 T\u2082' : 'long T\u2082',
                            min: 2,
                            max: 16,
                            step: 1,
                            get: () => state.t2,
                            set: (v) => {
                                state.t2 = Math.round(v);
                            },
                            format: (v) => String(Math.round(v)),
                        },
                    ],
                    takeaway: zh
                        ? '<strong>GRPO \u5f3a\u884c\u4ee4\u4e24\u6761\u56de\u7b54\u7684\u6574\u53e5\u7cfb\u6570\u548c\u7edd\u5bf9\u503c\u76f8\u7b49\uff08\u5747\u4e3a 0.50\uff09</strong>\uff0c\u4ee3\u4ef7\u662f\u957f\u9519\u8bef\u56de\u7b54\u91cc\u6bcf\u4e2a token \u53ea\u627f\u62c5 \u22120.0625 \u7684\u60e9\u7f5a\uff1b<strong>Dr. GRPO \u4e0e DAPO \u7ed9\u6bcf\u4e2a\u6709\u6548 token \u76f8\u7b49\u5f3a\u5ea6</strong>\uff0c\u957f\u9519\u8bef\u56de\u7b54\u56e0\u800c\u627f\u53d7\u6210\u6bd4\u4f8b\u589e\u5927\u7684\u603b\u60e9\u7f5a\u3002'
                        : '<strong>GRPO forces both responses to the same total magnitude (0.50 each)</strong>, so every token of the long wrong answer only carries \u22120.0625 of penalty; <strong>Dr. GRPO and DAPO give every valid token equal strength</strong>, so the long wrong answer absorbs a proportionally larger total penalty.',
                    render: renderAct3,
                },
            ],
        };
    }

    // =========================================================================
    // STORY 3: REWARD-SHIFT DRIFT AND TOP-K SCORE CENTERING
    // =========================================================================
    function createScStory(zh) {
        const MU4 = [0.5, 0.3, 0.12, 0.08];
        const PI4 = [0.4, 0.2, 0.3, 0.1];
        const MU2 = [0.2, 0.8];
        const PI2 = [0.6, 0.4];
        const NAMES4 = ['A', 'B', 'C', 'D'];
        const NAMES2 = ['A', 'B'];

        const state = { b: 1.0, cap: 1.4, scenario: 1, topk: 2, manual: false };

        function scenarioData(idx) {
            const two = idx >= 2;
            const mu = two ? MU2 : MU4;
            const pi = two ? PI2 : PI4;
            const names = two ? NAMES2 : NAMES4;
            const constant = idx === 0 || idx === 2;
            const rew = mu.map((_, v) => (constant ? 1 : v === 0 ? 1 : 0));
            return { mu, pi, names, rew, constant, two };
        }

        function scenarioLabel(idx) {
            const d = scenarioData(idx);
            if (zh) return `${d.two ? '2 \u8bcd' : '4 \u8bcd'} \u00b7 ${d.constant ? '\u5e38\u6570' : '\u6709\u4fe1\u53f7'}`;
            return `${d.two ? '2-tok' : '4-tok'} \u00b7 ${d.constant ? 'const' : 'signal'}`;
        }

        function estimate(b) {
            const { mu, pi, rew } = scenarioData(state.scenario);
            const C = state.cap;
            const g = mu.map((_, v) => (v === 0 ? 1 : 0) - pi[0]);
            const Av = rew.map((r) => r + b);
            const muW = mu.map((m, v) => Math.min(pi[v], C * m)); // = mu_v * w_v
            const hBar1 = mu.reduce((s, m, v) => s + m * g[v], 0);
            const hBarW = muW.reduce((s, mw, v) => s + mw * g[v], 0);
            const meanA = mu.reduce((s, m, v) => s + m * Av[v], 0);
            return {
                unc: mu.reduce((s, m, v) => s + m * Av[v] * g[v], 0),
                eis: pi.reduce((s, p, v) => s + p * Av[v] * g[v], 0),
                tis: muW.reduce((s, mw, v) => s + mw * Av[v] * g[v], 0),
                sc: mu.reduce((s, m, v) => s + m * Av[v] * (g[v] - hBar1), 0),
                tsc: muW.reduce((s, mw, v) => s + mw * Av[v] * g[v], 0) - hBarW * meanA,
                hBar1,
                hBarW,
            };
        }

        const KEYS = ['unc', 'eis', 'tis', 'sc', 'tsc'];
        const colorOf = (pal) => ({ unc: pal.rose, eis: pal.teal, tis: pal.amber, sc: pal.blue, tsc: pal.violet });
        const nameOf = () => ({
            unc: zh ? '\u672a\u6821\u6b63' : 'Uncorrected',
            eis: zh ? '\u7cbe\u786e IS' : 'Exact IS',
            tis: 'TIS',
            sc: 'SC',
            tsc: 'TIS + SC',
        });

        function topkData(K) {
            const mu = MU4;
            const pi = PI4;
            const order = mu.map((_, v) => v).sort((a, b) => mu[b] - mu[a]);
            const head = new Set(order.slice(0, K));
            const mMu = 1 - order.slice(0, K).reduce((s, v) => s + mu[v], 0);
            const mPi = 1 - order.slice(0, K).reduce((s, v) => s + pi[v], 0);
            const kappa = mPi > 1e-12 ? mMu / mPi : 0;
            const hat = mu.map((m, v) => (head.has(v) ? m : kappa * pi[v]));
            const tv = 0.5 * mu.reduce((s, m, v) => s + Math.abs(m - hat[v]), 0);
            const C = state.cap;
            const S = mu.reduce((s, m, v) => s + Math.min(pi[v], C * m), 0);
            const Sh = hat.reduce((s, hv, v) => s + Math.min(pi[v], C * hv), 0);
            let res = 0;
            for (let u = 0; u < mu.length; u++) {
                const exact = Math.min(pi[u], C * mu[u]) - pi[u] * S;
                const apx = Math.min(pi[u], C * hat[u]) - pi[u] * Sh;
                res += (exact - apx) * (exact - apx);
            }
            return { head, mMu, mPi, kappa, hat, tv, res: Math.sqrt(res), mu, pi };
        }

        function renderAct1(ctx, w, h, prog, pal, hooks) {
            if (!state.manual && !hooks.reduced) {
                const t = easeInOutCubic(clamp((prog - 0.05) / 0.9, 0, 1));
                state.b = lerp(-2, 4, t);
                hooks.syncParam('b', state.b);
            }
            const cols = colorOf(pal);
            const names = nameOf();
            const [bL, bR] = panelBoxes(w, h, 0.56, 0.52);

            const bs = [];
            for (let i = 0; i <= 90; i++) bs.push(-2 + (6 * i) / 90);
            const curves = {};
            KEYS.forEach((k) => (curves[k] = []));
            let lo = 0;
            let hi = 0;
            bs.forEach((bv) => {
                const e = estimate(bv);
                KEYS.forEach((k) => {
                    curves[k].push(e[k]);
                    lo = Math.min(lo, e[k]);
                    hi = Math.max(hi, e[k]);
                });
            });
            const yr = padRange(lo, hi, 0.16);

            const pf = plotFrame(ctx, pal, bL, {
                title: zh ? '\u671f\u671b\u8d1f\u68af\u5ea6 U(b) \u968f\u5e38\u6570\u5e73\u79fb b \u7684\u53d8\u5316' : 'Expected negative gradient U(b) vs. reward shift b',
                xr: [-2, 4],
                yr,
                xTicks: [-2, -1, 0, 1, 2, 3, 4].map((v) => ({ v, label: v.toString() })),
                yTicks: niceTicks(yr[0], yr[1], 4),
                xLabel: zh ? '\u5e38\u6570\u5e73\u79fb b' : 'reward shift b',
                padL: bL.w < 300 ? 34 : 38,
                padB: 26,
            });
            drawCurve(ctx, [[pf.px, pf.sy(0)], [pf.px + pf.pw, pf.sy(0)]], pal.dash, 1, [4, 3]);
            KEYS.forEach((k) => {
                const pts = bs.map((bv, i) => [pf.sx(bv), pf.sy(curves[k][i])]);
                drawCurve(ctx, pts, cols[k], k === 'eis' ? 1.6 : 2.1, k === 'eis' ? [5, 3] : null);
            });
            drawVLine(ctx, pf.sx(state.b), pf.py, pf.py + pf.ph, withAlpha(pal.slate, 0.5), [3, 3], 1.1);
            const now = estimate(state.b);
            KEYS.forEach((k) => drawDot(ctx, pf.sx(state.b), pf.sy(now[k]), cols[k], 3.2, pal));
            drawChip(ctx, pal, pf.px + pf.pw - 2, pf.py + 1, `b = ${sig(state.b, 2)}`, pal.slate, 'right');

            // ---- right: bars at current b, ghost = value at b = 0
            const base = estimate(0);
            const vals = KEYS.map((k) => now[k]);
            const bases = KEYS.map((k) => base[k]);
            const all = [...vals, ...bases, 0];
            const yr2 = padRange(Math.min(...all), Math.max(...all), 0.26);
            const pf2 = plotFrame(ctx, pal, bR, {
                title: zh ? '\u5f53\u524d b \u4e0b\u7684\u4e94\u79cd\u4f30\u8ba1\u91cf' : 'Five estimators at the current b',
                xr: [0, 5],
                yr: yr2,
                xTicks: [],
                yTicks: niceTicks(yr2[0], yr2[1], 4),
                padL: bR.w < 240 ? 32 : 38,
                padB: 30,
            });
            drawCurve(ctx, [[pf2.px, pf2.sy(0)], [pf2.px + pf2.pw, pf2.sy(0)]], pal.axis, 1.1);
            const gw = pf2.pw / 5;
            const bw = Math.min(20, gw * 0.52);
            const zy = pf2.sy(0);
            KEYS.forEach((k, i) => {
                const cx = pf2.px + gw * (i + 0.5);
                const v = vals[i];
                const b0 = bases[i];
                const top = v >= 0 ? pf2.sy(v) : zy;
                drawBar(ctx, cx - bw / 2, top, bw, Math.abs(pf2.sy(v) - zy), cols[k]);
                const gTop = b0 >= 0 ? pf2.sy(b0) : zy;
                drawGhostBar(ctx, cx - bw / 2 - 2, gTop, bw + 4, Math.abs(pf2.sy(b0) - zy), withAlpha(pal.slate, 0.8));
                const drift = v - b0;
                const txtY = v >= 0 ? top - 11 : top + Math.abs(pf2.sy(v) - zy) + 2;
                drawFitText(ctx, sig(v, 3), cx, txtY, gw - 1, 650, 8.6, pal, cols[k], 'center', 'top', 7);
                drawFitText(ctx, names[k], cx, pf2.py + pf2.ph + 5, gw - 1, 600, 8.8, pal, Math.abs(drift) > 1e-9 ? cols[k] : pal.dim, 'center', 'top', 7);
                if (Math.abs(drift) > 1e-9) {
                    drawFitText(ctx, zh ? '\u6f02\u79fb' : 'drift', cx, pf2.py + pf2.ph + 16, gw - 1, 600, 8, pal, pal.rose, 'center', 'top', 7);
                } else {
                    drawFitText(ctx, zh ? '\u4e0d\u53d8' : 'invariant', cx, pf2.py + pf2.ph + 16, gw - 1, 600, 8, pal, pal.teal, 'center', 'top', 7);
                }
            });
            drawFitText(
                ctx,
                zh ? '\u865a\u7ebf\u6846 = b = 0 \u65f6\u7684\u57fa\u51c6\u503c' : 'dashed outline = value at b = 0',
                pf2.px,
                pf2.py + pf2.ph + 26,
                pf2.pw,
                500,
                8.4,
                pal,
                pal.dim,
                'left',
                'top',
                7
            );

            return [
                { label: zh ? '\u672a\u6821\u6b63 U(b)' : 'Uncorrected U(b)', val: sig(now.unc, 4), color: 'rose' },
                { label: zh ? `TIS U(b)\uff08C = ${state.cap.toFixed(2)}\uff09` : `TIS U(b) (C = ${state.cap.toFixed(2)})`, val: sig(now.tis, 4), color: 'amber' },
                { label: zh ? 'TIS + SC U(b)\uff08\u5e73\u79fb\u4e0d\u53d8\uff09' : 'TIS + SC U(b) (shift-invariant)', val: sig(now.tsc, 4), color: 'violet' },
            ];
        }

        function renderAct2(ctx, w, h, prog, pal) {
            const K = Math.round(state.topk);
            const d = topkData(K);
            const reveal = easeInOutCubic(clamp(prog * 1.4, 0, 1));
            const [bL, bR] = panelBoxes(w, h, 0.62, 0.58);

            const maxP = Math.max(...d.mu, ...d.pi, ...d.hat) * 1.28;
            const pf = plotFrame(ctx, pal, bL, {
                title: zh ? `\u6982\u7387\u5bf9\u6bd4\uff1a\u91c7\u6837\u5668 \u03bc\u3001\u8bad\u7ec3\u5668 \u03c0 \u4e0e\u91cd\u5efa \u03bc\u0302\uff08K = ${K}\uff09` : `Probabilities: sampler \u03bc, trainer \u03c0 and reconstruction \u03bc\u0302 (K = ${K})`,
                xr: [0, 4],
                yr: [0, maxP],
                xTicks: [],
                yTicks: niceTicks(0, maxP, 4),
                padL: bL.w < 300 ? 32 : 36,
                padB: 30,
            });
            const gw = pf.pw / 4;
            const bw = Math.min(15, gw * 0.21);
            for (let v = 0; v < 4; v++) {
                const cx = pf.px + gw * (v + 0.5);
                if (d.head.has(v)) {
                    ctx.save();
                    ctx.fillStyle = withAlpha(pal.blue, pal.dark ? 0.1 : 0.07);
                    ctx.fillRect(cx - gw / 2 + 1, pf.py, gw - 2, pf.ph);
                    ctx.restore();
                }
                const trio = [
                    { v: d.mu[v], color: pal.teal },
                    { v: d.pi[v], color: pal.slate },
                    { v: d.hat[v], color: pal.violet },
                ];
                trio.forEach((t, k) => {
                    const hh = (pf.sy(0) - pf.sy(t.v)) * reveal;
                    const bx = cx + (k - 1.5) * (bw + 2.5) + bw * 0.25;
                    drawBar(ctx, bx, pf.sy(0) - hh, bw, hh, t.color);
                });
                drawFitText(
                    ctx,
                    `${NAMES4[v]}${d.head.has(v) ? (zh ? ' \u00b7 \u5934\u90e8' : ' \u00b7 head') : zh ? ' \u00b7 \u5c3e\u90e8' : ' \u00b7 tail'}`,
                    cx,
                    pf.py + pf.ph + 5,
                    gw - 2,
                    600,
                    8.8,
                    pal,
                    d.head.has(v) ? pal.blue : pal.dim,
                    'center',
                    'top',
                    7
                );
                drawFitText(ctx, d.hat[v].toFixed(3), cx, pf.py + pf.ph + 16, gw - 2, 650, 8.4, pal, pal.violet, 'center', 'top', 7);
            }
            drawFitText(
                ctx,
                zh
                    ? `m\u03bc = ${d.mMu.toFixed(3)} \u00b7 m\u03c0 = ${d.mPi.toFixed(3)} \u00b7 \u03ba = ${d.mPi > 1e-12 ? d.kappa.toFixed(3) : '\u2014'}`
                    : `m\u03bc = ${d.mMu.toFixed(3)} \u00b7 m\u03c0 = ${d.mPi.toFixed(3)} \u00b7 \u03ba = ${d.mPi > 1e-12 ? d.kappa.toFixed(3) : '\u2014'}`,
                pf.px,
                pf.py - 1,
                pf.pw,
                600,
                8.8,
                pal,
                pal.sub,
                'left',
                'top',
                7.5
            );

            // ---- right: TV across K
            const tvs = [1, 2, 3, 4].map((k) => {
                const saved = state.topk;
                state.topk = k;
                const r = topkData(k).tv;
                state.topk = saved;
                return r;
            });
            const maxTv = Math.max(0.02, ...tvs) * 1.35;
            const pf2 = plotFrame(ctx, pal, bR, {
                title: zh ? '\u603b\u53d8\u5dee\u8ddd\u79bb TV(\u03bc, \u03bc\u0302)' : 'Total variation TV(\u03bc, \u03bc\u0302)',
                xr: [0, 4],
                yr: [0, maxTv],
                xTicks: [],
                yTicks: niceTicks(0, maxTv, 4),
                padL: bR.w < 240 ? 32 : 38,
                padB: 26,
            });
            const gw2 = pf2.pw / 4;
            const bw2 = Math.min(22, gw2 * 0.45);
            tvs.forEach((tv, i) => {
                const cx = pf2.px + gw2 * (i + 0.5);
                const hh = (pf2.sy(0) - pf2.sy(tv)) * reveal;
                const active = i + 1 === K;
                drawBar(ctx, cx - bw2 / 2, pf2.sy(0) - hh, bw2, Math.max(hh, 1.5), active ? pal.violet : withAlpha(pal.violet, pal.dark ? 0.38 : 0.3));
                drawFitText(ctx, tv.toFixed(3), cx, pf2.sy(0) - Math.max(hh, 1.5) - 11, gw2 - 1, 650, 8.4, pal, active ? pal.violet : pal.dim, 'center', 'top', 7);
                drawFitText(ctx, `K = ${i + 1}`, cx, pf2.py + pf2.ph + 5, gw2 - 1, active ? 650 : 550, 8.8, pal, active ? pal.violet : pal.dim, 'center', 'top', 7);
            });

            return [
                { label: zh ? '\u5c3e\u90e8\u8d28\u91cf\u6bd4 \u03ba = m\u03bc / m\u03c0' : 'Tail ratio \u03ba = m\u03bc / m\u03c0', val: d.mPi > 1e-12 ? d.kappa.toFixed(4) : zh ? '\u2014\uff08\u5c3e\u90e8\u4e3a\u7a7a\uff09' : '\u2014 (empty tail)', color: 'teal' },
                { label: zh ? '\u603b\u53d8\u5dee\u8ddd\u79bb TV(\u03bc, \u03bc\u0302)' : 'Total variation TV(\u03bc, \u03bc\u0302)', val: d.tv.toFixed(4), color: 'violet' },
                { label: zh ? 'Top-K TIS + SC \u6b8b\u5dee \u2016\u0394\u2016\u2082' : 'Top-K TIS + SC residual \u2016\u0394\u2016\u2082', val: d.res.toFixed(4), color: 'amber' },
            ];
        }

        return {
            acts: [
                {
                    tab: zh ? '\u7b2c 1 \u5e55\uff1a\u5e73\u79fb\u6f02\u79fb\u68c0\u9a8c' : 'Act 1 \u00b7 Shift drift test',
                    title: zh ? '\u5e38\u6570\u5956\u52b1\u5e73\u79fb A \u2190 A + b \u4e0b\u7684\u68af\u5ea6\u6f02\u79fb' : 'Gradient drift under a constant reward shift A \u2190 A + b',
                    sub: zh
                        ? '\u8bcd\u8868 \u03bc = (0.50, 0.30, 0.12, 0.08)\u3001\u03c0 = (0.40, 0.20, 0.30, 0.10)\uff0c\u8003\u5bdf\u5bf9 logit z_A \u7684\u671f\u671b\u8d1f\u68af\u5ea6 U(A + b) \u2212 U(A) = b\u00b7h\u0304\u03bc\u3002'
                        : 'Vocabulary \u03bc = (0.50, 0.30, 0.12, 0.08), \u03c0 = (0.40, 0.20, 0.30, 0.10); the expected negative gradient on logit z_A obeys U(A + b) \u2212 U(A) = b\u00b7h\u0304\u03bc.',
                    duration: 12,
                    legend: [
                        { label: zh ? '\u672a\u6821\u6b63' : 'Uncorrected', color: 'rose' },
                        { label: zh ? '\u7cbe\u786e IS' : 'Exact IS', color: 'teal' },
                        { label: 'TIS', color: 'amber' },
                        { label: 'SC', color: 'blue' },
                        { label: 'TIS + SC', color: 'violet' },
                    ],
                    params: [
                        {
                            key: 'b',
                            label: zh ? '\u5e73\u79fb b' : 'shift b',
                            min: -2,
                            max: 4,
                            step: 0.1,
                            get: () => state.b,
                            set: (v) => {
                                state.b = v;
                                state.manual = true;
                            },
                            format: (v) => sig(v, 1),
                            mode: 'pause-redraw',
                        },
                        {
                            key: 'cap',
                            label: zh ? '\u622a\u65ad\u4e0a\u9650 C' : 'TIS cap C',
                            min: 1.2,
                            max: 4,
                            step: 0.05,
                            get: () => state.cap,
                            set: (v) => {
                                state.cap = v;
                            },
                            format: (v) => v.toFixed(2),
                        },
                        {
                            key: 'scenario',
                            label: zh ? '\u573a\u666f' : 'scenario',
                            min: 0,
                            max: 3,
                            step: 1,
                            get: () => state.scenario,
                            set: (v) => {
                                state.scenario = Math.round(v);
                            },
                            format: (v) => scenarioLabel(Math.round(v)),
                        },
                    ],
                    takeaway: zh
                        ? '\u62d6\u52a8 b\uff1a<strong>\u672a\u6821\u6b63\u66f4\u65b0\u4e0e TIS \u90fd\u968f b\u00b7h\u0304\u03bc \u7ebf\u6027\u6f02\u79fb</strong>\uff08\u54ea\u6015\u6240\u6709\u52a8\u4f5c\u7684\u5956\u52b1\u6beb\u65e0\u533a\u5206\u5ea6\uff09\uff1b\u800c <strong>\u7cbe\u786e IS\u3001SC \u4e0e TIS + SC \u4e09\u8005\u5bf9\u4efb\u610f\u5e73\u79fb\u4e25\u683c\u4e0d\u53d8</strong>\u2014\u2014\u56e0\u4e3a\u5b83\u4eec\u7684\u52a0\u6743 Score \u5747\u503c h\u0304 \u6070\u597d\u4e3a\u96f6\u3002'
                        : 'Drag b: <strong>Uncorrected and TIS both drift linearly by b\u00b7h\u0304\u03bc</strong> even when every action receives exactly the same reward, whereas <strong>Exact IS, SC and TIS + SC stay numerically invariant</strong>\u2014their weighted score mean h\u0304 is exactly zero.',
                    onEnter: () => {
                        state.manual = false;
                    },
                    render: renderAct1,
                },
                {
                    tab: zh ? '\u7b2c 2 \u5e55\uff1aTop-K \u91cd\u5efa' : 'Act 2 \u00b7 Top-K rebuild',
                    title: zh ? 'Top-K \u5934\u90e8\u5b58\u50a8\u4e0e\u5c3e\u90e8\u6761\u4ef6\u5206\u5e03\u91cd\u5efa' : 'Top-K head storage and tail reconstruction',
                    sub: zh
                        ? '\u7b97\u4f8b 5\uff1a\u6309\u91c7\u6837\u5668 \u03bc \u7684\u524d K \u540d\u4fdd\u5b58\u5934\u90e8 H\uff0c\u5c3e\u90e8\u7528 \u03ba\u03c0_v \u91cd\u5efa\uff08\u6ce8\u610f\u5fc5\u987b\u7528\u91c7\u6837\u5668\u7684\u5934\u90e8\u7d22\u5f15\u53bb gather \u03c0\uff09\u3002'
                        : 'Worked Example 5: store the sampler\u2019s top-K head H, rebuild the tail as \u03ba\u03c0_v\u2014\u03c0 must be gathered with the sampler\u2019s head indices, not the trainer\u2019s own top-K.',
                    duration: 8,
                    legend: [
                        { label: zh ? '\u91c7\u6837\u5668 \u03bc' : 'sampler \u03bc', color: 'teal' },
                        { label: zh ? '\u8bad\u7ec3\u5668 \u03c0' : 'trainer \u03c0', color: 'slate' },
                        { label: zh ? '\u91cd\u5efa \u03bc\u0302' : 'reconstruction \u03bc\u0302', color: 'violet' },
                    ],
                    params: [
                        {
                            key: 'topk',
                            label: zh ? '\u5934\u90e8\u5927\u5c0f K' : 'head size K',
                            min: 1,
                            max: 4,
                            step: 1,
                            get: () => state.topk,
                            set: (v) => {
                                state.topk = Math.round(v);
                            },
                            format: (v) => String(Math.round(v)),
                        },
                        {
                            key: 'cap',
                            label: zh ? '\u622a\u65ad\u4e0a\u9650 C' : 'TIS cap C',
                            min: 1.2,
                            max: 4,
                            step: 0.05,
                            get: () => state.cap,
                            set: (v) => {
                                state.cap = v;
                            },
                            format: (v) => v.toFixed(2),
                        },
                    ],
                    takeaway: zh
                        ? 'K = 2 \u65f6\u5934\u90e8 H = {A, B}\uff0c\u03ba = 0.20 / 0.40 = 0.5\uff0c\u5c3e\u90e8 C\u3001D \u88ab\u91cd\u5efa\u4e3a <strong>(0.15, 0.05)\uff0cTV = 0.030</strong>\uff1b<strong>K = 3 \u65f6\u5c3e\u90e8\u53ea\u5269\u5355\u4e2a\u5143\u7d20\uff0c\u8d28\u91cf\u5b88\u6052\u4f7f\u91cd\u5efa\u7cbe\u786e\uff08TV = 0\uff09</strong>\u3002'
                        : 'At K = 2 the head is H = {A, B} with \u03ba = 0.20 / 0.40 = 0.5, so the tail C, D rebuilds to <strong>(0.15, 0.05) and TV = 0.030</strong>; <strong>at K = 3 the tail holds a single token, so mass conservation makes the rebuild exact (TV = 0)</strong>.',
                    render: renderAct2,
                },
            ],
        };
    }

    const FACTORIES = {
        gae: createGaeStory,
        'clip-ratios': createClipStory,
        'score-centering': createScStory,
    };

    // =========================================================================
    // GENERIC STORY PLAYER (same DOM contract as the site's other story players)
    // =========================================================================
    function mountStoryPlayer(container) {
        if (container.dataset.rlMounted === '1') return;
        const kind = container.dataset.story || '';
        const factory = FACTORIES[kind];
        if (!factory) return;
        container.dataset.rlMounted = '1';

        const zh = (container.dataset.lang || document.documentElement.lang || 'en').toLowerCase().startsWith('zh');
        const story = factory(zh);
        const numActs = story.acts.length;
        const prefersReduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

        container.classList.add('story-viz');
        container.style.setProperty('--acts', String(numActs));

        const segsHtml = story.acts
            .map(
                (_, i) =>
                    `<button type="button" class="story-seg" data-seg="${i}" aria-label="${zh ? `\u8df3\u8f6c\u7b2c ${i + 1} \u5e55` : `Jump to Act ${i + 1}`}"><span class="story-seg-fill"></span></button>`
            )
            .join('');
        const tabsHtml = story.acts
            .map((act, i) => `<button type="button" class="story-tab" data-tab="${i}" role="tab" aria-selected="${i === 0}">${act.tab}</button>`)
            .join('');
        const paramsHtml = Array.from({ length: MAX_PARAMS })
            .map(
                (_, i) =>
                    `<label class="story-param" data-param="${i}" hidden><span class="story-param-label"></span><input type="range" class="story-param-slider"><span class="story-param-val"></span></label>`
            )
            .join('');

        container.innerHTML = `
            <div class="story-top">
                <div class="story-heading">
                    <h4 class="story-title"></h4>
                    <p class="story-sub"></p>
                </div>
                <div class="story-legend"></div>
            </div>
            <div class="story-progress">${segsHtml}</div>
            <div class="story-tabs" role="tablist">${tabsHtml}</div>
            <div class="story-stage">
                <canvas class="story-canvas"></canvas>
            </div>
            <div class="story-summary">
                <div class="story-kpis">
                    <div class="story-kpi"><div class="story-kpi-label"></div><div class="story-kpi-val"></div></div>
                    <div class="story-kpi"><div class="story-kpi-label"></div><div class="story-kpi-val"></div></div>
                    <div class="story-kpi"><div class="story-kpi-label"></div><div class="story-kpi-val"></div></div>
                </div>
                <p class="story-takeaway"></p>
            </div>
            <div class="story-controls">
                <div class="story-ctrl-left">
                    <button type="button" class="story-btn story-btn-primary" data-act="play"></button>
                    <button type="button" class="story-btn story-btn-nav" data-act="prev">${ICON_PREV}<span>${zh ? '\u4e0a\u4e00\u5e55' : 'Prev'}</span></button>
                    <button type="button" class="story-btn story-btn-nav" data-act="next"><span>${zh ? '\u4e0b\u4e00\u5e55' : 'Next'}</span>${ICON_NEXT}</button>
                </div>
                <div class="story-ctrl-right">
                    ${paramsHtml}
                    <button type="button" class="story-btn" data-act="replay">${ICON_REPLAY}<span>${zh ? '\u91cd\u64ad\u672c\u5e55' : 'Replay'}</span></button>
                </div>
            </div>
        `;

        const titleEl = container.querySelector('.story-title');
        const subEl = container.querySelector('.story-sub');
        const legendEl = container.querySelector('.story-legend');
        const segFills = Array.from(container.querySelectorAll('.story-seg-fill'));
        const segBtns = Array.from(container.querySelectorAll('.story-seg'));
        const tabBtns = Array.from(container.querySelectorAll('.story-tab'));
        const canvas = container.querySelector('.story-canvas');
        const kpiLabels = Array.from(container.querySelectorAll('.story-kpi-label'));
        const kpiVals = Array.from(container.querySelectorAll('.story-kpi-val'));
        const takeawayEl = container.querySelector('.story-takeaway');
        const playBtn = container.querySelector('[data-act="play"]');
        const prevBtn = container.querySelector('[data-act="prev"]');
        const nextBtn = container.querySelector('[data-act="next"]');
        const replayBtn = container.querySelector('[data-act="replay"]');
        const paramWraps = Array.from(container.querySelectorAll('.story-param'));
        const paramLabels = paramWraps.map((p) => p.querySelector('.story-param-label'));
        const paramSliders = paramWraps.map((p) => p.querySelector('.story-param-slider'));
        const paramVals = paramWraps.map((p) => p.querySelector('.story-param-val'));

        let actIdx = 0;
        let actProg = prefersReduced ? 1 : 0;
        let playing = !prefersReduced;
        let inViewport = false;
        let rafId = 0;
        let lastTs = 0;
        let legendDots = [];

        const hooks = {
            reduced: prefersReduced,
            syncParam(key, val) {
                const act = story.acts[actIdx];
                const list = act.params || [];
                for (let i = 0; i < list.length && i < MAX_PARAMS; i++) {
                    if (list[i].key === key) {
                        paramSliders[i].value = String(val);
                        paramVals[i].textContent = list[i].format(val);
                    }
                }
            },
        };

        function syncPlayBtn() {
            playBtn.innerHTML = playing
                ? `${ICON_PAUSE}<span>${zh ? '\u6682\u505c' : 'Pause'}</span>`
                : `${ICON_PLAY}<span>${zh ? '\u64ad\u653e' : 'Play'}</span>`;
        }

        function syncLegendColors(pal) {
            legendDots.forEach((d) => {
                d.el.style.background = pal[d.color] || pal.blue;
            });
        }

        function syncActChrome() {
            const act = story.acts[actIdx];
            titleEl.textContent = act.title;
            subEl.textContent = act.sub;
            takeawayEl.innerHTML = act.takeaway;

            legendEl.innerHTML = (act.legend || [])
                .map((item) => `<span class="story-leg-item"><span class="story-dot" data-color="${item.color}"></span>${item.label}</span>`)
                .join('');
            legendDots = Array.from(legendEl.querySelectorAll('.story-dot')).map((el) => ({ el, color: el.dataset.color }));

            tabBtns.forEach((btn, i) => {
                const active = i === actIdx;
                btn.classList.toggle('is-active', active);
                btn.setAttribute('aria-selected', String(active));
            });

            const list = act.params || [];
            paramWraps.forEach((wrap, i) => {
                const p = list[i];
                if (!p) {
                    wrap.hidden = true;
                    return;
                }
                wrap.hidden = false;
                paramLabels[i].textContent = p.label;
                paramSliders[i].min = String(p.min);
                paramSliders[i].max = String(p.max);
                paramSliders[i].step = String(p.step);
                paramSliders[i].setAttribute('aria-label', p.label);
                const v = p.get();
                paramSliders[i].value = String(v);
                paramVals[i].textContent = p.format(v);
            });
        }

        function renderFrame() {
            const act = story.acts[actIdx];
            segFills.forEach((fill, i) => {
                const pct = i < actIdx ? 100 : i === actIdx ? clamp(actProg, 0, 1) * 100 : 0;
                fill.style.width = `${pct.toFixed(1)}%`;
            });

            const { ctx, w, h } = resizeCanvas(canvas);
            const pal = getThemeColors();
            syncLegendColors(pal);
            const kpis = act.render(ctx, w, h, clamp(actProg, 0, 1), pal, hooks);

            if (kpis) {
                for (let i = 0; i < 3; i++) {
                    if (!kpis[i]) continue;
                    kpiLabels[i].textContent = kpis[i].label;
                    kpiVals[i].textContent = kpis[i].val;
                    kpiVals[i].classList.remove('is-blue', 'is-amber');
                    kpiVals[i].style.color = kpis[i].color ? pal[kpis[i].color] || '' : '';
                }
            }
        }

        function goToAct(newIdx, startFromZero, autoPlay) {
            actIdx = ((newIdx % numActs) + numActs) % numActs;
            actProg = startFromZero ? 0 : 1;
            const act = story.acts[actIdx];
            if (act.onEnter) act.onEnter();
            if (autoPlay !== undefined) playing = autoPlay && !prefersReduced;
            if (prefersReduced) actProg = 1;
            syncPlayBtn();
            syncActChrome();
            renderFrame();
            ensureLoop();
        }

        function tick(ts) {
            rafId = 0;
            if (!playing || !inViewport) return;
            const dt = lastTs ? Math.min(0.06, (ts - lastTs) / 1000) : 0.016;
            lastTs = ts;

            const act = story.acts[actIdx];
            actProg += dt / act.duration;
            if (actProg >= 1) {
                if (actIdx < numActs - 1) {
                    actIdx += 1;
                    actProg = 0;
                    const nx = story.acts[actIdx];
                    if (nx.onEnter) nx.onEnter();
                    syncActChrome();
                    renderFrame();
                } else {
                    actProg = 1;
                    playing = false;
                    syncPlayBtn();
                    renderFrame();
                    return;
                }
            } else {
                renderFrame();
            }
            rafId = window.requestAnimationFrame(tick);
        }

        function ensureLoop() {
            if (playing && inViewport && !rafId) {
                lastTs = 0;
                rafId = window.requestAnimationFrame(tick);
            }
        }

        playBtn.addEventListener('click', () => {
            if (!playing) {
                const act = story.acts[actIdx];
                if (actProg >= 0.999) {
                    if (actIdx === numActs - 1) actIdx = 0;
                    actProg = 0;
                }
                const cur = story.acts[actIdx];
                if (cur.onEnter) cur.onEnter();
                else if (act.onEnter) act.onEnter();
                syncActChrome();
                playing = true;
                syncPlayBtn();
                renderFrame();
                ensureLoop();
            } else {
                playing = false;
                syncPlayBtn();
            }
        });

        prevBtn.addEventListener('click', () => goToAct(actIdx - 1, true, true));
        nextBtn.addEventListener('click', () => goToAct(actIdx + 1, true, true));
        replayBtn.addEventListener('click', () => goToAct(actIdx, true, true));
        tabBtns.forEach((btn, idx) => btn.addEventListener('click', () => goToAct(idx, true, true)));
        segBtns.forEach((btn, idx) => btn.addEventListener('click', () => goToAct(idx, true, true)));

        paramSliders.forEach((slider, i) => {
            slider.addEventListener('input', () => {
                const act = story.acts[actIdx];
                const p = (act.params || [])[i];
                if (!p) return;
                const val = Number(slider.value);
                p.set(val);
                paramVals[i].textContent = p.format(p.get());
                if (p.mode === 'pause-redraw' && playing) {
                    playing = false;
                    syncPlayBtn();
                }
                renderFrame();
            });
        });

        if ('IntersectionObserver' in window) {
            const io = new IntersectionObserver(
                (entries) => {
                    entries.forEach((entry) => {
                        inViewport = entry.isIntersecting;
                        if (inViewport) ensureLoop();
                    });
                },
                { threshold: 0.15 }
            );
            io.observe(container);
        } else {
            inViewport = true;
        }

        const mo = new MutationObserver(() => renderFrame());
        mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

        let resizeTimer = 0;
        window.addEventListener('resize', () => {
            if (resizeTimer) window.clearTimeout(resizeTimer);
            resizeTimer = window.setTimeout(() => {
                resizeTimer = 0;
                renderFrame();
            }, 80);
        });

        const first = story.acts[0];
        if (first.onEnter) first.onEnter();
        syncPlayBtn();
        syncActChrome();
        renderFrame();
        ensureLoop();
    }

    function initAll() {
        const seen = [];
        document.querySelectorAll('.story-player[data-story], .story-viz[data-story]').forEach((el) => {
            if (seen.indexOf(el) !== -1) return;
            seen.push(el);
            mountStoryPlayer(el);
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initAll);
    } else {
        initAll();
    }
})();
