// Multi-Act Interactive Storyboard Animations for /blogs/optimizer-geometry/
// Two 3-act players:
//   1. [data-story="muon"]      -> Act 1 (Element-wise vs Matrix), Act 2 (Newton-Schulz), Act 3 (Trajectory & Trust Region)
//   2. [data-story="hyperball"] -> Act 1 (R* Tug-of-War vs Hypersphere R), Act 2 (Cosine Annealing Lag & Overtake), Act 3 (Hybrid LLM Architecture)
// Zero external dependencies; reactive to light/dark theme and mobile/desktop viewports.
(() => {
    'use strict';

    const NS_A = 3.4445;
    const NS_B = -4.7750;
    const NS_C = 2.0315;

    const ICON_PLAY = '<svg width="11" height="11" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><path d="M2.6 1.8L10.2 6L2.6 10.2Z"/></svg>';
    const ICON_PAUSE = '<svg width="11" height="11" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><rect x="2.3" y="1.9" width="2.5" height="8.2" rx="0.6"/><rect x="7.2" y="1.9" width="2.5" height="8.2" rx="0.6"/></svg>';
    const ICON_PREV = '<svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><rect x="1.7" y="2.1" width="1.5" height="7.8" rx="0.5"/><path d="M9.9 2.1L4.2 6L9.9 9.9Z"/></svg>';
    const ICON_NEXT = '<svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><path d="M2.1 2.1L7.8 6L2.1 9.9Z"/><rect x="8.8" y="2.1" width="1.5" height="7.8" rx="0.5"/></svg>';
    const ICON_REPLAY = '<svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 5.2A4.8 4.8 0 1 1 3.1 9.8"/><path d="M2.3 2.4v3.1h3.1"/></svg>';

    const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
    const lerp = (a, b, t) => a + (b - a) * t;
    const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
    const easeInOutCubic = (t) => {
        const x = clamp(t, 0, 1);
        return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    };

    function nsPoly(x) {
        const x2 = x * x;
        return NS_A * x + NS_B * x * x2 + NS_C * x * x2 * x2;
    }

    function getThemeColors() {
        const dark = document.documentElement.dataset.theme === 'dark';
        if (dark) {
            return {
                dark: true,
                bg: '#191a1e',
                panelBg: '#141519',
                ink: '#f3f4f6',
                sub: '#9ca3af',
                dim: 'rgba(255, 255, 255, 0.34)',
                grid: 'rgba(255, 255, 255, 0.08)',
                axis: 'rgba(255, 255, 255, 0.18)',
                dash: 'rgba(255, 255, 255, 0.28)',
                blue: '#8ab4f8',
                blueSoft: 'rgba(138, 180, 248, 0.20)',
                blueGlow: 'rgba(138, 180, 248, 0.48)',
                slateBar: '#3f5368',
                slateBarTop: '#56718d',
                amber: '#e5c06b',
                amberSoft: 'rgba(229, 192, 107, 0.20)',
                amberGlow: 'rgba(229, 192, 107, 0.48)',
                tileBase: [36, 38, 44],
                tileHi: [212, 216, 224],
                amberLo: [58, 49, 31],
                amberHi: [226, 188, 102],
                blueLo: [29, 39, 54],
                blueHi: [122, 171, 245],
                sans: '-apple-system, BlinkMacSystemFont, "Segoe UI", Inter, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif',
                mono: 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace',
            };
        }
        return {
            dark: false,
            bg: '#ffffff',
            panelBg: '#f8fafc',
            ink: '#111827',
            sub: '#64748b',
            dim: 'rgba(15, 23, 42, 0.44)',
            grid: 'rgba(15, 23, 42, 0.07)',
            axis: 'rgba(15, 23, 42, 0.18)',
            dash: 'rgba(15, 23, 42, 0.30)',
            blue: '#2563eb',
            blueSoft: 'rgba(37, 99, 235, 0.14)',
            blueGlow: 'rgba(37, 99, 235, 0.30)',
            slateBar: '#93afd1',
            slateBarTop: '#648bb8',
            amber: '#d97706',
            amberSoft: 'rgba(217, 119, 6, 0.15)',
            amberGlow: 'rgba(217, 119, 6, 0.28)',
            tileBase: [232, 236, 242],
            tileHi: [51, 65, 85],
            amberLo: [252, 241, 217],
            amberHi: [217, 119, 6],
            blueLo: [228, 238, 253],
            blueHi: [37, 99, 235],
            sans: '-apple-system, BlinkMacSystemFont, "Segoe UI", Inter, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif',
            mono: 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace',
        };
    }

    function mixRgb(c0, c1, t) {
        const k = clamp(t, 0, 1);
        const r = Math.round(lerp(c0[0], c1[0], k));
        const g = Math.round(lerp(c0[1], c1[1], k));
        const b = Math.round(lerp(c0[2], c1[2], k));
        return `rgb(${r}, ${g}, ${b})`;
    }

    function roundRectPath(ctx, x, y, w, h, r) {
        const rr = Math.min(r, w * 0.5, h * 0.5);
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
        const h = Math.max(220, Math.round(rect.height));
        const pw = Math.round(w * dpr);
        const ph = Math.round(h * dpr);
        if (canvas.width !== pw || canvas.height !== ph) {
            canvas.width = pw;
            canvas.height = ph;
        }
        const ctx = canvas.getContext('2d');
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        return { ctx, w, h };
    }

    function bezierPoint(p0, p1, p2, p3, t) {
        const u = 1 - t;
        const tt = t * t;
        const uu = u * u;
        const uuu = uu * u;
        const ttt = tt * t;
        return {
            x: uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x,
            y: uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y,
        };
    }

    // -------------------------------------------------------------------------
    // Precomputed 6x6 Matrix Data for Muon Act 1 (Real 5-step Newton-Schulz!)
    // -------------------------------------------------------------------------
    function matMulN(A, B, n) {
        const out = Array.from({ length: n }, () => new Array(n).fill(0));
        for (let i = 0; i < n; i++) {
            for (let k = 0; k < n; k++) {
                const aik = A[i][k];
                for (let j = 0; j < n; j++) out[i][j] += aik * B[k][j];
            }
        }
        return out;
    }

    function matTransN(A, n) {
        const out = Array.from({ length: n }, () => new Array(n).fill(0));
        for (let i = 0; i < n; i++) {
            for (let j = 0; j < n; j++) out[j][i] = A[i][j];
        }
        return out;
    }

    function build6x6Demo(presetIdx) {
        const N = 6;
        function orthoBasis(phaseOffset, decayRate) {
            const B = [];
            for (let k = 0; k < N; k++) {
                const v = [];
                for (let i = 0; i < N; i++) {
                    const val = k === 0
                        ? Math.exp(-decayRate * i)
                        : Math.cos(((i + 0.5) * k * Math.PI) / N + phaseOffset * (k + 1));
                    v.push(val);
                }
                B.push(v);
            }
            for (let k = 0; k < N; k++) {
                for (let j = 0; j < k; j++) {
                    let dot = 0;
                    for (let i = 0; i < N; i++) dot += B[k][i] * B[j][i];
                    for (let i = 0; i < N; i++) B[k][i] -= dot * B[j][i];
                }
                let s2 = 0;
                for (let i = 0; i < N; i++) s2 += B[k][i] * B[k][i];
                const inv = 1 / (Math.sqrt(s2) || 1);
                for (let i = 0; i < N; i++) B[k][i] *= inv;
            }
            return B;
        }

        const U = orthoBasis(0.15 + presetIdx * 0.4, 0.48);
        const V = orthoBasis(0.92 + presetIdx * 0.55, 0.42);
        const sigmas = presetIdx === 1
            ? [1.0, 0.20, 0.10, 0.055, 0.028, 0.014]
            : [1.0, 0.16, 0.085, 0.048, 0.025, 0.013];

        const G = Array.from({ length: N }, () => new Array(N).fill(0));
        for (let r = 0; r < N; r++) {
            for (let i = 0; i < N; i++) {
                for (let j = 0; j < N; j++) {
                    G[i][j] += sigmas[r] * U[r][i] * V[r][j];
                }
            }
        }

        // AdamW SNR/sign-like scalar normalization: m_ij / (sqrt(v_ij) + eps)
        const adam = Array.from({ length: N }, (_, i) =>
            Array.from({ length: N }, (__, j) => {
                const g = G[i][j];
                const snr = Math.abs(g) / (Math.abs(g) + 0.018);
                return 0.72 + 0.28 * snr;
            })
        );

        // Muon 5-step Newton-Schulz on G
        let frob2 = 0;
        for (let i = 0; i < N; i++) {
            for (let j = 0; j < N; j++) frob2 += G[i][j] * G[i][j];
        }
        const invF = 1 / (Math.sqrt(frob2) + 1e-9);
        let X = G.map((row) => row.map((v) => v * invF));
        for (let step = 0; step < 5; step++) {
            const XT = matTransN(X, N);
            const XTX = matMulN(XT, X, N);
            const XTX2 = matMulN(XTX, XTX, N);
            const X3 = matMulN(X, XTX, N);
            const X5 = matMulN(X, XTX2, N);
            const next = Array.from({ length: N }, () => new Array(N).fill(0));
            for (let i = 0; i < N; i++) {
                for (let j = 0; j < N; j++) {
                    next[i][j] = NS_A * X[i][j] + NS_B * X3[i][j] + NS_C * X5[i][j];
                }
            }
            X = next;
        }

        // Normalize visual intensities to [0, 1]
        let maxG = 0;
        let maxX = 0;
        for (let i = 0; i < N; i++) {
            for (let j = 0; j < N; j++) {
                maxG = Math.max(maxG, Math.abs(G[i][j]));
                maxX = Math.max(maxX, Math.abs(X[i][j]));
            }
        }
        const gVis = G.map((row) => row.map((v) => Math.pow(Math.abs(v) / (maxG || 1), 0.78)));
        const muonVis = X.map((row) => row.map((v) => 0.18 + 0.82 * (Math.abs(v) / (maxX || 1))));
        return { gVis, adamVis: adam, muonVis };
    }

    // -------------------------------------------------------------------------
    // Precomputed Newton-Schulz Spectrum for Muon Act 2
    // -------------------------------------------------------------------------
    const NS_INIT_SIGMAS = [0.89, 0.42, 0.18, 0.08, 0.03, 0.01];
    const NS_STEPS = 5;
    const NS_HISTORY = (() => {
        const hist = [NS_INIT_SIGMAS.slice()];
        for (let k = 1; k <= NS_STEPS; k++) {
            hist.push(hist[k - 1].map((v) => nsPoly(v)));
        }
        return hist;
    })();

    function effectiveRank(vals) {
        let sum = 0;
        for (let i = 0; i < vals.length; i++) sum += Math.max(1e-9, vals[i]);
        let h = 0;
        for (let i = 0; i < vals.length; i++) {
            const p = Math.max(1e-9, vals[i]) / sum;
            h -= p * Math.log(p);
        }
        return Math.exp(h);
    }

    // -------------------------------------------------------------------------
    // Precomputed Coupled Canyon Trajectory for Muon Act 3 (2x2 Matrix NS-5!)
    // -------------------------------------------------------------------------
    const CANYON_DEG = 35;
    const CANYON_KAPPA = 18;
    const CANYON_TOTAL = 56;

    function solveCoupledCanyon(startX, startY) {
        const theta = (CANYON_DEG * Math.PI) / 180;
        const c = Math.cos(theta);
        const s = Math.sin(theta);

        const mul2 = (A, B) => [
            [A[0][0] * B[0][0] + A[0][1] * B[1][0], A[0][0] * B[0][1] + A[0][1] * B[1][1]],
            [A[1][0] * B[0][0] + A[1][1] * B[1][0], A[1][0] * B[0][1] + A[1][1] * B[1][1]],
        ];
        const tr2 = (A) => [[A[0][0], A[1][0]], [A[0][1], A[1][1]]];

        const R = [[c, -s], [s, c]];
        const RT = tr2(R);
        const HL = mul2(mul2(R, [[CANYON_KAPPA, 0], [0, 1]]), RT);

        const fromXY = (x, y) => {
            const a = c * x + s * y;
            const b = -s * x + c * y;
            return mul2(mul2(R, [[a, 0], [0, b]]), RT);
        };
        const toXY = (W) => {
            const M = mul2(mul2(RT, W), R);
            const a = M[0][0];
            const b = M[1][1];
            return { x: c * a - s * b, y: s * a + c * b };
        };
        const lossGrad = (W) => {
            const G = mul2(HL, W);
            const L = 0.5 * (W[0][0] * G[0][0] + W[0][1] * G[0][1] + W[1][0] * G[1][0] + W[1][1] * G[1][1]);
            return { L: Math.max(L, 1e-7), G };
        };
        const ns5_2x2 = (M) => {
            const nrm = Math.hypot(M[0][0], M[0][1], M[1][0], M[1][1]) + 1e-12;
            let X = [[M[0][0] / nrm, M[0][1] / nrm], [M[1][0] / nrm, M[1][1] / nrm]];
            for (let k = 0; k < 5; k++) {
                const XT = tr2(X);
                const XTX = mul2(XT, X);
                const XTX2 = mul2(XTX, XTX);
                const X3 = mul2(X, XTX);
                const X5 = mul2(X, XTX2);
                X = [
                    [NS_A * X[0][0] + NS_B * X3[0][0] + NS_C * X5[0][0], NS_A * X[0][1] + NS_B * X3[0][1] + NS_C * X5[0][1]],
                    [NS_A * X[1][0] + NS_B * X3[1][0] + NS_C * X5[1][0], NS_A * X[1][1] + NS_B * X3[1][1] + NS_C * X5[1][1]],
                ];
            }
            return X;
        };

        let WA = fromXY(startX, startY);
        let WM = fromXY(startX, startY);
        const mA = [[0, 0], [0, 0]];
        const vA = [[0, 0], [0, 0]];
        const mM = [[0, 0], [0, 0]];

        const ptsA = [];
        const ptsM = [];
        const lossA = [];
        const lossM = [];

        for (let t = 0; t <= CANYON_TOTAL; t++) {
            const stA = lossGrad(WA);
            const stM = lossGrad(WM);
            ptsA.push(toXY(WA));
            ptsM.push(toXY(WM));
            lossA.push(stA.L);
            lossM.push(stM.L);
            if (t === CANYON_TOTAL) break;

            const stepIdx = t + 1;
            const schedA = 0.15 + 0.85 * 0.5 * (1 + Math.cos((Math.PI * t) / CANYON_TOTAL));
            for (let i = 0; i < 2; i++) {
                for (let j = 0; j < 2; j++) {
                    mA[i][j] = 0.88 * mA[i][j] + 0.12 * stA.G[i][j];
                    vA[i][j] = 0.98 * vA[i][j] + 0.02 * stA.G[i][j] * stA.G[i][j];
                    const mh = mA[i][j] / (1 - Math.pow(0.88, stepIdx));
                    const vh = vA[i][j] / (1 - Math.pow(0.98, stepIdx));
                    WA[i][j] -= (0.065 * schedA) * (mh / (Math.sqrt(vh) + 1e-8));
                    mM[i][j] = 0.72 * mM[i][j] + 0.28 * stM.G[i][j];
                }
            }
            const uM = ns5_2x2(mM);
            const wNorm = Math.hypot(WM[0][0], WM[0][1], WM[1][0], WM[1][1]);
            const stepM = Math.min(0.095 * Math.pow(0.955, t), 0.34 * wNorm + 0.0012);
            for (let i = 0; i < 2; i++) {
                for (let j = 0; j < 2; j++) {
                    WM[i][j] -= stepM * uM[i][j];
                }
            }
        }
        return { ptsA, ptsM, lossA, lossM, HL };
    }

    // -------------------------------------------------------------------------
    // Precomputed Hyperball Annealing Dynamics for Hyperball Act 2
    // -------------------------------------------------------------------------
    const HB_TOTAL = 160;
    function solveHyperballAnnealing() {
        const R0 = 1.0;
        const rsPeak = 1.98; // Standard init ||theta_0|| < peak equilibrium R*
        const lrPeak = 0.085;
        const wd = 0.22;

        let errW = 2.35;
        let errH = 2.35;

        const normW = [R0];
        const normH = [R0];
        const rStar = [rsPeak];
        const lossW = [1 - Math.cos(errW)];
        const lossH = [1 - Math.cos(errH)];

        for (let t = 1; t <= HB_TOTAL; t++) {
            const prog = (t - 1) / (HB_TOTAL - 1);
            const sched = 0.025 + 0.975 * 0.5 * (1 + Math.cos(Math.PI * prog));
            const eta = lrPeak * sched;
            const rs = rsPeak * Math.sqrt(sched);

            // Exponential squared-norm relaxation: tau_t = 1 / (2 * eta_t * wd) stretches as eta_t -> 0
            const prevR = normW[t - 1];
            const relaxRate = 1 - Math.exp(-2 * eta * wd * 2.1);
            const nextR2 = (1 - relaxRate) * prevR * prevR + relaxRate * rs * rs;
            const curRW = Math.sqrt(Math.max(0.2, nextR2));

            // Effective angular step: while prevR < 1.28 (< R*), MuonW gets early sprint;
            // once prevR inflates to ~1.75 and lags high during Cosine decay, MuonW's step drops well below MuonH!
            const uScale = 1.26 * R0;
            const dPhiW = (eta * uScale) / prevR;
            const dPhiH = eta;

            errW = errW * Math.exp(-0.56 * dPhiW);
            errH = errH * Math.exp(-0.56 * dPhiH);

            normW.push(curRW);
            normH.push(R0);
            rStar.push(rs);
            lossW.push(Math.max(1e-5, 1 - Math.cos(errW)));
            lossH.push(Math.max(1e-5, 1 - Math.cos(errH)));
        }
        return { normW, normH, rStar, lossW, lossH, R0 };
    }
    const HB_SIM = solveHyperballAnnealing();

    // =========================================================================
    // STORY 1: MUON DIRECTION SCULPTING (3 ACTS)
    // =========================================================================
    function createMuonStory(zh) {
        let matrixPreset = 0;
        let matData = build6x6Demo(matrixPreset);
        let selectedSigma = 1; // index 1 -> sigma_2 (0.42 -> 1.126)
        let canyonStart = { x: -1.35, y: 0.95 };
        let canyonSim = solveCoupledCanyon(canyonStart.x, canyonStart.y);
        let lastContourBox = null;
        let lastBarsBoxes = [];

        return {
            legend: [
                { cls: 'is-blue', label: 'Muon' },
                { cls: 'is-amber', label: 'AdamW' },
            ],
            acts: [
                // -------------------------------------------------------------
                // ACT 1: Element-wise Scaling vs Matrix Orthogonalization
                // -------------------------------------------------------------
                {
                    duration: 5.4,
                    interactive: true,
                    tab: zh ? '1. 逐元素 vs 矩阵' : '1. Element-wise vs Matrix',
                    title: zh
                        ? '1. 核心直觉：逐元素缩放 vs 矩阵整体正交'
                        : '1. Core Intuition: Element-Wise Scaling vs. Matrix Orthogonalization',
                    sub: zh
                        ? 'AdamW 将 6×6 梯度动量拆解为 36 个独立标量缩放；Muon 保持矩阵算子结构执行极分解正交化 U·Vᵀ。'
                        : 'AdamW treats a 6×6 momentum matrix as 36 independent scalars; Muon orthogonalizes the full operator into U·Vᵀ.',
                    takeaway: zh
                        ? '<strong>核心结论：</strong>Muon 将二维权重更新视为整体线性算子，通过谱正交化放大微弱的正交子空间特征，避免低秩主导方向淹没细节。'
                        : '<strong>Key takeaway:</strong> Treating 2D updates as linear operators amplifies subtle orthogonal features instead of letting one dominant rank drown them out.',
                    onClick(mx, my) {
                        if (mx < 240) {
                            matrixPreset = (matrixPreset + 1) % 2;
                            matData = build6x6Demo(matrixPreset);
                            return 'redraw';
                        }
                        return null;
                    },
                    render(ctx, w, h, prog, pal) {
                        ctx.clearRect(0, 0, w, h);
                        const compact = w < 540;
                        const N = 6;

                        function drawMatrixGrid(ox, oy, cell, gap, mat, loRgb, hiRgb, revealP, title, subtitle, accentCol) {
                            const totalW = N * cell + (N - 1) * gap;
                            ctx.save();
                            ctx.textAlign = 'center';
                            ctx.font = `600 ${compact ? 11 : 12}px ${pal.sans}`;
                            ctx.fillStyle = pal.ink;
                            ctx.fillText(title, ox + totalW * 0.5, oy - (compact ? 17 : 19));
                            ctx.font = `500 ${compact ? 9.8 : 10.5}px ${pal.sans}`;
                            ctx.fillStyle = accentCol || pal.sub;
                            ctx.fillText(subtitle, ox + totalW * 0.5, oy - 4);

                            for (let r = 0; r < N; r++) {
                                for (let c = 0; c < N; c++) {
                                    const diagFrac = (r + c) / (2 * (N - 1));
                                    const local = clamp((revealP - diagFrac * 0.35) / 0.65, 0, 1);
                                    const val = mat[r][c] * easeOutCubic(local);
                                    const x = ox + c * (cell + gap);
                                    const y = oy + r * (cell + gap);
                                    roundRectPath(ctx, x, y, cell, cell, compact ? 2.8 : 3.5);
                                    ctx.fillStyle = mixRgb(loRgb, hiRgb, val);
                                    ctx.fill();
                                }
                            }
                            ctx.restore();
                            return { totalW, totalH: totalW };
                        }

                        if (!compact) {
                            const cell = clamp(Math.floor(w * 0.0205), 12, 15);
                            const gap = 2.5;
                            const gridW = N * cell + (N - 1) * gap;
                            const leftX = Math.round(w * 0.09);
                            const leftY = Math.round((h - gridW) * 0.5 + 10);
                            const rightX = Math.round(w - w * 0.09 - gridW);
                            const topY = 44;
                            const botY = Math.round(h - gridW - 18);

                            drawMatrixGrid(
                                leftX, leftY, cell, gap, matData.gVis,
                                pal.tileBase, pal.tileHi, 1,
                                zh ? '输入梯度 G' : 'Input Gradient G',
                                zh ? '低秩主导 + 微弱细节' : 'Low-rank + faint details',
                                pal.sub
                            );

                            const pAdam = clamp((prog - 0.10) / 0.72, 0, 1);
                            const pMuon = clamp((prog - 0.18) / 0.74, 0, 1);

                            drawMatrixGrid(
                                rightX, topY, cell, gap, matData.adamVis,
                                pal.amberLo, pal.amberHi, Math.max(0.22, pAdam),
                                zh ? 'AdamW 更新' : 'AdamW Update',
                                zh ? '标量独立缩放' : 'Scalar-wise scaling',
                                pal.sub
                            );

                            drawMatrixGrid(
                                rightX, botY, cell, gap, matData.muonVis,
                                pal.blueLo, pal.blueHi, Math.max(0.22, pMuon),
                                zh ? 'Muon 更新' : 'Muon Update',
                                zh ? '正交细节均衡放大' : 'Orthogonal details amplified',
                                pal.sub
                            );

                            // Bezier flow branches
                            const sx = leftX + gridW + 14;
                            const syTop = leftY + gridW * 0.36;
                            const syBot = leftY + gridW * 0.64;
                            const ex = rightX - 14;
                            const eyTop = topY + gridW * 0.52;
                            const eyBot = botY + gridW * 0.48;
                            const midX = (sx + ex) * 0.5;

                            const topC0 = { x: sx, y: syTop };
                            const topC1 = { x: midX - 16, y: syTop };
                            const topC2 = { x: midX + 16, y: eyTop };
                            const topC3 = { x: ex, y: eyTop };

                            const botC0 = { x: sx, y: syBot };
                            const botC1 = { x: midX - 16, y: syBot };
                            const botC2 = { x: midX + 16, y: eyBot };
                            const botC3 = { x: ex, y: eyBot };

                            // Top amber path
                            ctx.save();
                            ctx.strokeStyle = pal.amber;
                            ctx.lineWidth = 1.75;
                            ctx.globalAlpha = 0.85;
                            ctx.beginPath();
                            ctx.moveTo(topC0.x, topC0.y);
                            ctx.bezierCurveTo(topC1.x, topC1.y, topC2.x, topC2.y, topC3.x, topC3.y);
                            ctx.stroke();

                            // Bottom blue path
                            ctx.strokeStyle = pal.blue;
                            ctx.beginPath();
                            ctx.moveTo(botC0.x, botC0.y);
                            ctx.bezierCurveTo(botC1.x, botC1.y, botC2.x, botC2.y, botC3.x, botC3.y);
                            ctx.stroke();
                            ctx.restore();

                            // Flowing particles
                            const tDotA = easeInOutCubic(clamp(prog / 0.86, 0, 1));
                            const tDotM = easeInOutCubic(clamp((prog - 0.08) / 0.86, 0, 1));
                            const ptA = bezierPoint(topC0, topC1, topC2, topC3, tDotA);
                            const ptM = bezierPoint(botC0, botC1, botC2, botC3, tDotM);

                            [
                                [ptA, pal.amber, pal.amberGlow],
                                [ptM, pal.blue, pal.blueGlow],
                            ].forEach(([pt, col, glow]) => {
                                ctx.save();
                                ctx.shadowColor = glow;
                                ctx.shadowBlur = 12;
                                ctx.fillStyle = col;
                                ctx.beginPath();
                                ctx.arc(pt.x, pt.y, 4.6, 0, Math.PI * 2);
                                ctx.fill();
                                ctx.restore();
                            });

                            // Path formula labels
                            ctx.save();
                            ctx.textAlign = 'center';
                            ctx.font = `500 11px ${pal.mono}`;
                            ctx.fillStyle = pal.sub;
                            ctx.fillText(
                                zh ? '逐元素 m_t / (√v_t + ε)' : 'Element-wise m_t / (√v_t + ε)',
                                midX,
                                Math.min(syTop, eyTop) - 10
                            );
                            ctx.fillText(
                                zh ? '整体极分解 msign(m_t) = U·Vᵀ' : 'Polar orthogonal msign(m_t) = U·Vᵀ',
                                midX,
                                Math.max(syBot, eyBot) + 20
                            );
                            ctx.restore();
                        } else {
                            // Clean vertical-flow layout on narrow mobile (<540px)
                            const cell = 15;
                            const gap = 2.5;
                            const gridW = N * cell + (N - 1) * gap;
                            const topOx = Math.round((w - gridW) * 0.5);
                            const topOy = 44;
                            drawMatrixGrid(
                                topOx, topOy, cell, gap, matData.gVis,
                                pal.tileBase, pal.tileHi, 1,
                                zh ? '输入梯度 G' : 'Input Gradient G',
                                zh ? '低秩主导 + 微弱细节' : 'Low-rank + faint details',
                                pal.sub
                            );
                            const botOy = 258;
                            const leftOx = Math.round(w * 0.25 - gridW * 0.5);
                            const rightOx = Math.round(w * 0.75 - gridW * 0.5);
                            const pA = clamp((prog - 0.1) / 0.75, 0, 1);
                            drawMatrixGrid(
                                leftOx, botOy, cell, gap, matData.adamVis,
                                pal.amberLo, pal.amberHi, Math.max(0.25, pA),
                                zh ? 'AdamW 更新' : 'AdamW Update',
                                zh ? '标量独立缩放' : 'Scalar scaling',
                                pal.sub
                            );
                            drawMatrixGrid(
                                rightOx, botOy, cell, gap, matData.muonVis,
                                pal.blueLo, pal.blueHi, Math.max(0.25, pA),
                                zh ? 'Muon 更新' : 'Muon Update',
                                zh ? '正交细节放大' : 'Orthogonalized',
                                pal.sub
                            );

                            // Connecting curves
                            const sA = { x: topOx + gridW * 0.35, y: topOy + gridW + 8 };
                            const eA = { x: leftOx + gridW * 0.5, y: botOy - 32 };
                            const sM = { x: topOx + gridW * 0.65, y: topOy + gridW + 8 };
                            const eM = { x: rightOx + gridW * 0.5, y: botOy - 32 };
                            [
                                [sA, eA, pal.amber],
                                [sM, eM, pal.blue],
                            ].forEach(([p0, p3, col]) => {
                                const p1 = { x: p0.x, y: (p0.y + p3.y) * 0.5 };
                                const p2 = { x: p3.x, y: (p0.y + p3.y) * 0.5 };
                                ctx.save();
                                ctx.strokeStyle = col;
                                ctx.lineWidth = 1.7;
                                ctx.beginPath();
                                ctx.moveTo(p0.x, p0.y);
                                ctx.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, p3.x, p3.y);
                                ctx.stroke();
                                const d = bezierPoint(p0, p1, p2, p3, easeInOutCubic(clamp(prog / 0.88, 0, 1)));
                                ctx.fillStyle = col;
                                ctx.beginPath();
                                ctx.arc(d.x, d.y, 4, 0, Math.PI * 2);
                                ctx.fill();
                                ctx.restore();
                            });
                        }

                        return [
                            { label: zh ? '梯度矩阵维度' : 'Matrix Shape', val: '6 × 6' },
                            { label: zh ? 'AdamW 视角' : 'AdamW View', val: zh ? '36 个独立标量' : '36 Isolated Scalars' },
                            { label: zh ? 'Muon 视角' : 'Muon View', val: zh ? '极分解 U·Vᵀ' : 'Polar Factor U·Vᵀ' },
                        ];
                    },
                },

                // -------------------------------------------------------------
                // ACT 2: Quintic Newton-Schulz & Singular Value Flattening
                // -------------------------------------------------------------
                {
                    duration: 5.8,
                    interactive: true,
                    tab: '2. Newton-Schulz',
                    title: zh
                        ? '2. Newton-Schulz 五阶迭代与奇异值拉平'
                        : '2. Quintic Newton-Schulz Iteration & Singular Spectrum Flattening',
                    sub: zh
                        ? '多项式 f(x) = 3.4445x − 4.7750x³ + 2.0315x⁵ 仅需 5 步矩阵乘法，即可将衰减奇异值谱拉平至 1 附近。'
                        : 'Five matrix-multiply steps of f(x) = 3.4445x − 4.7750x³ + 2.0315x⁵ lift decaying singular values onto ~1.',
                    takeaway: zh
                        ? '<strong>核心结论：</strong>无需昂贵的精确 SVD 分解，五阶 Newton-Schulz 迭代在 GPU Tensor Core 上高度并行，5 步内迅速拉高更新矩阵的有效秩。'
                        : '<strong>Key takeaway:</strong> Without costly SVD, 5 quintic Newton-Schulz GEMM iterations rapidly lift the effective rank of the momentum matrix on GPUs.',
                    onClick(mx, my) {
                        for (let i = 0; i < lastBarsBoxes.length; i++) {
                            const b = lastBarsBoxes[i];
                            if (mx >= b.x - 4 && mx <= b.x + b.w + 4 && my >= b.y && my <= b.y + b.h) {
                                selectedSigma = i;
                                return 'redraw';
                            }
                        }
                        return null;
                    },
                    render(ctx, w, h, prog, pal) {
                        ctx.clearRect(0, 0, w, h);
                        const compact = w < 540;
                        // Continuous step kFloat in [0, 5]
                        const kFloat = clamp(prog / 0.86, 0, 1) * NS_STEPS;
                        const kFloor = Math.min(NS_STEPS - 1, Math.floor(kFloat));
                        const kFrac = easeInOutCubic(kFloat - kFloor);
                        const kDisp = Math.min(NS_STEPS, Math.round(kFloat));

                        const curVals = NS_INIT_SIGMAS.map((_, idx) => {
                            if (kFloat >= NS_STEPS) return NS_HISTORY[NS_STEPS][idx];
                            return lerp(NS_HISTORY[kFloor][idx], NS_HISTORY[kFloor + 1][idx], kFrac);
                        });

                        const leftRect = compact
                            ? { x: 18, y: 12, w: w - 36, h: Math.floor(h * 0.47) }
                            : { x: 24, y: 14, w: Math.floor(w * 0.45), h: h - 28 };
                        const rightRect = compact
                            ? { x: 18, y: Math.floor(h * 0.52), w: w - 36, h: h - Math.floor(h * 0.52) - 10 }
                            : { x: Math.floor(w * 0.51), y: 14, w: w - Math.floor(w * 0.51) - 24, h: h - 28 };

                        // ---- Left Panel: Quintic Polynomial + Cobweb ----
                        {
                            const padL = 36;
                            const padR = 14;
                            const padT = 28;
                            const padB = 26;
                            const px0 = leftRect.x + padL;
                            const py0 = leftRect.y + padT;
                            const pw = leftRect.w - padL - padR;
                            const ph = leftRect.h - padT - padB;
                            const xMax = 1.22;
                            const yMax = 1.28;
                            const sx = (v) => px0 + (v / xMax) * pw;
                            const sy = (v) => py0 + ph - (v / yMax) * ph;

                            ctx.save();
                            ctx.textAlign = 'center';
                            ctx.font = `600 11.5px ${pal.sans}`;
                            ctx.fillStyle = pal.ink;
                            ctx.fillText(
                                zh ? '五阶多项式映射 y = f(x)' : 'Quintic Polynomial Map y = f(x)',
                                leftRect.x + leftRect.w * 0.5,
                                leftRect.y + 13
                            );

                            // Subtle grid + axes
                            ctx.strokeStyle = pal.grid;
                            ctx.lineWidth = 1;
                            [0.5, 1.0].forEach((g) => {
                                ctx.beginPath();
                                ctx.moveTo(sx(g), py0);
                                ctx.lineTo(sx(g), py0 + ph);
                                ctx.stroke();
                                ctx.beginPath();
                                ctx.moveTo(px0, sy(g));
                                ctx.lineTo(px0 + pw, sy(g));
                                ctx.stroke();
                            });

                            ctx.strokeStyle = pal.axis;
                            ctx.beginPath();
                            ctx.moveTo(px0, py0);
                            ctx.lineTo(px0, py0 + ph);
                            ctx.lineTo(px0 + pw, py0 + ph);
                            ctx.stroke();

                            // Dashed y = 1.0 and y = x
                            ctx.setLineDash([4, 4]);
                            ctx.strokeStyle = pal.dash;
                            ctx.beginPath();
                            ctx.moveTo(px0, sy(1.0));
                            ctx.lineTo(px0 + pw, sy(1.0));
                            ctx.stroke();

                            ctx.beginPath();
                            ctx.moveTo(sx(0), sy(0));
                            ctx.lineTo(sx(1.2), sy(1.2));
                            ctx.stroke();
                            ctx.setLineDash([]);

                            // Axis labels
                            ctx.font = `500 10.5px ${pal.mono}`;
                            ctx.fillStyle = pal.sub;
                            ctx.textAlign = 'right';
                            ctx.fillText('1.0', px0 - 7, sy(1.0) + 3.5);
                            ctx.fillText('0', px0 - 7, sy(0) + 3.5);
                            ctx.textAlign = 'center';
                            ctx.fillText('1.0', sx(1.0), py0 + ph + 16);

                            // Quintic polynomial curve
                            ctx.strokeStyle = pal.blue;
                            ctx.lineWidth = 2.2;
                            ctx.beginPath();
                            const N_PTS = 110;
                            for (let i = 0; i <= N_PTS; i++) {
                                const xv = (i / N_PTS) * 1.18;
                                const yv = clamp(nsPoly(xv), 0, 1.27);
                                if (i === 0) ctx.moveTo(sx(xv), sy(yv));
                                else ctx.lineTo(sx(xv), sy(yv));
                            }
                            ctx.stroke();

                            // Animated Amber Cobweb Staircase for selectedSigma
                            const sIdx = selectedSigma;
                            const seq = NS_HISTORY.map((row) => row[sIdx]);
                            // Build cobweb vertices: (x0, 0) -> (x0, x1) -> (x1, x1) -> (x1, x2) -> ...
                            const verts = [{ x: seq[0], y: 0 }];
                            for (let m = 0; m < NS_STEPS; m++) {
                                verts.push({ x: seq[m], y: seq[m + 1] });
                                verts.push({ x: seq[m + 1], y: seq[m + 1] });
                            }
                            const segProgress = kFloat * 2; // 2 segments per NS step
                            const fullSegs = Math.min(verts.length - 1, Math.floor(segProgress));
                            const rem = segProgress - fullSegs;

                            if (segProgress > 0.01) {
                                ctx.strokeStyle = pal.amber;
                                ctx.lineWidth = 1.65;
                                ctx.beginPath();
                                ctx.moveTo(sx(verts[0].x), sy(verts[0].y));
                                let tipX = verts[0].x;
                                let tipY = verts[0].y;
                                for (let i = 1; i <= fullSegs; i++) {
                                    ctx.lineTo(sx(verts[i].x), sy(verts[i].y));
                                    tipX = verts[i].x;
                                    tipY = verts[i].y;
                                }
                                if (fullSegs < verts.length - 1 && rem > 0) {
                                    tipX = lerp(verts[fullSegs].x, verts[fullSegs + 1].x, rem);
                                    tipY = lerp(verts[fullSegs].y, verts[fullSegs + 1].y, rem);
                                    ctx.lineTo(sx(tipX), sy(tipY));
                                }
                                ctx.stroke();

                                ctx.shadowColor = pal.amberGlow;
                                ctx.shadowBlur = 10;
                                ctx.fillStyle = pal.amber;
                                ctx.beginPath();
                                ctx.arc(sx(tipX), sy(tipY), 4.6, 0, Math.PI * 2);
                                ctx.fill();
                            }
                            ctx.restore();
                        }

                        // ---- Right Panel: 6 Animated Singular Value Bars ----
                        {
                            const padL = 14;
                            const padR = 10;
                            const padT = 28;
                            const padB = 26;
                            const bx0 = rightRect.x + padL;
                            const by0 = rightRect.y + padT;
                            const bw = rightRect.w - padL - padR;
                            const bh = rightRect.h - padT - padB;
                            const yMax = 1.28;
                            const sy = (v) => by0 + bh - (v / yMax) * bh;

                            ctx.save();
                            ctx.textAlign = 'center';
                            ctx.font = `600 11.5px ${pal.sans}`;
                            ctx.fillStyle = pal.ink;
                            ctx.fillText(
                                zh ? `奇异值谱变化 (k = ${kDisp})` : `Singular Spectrum (k = ${kDisp})`,
                                rightRect.x + rightRect.w * 0.5,
                                rightRect.y + 13
                            );

                            // Dashed target 1.0 line
                            ctx.setLineDash([4, 4]);
                            ctx.strokeStyle = pal.dash;
                            ctx.lineWidth = 1.1;
                            ctx.beginPath();
                            ctx.moveTo(bx0, sy(1.0));
                            ctx.lineTo(bx0 + bw, sy(1.0));
                            ctx.stroke();
                            ctx.setLineDash([]);

                            const nBars = curVals.length;
                            const slotW = bw / nBars;
                            const barW = clamp(slotW * 0.54, 16, 28);
                            lastBarsBoxes = [];

                            for (let i = 0; i < nBars; i++) {
                                const val = curVals[i];
                                const cx = bx0 + slotW * (i + 0.5);
                                const x = cx - barW * 0.5;
                                const topY = sy(val);
                                const barH = Math.max(4, by0 + bh - topY);
                                const isSel = i === selectedSigma;

                                lastBarsBoxes.push({ x, y: by0, w: barW, h: bh + 20 });

                                roundRectPath(ctx, x, topY, barW, barH, Math.min(8, barW * 0.34));
                                if (isSel) {
                                    const grad = ctx.createLinearGradient(0, topY, 0, by0 + bh);
                                    grad.addColorStop(0, pal.amber);
                                    grad.addColorStop(1, pal.dark ? '#b69243' : '#f59e0b');
                                    ctx.fillStyle = grad;
                                } else {
                                    const grad = ctx.createLinearGradient(0, topY, 0, by0 + bh);
                                    grad.addColorStop(0, pal.slateBarTop);
                                    grad.addColorStop(1, pal.slateBar);
                                    ctx.fillStyle = grad;
                                }
                                ctx.fill();

                                // Live value above bar
                                ctx.font = `600 10.2px ${pal.mono}`;
                                ctx.fillStyle = isSel ? pal.ink : pal.sub;
                                ctx.fillText(val.toFixed(2), cx, topY - 6);

                                // Label below bar
                                ctx.font = `500 10.5px ${pal.mono}`;
                                ctx.fillStyle = isSel ? pal.amber : pal.sub;
                                ctx.fillText(`σ${i + 1}`, cx, by0 + bh + 16);
                            }
                            ctx.restore();
                        }

                        const eRank = effectiveRank(curVals);
                        const sInit = NS_INIT_SIGMAS[selectedSigma];
                        const sNow = curVals[selectedSigma];

                        return [
                            { label: zh ? '当前迭代步数' : 'Iteration Step', val: `k = ${kDisp} / ${NS_STEPS}` },
                            { label: zh ? '有效秩 (Eff. Rank)' : 'Effective Rank', val: `${eRank.toFixed(2)} / 6.00` },
                            {
                                label: zh ? `σ${selectedSigma + 1} 数值变化 (可点选柱)` : `σ${selectedSigma + 1} Evolution (click bar)`,
                                val: `${sInit.toFixed(2)} → ${sNow.toFixed(3)}`,
                            },
                        ];
                    },
                },

                // -------------------------------------------------------------
                // ACT 3: Optimization Trajectory & Trust Regions on Coupled Surface
                // -------------------------------------------------------------
                {
                    duration: 6.2,
                    interactive: true,
                    tab: zh ? '3. 轨迹与信任域' : '3. Trajectory & Trust Region',
                    title: zh
                        ? '3. 耦合损失曲面上的优化轨迹与信任域'
                        : '3. Optimization Trajectory & Trust Regions on a Coupled Canyon',
                    sub: zh
                        ? '旋转角 θ = 35° 的病态二次曲面：对比 AdamW 的 ℓ∞ 方形信任域与 Muon 的谱范数各向同性球信任域（点击等高线可换起点）。'
                        : 'Rotated quadratic canyon (θ = 35°, κ = 18): AdamW’s ℓ∞ box trust region vs. Muon’s isotropic spectral-ball trust region (click contour to move start).',
                    takeaway: zh
                        ? '<strong>核心结论：</strong>面对强耦合旋转曲率，AdamW 易受坐标轴束缚产生锯齿振荡；Muon 具备旋转不变性，沿正交化谷底方向快速直达极小点。'
                        : '<strong>Key takeaway:</strong> Under rotated coupled curvature, coordinate-bound AdamW zig-zags while rotation-invariant Muon descends smoothly down the valley.',
                    onClick(mx, my) {
                        if (lastContourBox) {
                            const b = lastContourBox;
                            if (mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h) {
                                const wx = lerp(-1.8, 1.8, (mx - b.x) / b.w);
                                const wy = lerp(1.55, -1.55, (my - b.y) / b.h);
                                if (Math.hypot(wx, wy) > 0.25) {
                                    canyonStart = { x: wx, y: wy };
                                    canyonSim = solveCoupledCanyon(wx, wy);
                                    return 'replay';
                                }
                            }
                        }
                        return null;
                    },
                    render(ctx, w, h, prog, pal) {
                        ctx.clearRect(0, 0, w, h);
                        const compact = w < 540;
                        const tFloat = clamp(prog / 0.90, 0, 1) * CANYON_TOTAL;
                        const tIdx = Math.min(CANYON_TOTAL - 1, Math.floor(tFloat));
                        const tRem = tFloat - tIdx;
                        const tDisp = Math.min(CANYON_TOTAL, Math.round(tFloat));

                        const leftRect = compact
                            ? { x: 16, y: 10, w: w - 32, h: Math.floor(h * 0.50) }
                            : { x: 20, y: 12, w: Math.floor(w * 0.52), h: h - 24 };
                        const rightRect = compact
                            ? { x: 16, y: Math.floor(h * 0.54), w: w - 32, h: h - Math.floor(h * 0.54) - 10 }
                            : { x: Math.floor(w * 0.56), y: 12, w: w - Math.floor(w * 0.56) - 20, h: h - 24 };

                        // ---- Left Panel: Rotated Contour Surface + Moving Trust Regions ----
                        {
                            const padT = 24;
                            const padB = 22;
                            const bx = leftRect.x + 8;
                            const by = leftRect.y + padT;
                            const bw = leftRect.w - 16;
                            const bh = leftRect.h - padT - padB;
                            lastContourBox = { x: bx, y: by, w: bw, h: bh };

                            const xMin = -1.8;
                            const xMax = 1.8;
                            const yMin = -1.55;
                            const yMax = 1.55;
                            const sx = (x) => bx + ((x - xMin) / (xMax - xMin)) * bw;
                            const sy = (y) => by + bh - ((y - yMin) / (yMax - yMin)) * bh;

                            ctx.save();
                            ctx.font = `600 11.2px ${pal.sans}`;
                            ctx.fillStyle = pal.sub;
                            ctx.textAlign = 'left';
                            ctx.fillText(
                                zh ? '旋转二次损失曲面 (θ = 35°)' : 'Rotated Loss Contours (θ = 35°)',
                                bx + 2,
                                leftRect.y + 13
                            );

                            // Clip contours inside panel
                            ctx.save();
                            roundRectPath(ctx, bx, by, bw, bh, 8);
                            ctx.clip();

                            // Analytical rotated ellipses: R diag(18, 1) R^T => major valley along (-sin 35, cos 35)
                            const ang = ((CANYON_DEG + 90) * Math.PI) / 180; // valley long axis angle (125 deg)
                            const levels = [0.06, 0.22, 0.55, 1.15, 2.1, 3.5, 5.4, 8.0];
                            ctx.strokeStyle = pal.dark ? 'rgba(255, 255, 255, 0.085)' : 'rgba(15, 23, 42, 0.09)';
                            ctx.lineWidth = 1;
                            const scaleX = bw / (xMax - xMin);
                            const scaleY = bh / (yMax - yMin);
                            const unitPx = (scaleX + scaleY) * 0.5;

                            levels.forEach((lv) => {
                                const rLong = Math.sqrt(2 * lv) * unitPx;
                                const rShort = Math.sqrt((2 * lv) / CANYON_KAPPA) * unitPx;
                                ctx.beginPath();
                                ctx.ellipse(sx(0), sy(0), rLong, rShort, -ang, 0, Math.PI * 2);
                                ctx.stroke();
                            });

                            // Minimum target marker
                            ctx.fillStyle = pal.ink;
                            ctx.globalAlpha = 0.7;
                            ctx.beginPath();
                            ctx.arc(sx(0), sy(0), 2.8, 0, Math.PI * 2);
                            ctx.fill();
                            ctx.globalAlpha = 1;

                            // Helper to draw partial trajectory + moving head
                            function drawTraj(pts, col, glow, isSquareRegion) {
                                ctx.strokeStyle = col;
                                ctx.lineWidth = 2.0;
                                ctx.lineJoin = 'round';
                                ctx.lineCap = 'round';
                                ctx.beginPath();
                                ctx.moveTo(sx(pts[0].x), sy(pts[0].y));
                                for (let i = 1; i <= tIdx; i++) {
                                    ctx.lineTo(sx(pts[i].x), sy(pts[i].y));
                                }
                                let hx = pts[tIdx].x;
                                let hy = pts[tIdx].y;
                                if (tFloat < CANYON_TOTAL) {
                                    hx = lerp(pts[tIdx].x, pts[tIdx + 1].x, tRem);
                                    hy = lerp(pts[tIdx].y, pts[tIdx + 1].y, tRem);
                                    ctx.lineTo(sx(hx), sy(hy));
                                } else {
                                    hx = pts[CANYON_TOTAL].x;
                                    hy = pts[CANYON_TOTAL].y;
                                }
                                ctx.stroke();

                                const px = sx(hx);
                                const py = sy(hy);

                                // Moving trust region overlay (Square l_inf vs Circle spectral ball)
                                ctx.save();
                                ctx.strokeStyle = col;
                                ctx.lineWidth = 1.35;
                                ctx.globalAlpha = 0.78;
                                if (isSquareRegion) {
                                    const half = 12;
                                    ctx.fillStyle = pal.amberSoft;
                                    ctx.fillRect(px - half, py - half, half * 2, half * 2);
                                    ctx.strokeRect(px - half, py - half, half * 2, half * 2);
                                } else {
                                    const rad = 13.5;
                                    ctx.fillStyle = pal.blueSoft;
                                    ctx.beginPath();
                                    ctx.arc(px, py, rad, 0, Math.PI * 2);
                                    ctx.fill();
                                    ctx.stroke();
                                }
                                ctx.restore();

                                // Glowing particle head
                                ctx.save();
                                ctx.shadowColor = glow;
                                ctx.shadowBlur = 10;
                                ctx.fillStyle = col;
                                ctx.beginPath();
                                ctx.arc(px, py, 4.3, 0, Math.PI * 2);
                                ctx.fill();
                                ctx.restore();
                            }

                            drawTraj(canyonSim.ptsA, pal.amber, pal.amberGlow, true);
                            drawTraj(canyonSim.ptsM, pal.blue, pal.blueGlow, false);
                            ctx.restore();

                            // Bottom-left trust-region legend
                            ctx.font = `500 10px ${pal.sans}`;
                            ctx.fillStyle = pal.dim;
                            ctx.fillText(
                                zh ? '方形: ℓ∞ 信任域   |   圆形: 谱球信任域' : 'Square: ℓ∞ box   |   Circle: spectral ball',
                                bx + 2,
                                by + bh + 15
                            );
                            ctx.restore();
                        }

                        // ---- Right Panel: Synchronized Log10 Loss Curve ----
                        {
                            const padL = 26;
                            const padR = 12;
                            const padT = 26;
                            const padB = 24;
                            const gx = rightRect.x + padL;
                            const gy = rightRect.y + padT;
                            const gw = rightRect.w - padL - padR;
                            const gh = rightRect.h - padT - padB;

                            ctx.save();
                            ctx.textAlign = 'center';
                            ctx.font = `600 11.2px ${pal.sans}`;
                            ctx.fillStyle = pal.sub;
                            ctx.fillText(
                                zh ? 'Loss 衰减曲线 (log₁₀)' : 'Loss Decay (log₁₀)',
                                rightRect.x + rightRect.w * 0.5,
                                rightRect.y + 13
                            );

                            ctx.strokeStyle = pal.axis;
                            ctx.lineWidth = 1;
                            ctx.beginPath();
                            ctx.moveTo(gx, gy);
                            ctx.lineTo(gx, gy + gh);
                            ctx.lineTo(gx + gw, gy + gh);
                            ctx.stroke();

                            // Determine log10 bounds dynamically from current trajectory
                            const allLogs = canyonSim.lossA.concat(canyonSim.lossM).map((v) => Math.log10(v));
                            const hiLog = Math.ceil(Math.max(...allLogs) * 2) / 2;
                            const loLog = Math.min(-4.4, Math.floor(Math.min(...allLogs)));
                            const sx = (step) => gx + (step / CANYON_TOTAL) * gw;
                            const sy = (lVal) => {
                                const lg = clamp(Math.log10(lVal), loLog, hiLog);
                                return gy + gh - ((lg - loLog) / (hiLog - loLog)) * (gh - 8) - 4;
                            };

                            function drawLossSeries(arr, col) {
                                ctx.strokeStyle = col;
                                ctx.lineWidth = 2.0;
                                ctx.beginPath();
                                ctx.moveTo(sx(0), sy(arr[0]));
                                for (let i = 1; i <= tIdx; i++) {
                                    ctx.lineTo(sx(i), sy(arr[i]));
                                }
                                if (tFloat < CANYON_TOTAL) {
                                    const interpL = Math.pow(
                                        10,
                                        lerp(Math.log10(arr[tIdx]), Math.log10(arr[tIdx + 1]), tRem)
                                    );
                                    ctx.lineTo(sx(tFloat), sy(interpL));
                                } else {
                                    ctx.lineTo(sx(CANYON_TOTAL), sy(arr[CANYON_TOTAL]));
                                }
                                ctx.stroke();
                            }

                            drawLossSeries(canyonSim.lossA, pal.amber);
                            drawLossSeries(canyonSim.lossM, pal.blue);

                            ctx.font = `500 10.2px ${pal.mono}`;
                            ctx.fillStyle = pal.dim;
                            ctx.fillText(
                                zh ? `迭代步 t = 0 → ${CANYON_TOTAL}` : `Steps t = 0 → ${CANYON_TOTAL}`,
                                gx + gw * 0.5,
                                gy + gh + 16
                            );
                            ctx.restore();
                        }

                        const curLA = canyonSim.lossA[tDisp];
                        const curLM = canyonSim.lossM[tDisp];

                        return [
                            { label: zh ? '条件数 / 迭代步' : 'Condition / Step', val: `κ=${CANYON_KAPPA} · t=${tDisp}` },
                            { label: 'AdamW Loss', val: curLA.toExponential(2) },
                            { label: 'Muon Loss', val: curLM.toExponential(2) },
                        ];
                    },
                },
            ],
        };
    }

    // =========================================================================
    // STORY 2: HYPERBALL ANGULAR STEPS & HYBRID LLM ARCHITECTURE (3 ACTS)
    // =========================================================================
    function createHyperballStory(zh) {
        const MODULES = [
            {
                id: 'emb',
                isBlue: false,
                name: 'Token Embedding',
                sub: zh ? 'Vocab × d_model · 稀疏行查表' : 'Vocab × d_model · sparse row lookup',
                badge: 'AdamW / Adam',
                memVal: zh ? '2× 状态 (m_t, v_t)' : '2× States (m_t, v_t)',
                fTitle: zh ? '稀疏词表行更新（不宜做全矩阵正交化）' : 'Sparse Row Updates (Skip Matrix msign)',
                fCode: 'u_t = m̂_t / (√v̂_t + ε)   [row-wise sparse update]',
                fDesc: zh
                    ? 'Embedding 每步仅按输入 token 激活少数独立词向量行，跨整个词表做矩阵正交化既不合理也极昂贵，因此保留 AdamW / Adam。'
                    : 'Only active token rows receive gradients per batch; full-matrix orthogonalization across vocabulary rows is semantically wrong and costly.',
            },
            {
                id: 'attn',
                isBlue: true,
                name: 'Attention Q/K/V/O',
                sub: zh ? '2D 隐藏权重矩阵 · Q/K/V 独立切片' : '2D hidden matrices · slice Q/K/V separately',
                badge: 'MuonH / Muon',
                memVal: zh ? '1× 状态 (省 50%)' : '1× State (−50% mem)',
                fTitle: zh ? '超球面谱正交更新（严禁融合矩阵直接跑 msign）' : 'Hypersphere Spectral Update (Slice Fused QKV First)',
                fCode: 'θ_t = R · Normalize(θ_{t-1} − η_t R · Normalize(msign(m_t)))',
                fDesc: zh
                    ? '核心 2D 注意力投影：工程上须先将融合的 [Q, K, V] 逻辑切回独立子矩阵再批量执行 Newton-Schulz 与球面投影，并配合前向 QK-Norm / QK-Clip 稳住 logits。'
                    : 'Slice fused [Q, K, V] buffers back into logical sub-matrices before batched Newton-Schulz and spherical retraction; pairs naturally with QK-Norm / QK-Clip.',
            },
            {
                id: 'ffn',
                isBlue: true,
                name: zh ? 'FFN / MoE 专家矩阵' : 'FFN / MoE Expert Matrices',
                sub: zh ? '2D 隐藏权重矩阵 · gate/up 独立正交化' : '2D trunk matrices · slice gate & up',
                badge: 'MuonH / Muon',
                memVal: zh ? '1× 状态 (省 50%)' : '1× State (−50% mem)',
                fTitle: zh ? '占模型参数主体（90%+）的显存与算力主力收益区' : '90%+ Parameter Bulk: Peak Memory & Token-Efficiency Gain',
                fCode: 'MuonH: Δφ_t ≈ η_t  |  MuonW: η_eff = η · 0.2·√max(m, n)',
                fDesc: zh
                    ? 'SwiGLU 的 gate / up 及 MoE 路由专家占总参数绝大部分：省去二阶矩 v_t 直接砍半优化器状态显存，并通过 Grouped GEMM 批量执行 5 步正交化。'
                    : 'SwiGLU gate/up and MoE experts dominate total parameters: dropping v_t halves optimizer state memory while Grouped GEMMs batch 5-step Newton-Schulz.',
            },
            {
                id: 'norm',
                isBlue: false,
                name: 'RMSNorm / LayerNorm',
                sub: zh ? '1D 通道缩放向量 γ' : '1D channel gain vector γ',
                badge: 'Adam / AdamW',
                memVal: zh ? '2× 状态 (体量极小)' : '2× States (tiny <0.1%)',
                fTitle: zh ? '1D 对角缩放自由度（承接球面权重的尺度吸收）' : '1D Diagonal Gain (Absorbs Spherical Weight Scale)',
                fCode: 'y = (x / RMS(x)) ⊙ γ   [1D vector -> Adam, WD = 0]',
                fDesc: zh
                    ? '1D 向量退化为对角缩放算子（msign 退化为逐元素 sign），且需自由调节输出幅值以承接前层定范数球面权重，通常使用无衰减的 Adam。'
                    : '1D gains act as diagonal channel scalers that freely absorb upstream spherical weight norms; routed to standard zero-WD Adam.',
            },
            {
                id: 'head',
                isBlue: false,
                name: zh ? 'LM Head 输出层' : 'LM Head Output Projection',
                sub: 'd_model × Vocab',
                badge: 'AdamW / AdamH',
                memVal: zh ? '2× 状态 (m_t, v_t)' : '2× States (m_t, v_t)',
                fTitle: zh ? '超宽词表投影层（保留二阶矩自适应）' : 'Wide Vocabulary Logit Projection (Keep Second Moment)',
                fCode: 'AdamW (decoupled λ)  or  AdamH (Marin 535B Frobenius sphere)',
                fDesc: zh
                    ? '词表维度极宽且长尾 token 梯度频率悬殊，二阶矩 √v_t 的逐坐标信噪比调节不可或缺；Marin 535B 等方案进一步对其套上 Hyperball 构成 AdamH。'
                    : 'Extreme token-frequency skew across large vocabularies requires Adam’s √v_t SNR scaling; Marin 535B wraps LM Head in Hyperball (AdamH).',
            },
        ];

        let selectedModIdx = 1; // Default Attention Q/K/V/O (matching Screenshot 4!)
        let userPinnedMod = false;

        return {
            legend: [
                { cls: 'is-blue', label: 'MuonH (Hyperball)' },
                { cls: 'is-amber', label: 'MuonW / AdamW' },
            ],
            modules: MODULES,
            getSelectedMod: () => selectedModIdx,
            selectMod(idx, fromUser) {
                selectedModIdx = idx;
                if (fromUser) userPinnedMod = true;
            },
            resetModTour() {
                userPinnedMod = false;
            },
            acts: [
                // -------------------------------------------------------------
                // ACT 1: Weight-Decay R* Tug-of-War vs Hyperball Constant Sphere R
                // -------------------------------------------------------------
                {
                    duration: 5.6,
                    interactive: false,
                    tab: zh ? '1. 平衡半径 vs 超球面' : '1. Equilibrium R* vs Hypersphere',
                    title: zh
                        ? '1. 核心直觉：Weight Decay 勾股拔河 vs Hyperball 超球面投影'
                        : '1. Core Intuition: Weight-Decay Tug-of-War vs. Hyperball Retraction',
                    sub: zh
                        ? '尺度不变层仅对角度敏感：MuonW 靠径向收缩与正交步长拔河推向平衡球 R*；MuonH 直接投影锁定恒定半径 R。'
                        : 'Scale-invariant layers care only about angle: MuonW spirals toward equilibrium R* while MuonH retracts onto fixed radius R.',
                    takeaway: zh
                        ? '<strong>核心结论：</strong>Hyperball 将参数与切向步长双双锚定在初始半径 R 上，彻底消去模长与维度缩放干扰，省去超参 λ 并令 Δφ_t ≈ η_t。'
                        : '<strong>Key takeaway:</strong> Anchoring both weights and steps to radius R cancels norm and dimension drift, removing λ and binding Δφ_t ≈ η_t.',
                    render(ctx, w, h, prog, pal) {
                        ctx.clearRect(0, 0, w, h);
                        const compact = w < 540;
                        const N_STEPS = 12;
                        const sFloat = clamp(prog / 0.88, 0, 1) * N_STEPS;
                        const sFloor = Math.min(N_STEPS - 1, Math.floor(sFloat));
                        const sFrac = easeInOutCubic(sFloat - sFloor);

                        const leftRect = compact
                            ? { x: 14, y: 10, w: w - 28, h: Math.floor(h * 0.48) }
                            : { x: 18, y: 12, w: Math.floor(w * 0.49) - 18, h: h - 24 };
                        const rightRect = compact
                            ? { x: 14, y: Math.floor(h * 0.52), w: w - 28, h: h - Math.floor(h * 0.52) - 10 }
                            : { x: Math.floor(w * 0.51), y: 12, w: w - Math.floor(w * 0.51) - 18, h: h - 24 };

                        const R0 = 1.0;
                        const R_STAR = 1.72;
                        const eta = 0.145;

                        // Precompute 12 discrete geometric steps for Left (spiral R0 -> R*) and Right (locked R0)
                        const ptsW = [{ r: R0, a: -0.35 }];
                        for (let i = 0; i < N_STEPS; i++) {
                            const prev = ptsW[i];
                            const nextR = Math.sqrt(0.76 * prev.r * prev.r + 0.24 * R_STAR * R_STAR);
                            const dPhi = (eta * 1.32) / prev.r;
                            ptsW.push({ r: nextR, a: prev.a + dPhi });
                        }

                        const ptsH = [{ r: R0, a: -0.35 }];
                        for (let i = 0; i < N_STEPS; i++) {
                            const prev = ptsH[i];
                            ptsH.push({ r: R0, a: prev.a + eta });
                        }

                        function drawPolarPanel(rect, title, isHyper) {
                            const cx = rect.x + rect.w * 0.5;
                            const cy = rect.y + rect.h * 0.58;
                            const maxR = Math.min(rect.w, rect.h - 42) * 0.40;
                            const unitPx = maxR / 1.88;

                            ctx.save();
                            ctx.textAlign = 'center';
                            ctx.font = `600 11.3px ${pal.sans}`;
                            ctx.fillStyle = pal.ink;
                            ctx.fillText(title, cx, rect.y + 14);

                            // Subtle crosshairs
                            ctx.strokeStyle = pal.grid;
                            ctx.lineWidth = 1;
                            ctx.beginPath();
                            ctx.moveTo(cx - maxR * 1.05, cy);
                            ctx.lineTo(cx + maxR * 1.05, cy);
                            ctx.moveTo(cx, cy - maxR * 1.02);
                            ctx.lineTo(cx, cy + maxR * 1.02);
                            ctx.stroke();

                            // Initial R0 circle
                            ctx.beginPath();
                            ctx.arc(cx, cy, R0 * unitPx, 0, Math.PI * 2);
                            if (isHyper) {
                                ctx.strokeStyle = pal.blue;
                                ctx.lineWidth = 1.9;
                                ctx.stroke();
                            } else {
                                ctx.setLineDash([3, 3]);
                                ctx.strokeStyle = pal.dash;
                                ctx.lineWidth = 1.1;
                                ctx.stroke();
                                ctx.setLineDash([]);

                                // Outer equilibrium R* dashed amber circle
                                ctx.setLineDash([5, 4]);
                                ctx.strokeStyle = pal.amber;
                                ctx.lineWidth = 1.4;
                                ctx.beginPath();
                                ctx.arc(cx, cy, R_STAR * unitPx, 0, Math.PI * 2);
                                ctx.stroke();
                                ctx.setLineDash([]);

                                ctx.font = `500 10px ${pal.mono}`;
                                ctx.fillStyle = pal.amber;
                                ctx.textAlign = 'center';
                                ctx.fillText('R* = U√(η/2λ)', cx, cy - R_STAR * unitPx - 7);
                            }

                            if (isHyper) {
                                ctx.font = `500 10px ${pal.mono}`;
                                ctx.fillStyle = pal.blue;
                                ctx.textAlign = 'center';
                                ctx.fillText('‖θ_t‖_F ≡ R = ‖θ_0‖_F', cx, cy - R0 * unitPx - 8);
                            }

                            const pts = isHyper ? ptsH : ptsW;
                            const col = isHyper ? pal.blue : pal.amber;
                            const glow = isHyper ? pal.blueGlow : pal.amberGlow;
                            const soft = isHyper ? pal.blueSoft : pal.amberSoft;

                            const toScreen = (r, a) => ({
                                x: cx + r * unitPx * Math.cos(a),
                                y: cy - r * unitPx * Math.sin(a),
                            });

                            // Draw completed steps + current active step wedge & chord/retraction
                            const curR = sFloat >= N_STEPS ? pts[N_STEPS].r : lerp(pts[sFloor].r, pts[sFloor + 1].r, sFrac);
                            const curA = sFloat >= N_STEPS ? pts[N_STEPS].a : lerp(pts[sFloor].a, pts[sFloor + 1].a, sFrac);

                            // Swept angular sector for current step
                            const basePt = pts[Math.min(sFloor, N_STEPS - 1)];
                            ctx.fillStyle = soft;
                            ctx.beginPath();
                            ctx.moveTo(cx, cy);
                            ctx.arc(cx, cy, curR * unitPx, -curA, -basePt.a, false);
                            ctx.closePath();
                            ctx.fill();

                            // Trajectory path
                            ctx.strokeStyle = col;
                            ctx.lineWidth = 2.1;
                            ctx.beginPath();
                            const p0 = toScreen(pts[0].r, pts[0].a);
                            ctx.moveTo(p0.x, p0.y);
                            const maxI = Math.min(N_STEPS, Math.floor(sFloat));
                            for (let i = 1; i <= maxI; i++) {
                                const pi = toScreen(pts[i].r, pts[i].a);
                                ctx.lineTo(pi.x, pi.y);
                            }
                            const head = toScreen(curR, curA);
                            ctx.lineTo(head.x, head.y);
                            ctx.stroke();

                            // On Hyperball panel, explicitly show tangent overshoot tilde{theta}_t retracting back onto R!
                            if (isHyper && sFloat < N_STEPS) {
                                const a0 = pts[sFloor].a;
                                const pBase = toScreen(R0, a0);
                                const tanLen = R0 * Math.tan(eta) * sFrac;
                                const tx = pBase.x + tanLen * unitPx * (-Math.sin(a0));
                                const ty = pBase.y - tanLen * unitPx * Math.cos(a0);
                                ctx.save();
                                ctx.setLineDash([3, 3]);
                                ctx.strokeStyle = pal.amber;
                                ctx.lineWidth = 1.4;
                                ctx.beginPath();
                                ctx.moveTo(pBase.x, pBase.y);
                                ctx.lineTo(tx, ty);
                                ctx.lineTo(head.x, head.y);
                                ctx.stroke();
                                ctx.restore();
                            }

                            // Current parameter vector ray from origin -> head
                            ctx.strokeStyle = col;
                            ctx.lineWidth = 2.0;
                            ctx.beginPath();
                            ctx.moveTo(cx, cy);
                            ctx.lineTo(head.x, head.y);
                            ctx.stroke();

                            // Origin & Glowing head
                            ctx.fillStyle = pal.sub;
                            ctx.beginPath();
                            ctx.arc(cx, cy, 2.6, 0, Math.PI * 2);
                            ctx.fill();

                            ctx.shadowColor = glow;
                            ctx.shadowBlur = 10;
                            ctx.fillStyle = col;
                            ctx.beginPath();
                            ctx.arc(head.x, head.y, 4.5, 0, Math.PI * 2);
                            ctx.fill();

                            ctx.restore();
                            return curR;
                        }

                        const curRW = drawPolarPanel(
                            leftRect,
                            zh ? 'MuonW / AdamW：勾股拔河膨胀向 R*' : 'MuonW / AdamW: Spiral to Equilibrium R*',
                            false
                        );
                        drawPolarPanel(
                            rightRect,
                            zh ? 'MuonH / AdamH：超球面 R 径向投影' : 'MuonH / AdamH: Retraction onto Sphere R',
                            true
                        );

                        const curDPhiW = (eta * 1.32) / curRW;

                        return [
                            { label: zh ? 'MuonW 模长 ‖θ_t‖' : 'MuonW Norm ‖θ_t‖', val: `${curRW.toFixed(2)} R  (R*=${R_STAR.toFixed(2)}R)` },
                            { label: zh ? 'MuonW 单步转角' : 'MuonW Angular Step', val: `${curDPhiW.toFixed(3)} rad` },
                            { label: zh ? 'MuonH 球面转角' : 'MuonH Spherical Step', val: `Δφ_t ≈ η = ${eta.toFixed(3)} rad` },
                        ];
                    },
                },

                // -------------------------------------------------------------
                // ACT 2: Cosine Annealing Radius Lag & Mid-to-Late Overtake
                // -------------------------------------------------------------
                {
                    duration: 6.0,
                    interactive: false,
                    tab: zh ? '2. 退火滞后与反超' : '2. Annealing Lag & Overtake',
                    title: zh
                        ? '2. Cosine 退火期的半径收缩滞后与中后期反超'
                        : '2. Cosine Annealing Radius Lag and Mid-to-Late Overtake',
                    sub: zh
                        ? '退火后期 η_t → 0 使松弛常数 τ_t = 1/(2η_tλ) 拉长：MuonW 因历史大模长压低有效角速度，MuonH 全程锁定半径 R 完成反超。'
                        : 'As η_t anneals, τ_t = 1/(2η_tλ) stretches: MuonW’s inflated norm suppresses angular steps while fixed-R MuonH overtakes.',
                    takeaway: zh
                        ? '<strong>核心结论：</strong>MuonW 开局借偏小初始半径短暂冲刺，退火期却被收缩滞后的分母 ‖θ_t‖ 拖慢角步长；MuonH 无模长滞后，在退火阶段稳定反超。'
                        : '<strong>Key takeaway:</strong> MuonW sprints briefly while ‖θ_0‖ < R* but stalls under annealing norm lag; zero-lag MuonH sustains exploration and overtakes.',
                    render(ctx, w, h, prog, pal) {
                        ctx.clearRect(0, 0, w, h);
                        const compact = w < 540;
                        const tFloat = clamp(prog / 0.88, 0, 1) * HB_TOTAL;
                        const tIdx = Math.min(HB_TOTAL - 1, Math.floor(tFloat));
                        const tRem = tFloat - tIdx;
                        const tDisp = Math.min(HB_TOTAL, Math.round(tFloat));

                        const leftRect = compact
                            ? { x: 16, y: 10, w: w - 32, h: Math.floor(h * 0.47) }
                            : { x: 22, y: 12, w: Math.floor(w * 0.48) - 18, h: h - 24 };
                        const rightRect = compact
                            ? { x: 16, y: Math.floor(h * 0.52), w: w - 32, h: h - Math.floor(h * 0.52) - 10 }
                            : { x: Math.floor(w * 0.51), y: 12, w: w - Math.floor(w * 0.51) - 22, h: h - 24 };

                        // ---- Left Panel: Parameter Norm ‖θ_t‖ vs Theoretical R*(t) ----
                        {
                            const padL = 32;
                            const padR = 12;
                            const padT = 26;
                            const padB = 24;
                            const gx = leftRect.x + padL;
                            const gy = leftRect.y + padT;
                            const gw = leftRect.w - padL - padR;
                            const gh = leftRect.h - padT - padB;
                            const yMax = 2.35;
                            const sx = (step) => gx + (step / HB_TOTAL) * gw;
                            const sy = (v) => gy + gh - (clamp(v, 0, yMax) / yMax) * gh;

                            ctx.save();
                            ctx.textAlign = 'center';
                            ctx.font = `600 11.2px ${pal.sans}`;
                            ctx.fillStyle = pal.ink;
                            ctx.fillText(
                                zh ? '参数模长 ‖θ_t‖ vs 理论平衡半径 R*(t)' : 'Weight Norm ‖θ_t‖ vs. Target R*(t)',
                                leftRect.x + leftRect.w * 0.5,
                                leftRect.y + 13
                            );

                            ctx.strokeStyle = pal.axis;
                            ctx.lineWidth = 1;
                            ctx.beginPath();
                            ctx.moveTo(gx, gy);
                            ctx.lineTo(gx, gy + gh);
                            ctx.lineTo(gx + gw, gy + gh);
                            ctx.stroke();

                            // Axis ticks
                            ctx.font = `500 10px ${pal.mono}`;
                            ctx.fillStyle = pal.sub;
                            ctx.textAlign = 'right';
                            ctx.fillText('1.0', gx - 6, sy(1.0) + 3.5);
                            ctx.fillText('2.0', gx - 6, sy(2.0) + 3.5);

                            // Full faint dashed target R*(t)
                            ctx.setLineDash([4, 4]);
                            ctx.strokeStyle = pal.dash;
                            ctx.lineWidth = 1.25;
                            ctx.beginPath();
                            for (let i = 0; i <= HB_TOTAL; i++) {
                                if (i === 0) ctx.moveTo(sx(i), sy(HB_SIM.rStar[i]));
                                else ctx.lineTo(sx(i), sy(HB_SIM.rStar[i]));
                            }
                            ctx.stroke();
                            ctx.setLineDash([]);

                            // Shaded annealing lag gap where normW > rStar
                            if (tDisp > 45) {
                                ctx.fillStyle = pal.amberSoft;
                                ctx.beginPath();
                                let started = false;
                                for (let i = 45; i <= tDisp; i++) {
                                    if (HB_SIM.normW[i] > HB_SIM.rStar[i]) {
                                        if (!started) {
                                            ctx.moveTo(sx(i), sy(HB_SIM.normW[i]));
                                            started = true;
                                        } else {
                                            ctx.lineTo(sx(i), sy(HB_SIM.normW[i]));
                                        }
                                    }
                                }
                                if (started) {
                                    for (let i = tDisp; i >= 45; i--) {
                                        if (HB_SIM.normW[i] > HB_SIM.rStar[i]) {
                                            ctx.lineTo(sx(i), sy(HB_SIM.rStar[i]));
                                        }
                                    }
                                    ctx.closePath();
                                    ctx.fill();
                                }
                            }

                            // MuonH flat R = 1.0 line
                            ctx.strokeStyle = pal.blue;
                            ctx.lineWidth = 2.1;
                            ctx.beginPath();
                            ctx.moveTo(sx(0), sy(1.0));
                            ctx.lineTo(sx(tFloat), sy(1.0));
                            ctx.stroke();

                            // MuonW actual norm curve
                            ctx.strokeStyle = pal.amber;
                            ctx.lineWidth = 2.1;
                            ctx.beginPath();
                            ctx.moveTo(sx(0), sy(HB_SIM.normW[0]));
                            for (let i = 1; i <= tIdx; i++) ctx.lineTo(sx(i), sy(HB_SIM.normW[i]));
                            const curNW = tFloat < HB_TOTAL ? lerp(HB_SIM.normW[tIdx], HB_SIM.normW[tIdx + 1], tRem) : HB_SIM.normW[HB_TOTAL];
                            ctx.lineTo(sx(tFloat), sy(curNW));
                            ctx.stroke();

                            // Labels inside plot
                            ctx.textAlign = 'left';
                            ctx.font = `500 10px ${pal.mono}`;
                            ctx.fillStyle = pal.dash;
                            ctx.fillText('R*(η_t)', sx(HB_TOTAL * 0.68), sy(HB_SIM.rStar[Math.floor(HB_TOTAL * 0.68)]) + 15);
                            if (tDisp > 90) {
                                ctx.fillStyle = pal.amber;
                                ctx.fillText(zh ? '收缩滞后' : 'Norm lag', sx(HB_TOTAL * 0.62), sy(1.78));
                            }

                            ctx.textAlign = 'center';
                            ctx.fillStyle = pal.dim;
                            ctx.fillText(
                                zh ? `Cosine 退火步 t = 0 → ${HB_TOTAL}` : `Cosine Annealing Steps t = 0 → ${HB_TOTAL}`,
                                gx + gw * 0.5,
                                gy + gh + 16
                            );
                            ctx.restore();
                        }

                        // ---- Right Panel: Scale-Invariant Angular Loss Crossover ----
                        {
                            const padL = 28;
                            const padR = 12;
                            const padT = 26;
                            const padB = 24;
                            const gx = rightRect.x + padL;
                            const gy = rightRect.y + padT;
                            const gw = rightRect.w - padL - padR;
                            const gh = rightRect.h - padT - padB;
                            const loLog = -2.35;
                            const hiLog = 0.32;
                            const sx = (step) => gx + (step / HB_TOTAL) * gw;
                            const sy = (val) => {
                                const lg = clamp(Math.log10(val), loLog, hiLog);
                                return gy + gh - ((lg - loLog) / (hiLog - loLog)) * (gh - 8) - 4;
                            };

                            ctx.save();
                            ctx.textAlign = 'center';
                            ctx.font = `600 11.2px ${pal.sans}`;
                            ctx.fillStyle = pal.ink;
                            ctx.fillText(
                                zh ? '尺度不变角误差 Loss (log₁₀)' : 'Scale-Invariant Angular Loss (log₁₀)',
                                rightRect.x + rightRect.w * 0.5,
                                rightRect.y + 13
                            );

                            ctx.strokeStyle = pal.axis;
                            ctx.lineWidth = 1;
                            ctx.beginPath();
                            ctx.moveTo(gx, gy);
                            ctx.lineTo(gx, gy + gh);
                            ctx.lineTo(gx + gw, gy + gh);
                            ctx.stroke();

                            function drawSeries(arr, col, glow) {
                                ctx.strokeStyle = col;
                                ctx.lineWidth = 2.1;
                                ctx.beginPath();
                                ctx.moveTo(sx(0), sy(arr[0]));
                                for (let i = 1; i <= tIdx; i++) ctx.lineTo(sx(i), sy(arr[i]));
                                const curV = tFloat < HB_TOTAL
                                    ? Math.pow(10, lerp(Math.log10(arr[tIdx]), Math.log10(arr[tIdx + 1]), tRem))
                                    : arr[HB_TOTAL];
                                ctx.lineTo(sx(tFloat), sy(curV));
                                ctx.stroke();

                                ctx.save();
                                ctx.shadowColor = glow;
                                ctx.shadowBlur = 8;
                                ctx.fillStyle = col;
                                ctx.beginPath();
                                ctx.arc(sx(tFloat), sy(curV), 3.8, 0, Math.PI * 2);
                                ctx.fill();
                                ctx.restore();
                            }

                            drawSeries(HB_SIM.lossW, pal.amber, pal.amberGlow);
                            drawSeries(HB_SIM.lossH, pal.blue, pal.blueGlow);

                            if (tDisp > 72) {
                                ctx.font = `500 10px ${pal.sans}`;
                                ctx.fillStyle = pal.blue;
                                ctx.textAlign = 'right';
                                ctx.fillText(
                                    zh ? 'MuonH 退火期反超' : 'MuonH late overtake',
                                    gx + gw - 4,
                                    sy(HB_SIM.lossH[Math.min(tDisp, HB_TOTAL)]) - 9
                                );
                            }

                            ctx.textAlign = 'center';
                            ctx.font = `500 10px ${pal.mono}`;
                            ctx.fillStyle = pal.dim;
                            ctx.fillText(
                                zh ? '前期 MuonW 冲刺 · 中后期 MuonH 反超' : 'Early MuonW sprint · Late MuonH overtake',
                                gx + gw * 0.5,
                                gy + gh + 16
                            );
                            ctx.restore();
                        }

                        const curNW = HB_SIM.normW[tDisp];
                        const curLW = HB_SIM.lossW[tDisp];
                        const curLH = HB_SIM.lossH[tDisp];

                        return [
                            { label: zh ? 'Cosine 退火进度' : 'Annealing Step', val: `t = ${tDisp} / ${HB_TOTAL}` },
                            { label: zh ? 'MuonW 模长 / Loss' : 'MuonW Norm / Loss', val: `${curNW.toFixed(2)}R · ${curLW.toExponential(2)}` },
                            { label: zh ? 'MuonH 模长 / Loss' : 'MuonH Norm / Loss', val: `1.00R · ${curLH.toExponential(2)}` },
                        ];
                    },
                },

                // -------------------------------------------------------------
                // ACT 3: Hybrid LLM Architecture & Memory Footprint (DOM Stage!)
                // -------------------------------------------------------------
                {
                    duration: 6.4,
                    isDomArch: true,
                    tab: zh ? '3. 大模型混合架构' : '3. Hybrid LLM Architecture',
                    title: zh
                        ? '3. 大模型混合训练工程架构与显存对比'
                        : '3. Hybrid LLM Optimizer Routing & State Memory Footprint',
                    sub: zh
                        ? '点击左侧 Transformer 模块查看优化器分配：2D 隐藏层独立子矩阵采用 MuonH / Muon，词表嵌入与 1D 归一化保留 AdamW / Adam。'
                        : 'Click any Transformer module on the left: 2D trunk sub-matrices route to MuonH / Muon while Embeddings and 1D norms stay on AdamW / Adam.',
                    takeaway: zh
                        ? '<strong>核心结论：</strong>MuonH / Muon 仅维护单份一阶动量 m_t（状态显存减半），配合融合权重语义切片与球面投影即可接入大规模预训练。'
                        : '<strong>Key takeaway:</strong> MuonH / Muon stores only first-moment momentum m_t (50% state memory) while semantic slicing preserves per-subspace spectra.',
                    updateDom(prog, domRefs) {
                        if (!userPinnedMod && prog > 0.02 && prog < 0.96) {
                            const tourOrder = [1, 2, 0, 3, 4, 1];
                            const slot = Math.min(tourOrder.length - 1, Math.floor(prog * tourOrder.length));
                            selectedModIdx = tourOrder[slot];
                        }
                        const mod = MODULES[selectedModIdx];
                        domRefs.syncSelected(selectedModIdx, prog);
                        return [
                            { label: zh ? '当前选中模块' : 'Selected Module', val: mod.name },
                            { label: zh ? '推荐优化器' : 'Assigned Optimizer', val: mod.badge },
                            { label: zh ? '优化器状态显存' : 'Optimizer State Memory', val: mod.memVal },
                        ];
                    },
                },
            ],
        };
    }

    // =========================================================================
    // MOUNT STORYBOARD PLAYER INSTANCE
    // =========================================================================
    function mountStoryPlayer(container) {
        const zh = (container.dataset.lang || document.documentElement.lang || 'en').toLowerCase().startsWith('zh');
        const storyKind = container.dataset.story || 'muon';
        const story = storyKind === 'hyperball' ? createHyperballStory(zh) : createMuonStory(zh);
        const numActs = story.acts.length;

        const prefersReduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

        container.classList.add('story-viz');
        container.style.setProperty('--acts', String(numActs));

        const legendHtml = story.legend
            .map((item) => `<span class="story-leg-item"><span class="story-dot ${item.cls}"></span>${item.label}</span>`)
            .join('');

        const segsHtml = story.acts
            .map(
                (_, i) =>
                    `<button type="button" class="story-seg" data-seg="${i}" aria-label="${zh ? `跳转第 ${i + 1} 幕` : `Jump to Act ${i + 1}`}"><span class="story-seg-fill"></span></button>`
            )
            .join('');

        const tabsHtml = story.acts
            .map((act, i) => `<button type="button" class="story-tab" data-tab="${i}">${act.tab}</button>`)
            .join('');

        container.innerHTML = `
            <div class="story-top">
                <div class="story-heading">
                    <h4 class="story-title"></h4>
                    <p class="story-sub"></p>
                </div>
                <div class="story-legend">${legendHtml}</div>
            </div>
            <div class="story-progress">${segsHtml}</div>
            <div class="story-tabs" role="tablist">${tabsHtml}</div>
            <div class="story-stage">
                <canvas class="story-canvas"></canvas>
                <div class="story-arch" hidden></div>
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
                    <button type="button" class="story-btn story-btn-nav" data-act="prev">${ICON_PREV}<span>${zh ? '上一幕' : 'Prev'}</span></button>
                    <button type="button" class="story-btn story-btn-nav" data-act="next"><span>${zh ? '下一幕' : 'Next'}</span>${ICON_NEXT}</button>
                </div>
                <button type="button" class="story-btn" data-act="replay">${ICON_REPLAY}<span>${zh ? '重播本幕' : 'Replay Act'}</span></button>
            </div>
        `;

        const titleEl = container.querySelector('.story-title');
        const subEl = container.querySelector('.story-sub');
        const segBtns = Array.from(container.querySelectorAll('.story-seg'));
        const segFills = Array.from(container.querySelectorAll('.story-seg-fill'));
        const tabBtns = Array.from(container.querySelectorAll('.story-tab'));
        const canvas = container.querySelector('.story-canvas');
        const archWrap = container.querySelector('.story-arch');
        const kpiLabels = Array.from(container.querySelectorAll('.story-kpi-label'));
        const kpiVals = Array.from(container.querySelectorAll('.story-kpi-val'));
        const takeawayEl = container.querySelector('.story-takeaway');
        const playBtn = container.querySelector('[data-act="play"]');
        const prevBtn = container.querySelector('[data-act="prev"]');
        const nextBtn = container.querySelector('[data-act="next"]');
        const replayBtn = container.querySelector('[data-act="replay"]');

        // Build DOM stage if story has Hybrid Architecture Act
        let domRefs = null;
        if (story.modules) {
            const modsHtml = story.modules
                .map(
                    (m, idx) => `
                    <button type="button" class="story-mod-btn ${m.isBlue ? 'is-blue' : 'is-amber'}" data-mod="${idx}">
                        <span class="story-mod-meta">
                            <span class="story-mod-name">${m.name}</span>
                            <span class="story-mod-sub">${m.sub}</span>
                        </span>
                        <span class="story-mod-badge">${m.badge}</span>
                    </button>`
                )
                .join('');

            archWrap.innerHTML = `
                <div class="story-arch-col">
                    <p class="story-arch-label">${zh ? 'Transformer 混合优化分配 (点击模块)' : 'Transformer Hybrid Routing (Click Module)'}</p>
                    <div class="story-mod-list">${modsHtml}</div>
                </div>
                <div class="story-arch-col">
                    <p class="story-arch-label">${zh ? '优化器状态显存占用对比' : 'Optimizer State Memory Comparison'}</p>
                    <div class="story-mem-item">
                        <div class="story-mem-caption"><span>${zh ? 'AdamW: 2× 状态 (m_t, v_t)' : 'AdamW: 2× States (m_t, v_t)'}</span><span>100%</span></div>
                        <div class="story-mem-track"><div class="story-mem-bar is-amber" data-bar="adamw"></div></div>
                    </div>
                    <div class="story-mem-item">
                        <div class="story-mem-caption"><span>${zh ? 'Muon / MuonH: 1× 状态 (仅动量 m_t)' : 'Muon / MuonH: 1× State (only m_t)'}</span><span>50%</span></div>
                        <div class="story-mem-track"><div class="story-mem-bar is-blue" data-bar="muon"></div></div>
                    </div>
                    <div class="story-formula-card">
                        <p class="story-formula-title"></p>
                        <p class="story-formula-code"></p>
                        <p class="story-formula-desc"></p>
                    </div>
                </div>
            `;

            const modBtns = Array.from(archWrap.querySelectorAll('.story-mod-btn'));
            const barAdam = archWrap.querySelector('[data-bar="adamw"]');
            const barMuon = archWrap.querySelector('[data-bar="muon"]');
            const fTitle = archWrap.querySelector('.story-formula-title');
            const fCode = archWrap.querySelector('.story-formula-code');
            const fDesc = archWrap.querySelector('.story-formula-desc');

            modBtns.forEach((btn, idx) => {
                btn.addEventListener('click', () => {
                    story.selectMod(idx, true);
                    renderFrame();
                });
            });

            domRefs = {
                syncSelected(selIdx, prog) {
                    const grow = easeOutCubic(clamp(prog / 0.14, 0.75, 1));
                    barAdam.style.width = `${(100 * grow).toFixed(1)}%`;
                    barMuon.style.width = `${(50 * grow).toFixed(1)}%`;
                    modBtns.forEach((b, i) => b.classList.toggle('is-active', i === selIdx));
                    const mod = story.modules[selIdx];
                    fTitle.textContent = mod.fTitle;
                    fCode.textContent = mod.fCode;
                    fCode.classList.toggle('is-amber', !mod.isBlue);
                    fDesc.textContent = mod.fDesc;
                },
            };
        }

        let actIdx = 0;
        let actProg = prefersReduced ? 1 : 0; // [0, 1]
        let holdTimer = 0;
        let playing = !prefersReduced;
        let inViewport = false;
        let rafId = 0;
        let lastTs = 0;

        function syncPlayBtn() {
            playBtn.innerHTML = playing
                ? `${ICON_PAUSE}<span>${zh ? '暂停' : 'Pause'}</span>`
                : `${ICON_PLAY}<span>${zh ? '播放' : 'Play'}</span>`;
        }

        function syncActChrome() {
            const act = story.acts[actIdx];
            titleEl.textContent = act.title;
            subEl.textContent = act.sub;
            takeawayEl.innerHTML = act.takeaway;

            tabBtns.forEach((btn, i) => {
                const active = i === actIdx;
                btn.classList.toggle('is-active', active);
                btn.setAttribute('aria-selected', String(active));
            });

            const isDom = !!act.isDomArch;
            canvas.hidden = isDom;
            archWrap.hidden = !isDom;
            canvas.classList.toggle('is-interactive', !!act.interactive);

            prevBtn.disabled = actIdx === 0;
            nextBtn.disabled = actIdx === numActs - 1;
        }

        function renderFrame() {
            const act = story.acts[actIdx];
            segFills.forEach((fill, i) => {
                const pct = i < actIdx ? 100 : i === actIdx ? clamp(actProg, 0, 1) * 100 : 0;
                fill.style.width = `${pct.toFixed(1)}%`;
            });

            let kpis;
            if (act.isDomArch && domRefs) {
                kpis = act.updateDom(actProg, domRefs);
            } else {
                const { ctx, w, h } = resizeCanvas(canvas);
                const pal = getThemeColors();
                kpis = act.render(ctx, w, h, actProg, pal);
            }

            if (kpis) {
                for (let i = 0; i < 3; i++) {
                    if (kpis[i]) {
                        kpiLabels[i].textContent = kpis[i].label;
                        kpiVals[i].textContent = kpis[i].val;
                    }
                }
            }
        }

        function goToAct(newIdx, startFromZero, autoPlay) {
            actIdx = clamp(newIdx, 0, numActs - 1);
            actProg = startFromZero ? 0 : 1;
            holdTimer = 0;
            if (story.resetModTour && startFromZero) story.resetModTour();
            if (autoPlay !== undefined) playing = autoPlay;
            syncPlayBtn();
            syncActChrome();
            renderFrame();
            ensureLoop();
        }

        function tick(ts) {
            rafId = 0;
            if (!playing || !inViewport) return;

            const dt = lastTs ? Math.min(0.08, (ts - lastTs) / 1000) : 0.016;
            lastTs = ts;

            const act = story.acts[actIdx];
            if (actProg < 1) {
                actProg = Math.min(1, actProg + dt / act.duration);
                renderFrame();
            } else {
                holdTimer += dt;
                if (holdTimer >= 1.25) {
                    if (actIdx < numActs - 1) {
                        actIdx += 1;
                        actProg = 0;
                        holdTimer = 0;
                        if (story.resetModTour) story.resetModTour();
                        syncActChrome();
                        renderFrame();
                    } else {
                        // Completed final act: stop cleanly at 100%
                        playing = false;
                        syncPlayBtn();
                        renderFrame();
                        return;
                    }
                }
            }
            rafId = window.requestAnimationFrame(tick);
        }

        function ensureLoop() {
            if (playing && inViewport && !rafId) {
                lastTs = 0;
                rafId = window.requestAnimationFrame(tick);
            }
        }

        // Controls
        playBtn.addEventListener('click', () => {
            if (!playing) {
                if (actProg >= 0.999) {
                    // If at end of final act, restart story from Act 0; if at end of single act, replay current act
                    if (actIdx === numActs - 1) actIdx = 0;
                    actProg = 0;
                    holdTimer = 0;
                    if (story.resetModTour) story.resetModTour();
                    syncActChrome();
                }
                playing = true;
                syncPlayBtn();
                ensureLoop();
            } else {
                playing = false;
                syncPlayBtn();
            }
        });

        prevBtn.addEventListener('click', () => {
            if (actIdx > 0) goToAct(actIdx - 1, true, true);
        });

        nextBtn.addEventListener('click', () => {
            if (actIdx < numActs - 1) goToAct(actIdx + 1, true, true);
        });

        replayBtn.addEventListener('click', () => {
            goToAct(actIdx, true, true);
        });

        tabBtns.forEach((btn, idx) => {
            btn.addEventListener('click', () => goToAct(idx, true, true));
        });

        segBtns.forEach((btn, idx) => {
            btn.addEventListener('click', () => goToAct(idx, true, true));
        });

        canvas.addEventListener('click', (e) => {
            const act = story.acts[actIdx];
            if (!act.onClick) return;
            const rect = canvas.getBoundingClientRect();
            const res = act.onClick(e.clientX - rect.left, e.clientY - rect.top);
            if (res === 'replay') {
                goToAct(actIdx, true, true);
            } else if (res === 'redraw') {
                renderFrame();
            }
        });

        // Viewport Observer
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

        // Theme & Resize Listeners
        const mo = new MutationObserver(() => renderFrame());
        mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
        window.addEventListener('resize', () => renderFrame());

        // Initial paint
        syncPlayBtn();
        syncActChrome();
        renderFrame();
        ensureLoop();
    }

    function initAll() {
        document.querySelectorAll('.story-player').forEach(mountStoryPlayer);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initAll);
    } else {
        initAll();
    }
})();
