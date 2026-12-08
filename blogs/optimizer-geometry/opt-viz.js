// Multi-Act Interactive Storyboard Animations for /blogs/optimizer-geometry/
//   1. [data-story="muon"]      -> 4 Acts: (1) Element-wise vs Matrix, (2) Newton-Schulz + k slider + hover cobweb,
//                                          (3) Coupled Canyon Trajectory & Trust Region + kappa slider,
//                                          (4) Hybrid LLM Architecture & State Memory DOM Stage
//   2. [data-story="hyperball"] -> 3 Acts: (1) Rotational Equilibrium R* vs Hypersphere Retraction R + R*/R slider,
//                                          (2) Cosine Annealing Norm Lag & Overtake + R*_peak slider,
//                                          (3) Cross-Width Optimal LR Transfer (MuonW drift vs MuonH alignment)
// Zero external dependencies; reactive to light/dark theme and mobile/desktop viewports.
(() => {
    'use strict';

    const NS_A = 3.4445;
    const NS_B = -4.7750;
    const NS_C = 2.0315;
    const nsPoly = (x) => NS_A * x + NS_B * x * x * x + NS_C * Math.pow(x, 5);

    const ICON_PLAY = '<svg width="11" height="11" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><path d="M2.6 1.8L10.2 6L2.6 10.2Z"/></svg>';
    const ICON_PAUSE = '<svg width="11" height="11" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><rect x="2.3" y="1.9" width="2.5" height="8.2" rx="0.6"/><rect x="7.2" y="1.9" width="2.5" height="8.2" rx="0.6"/></svg>';
    const ICON_PREV = '<svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><rect x="1.7" y="2.1" width="1.5" height="7.8" rx="0.5"/><path d="M9.9 2.1L4.2 6L9.9 9.9Z"/></svg>';
    const ICON_NEXT = '<svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><path d="M2.1 2.1L7.8 6L2.1 9.9Z"/><rect x="8.8" y="2.1" width="1.5" height="7.8" rx="0.5"/></svg>';
    const ICON_REPLAY = '<svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 5.2A4.8 4.8 0 1 1 3.1 9.8"/><path d="M2.3 2.4v3.1h3.1"/></svg>';

    const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
    const lerp = (a, b, t) => a + (b - a) * t;
    const easeInOutCubic = (t) => {
        const x = clamp(t, 0, 1);
        return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    };

    // -------------------------------------------------------------------------
    // Shared Linear Algebra Primitives
    // -------------------------------------------------------------------------
    const matMul = (A, B) => {
        const n = A.length;
        const m = B[0].length;
        const kLen = B.length;
        const C = Array.from({ length: n }, () => new Array(m).fill(0));
        for (let i = 0; i < n; i++) {
            for (let k = 0; k < kLen; k++) {
                for (let j = 0; j < m; j++) C[i][j] += A[i][k] * B[k][j];
            }
        }
        return C;
    };
    const matT = (A) => A[0].map((_, j) => A.map((row) => row[j]));
    const frobNorm = (A) => Math.sqrt(A.flat().reduce((s, v) => s + v * v, 0));
    const scaleMat = (A, s) => A.map((r) => r.map((v) => v * s));
    const addMat = (A, B, sa = 1, sb = 1) => A.map((r, i) => r.map((v, j) => sa * v + sb * B[i][j]));

    function newtonSchulz(M, steps = 5) {
        const norm = frobNorm(M) + 1e-8;
        let X = scaleMat(M, 1 / norm);
        for (let s = 0; s < steps; s++) {
            const A = matMul(X, matT(X));
            const A2 = matMul(A, A);
            const AX = matMul(A, X);
            const A2X = matMul(A2, X);
            X = X.map((row, i) => row.map((v, j) => NS_A * v + NS_B * AX[i][j] + NS_C * A2X[i][j]));
        }
        return X;
    }

    function effectiveRank(sigmas) {
        const sum = sigmas.reduce((a, b) => a + Math.abs(b), 0) + 1e-12;
        let H = 0;
        for (const s of sigmas) {
            const p = Math.abs(s) / sum;
            if (p > 1e-12) H -= p * Math.log(p);
        }
        return Math.exp(H);
    }

    function gramSchmidt(vecs) {
        const basis = [];
        for (const v of vecs) {
            let u = v.slice();
            for (const b of basis) {
                const dot = u.reduce((s, val, i) => s + val * b[i], 0);
                u = u.map((val, i) => val - dot * b[i]);
            }
            const n = Math.sqrt(u.reduce((s, val) => s + val * val, 0)) + 1e-12;
            basis.push(u.map((val) => val / n));
        }
        return basis;
    }

    function getThemeColors() {
        const dark = document.documentElement.dataset.theme === 'dark';
        if (dark) {
            return {
                dark: true,
                ink: '#e8ecf2',
                titleInk: '#c8d1de',
                sub: '#8b95a5',
                dim: 'rgba(255, 255, 255, 0.32)',
                grid: 'rgba(255, 255, 255, 0.08)',
                axis: 'rgba(255, 255, 255, 0.16)',
                dash: 'rgba(255, 255, 255, 0.24)',
                blue: '#7cc4fa',
                blueMid: '#5a9bd4',
                blueCobweb: 'rgba(124, 196, 250, 0.24)',
                blueDash: 'rgba(124, 196, 250, 0.38)',
                blueSoft: 'rgba(124, 196, 250, 0.14)',
                blueGlow: 'rgba(124, 196, 250, 0.45)',
                amber: '#f5d061',
                amberSoft: 'rgba(245, 208, 97, 0.12)',
                amberGlow: 'rgba(245, 208, 97, 0.45)',
                contourRgb: '180, 198, 224',
                sans: '-apple-system, BlinkMacSystemFont, "SF Pro Text", Inter, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif',
                mono: 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace',
            };
        }
        return {
            dark: false,
            ink: '#111827',
            titleInk: '#1e293b',
            sub: '#64748b',
            dim: 'rgba(15, 23, 42, 0.44)',
            grid: 'rgba(15, 23, 42, 0.07)',
            axis: 'rgba(15, 23, 42, 0.18)',
            dash: 'rgba(15, 23, 42, 0.28)',
            blue: '#2563eb',
            blueMid: '#6094d8',
            blueCobweb: 'rgba(37, 99, 235, 0.20)',
            blueDash: 'rgba(37, 99, 235, 0.36)',
            blueSoft: 'rgba(37, 99, 235, 0.12)',
            blueGlow: 'rgba(37, 99, 235, 0.28)',
            amber: '#d97706',
            amberSoft: 'rgba(217, 119, 6, 0.11)',
            amberGlow: 'rgba(217, 119, 6, 0.26)',
            contourRgb: '30, 58, 95',
            sans: '-apple-system, BlinkMacSystemFont, "SF Pro Text", Inter, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif',
            mono: 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace',
        };
    }

    function roundRectPath(ctx, x, y, w, h, r) {
        if (typeof r === 'number') {
            const rr = Math.min(r, w * 0.5, h * 0.5);
            ctx.beginPath();
            ctx.moveTo(x + rr, y);
            ctx.arcTo(x + w, y, x + w, y + h, rr);
            ctx.arcTo(x + w, y + h, x, y + h, rr);
            ctx.arcTo(x, y + h, x, y, rr);
            ctx.arcTo(x, y, x + w, y, rr);
            ctx.closePath();
            return;
        }
        const [tl, tr, br, bl] = r;
        ctx.beginPath();
        ctx.moveTo(x + tl, y);
        ctx.lineTo(x + w - tr, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + tr);
        ctx.lineTo(x + w, y + h - br);
        ctx.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
        ctx.lineTo(x + bl, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - bl);
        ctx.lineTo(x, y + tl);
        ctx.quadraticCurveTo(x, y, x + tl, y);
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
        return { ctx, w, h };
    }

    // -------------------------------------------------------------------------
    // Precomputed Data for Muon 4-Act Storyboard
    // -------------------------------------------------------------------------
    const U6 = gramSchmidt([
        [1, 1, 1, 1, 1, 1],
        [1, -1, 1, -1, 1, -1],
        [1, 1, -1, -1, 0.5, -0.5],
        [0.5, -1, -0.5, 1, 1, -1],
        [1, 0, -1, 0, 1, -1],
        [0, 1, -0.5, -1, 0.5, 1],
    ]);
    const V6 = gramSchmidt([
        [1, 0.9, 1.1, 0.95, 1.05, 0.85],
        [1, -0.8, 0.6, -1, 0.9, -0.7],
        [0.4, 1, -1, -0.4, 0.8, -0.9],
        [-1, 0.5, 0.7, -0.6, -0.9, 1],
        [0.6, -1, 0.2, 0.8, -0.5, -0.4],
        [0.2, 0.4, -0.8, 0.9, -1, 0.5],
    ]);
    const S1_SIGMAS = [1.0, 0.16, 0.08, 0.04, 0.02, 0.01];
    const B6 = Array.from({ length: 6 }, (_, i) =>
        Array.from({ length: 6 }, (__, j) =>
            S1_SIGMAS.reduce((acc, s, k) => acc + s * U6[k][i] * V6[k][j], 0)
        )
    );
    const ADAM6 = B6.map((row) => row.map((v) => v / (Math.abs(v) + 0.035)));
    const MUON6 = newtonSchulz(B6, 5);

    const SIGMA_INIT = [1.00, 0.42, 0.18, 0.08, 0.03, 0.01];
    const NS_HISTORY = [SIGMA_INIT.slice()];
    for (let k = 1; k <= 5; k++) {
        NS_HISTORY.push(NS_HISTORY[k - 1].map(nsPoly));
    }

    const S3_STEPS = 56;
    const S3_THETA = (35 * Math.PI) / 180;
    const COS_T = Math.cos(S3_THETA);
    const SIN_T = Math.sin(S3_THETA);

    function eval2DLoss(x, y, kappa) {
        const u1 = x * COS_T + y * SIN_T;
        const u2 = -x * SIN_T + y * COS_T;
        return 0.5 * (kappa * u1 * u1 + u2 * u2);
    }

    function simulateScene3(kappa, startX = -1.32, startY = 0.96) {
        const H = [
            [kappa * COS_T * COS_T + SIN_T * SIN_T, (kappa - 1) * COS_T * SIN_T],
            [(kappa - 1) * COS_T * SIN_T, kappa * SIN_T * SIN_T + COS_T * COS_T],
        ];
        let Wa = [[startX, -0.58], [startY, -1.30]];
        let Wm = [[startX, -0.58], [startY, -1.30]];
        const ma = [[0, 0], [0, 0]];
        const va = [[0, 0], [0, 0]];
        let bm = [[0, 0], [0, 0]];

        const beta1 = 0.86;
        const beta2 = 0.985;
        const eps = 1e-8;
        const wd = 0.015;
        const muonBeta = 0.62;
        const lrAt = (t) => 0.088 * Math.pow(1 - t / S3_STEPS, 1.55);

        const adamPath = [{ x: Wa[0][0], y: Wa[1][0], loss: Math.max(1e-8, eval2DLoss(Wa[0][0], Wa[1][0], kappa)), r: 0.088 }];
        const muonPath = [{ x: Wm[0][0], y: Wm[1][0], loss: Math.max(1e-8, eval2DLoss(Wm[0][0], Wm[1][0], kappa)), r: 0.088 }];

        for (let t = 1; t <= S3_STEPS; t++) {
            const lr = lrAt(t - 1);

            const Ga = matMul(H, Wa);
            const bc1 = 1 - Math.pow(beta1, t);
            const bc2 = 1 - Math.pow(beta2, t);
            for (let i = 0; i < 2; i++) {
                for (let j = 0; j < 2; j++) {
                    ma[i][j] = beta1 * ma[i][j] + (1 - beta1) * Ga[i][j];
                    va[i][j] = beta2 * va[i][j] + (1 - beta2) * Ga[i][j] * Ga[i][j];
                    const mHat = ma[i][j] / bc1;
                    const vHat = va[i][j] / bc2;
                    Wa[i][j] = (1 - lr * wd) * Wa[i][j] - (lr * mHat) / (Math.sqrt(vHat) + eps);
                }
            }
            adamPath.push({
                x: Wa[0][0],
                y: Wa[1][0],
                loss: Math.max(1e-8, eval2DLoss(Wa[0][0], Wa[1][0], kappa)),
                r: Math.max(0.03, lr * 1.4),
            });

            const Gm = matMul(H, Wm);
            bm = addMat(bm, Gm, muonBeta, 1 - muonBeta);
            const bNorm = frobNorm(bm);
            const effStep = Math.min(lr, bNorm / (0.65 * kappa + 2.5));
            const Om = newtonSchulz(bm, 5);
            Wm = addMat(scaleMat(Wm, 1 - lr * wd), Om, 1, -effStep);
            muonPath.push({
                x: Wm[0][0],
                y: Wm[1][0],
                loss: Math.max(1e-8, eval2DLoss(Wm[0][0], Wm[1][0], kappa)),
                r: Math.max(0.035, effStep * 1.65),
            });
        }
        return { adamPath, muonPath };
    }

    function heatColor(val, maxAbs, tint, dark) {
        const n = clamp(val / (maxAbs || 1), -1, 1);
        const a = (dark ? 0.16 : 0.15) + 0.80 * Math.abs(n);
        if (tint === 'muon') {
            if (dark) return n >= 0 ? `rgba(124, 196, 250, ${a})` : `rgba(88, 108, 235, ${a})`;
            return n >= 0 ? `rgba(37, 99, 235, ${a})` : `rgba(79, 70, 229, ${a})`;
        }
        if (tint === 'adamw') {
            if (dark) return n >= 0 ? `rgba(245, 208, 97, ${a})` : `rgba(217, 119, 6, ${a})`;
            return n >= 0 ? `rgba(234, 152, 12, ${a})` : `rgba(180, 83, 9, ${a})`;
        }
        if (dark) return n >= 0 ? `rgba(186, 204, 228, ${a})` : `rgba(94, 114, 148, ${a})`;
        return n >= 0 ? `rgba(51, 65, 85, ${a})` : `rgba(100, 116, 139, ${a})`;
    }

    // =========================================================================
    // STORY 1: MUON vs ADAMW 4-ACT INTERACTIVE WALKTHROUGH
    // =========================================================================
    function createMuonStory(zh) {
        let nsStepManual = null;
        let hoveredBar = -1;
        let pinnedBar = 5; // default highlights sigma_6 (0.01 -> 0.70)
        let barRects = [];

        let kappa = 18;
        let startPt = { x: -1.32, y: 0.96 };
        let sim3 = simulateScene3(kappa, startPt.x, startPt.y);
        let contourHitBox = null;

        const ARCH_LAYERS = [
            {
                isBlue: false,
                name: zh ? 'Token Embedding 层' : 'Token Embedding',
                sub: zh ? 'Vocab × d_model · 稀疏查表' : 'Vocab × d_model · sparse lookup',
                badge: 'AdamW',
                memVal: zh ? '2× 状态 (mₜ, vₜ)' : '2× States (mₜ, vₜ)',
                fTitle: zh ? '当前选中：Token Embedding 层（AdamW）' : 'Selected: Token Embedding (AdamW)',
                fCode: 'ΔW = −η · m̂ₜ / (√v̂ₜ + ε) − ηλW   [sparse row-wise]',
                fDesc: zh
                    ? '每个 batch 仅少数词表行有非零梯度，梯度矩阵高度稀疏、缺乏稠密矩阵谱结构，使用 AdamW 逐行自适应缩放更稳健。'
                    : 'Only active token rows receive gradients per batch; full-matrix orthogonalization across vocabulary rows is sparse and unwarranted.',
            },
            {
                isBlue: true,
                name: zh ? 'Attention Q/K/V/O' : 'Attention Q/K/V/O',
                sub: zh ? 'd_model × d_model · 2D 隐藏权重矩阵' : 'd_model × d_model · 2D hidden matrices',
                badge: 'Muon',
                memVal: zh ? '1× 状态 (省 50%)' : '1× State (−50%)',
                fTitle: zh ? 'RMS 更新尺度对齐公式' : 'RMS Update Scale Alignment',
                fCode: 'ΔW = −η · 0.2√max(m, n) · NS₅(Bₜ) − ηλW',
                fDesc: zh
                    ? 'Attention Q/K/V/O：核心稠密 2D 线性投影（须按 Q/K/V 独立子矩阵切分），Muon 谱正交化可显著放大尾部弱注意力子空间并加速收敛。'
                    : 'Core 2D attention projections (sliced per Q/K/V subspace): Muon amplifies subtle orthogonal subspaces and accelerates feature diversity.',
            },
            {
                isBlue: true,
                name: zh ? 'FFN / MLP 矩阵' : 'FFN / MLP Matrices',
                sub: zh ? 'd_model × 4d_model · 2D 隐藏权重矩阵' : 'd_model × 4d_model · 2D trunk matrices',
                badge: 'Muon',
                memVal: zh ? '1× 状态 (省 50%)' : '1× State (−50%)',
                fTitle: zh ? 'RMS 更新尺度对齐公式' : 'RMS Update Scale Alignment',
                fCode: 'ΔW = −η · 0.2√max(m, n) · NS₅(Bₜ) − ηλW',
                fDesc: zh
                    ? '占大模型参数量主体的 2D 权重块（SwiGLU gate/up 独立切分）。切换为 Muon 在加快收敛的同时将优化器状态显存从 2× 直接减半至 1×。'
                    : 'Accounts for the bulk of LLM parameters (with gate/up sliced separately): Muon accelerates convergence while halving optimizer state memory from 2× to 1×.',
            },
            {
                isBlue: false,
                name: 'RMSNorm / LayerNorm / Bias',
                sub: zh ? '1D 向量参数' : '1D vector parameters',
                badge: 'AdamW',
                memVal: zh ? '2× 状态 (体量极小)' : '2× States (<0.1% params)',
                fTitle: zh ? '当前选中：1D 归一化缩放与偏置（AdamW）' : 'Selected: 1D Normalization Gains & Bias (AdamW)',
                fCode: 'y = (x / RMS(x)) ⊙ γ   [1D diagonal vector]',
                fDesc: zh
                    ? '一维通道缩放与偏置向量不存在二维多通道奇异值谱，无需矩阵极分解，继续保留 AdamW / Adam 更新。'
                    : '1D gain and bias vectors act as diagonal channel scalers without a 2D singular spectrum, staying on AdamW / Adam.',
            },
            {
                isBlue: false,
                name: zh ? 'LM Head 输出层' : 'LM Head Output Layer',
                sub: zh ? 'd_model × Vocab · Logits 映射' : 'd_model × Vocab · logits projection',
                badge: 'AdamW',
                memVal: zh ? '2× 状态 (mₜ, vₜ)' : '2× States (mₜ, vₜ)',
                fTitle: zh ? '当前选中：LM Head 输出分类头（AdamW）' : 'Selected: LM Head Logit Projection (AdamW)',
                fCode: 'logits = h · W_head   [vocab-scale SNR scaling]',
                fDesc: zh
                    ? '直接决定输出词表 logits 尺度与长尾 token 交叉熵校准，工程实践中保留带二阶矩自适应的 AdamW（或套球面的 AdamH）以防分布失稳。'
                    : 'Governs vocabulary logit calibration under extreme token-frequency skew, keeping AdamW (or spherical AdamH) for second-moment stability.',
            },
        ];

        let selectedLayer = 1; // Default Attention Q/K/V/O

        return {
            legend: [
                { cls: 'is-blue', label: 'Muon' },
                { cls: 'is-amber', label: 'AdamW' },
            ],
            modules: ARCH_LAYERS,
            memHeaders: {
                adamLeft: zh ? 'AdamW（一阶矩 mₜ + 二阶矩 vₜ）' : 'AdamW (1st moment mₜ + 2nd moment vₜ)',
                adamRight: zh ? '2.0× 状态' : '2.0× States',
                muonLeft: zh ? 'Muon（仅维护动量矩阵 Bₜ）' : 'Muon (momentum matrix Bₜ only)',
                muonRight: zh ? '1.0× 状态（省 50%）' : '1.0× State (−50%)',
            },
            selectMod(idx) {
                selectedLayer = idx;
            },
            onActEnter(actIdx) {
                if (actIdx === 1) nsStepManual = null;
                hoveredBar = -1;
            },
            acts: [
                // -------------------------------------------------------------
                // ACT 1: Element-Wise Scaling vs Matrix Orthogonalization
                // -------------------------------------------------------------
                {
                    duration: 7.2,
                    tab: zh ? '1. 对角缩放 vs 谱正交' : '1. Diagonal vs Spectral',
                    title: zh
                        ? '1. 方向预处理：逐坐标对角缩放 vs. 矩阵谱正交化'
                        : '1. Directional Preconditioning: Coordinate-Wise Scaling vs. Matrix Orthogonalization',
                    sub: zh
                        ? '同一 6×6 病态动量矩阵（强低秩主成分 + 微弱正交子空间）：对比 AdamW 逐坐标对角归一化与 Muon 极分解谱正交化。'
                        : 'On the same ill-conditioned 6×6 momentum matrix, contrast AdamW diagonal rescaling against Muon polar orthogonalization.',
                    takeaway: zh
                        ? '<strong>核心结论：</strong>AdamW 按坐标独立归一化，更新仍受主导奇异方向支配；Muon 保留二维线性算子结构，使各正交奇异子空间获得均衡更新幅度。'
                        : '<strong>Key takeaway:</strong> Coordinate-wise AdamW remains dominated by leading singular modes; Muon equalizes singular values across all orthogonal subspaces.',
                    render(ctx, W, H, p, pal) {
                        ctx.clearRect(0, 0, W, H);
                        const compact = W < 540;

                        function drawMatrix(M, x, y, size, title, sub, tint, reveal = 1) {
                            const n = M.length;
                            const cell = size / n;
                            const maxAbs = Math.max(...M.flat().map(Math.abs));

                            ctx.save();
                            ctx.fillStyle = pal.titleInk;
                            ctx.font = `600 ${compact ? 11 : 12.2}px ${pal.sans}`;
                            ctx.textAlign = 'center';
                            ctx.fillText(title, x + size / 2, y - 9);

                            for (let i = 0; i < n; i++) {
                                for (let j = 0; j < n; j++) {
                                    const order = (i * n + j) / (n * n);
                                    const alphaScale = clamp((reveal - order * 0.45) / 0.55, 0, 1);
                                    ctx.save();
                                    ctx.globalAlpha = 0.20 + 0.80 * alphaScale;
                                    ctx.fillStyle = heatColor(M[i][j], maxAbs, tint, pal.dark);
                                    roundRectPath(ctx, x + j * cell + 1.4, y + i * cell + 1.4, cell - 2.8, cell - 2.8, 3.8);
                                    ctx.fill();
                                    ctx.restore();
                                }
                            }
                            ctx.fillStyle = pal.sub;
                            ctx.font = `500 ${compact ? 10 : 11}px ${pal.sans}`;
                            ctx.fillText(sub, x + size / 2, y + size + 16);
                            ctx.restore();
                        }

                        const flowReveal = Math.min(1, p * 1.45);

                        if (!compact) {
                            const sz = Math.min(132, H * 0.39, W * 0.20);
                            const rSz = sz * 0.85;
                            const leftX = W * 0.075;
                            const midY = H * 0.5 - sz / 2;
                            const rightX = W * 0.665;
                            const topY = Math.max(26, H * 0.255 - rSz / 2);
                            const botY = Math.min(H - rSz - 24, H * 0.755 - rSz / 2);

                            drawMatrix(
                                B6, leftX, midY, sz,
                                zh ? '输入动量矩阵 Bₜ (6×6)' : 'Input Momentum Bₜ (6×6)',
                                zh ? '低秩主成分占比 > 76%' : 'Rank-1 mode > 76%',
                                'neutral', 1
                            );
                            drawMatrix(
                                ADAM6, rightX, topY, rSz,
                                zh ? 'AdamW：逐元素归一化' : 'AdamW: Element-Wise SNR',
                                zh ? '拆成 36 个标量，仍受主块主导' : '36 scalars · rank-1 dominated',
                                'adamw', flowReveal
                            );
                            drawMatrix(
                                MUON6, rightX, botY, rSz,
                                zh ? 'Muon：极分解正交化 UVᵀ' : 'Muon: Polar Factor UVᵀ',
                                zh ? '拉平奇异值，尾部弱特征显现' : 'Spectrum flattened · details amplified',
                                'muon', flowReveal
                            );

                            const sx = leftX + sz + 14;
                            const sy = midY + sz / 2;
                            const ex = rightX - 14;

                            const drawBranch = (ey, color, glow, label, phaseOffset) => {
                                ctx.save();
                                ctx.strokeStyle = color;
                                ctx.globalAlpha = 0.38;
                                ctx.lineWidth = 2;
                                ctx.beginPath();
                                ctx.moveTo(sx, sy);
                                ctx.bezierCurveTo(sx + (ex - sx) * 0.45, sy, sx + (ex - sx) * 0.55, ey, ex, ey);
                                ctx.stroke();
                                ctx.globalAlpha = 1;

                                const cx1 = sx + (ex - sx) * 0.45;
                                const cx2 = sx + (ex - sx) * 0.55;
                                for (let k = 0; k < 3; k++) {
                                    const t = (p * 2.2 + k / 3 + phaseOffset) % 1;
                                    const u = 1 - t;
                                    const px = u * u * u * sx + 3 * u * u * t * cx1 + 3 * u * t * t * cx2 + t * t * t * ex;
                                    const py = u * u * u * sy + 3 * u * u * t * sy + 3 * u * t * t * ey + t * t * t * ey;
                                    ctx.save();
                                    ctx.shadowColor = glow;
                                    ctx.shadowBlur = 8;
                                    ctx.fillStyle = color;
                                    ctx.beginPath();
                                    ctx.arc(px, py, 3.6, 0, Math.PI * 2);
                                    ctx.fill();
                                    ctx.restore();
                                }

                                ctx.fillStyle = color;
                                ctx.font = `500 11.5px ${pal.mono}`;
                                ctx.textAlign = 'center';
                                ctx.fillText(label, (sx + ex) / 2, (sy + ey) / 2 + (ey < sy ? -15 : 22));
                                ctx.restore();
                            };

                            drawBranch(topY + rSz * 0.5, pal.amber, pal.amberGlow, zh ? '逐元素 m̂ₜ / (√v̂ₜ + ε)' : 'Element-wise m̂ₜ / (√v̂ₜ + ε)', 0);
                            drawBranch(botY + rSz * 0.5, pal.blue, pal.blueGlow, zh ? '整体极分解 NS₅(Bₜ) ≈ UVᵀ' : 'Full-matrix NS₅(Bₜ) ≈ UVᵀ', 0.5);
                        } else {
                            const sz = 104;
                            const topOx = (W - sz) * 0.5;
                            const topOy = 28;
                            drawMatrix(
                                B6, topOx, topOy, sz,
                                zh ? '输入动量 Bₜ (6×6)' : 'Input Momentum Bₜ',
                                zh ? '低秩主导 > 76%' : 'Low-rank dominated',
                                'neutral', 1
                            );
                            const botOy = 236;
                            const leftOx = W * 0.25 - sz * 0.46;
                            const rightOx = W * 0.75 - sz * 0.46;
                            drawMatrix(
                                ADAM6, leftOx, botOy, sz * 0.92,
                                zh ? 'AdamW 逐元素' : 'AdamW Scalar',
                                zh ? '36 个独立标量' : '36 scalars',
                                'adamw', flowReveal
                            );
                            drawMatrix(
                                MUON6, rightOx, botOy, sz * 0.92,
                                zh ? 'Muon 正交化' : 'Muon Polar UVᵀ',
                                zh ? '正交细节均衡放大' : 'Orthogonalized',
                                'muon', flowReveal
                            );

                            [
                                [{ x: topOx + sz * 0.35, y: topOy + sz + 22 }, { x: leftOx + sz * 0.46, y: botOy - 24 }, pal.amber],
                                [{ x: topOx + sz * 0.65, y: topOy + sz + 22 }, { x: rightOx + sz * 0.46, y: botOy - 24 }, pal.blue],
                            ].forEach(([p0, p3, col], idx) => {
                                ctx.save();
                                ctx.strokeStyle = col;
                                ctx.globalAlpha = 0.4;
                                ctx.lineWidth = 1.8;
                                const midY2 = (p0.y + p3.y) * 0.5;
                                ctx.beginPath();
                                ctx.moveTo(p0.x, p0.y);
                                ctx.bezierCurveTo(p0.x, midY2, p3.x, midY2, p3.x, p3.y);
                                ctx.stroke();
                                ctx.globalAlpha = 1;
                                for (let k = 0; k < 2; k++) {
                                    const t = (p * 2.0 + k * 0.5 + idx * 0.25) % 1;
                                    const u = 1 - t;
                                    const px = u * u * u * p0.x + 3 * u * u * t * p0.x + 3 * u * t * t * p3.x + t * t * t * p3.x;
                                    const py = u * u * u * p0.y + 3 * u * u * t * midY2 + 3 * u * t * t * midY2 + t * t * t * p3.y;
                                    ctx.fillStyle = col;
                                    ctx.beginPath();
                                    ctx.arc(px, py, 3.4, 0, Math.PI * 2);
                                    ctx.fill();
                                }
                                ctx.restore();
                            });
                        }

                        return [
                            { label: zh ? '输入矩阵条件数 κ' : 'Input Condition κ', val: '100.0' },
                            { label: zh ? 'AdamW 视角' : 'AdamW View', val: zh ? '36 个独立标量' : '36 Isolated Scalars', cls: 'is-amber' },
                            { label: zh ? 'Muon 谱正交有效秩' : 'Muon Effective Rank', val: '5.99 / 6.00', cls: 'is-blue' },
                        ];
                    },
                },

                // -------------------------------------------------------------
                // ACT 2: Quintic Newton-Schulz & Singular Spectrum Flattening
                // -------------------------------------------------------------
                {
                    duration: 8.0,
                    interactive: true,
                    param: {
                        label: zh ? 'Newton-Schulz 步数 k' : 'NS Steps k',
                        min: 0,
                        max: 5,
                        step: 1,
                        getValue: () => (nsStepManual !== null ? nsStepManual : 0),
                        format: (v) => String(v),
                        onInput(v) {
                            nsStepManual = v;
                            return 'pause-redraw';
                        },
                    },
                    tab: '2. Newton-Schulz',
                    title: zh
                        ? '2. Newton-Schulz 五阶迭代与奇异值拉平'
                        : '2. Quintic Newton-Schulz Iteration & Singular Spectrum Flattening',
                    sub: zh
                        ? '无需昂贵 SVD：仅用 5 步纯矩阵乘多项式 f(x) = 3.4445x − 4.7750x³ + 2.0315x⁵ 将衰减奇异值抬升至 1 附近。'
                        : 'No costly SVD: 5 matrix-multiply steps of f(x) = 3.4445x − 4.7750x³ + 2.0315x⁵ lift decaying singular values onto ~1.',
                    takeaway: zh
                        ? '<strong>核心结论：</strong>5 步 BF16 矩阵乘即可将 100:1 的悬殊奇异值谱快速压平，尾部弱特征方向有效秩从 2.5 跃升至接近满秩 6.0。'
                        : '<strong>Key takeaway:</strong> Five Tensor Core GEMM iterations flatten a 100:1 singular spectrum, lifting effective rank from 2.5 to nearly full rank 6.0.',
                    onHover(mx, my) {
                        const hit = barRects.find((b) => mx >= b.x - 3 && mx <= b.x + b.w + 3 && my >= b.y && my <= b.y + b.h);
                        const next = hit ? hit.i : -1;
                        if (next !== hoveredBar) {
                            hoveredBar = next;
                            return 'redraw';
                        }
                        return null;
                    },
                    onLeave() {
                        if (hoveredBar !== -1) {
                            hoveredBar = -1;
                            return 'redraw';
                        }
                        return null;
                    },
                    onClick(mx, my) {
                        const hit = barRects.find((b) => mx >= b.x - 4 && mx <= b.x + b.w + 4 && my >= b.y && my <= b.y + b.h);
                        if (hit) {
                            pinnedBar = hit.i;
                            return 'redraw';
                        }
                        return null;
                    },
                    render(ctx, W, H, p, pal, hooks) {
                        ctx.clearRect(0, 0, W, H);
                        const compact = W < 540;
                        const kFloat = nsStepManual !== null ? nsStepManual : Math.min(5, p * 5.45);
                        const kLow = Math.floor(kFloat);
                        const kHigh = Math.min(5, kLow + 1);
                        const frac = kFloat - kLow;
                        const curSigmas = NS_HISTORY[kLow].map((v, i) => v + (NS_HISTORY[kHigh][i] - v) * frac);

                        if (nsStepManual === null && hooks && hooks.syncParam) {
                            hooks.syncParam(Math.round(kFloat));
                        }

                        const leftBox = compact
                            ? { x: 14, y: 8, w: W - 28, h: Math.floor(H * 0.47) }
                            : { x: 16, y: 10, w: Math.floor(W * 0.46), h: H - 20 };
                        const rightBox = compact
                            ? { x: 14, y: Math.floor(H * 0.51), w: W - 28, h: H - Math.floor(H * 0.51) - 8 }
                            : { x: Math.floor(W * 0.51), y: 10, w: W - Math.floor(W * 0.51) - 18, h: H - 20 };

                        const activeIdx = hoveredBar >= 0 ? hoveredBar : pinnedBar;

                        // ---- Left: Quintic Polynomial & Multi-Cobweb ----
                        {
                            const padL = 36;
                            const padR = 10;
                            const padT = 26;
                            const padB = 28;
                            const px0 = leftBox.x + padL;
                            const py0 = leftBox.y + padT;
                            const pw = leftBox.w - padL - padR;
                            const ph = leftBox.h - padT - padB;
                            const maxAxis = 1.22;
                            const toPX = (v) => px0 + (v / maxAxis) * pw;
                            const toPY = (v) => py0 + ph - (v / maxAxis) * ph;

                            ctx.save();
                            ctx.fillStyle = pal.titleInk;
                            ctx.font = `600 12px ${pal.sans}`;
                            ctx.textAlign = 'left';
                            ctx.fillText(
                                zh ? '五阶多项式迭代映射 f(x)' : 'Quintic Polynomial Map f(x)',
                                px0,
                                leftBox.y + 14
                            );

                            ctx.strokeStyle = pal.axis;
                            ctx.lineWidth = 1;
                            ctx.beginPath();
                            ctx.moveTo(px0, py0);
                            ctx.lineTo(px0, py0 + ph);
                            ctx.lineTo(px0 + pw, py0 + ph);
                            ctx.stroke();

                            ctx.setLineDash([4, 4]);
                            ctx.strokeStyle = pal.dash;
                            ctx.beginPath();
                            ctx.moveTo(toPX(0), toPY(0));
                            ctx.lineTo(toPX(1.16), toPY(1.16));
                            ctx.stroke();

                            ctx.strokeStyle = pal.blueDash;
                            ctx.beginPath();
                            ctx.moveTo(px0, toPY(1));
                            ctx.lineTo(px0 + pw, toPY(1));
                            ctx.stroke();
                            ctx.setLineDash([]);

                            // Polynomial curve
                            ctx.strokeStyle = pal.blue;
                            ctx.lineWidth = 2.2;
                            ctx.beginPath();
                            for (let i = 0; i <= 120; i++) {
                                const x = (i / 120) * 1.16;
                                const y = clamp(nsPoly(x), 0, 1.24);
                                if (i === 0) ctx.moveTo(toPX(x), toPY(y));
                                else ctx.lineTo(toPX(x), toPY(y));
                            }
                            ctx.stroke();

                            // Draw background cobwebs first, then highlighted activeIdx cobweb on top
                            const order = [0, 1, 2, 3, 4, 5].filter((i) => i !== activeIdx).concat([activeIdx]);
                            order.forEach((idx) => {
                                const isFocus = idx === activeIdx;
                                ctx.strokeStyle = isFocus ? pal.amber : pal.blueCobweb;
                                ctx.lineWidth = isFocus ? 1.85 : 1.05;
                                ctx.beginPath();
                                let x = NS_HISTORY[0][idx];
                                let tipX = x;
                                let tipY = 0;
                                ctx.moveTo(toPX(x), toPY(0));
                                for (let step = 0; step < kLow; step++) {
                                    const nx = NS_HISTORY[step + 1][idx];
                                    ctx.lineTo(toPX(x), toPY(nx));
                                    ctx.lineTo(toPX(nx), toPY(nx));
                                    x = nx;
                                    tipX = nx;
                                    tipY = nx;
                                }
                                if (kLow < 5 && frac > 0.01) {
                                    const nx = NS_HISTORY[kLow + 1][idx];
                                    const py = x + (nx - x) * Math.min(1, frac * 2);
                                    ctx.lineTo(toPX(x), toPY(py));
                                    tipX = x;
                                    tipY = py;
                                    if (frac > 0.5) {
                                        const px = x + (nx - x) * ((frac - 0.5) * 2);
                                        ctx.lineTo(toPX(px), toPY(nx));
                                        tipX = px;
                                        tipY = nx;
                                    }
                                }
                                ctx.stroke();

                                if (isFocus && kFloat > 0.02) {
                                    ctx.save();
                                    ctx.shadowColor = pal.amberGlow;
                                    ctx.shadowBlur = 8;
                                    ctx.fillStyle = pal.amber;
                                    ctx.beginPath();
                                    ctx.arc(toPX(tipX), toPY(tipY), 4.2, 0, Math.PI * 2);
                                    ctx.fill();
                                    ctx.restore();
                                }
                            });

                            ctx.fillStyle = pal.sub;
                            ctx.font = `500 10.5px ${pal.mono}`;
                            ctx.textAlign = 'right';
                            ctx.fillText('1.0', px0 - 6, toPY(1) + 3.5);
                            ctx.fillText('0', px0 - 6, toPY(0) + 3.5);
                            ctx.textAlign = 'center';
                            ctx.font = `500 10.8px ${pal.sans}`;
                            ctx.fillText(
                                zh ? `输入奇异值 x（当前高亮 σ${activeIdx + 1}）` : `Input singular value x (highlighting σ${activeIdx + 1})`,
                                px0 + pw * 0.5,
                                py0 + ph + 19
                            );
                            ctx.restore();
                        }

                        // ---- Right: 6 Singular Value Bars ----
                        {
                            const padL = 10;
                            const padR = 8;
                            const padT = 26;
                            const padB = 28;
                            const rx = rightBox.x + padL;
                            const ry = rightBox.y + padT;
                            const rw = rightBox.w - padL - padR;
                            const rh = rightBox.h - padT - padB;

                            ctx.save();
                            ctx.fillStyle = pal.titleInk;
                            ctx.font = `600 12px ${pal.sans}`;
                            ctx.textAlign = 'left';
                            ctx.fillText(
                                zh ? `奇异值谱拉平（步数 k = ${kFloat.toFixed(1)}，悬停/点击柱体）` : `Spectrum Flattening (k = ${kFloat.toFixed(1)}, hover/click bar)`,
                                rx,
                                rightBox.y + 14
                            );

                            const y1 = ry + rh - (1.0 / 1.25) * rh;
                            ctx.setLineDash([4, 4]);
                            ctx.strokeStyle = pal.blueDash;
                            ctx.beginPath();
                            ctx.moveTo(rx, y1);
                            ctx.lineTo(rx + rw, y1);
                            ctx.stroke();
                            ctx.setLineDash([]);

                            ctx.fillStyle = pal.blue;
                            ctx.font = `500 10.5px ${pal.sans}`;
                            ctx.textAlign = 'right';
                            ctx.fillText(zh ? '目标 σ ≈ 1.0' : 'Target σ ≈ 1.0', rx + rw, y1 - 5);

                            barRects = [];
                            const slotW = rw / 6;
                            curSigmas.forEach((s, i) => {
                                const bw = clamp(slotW * 0.56, 16, 32);
                                const bx = rx + i * slotW + (slotW - bw) / 2;
                                const bh = Math.max(3, (s / 1.25) * rh);
                                const by = ry + rh - bh;
                                barRects.push({ x: bx, y: ry, w: bw, h: rh + 18, i });

                                const isFocus = i === activeIdx;
                                ctx.fillStyle = isFocus ? pal.amber : i >= 3 ? pal.blue : pal.blueMid;
                                roundRectPath(ctx, bx, by, bw, bh, [6, 6, 2, 2]);
                                ctx.fill();

                                ctx.fillStyle = isFocus ? pal.amber : pal.ink;
                                ctx.font = `600 10.5px ${pal.mono}`;
                                ctx.textAlign = 'center';
                                ctx.fillText(s.toFixed(2), bx + bw / 2, by - 6);

                                ctx.fillStyle = isFocus ? pal.amber : pal.sub;
                                ctx.font = `500 11px ${pal.mono}`;
                                ctx.fillText(`σ${i + 1}`, bx + bw / 2, ry + rh + 18);
                            });
                            ctx.restore();
                        }

                        const effR = effectiveRank(curSigmas);
                        const ratio = Math.max(...curSigmas) / (Math.min(...curSigmas) + 1e-6);

                        return [
                            { label: zh ? '迭代步数 k' : 'Iteration Step k', val: `${Math.round(kFloat)} / 5` },
                            { label: zh ? '有效秩 Effective Rank' : 'Effective Rank', val: `${effR.toFixed(2)} / 6.00`, cls: 'is-blue' },
                            hoveredBar >= 0
                                ? {
                                      label: zh ? `悬停 σ${hoveredBar + 1} 演化` : `Hovered σ${hoveredBar + 1}`,
                                      val: `${SIGMA_INIT[hoveredBar].toFixed(2)} → ${curSigmas[hoveredBar].toFixed(2)}`,
                                      cls: 'is-amber',
                                  }
                                : {
                                      label: zh ? '最大 / 最小奇异值比' : 'Max / Min Singular Ratio',
                                      val: `${ratio.toFixed(2)}×`,
                                      cls: ratio < 2 ? 'is-blue' : 'is-amber',
                                  },
                        ];
                    },
                },

                // -------------------------------------------------------------
                // ACT 3: Coupled Loss Canyon Trajectory & Trust Regions
                // -------------------------------------------------------------
                {
                    duration: 7.8,
                    interactive: true,
                    param: {
                        label: zh ? '条件数 κ' : 'Condition κ',
                        min: 2,
                        max: 40,
                        step: 1,
                        getValue: () => kappa,
                        format: (v) => String(v),
                        onInput(v) {
                            kappa = v;
                            sim3 = simulateScene3(kappa, startPt.x, startPt.y);
                            return 'replay';
                        },
                    },
                    tab: zh ? '3. 轨迹与信任域' : '3. Trajectory & Trust Region',
                    title: zh
                        ? '3. 耦合损失曲面上的优化轨迹与信任域'
                        : '3. Optimization Trajectory & Trust Regions on a Coupled Canyon',
                    sub: zh
                        ? '旋转角 θ = 35° 的病态二次曲面：对比 AdamW 的 ℓ∞ 方形信任域与 Muon 的谱范数各向同性球信任域（可调 κ 或点击等高线换起点）。'
                        : 'Rotated quadratic canyon (θ = 35°): AdamW’s ℓ∞ square trust region vs. Muon’s isotropic spectral-ball trust region (drag κ or click contour).',
                    takeaway: zh
                        ? '<strong>核心结论：</strong>面对强耦合旋转曲率，AdamW 易沿坐标轴锯齿震荡；Muon 具备旋转不变性，沿最速正交方向直达谷底。'
                        : '<strong>Key takeaway:</strong> Under rotated coupled curvature, coordinate-bound AdamW zig-zags while rotation-invariant Muon descends directly down the valley.',
                    onClick(mx, my) {
                        if (!contourHitBox) return null;
                        const b = contourHitBox;
                        if (mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h) {
                            const wx = (mx - b.cx) / b.scale;
                            const wy = (b.cy - my) / b.scale;
                            if (Math.hypot(wx, wy) > 0.22) {
                                startPt = { x: clamp(wx, -1.75, 1.75), y: clamp(wy, -1.45, 1.45) };
                                sim3 = simulateScene3(kappa, startPt.x, startPt.y);
                                return 'replay';
                            }
                        }
                        return null;
                    },
                    render(ctx, W, H, p, pal) {
                        ctx.clearRect(0, 0, W, H);
                        const compact = W < 540;
                        const { adamPath, muonPath } = sim3;
                        const stepF = Math.min(S3_STEPS, p * S3_STEPS);
                        const stepIdx = Math.floor(stepF);
                        const rem = stepF - stepIdx;

                        const interpPt = (path) => {
                            if (stepIdx >= S3_STEPS) return path[S3_STEPS];
                            const a = path[stepIdx];
                            const b = path[stepIdx + 1];
                            return {
                                x: lerp(a.x, b.x, rem),
                                y: lerp(a.y, b.y, rem),
                                loss: Math.pow(10, lerp(Math.log10(a.loss), Math.log10(b.loss), rem)),
                                r: lerp(a.r, b.r, rem),
                            };
                        };

                        const curA = interpPt(adamPath);
                        const curM = interpPt(muonPath);

                        const leftBox = compact
                            ? { x: 10, y: 8, w: W - 20, h: Math.floor(H * 0.50) }
                            : { x: 12, y: 10, w: Math.floor(W * 0.55), h: H - 20 };
                        const rightBox = compact
                            ? { x: 14, y: Math.floor(H * 0.54), w: W - 28, h: H - Math.floor(H * 0.54) - 8 }
                            : { x: Math.floor(W * 0.60), y: 10, w: W - Math.floor(W * 0.60) - 18, h: H - 20 };

                        // ---- Left: Rotated Contours + Moving Trust Regions ----
                        {
                            const cx = leftBox.x + leftBox.w * 0.52;
                            const cy = leftBox.y + leftBox.h * 0.53;
                            const scale = Math.min(leftBox.w, leftBox.h) * 0.285;
                            const toX = (x) => cx + x * scale;
                            const toY = (y) => cy - y * scale;
                            contourHitBox = {
                                x: leftBox.x + 4,
                                y: leftBox.y + 22,
                                w: leftBox.w - 8,
                                h: leftBox.h - 44,
                                cx,
                                cy,
                                scale,
                            };

                            ctx.save();
                            ctx.fillStyle = pal.titleInk;
                            ctx.font = `600 12px ${pal.sans}`;
                            ctx.textAlign = 'left';
                            ctx.fillText(
                                zh ? `旋转二次损失曲面 (θ = 35°, κ = ${kappa})` : `Rotated Quadratic Surface (θ = 35°, κ = ${kappa})`,
                                leftBox.x + 6,
                                leftBox.y + 14
                            );

                            ctx.save();
                            roundRectPath(ctx, contourHitBox.x, contourHitBox.y, contourHitBox.w, contourHitBox.h, 8);
                            ctx.clip();

                            const levels = [0.12, 0.5, 1.4, 3.2, 6.8, 13.5, 25];
                            levels.forEach((L, idx) => {
                                const a = Math.sqrt((2 * L) / kappa) * scale;
                                const b = Math.sqrt(2 * L) * scale;
                                ctx.save();
                                ctx.translate(cx, cy);
                                ctx.rotate(-S3_THETA);
                                const alpha = (pal.dark ? 0.16 : 0.15) - idx * 0.013;
                                ctx.strokeStyle = `rgba(${pal.contourRgb}, ${Math.max(0.04, alpha)})`;
                                ctx.lineWidth = 1;
                                ctx.beginPath();
                                ctx.ellipse(0, 0, a, b, 0, 0, Math.PI * 2);
                                ctx.stroke();
                                ctx.restore();
                            });

                            // Minimum crosshair
                            ctx.strokeStyle = pal.dash;
                            ctx.lineWidth = 1.1;
                            ctx.beginPath();
                            ctx.moveTo(cx - 5, cy);
                            ctx.lineTo(cx + 5, cy);
                            ctx.moveTo(cx, cy - 5);
                            ctx.lineTo(cx, cy + 5);
                            ctx.stroke();

                            const drawTrail = (path, cur, color) => {
                                ctx.strokeStyle = color;
                                ctx.lineWidth = 2.3;
                                ctx.lineJoin = 'round';
                                ctx.lineCap = 'round';
                                ctx.beginPath();
                                for (let i = 0; i <= stepIdx; i++) {
                                    const px = toX(path[i].x);
                                    const py = toY(path[i].y);
                                    if (i === 0) ctx.moveTo(px, py);
                                    else ctx.lineTo(px, py);
                                }
                                ctx.lineTo(toX(cur.x), toY(cur.y));
                                ctx.stroke();
                            };
                            drawTrail(adamPath, curA, pal.amber);
                            drawTrail(muonPath, curM, pal.blue);

                            // AdamW square l_inf trust region
                            const ax = toX(curA.x);
                            const ay = toY(curA.y);
                            const ar = Math.max(10.5, curA.r * scale * 1.18);
                            ctx.fillStyle = pal.amberSoft;
                            ctx.strokeStyle = pal.amber;
                            ctx.lineWidth = 1.4;
                            ctx.fillRect(ax - ar, ay - ar, ar * 2, ar * 2);
                            ctx.strokeRect(ax - ar, ay - ar, ar * 2, ar * 2);
                            ctx.fillStyle = pal.amber;
                            ctx.beginPath();
                            ctx.arc(ax, ay, 4.4, 0, Math.PI * 2);
                            ctx.fill();

                            // Muon circular spectral-ball trust region
                            const mx = toX(curM.x);
                            const my = toY(curM.y);
                            const mr = Math.max(10.5, curM.r * scale * 1.18);
                            ctx.fillStyle = pal.blueSoft;
                            ctx.strokeStyle = pal.blue;
                            ctx.lineWidth = 1.5;
                            ctx.beginPath();
                            ctx.arc(mx, my, mr, 0, Math.PI * 2);
                            ctx.fill();
                            ctx.stroke();
                            ctx.fillStyle = pal.blue;
                            ctx.beginPath();
                            ctx.arc(mx, my, 4.4, 0, Math.PI * 2);
                            ctx.fill();

                            ctx.restore();

                            ctx.fillStyle = pal.sub;
                            ctx.font = `500 10.8px ${pal.sans}`;
                            ctx.fillText(
                                zh ? '方形：ℓ∞ 信任域   |   圆形：谱球信任域' : 'Square: ℓ∞ trust region   |   Circle: spectral ball',
                                leftBox.x + 6,
                                leftBox.y + leftBox.h - 4
                            );
                            ctx.restore();
                        }

                        // ---- Right: Log10 Loss Curve ----
                        {
                            const padL = 16;
                            const padR = 8;
                            const padT = 26;
                            const padB = 26;
                            const rx = rightBox.x + padL;
                            const ry = rightBox.y + padT;
                            const rw = rightBox.w - padL - padR;
                            const rh = rightBox.h - padT - padB;

                            ctx.save();
                            ctx.fillStyle = pal.titleInk;
                            ctx.font = `600 12px ${pal.sans}`;
                            ctx.textAlign = 'center';
                            ctx.fillText(
                                zh ? 'Loss 衰减曲线 (log₁₀)' : 'Loss Decay (log₁₀)',
                                rx + rw * 0.5,
                                rightBox.y + 14
                            );

                            ctx.strokeStyle = pal.axis;
                            ctx.lineWidth = 1;
                            ctx.beginPath();
                            ctx.moveTo(rx, ry);
                            ctx.lineTo(rx, ry + rh);
                            ctx.lineTo(rx + rw, ry + rh);
                            ctx.stroke();

                            const minLog = -7.2;
                            const maxLog = Math.log10(Math.max(adamPath[0].loss, 1)) + 0.3;
                            const lx = (t) => rx + (t / S3_STEPS) * rw;
                            const ly = (loss) => {
                                const lg = clamp(Math.log10(loss), minLog, maxLog);
                                return ry + rh - ((lg - minLog) / (maxLog - minLog)) * rh;
                            };

                            const drawLoss = (path, cur, color) => {
                                ctx.strokeStyle = color;
                                ctx.lineWidth = 2.2;
                                ctx.beginPath();
                                for (let i = 0; i <= stepIdx; i++) {
                                    const px = lx(i);
                                    const py = ly(path[i].loss);
                                    if (i === 0) ctx.moveTo(px, py);
                                    else ctx.lineTo(px, py);
                                }
                                ctx.lineTo(lx(stepF), ly(cur.loss));
                                ctx.stroke();
                            };
                            drawLoss(adamPath, curA, pal.amber);
                            drawLoss(muonPath, curM, pal.blue);

                            ctx.fillStyle = pal.sub;
                            ctx.font = `500 11px ${pal.mono}`;
                            ctx.fillText(
                                zh ? `迭代步 t = 0 → ${Math.round(stepF)}` : `Steps t = 0 → ${Math.round(stepF)}`,
                                rx + rw * 0.5,
                                ry + rh + 18
                            );
                            ctx.restore();
                        }

                        return [
                            { label: zh ? '条件数 / 迭代步' : 'Condition / Step', val: `κ=${kappa} · t=${Math.round(stepF)}` },
                            { label: 'AdamW Loss', val: curA.loss.toExponential(2), cls: 'is-amber' },
                            { label: 'Muon Loss', val: curM.loss.toExponential(2), cls: 'is-blue' },
                        ];
                    },
                },

                // -------------------------------------------------------------
                // ACT 4: Hybrid LLM Architecture & State Memory Footprint
                // -------------------------------------------------------------
                {
                    duration: 8.6,
                    isDomArch: true,
                    tab: zh ? '4. 大模型混合架构' : '4. Hybrid LLM Architecture',
                    title: zh
                        ? '4. 大模型混合训练工程架构与显存对比'
                        : '4. Hybrid LLM Training Architecture & State Memory Comparison',
                    sub: zh
                        ? '点击左侧 Transformer 模块查看优化器分配：2D 隐藏层矩阵采用 Muon，嵌入层与 1D 参数保留 AdamW，并做 RMS 尺度对齐。'
                        : 'Click any Transformer module on the left: 2D trunk matrices use Muon while Embeddings, LM Head, and 1D norms stay on AdamW.',
                    takeaway: zh
                        ? '<strong>核心结论：</strong>Muon 仅维护单份动量状态 Bₜ（优化器显存减半），配合 0.2√max(m,n) RMS 更新尺度对齐即可无缝接入大模型混合训练。'
                        : '<strong>Key takeaway:</strong> Muon stores a single momentum buffer Bₜ (−50% state memory) and reuses AdamW schedules via 0.2√max(m,n) RMS scaling.',
                    updateDom(prog, domRefs) {
                        const pulseSlot = prog < 0.98 ? Math.floor(prog * 15) % ARCH_LAYERS.length : -1;
                        domRefs.syncSelected(selectedLayer, pulseSlot, prog);
                        const L = ARCH_LAYERS[selectedLayer];
                        return [
                            { label: zh ? '当前选中模块' : 'Selected Module', val: L.name },
                            { label: zh ? '推荐优化器' : 'Assigned Optimizer', val: L.badge, cls: L.isBlue ? 'is-blue' : 'is-amber' },
                            { label: zh ? '优化器状态显存' : 'Optimizer State Memory', val: L.memVal, cls: L.isBlue ? 'is-blue' : 'is-amber' },
                        ];
                    },
                },
            ],
        };
    }

    // =========================================================================
    // STORY 2: HYPERBALL (MUONH vs MUONW) 3-ACT INTERACTIVE WALKTHROUGH
    // =========================================================================
    const HB_TOTAL = 160;
    function solveHyperballAnnealing(rsPeak) {
        const R0 = 1.0;
        const lrPeak = 0.085;
        const wd = 0.22;

        let errW = 2.35;
        let errH = 2.35;

        const normW = [R0];
        const rStar = [rsPeak];
        const lossW = [1 - Math.cos(errW)];
        const lossH = [1 - Math.cos(errH)];

        for (let t = 1; t <= HB_TOTAL; t++) {
            const prog = (t - 1) / (HB_TOTAL - 1);
            const sched = 0.025 + 0.975 * 0.5 * (1 + Math.cos(Math.PI * prog));
            const eta = lrPeak * sched;
            const rs = rsPeak * Math.sqrt(sched);

            const prevR = normW[t - 1];
            const relaxRate = 1 - Math.exp(-2 * eta * wd * 2.1);
            const nextR2 = (1 - relaxRate) * prevR * prevR + relaxRate * rs * rs;
            const curRW = Math.sqrt(Math.max(0.2, nextR2));

            const uScale = 0.64 * rsPeak;
            const dPhiW = (eta * uScale) / prevR;
            const dPhiH = eta;

            errW = errW * Math.exp(-0.56 * dPhiW);
            errH = errH * Math.exp(-0.56 * dPhiH);

            normW.push(curRW);
            rStar.push(rs);
            lossW.push(Math.max(1e-5, 1 - Math.cos(errW)));
            lossH.push(Math.max(1e-5, 1 - Math.cos(errH)));
        }
        return { normW, rStar, lossW, lossH };
    }

    function createHyperballStory(zh) {
        let rStarRatio = 1.72;
        let rsPeakAnneal = 1.98;
        let hbSim = solveHyperballAnnealing(rsPeakAnneal);

        return {
            legend: [
                { cls: 'is-blue', label: 'MuonH (Hyperball)' },
                { cls: 'is-amber', label: 'MuonW / AdamW' },
            ],
            acts: [
                // -------------------------------------------------------------
                // ACT 1: Rotational Equilibrium R* vs Hypersphere Retraction
                // -------------------------------------------------------------
                {
                    duration: 6.4,
                    param: {
                        label: zh ? '平衡半径比 R*/R' : 'Equilibrium R*/R',
                        min: 1.25,
                        max: 2.1,
                        step: 0.05,
                        getValue: () => rStarRatio,
                        format: (v) => `${Number(v).toFixed(2)}×`,
                        onInput(v) {
                            rStarRatio = v;
                            return 'redraw';
                        },
                    },
                    tab: zh ? '1. 旋转平衡 vs 球面回缩' : '1. Rotational Eq. vs Retraction',
                    title: zh
                        ? '1. 范数动力学：解耦衰减旋转平衡 R* vs. 超球面流形回缩 R'
                        : '1. Norm Dynamics: Rotational Equilibrium R* vs. Hypersphere Retraction R',
                    sub: zh
                        ? '尺度不变线性层仅对方向角敏感：MuonW 由径向衰减与正交步长收敛至旋转平衡半径 R*；MuonH 通过流形回缩保持恒定范数 R。'
                        : 'Scale-invariant layers depend only on angle: MuonW relaxes toward rotational equilibrium R* while MuonH retracts onto fixed radius R.',
                    takeaway: zh
                        ? '<strong>核心结论：</strong>Hyperball 将参数与切向步幅同步约束在初始球面半径 R 上，代数消去范数与维度缩放因子，省去超参 λ 并令 Δφₜ ≈ ηₜ。'
                        : '<strong>Key takeaway:</strong> Constraining weights and steps to radius R algebraically cancels norm and dimension factors, removing λ and binding Δφₜ ≈ ηₜ.',
                    render(ctx, W, H, prog, pal) {
                        ctx.clearRect(0, 0, W, H);
                        const compact = W < 540;
                        const N_STEPS = 12;
                        const sFloat = clamp(prog / 0.88, 0, 1) * N_STEPS;
                        const sFloor = Math.min(N_STEPS - 1, Math.floor(sFloat));
                        const sFrac = easeInOutCubic(sFloat - sFloor);

                        const leftRect = compact
                            ? { x: 14, y: 8, w: W - 28, h: Math.floor(H * 0.48) }
                            : { x: 18, y: 10, w: Math.floor(W * 0.49) - 18, h: H - 20 };
                        const rightRect = compact
                            ? { x: 14, y: Math.floor(H * 0.52), w: W - 28, h: H - Math.floor(H * 0.52) - 8 }
                            : { x: Math.floor(W * 0.51), y: 10, w: W - Math.floor(W * 0.51) - 18, h: H - 20 };

                        const R0 = 1.0;
                        const R_STAR = rStarRatio;
                        const eta = 0.145;

                        const ptsW = [{ r: R0, a: -0.35 }];
                        for (let i = 0; i < N_STEPS; i++) {
                            const prev = ptsW[i];
                            const nextR = Math.sqrt(0.76 * prev.r * prev.r + 0.24 * R_STAR * R_STAR);
                            const dPhi = (eta * 1.32) / prev.r;
                            ptsW.push({ r: nextR, a: prev.a + dPhi });
                        }
                        const ptsH = [{ r: R0, a: -0.35 }];
                        for (let i = 0; i < N_STEPS; i++) {
                            ptsH.push({ r: R0, a: ptsH[i].a + eta });
                        }

                        function drawPolarPanel(rect, title, isHyper) {
                            const cx = rect.x + rect.w * 0.5;
                            const cy = rect.y + rect.h * 0.57;
                            const maxR = Math.min(rect.w, rect.h - 42) * 0.40;
                            const unitPx = maxR / 2.15;

                            ctx.save();
                            ctx.textAlign = 'center';
                            ctx.font = `600 12px ${pal.sans}`;
                            ctx.fillStyle = pal.titleInk;
                            ctx.fillText(title, cx, rect.y + 14);

                            ctx.strokeStyle = pal.grid;
                            ctx.lineWidth = 1;
                            ctx.beginPath();
                            ctx.moveTo(cx - maxR * 1.05, cy);
                            ctx.lineTo(cx + maxR * 1.05, cy);
                            ctx.moveTo(cx, cy - maxR * 1.02);
                            ctx.lineTo(cx, cy + maxR * 1.02);
                            ctx.stroke();

                            ctx.beginPath();
                            ctx.arc(cx, cy, R0 * unitPx, 0, Math.PI * 2);
                            if (isHyper) {
                                ctx.strokeStyle = pal.blue;
                                ctx.lineWidth = 2.0;
                                ctx.stroke();
                                ctx.font = `500 10.5px ${pal.mono}`;
                                ctx.fillStyle = pal.blue;
                                ctx.fillText('‖θₜ‖_F ≡ R = ‖θ₀‖_F', cx, cy - R0 * unitPx - 9);
                            } else {
                                ctx.setLineDash([3, 3]);
                                ctx.strokeStyle = pal.dash;
                                ctx.lineWidth = 1.1;
                                ctx.stroke();

                                ctx.setLineDash([5, 4]);
                                ctx.strokeStyle = pal.amber;
                                ctx.lineWidth = 1.45;
                                ctx.beginPath();
                                ctx.arc(cx, cy, R_STAR * unitPx, 0, Math.PI * 2);
                                ctx.stroke();
                                ctx.setLineDash([]);

                                ctx.font = `500 10.5px ${pal.mono}`;
                                ctx.fillStyle = pal.amber;
                                ctx.fillText(`R* = ${R_STAR.toFixed(2)}R`, cx, cy - R_STAR * unitPx - 7);
                            }

                            const pts = isHyper ? ptsH : ptsW;
                            const col = isHyper ? pal.blue : pal.amber;
                            const glow = isHyper ? pal.blueGlow : pal.amberGlow;
                            const soft = isHyper ? pal.blueSoft : pal.amberSoft;

                            const toScreen = (r, a) => ({
                                x: cx + r * unitPx * Math.cos(a),
                                y: cy - r * unitPx * Math.sin(a),
                            });

                            const curR = sFloat >= N_STEPS ? pts[N_STEPS].r : lerp(pts[sFloor].r, pts[sFloor + 1].r, sFrac);
                            const curA = sFloat >= N_STEPS ? pts[N_STEPS].a : lerp(pts[sFloor].a, pts[sFloor + 1].a, sFrac);

                            const basePt = pts[Math.min(sFloor, N_STEPS - 1)];
                            ctx.fillStyle = soft;
                            ctx.beginPath();
                            ctx.moveTo(cx, cy);
                            ctx.arc(cx, cy, curR * unitPx, -curA, -basePt.a, false);
                            ctx.closePath();
                            ctx.fill();

                            ctx.strokeStyle = col;
                            ctx.lineWidth = 2.2;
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

                            ctx.strokeStyle = col;
                            ctx.lineWidth = 2.0;
                            ctx.beginPath();
                            ctx.moveTo(cx, cy);
                            ctx.lineTo(head.x, head.y);
                            ctx.stroke();

                            ctx.fillStyle = pal.sub;
                            ctx.beginPath();
                            ctx.arc(cx, cy, 2.8, 0, Math.PI * 2);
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
                            zh ? 'MuonW / AdamW：向旋转平衡半径 R* 松弛' : 'MuonW / AdamW: Relaxation to Equilibrium R*',
                            false
                        );
                        drawPolarPanel(
                            rightRect,
                            zh ? 'MuonH / AdamH：超球面 R 流形回缩' : 'MuonH / AdamH: Spherical Retraction onto R',
                            true
                        );

                        const curDPhiW = (eta * 1.32) / curRW;
                        return [
                            { label: zh ? 'MuonW 模长 ‖θₜ‖' : 'MuonW Norm ‖θₜ‖', val: `${curRW.toFixed(2)}R (R*=${R_STAR.toFixed(2)}R)`, cls: 'is-amber' },
                            { label: zh ? 'MuonW 单步转角' : 'MuonW Angular Step', val: `${curDPhiW.toFixed(3)} rad`, cls: 'is-amber' },
                            { label: zh ? 'MuonH 球面转角' : 'MuonH Spherical Step', val: `Δφₜ ≈ η = ${eta.toFixed(3)} rad`, cls: 'is-blue' },
                        ];
                    },
                },

                // -------------------------------------------------------------
                // ACT 2: Cosine Annealing Radius Lag & Mid-to-Late Overtake
                // -------------------------------------------------------------
                {
                    duration: 7.2,
                    param: {
                        label: zh ? '峰值平衡比 R*/R₀' : 'Peak R*/R₀',
                        min: 1.4,
                        max: 2.3,
                        step: 0.05,
                        getValue: () => rsPeakAnneal,
                        format: (v) => `${Number(v).toFixed(2)}×`,
                        onInput(v) {
                            rsPeakAnneal = v;
                            hbSim = solveHyperballAnnealing(rsPeakAnneal);
                            return 'replay';
                        },
                    },
                    tab: zh ? '2. 退火松弛滞后' : '2. Annealing Relaxation Lag',
                    title: zh
                        ? '2. Cosine 退火期的范数松弛滞后与中后期收敛反超'
                        : '2. Cosine Annealing Norm Relaxation Lag and Mid-to-Late Overtake',
                    sub: zh
                        ? '退火期 ηₜ → 0 使指数松弛时间常数 τₜ = 1/(2ηₜλ) 拉长：MuonW 受偏大历史范数抑制有效角步长，MuonH 保持恒定范数 R 完成反超。'
                        : 'As ηₜ anneals, relaxation constant τₜ = 1/(2ηₜλ) stretches: MuonW’s lagging norm suppresses angular steps while fixed-R MuonH overtakes.',
                    takeaway: zh
                        ? '<strong>核心结论：</strong>MuonW 初期因 ‖θ₀‖ < R* 具有较高瞬时角步长，退火期则受范数松弛滞后抑制；MuonH 全程无松弛滞后，在退火阶段实现收敛反超。'
                        : '<strong>Key takeaway:</strong> MuonW has higher initial angular rate while ‖θ₀‖ < R* but stalls under annealing norm lag; lag-free MuonH overtakes during decay.',
                    render(ctx, W, H, prog, pal) {
                        ctx.clearRect(0, 0, W, H);
                        const compact = W < 540;
                        const tFloat = clamp(prog / 0.90, 0, 1) * HB_TOTAL;
                        const tIdx = Math.min(HB_TOTAL - 1, Math.floor(tFloat));
                        const tRem = tFloat - tIdx;
                        const tDisp = Math.min(HB_TOTAL, Math.round(tFloat));

                        const leftRect = compact
                            ? { x: 14, y: 8, w: W - 28, h: Math.floor(H * 0.47) }
                            : { x: 20, y: 10, w: Math.floor(W * 0.48) - 18, h: H - 20 };
                        const rightRect = compact
                            ? { x: 14, y: Math.floor(H * 0.52), w: W - 28, h: H - Math.floor(H * 0.52) - 8 }
                            : { x: Math.floor(W * 0.51), y: 10, w: W - Math.floor(W * 0.51) - 20, h: H - 20 };

                        // Left: Norm vs R*(t)
                        {
                            const padL = 32;
                            const padR = 12;
                            const padT = 26;
                            const padB = 26;
                            const gx = leftRect.x + padL;
                            const gy = leftRect.y + padT;
                            const gw = leftRect.w - padL - padR;
                            const gh = leftRect.h - padT - padB;
                            const yMax = 2.45;
                            const sx = (step) => gx + (step / HB_TOTAL) * gw;
                            const sy = (v) => gy + gh - (clamp(v, 0, yMax) / yMax) * gh;

                            ctx.save();
                            ctx.textAlign = 'center';
                            ctx.font = `600 12px ${pal.sans}`;
                            ctx.fillStyle = pal.titleInk;
                            ctx.fillText(
                                zh ? '参数模长 ‖θₜ‖ vs 理论平衡半径 R*(t)' : 'Weight Norm ‖θₜ‖ vs. Target R*(t)',
                                leftRect.x + leftRect.w * 0.5,
                                leftRect.y + 14
                            );

                            ctx.strokeStyle = pal.axis;
                            ctx.beginPath();
                            ctx.moveTo(gx, gy);
                            ctx.lineTo(gx, gy + gh);
                            ctx.lineTo(gx + gw, gy + gh);
                            ctx.stroke();

                            ctx.font = `500 10.2px ${pal.mono}`;
                            ctx.fillStyle = pal.sub;
                            ctx.textAlign = 'right';
                            ctx.fillText('1.0', gx - 6, sy(1.0) + 3.5);
                            ctx.fillText('2.0', gx - 6, sy(2.0) + 3.5);

                            ctx.setLineDash([4, 4]);
                            ctx.strokeStyle = pal.dash;
                            ctx.lineWidth = 1.25;
                            ctx.beginPath();
                            for (let i = 0; i <= HB_TOTAL; i++) {
                                if (i === 0) ctx.moveTo(sx(i), sy(hbSim.rStar[i]));
                                else ctx.lineTo(sx(i), sy(hbSim.rStar[i]));
                            }
                            ctx.stroke();
                            ctx.setLineDash([]);

                            if (tDisp > 38) {
                                ctx.fillStyle = pal.amberSoft;
                                ctx.beginPath();
                                let started = false;
                                for (let i = 38; i <= tDisp; i++) {
                                    if (hbSim.normW[i] > hbSim.rStar[i]) {
                                        if (!started) {
                                            ctx.moveTo(sx(i), sy(hbSim.normW[i]));
                                            started = true;
                                        } else {
                                            ctx.lineTo(sx(i), sy(hbSim.normW[i]));
                                        }
                                    }
                                }
                                if (started) {
                                    for (let i = tDisp; i >= 38; i--) {
                                        if (hbSim.normW[i] > hbSim.rStar[i]) {
                                            ctx.lineTo(sx(i), sy(hbSim.rStar[i]));
                                        }
                                    }
                                    ctx.closePath();
                                    ctx.fill();
                                }
                            }

                            ctx.strokeStyle = pal.blue;
                            ctx.lineWidth = 2.2;
                            ctx.beginPath();
                            ctx.moveTo(sx(0), sy(1.0));
                            ctx.lineTo(sx(tFloat), sy(1.0));
                            ctx.stroke();

                            ctx.strokeStyle = pal.amber;
                            ctx.lineWidth = 2.2;
                            ctx.beginPath();
                            ctx.moveTo(sx(0), sy(hbSim.normW[0]));
                            for (let i = 1; i <= tIdx; i++) ctx.lineTo(sx(i), sy(hbSim.normW[i]));
                            const curNW = tFloat < HB_TOTAL ? lerp(hbSim.normW[tIdx], hbSim.normW[tIdx + 1], tRem) : hbSim.normW[HB_TOTAL];
                            ctx.lineTo(sx(tFloat), sy(curNW));
                            ctx.stroke();

                            ctx.textAlign = 'left';
                            ctx.font = `500 10.2px ${pal.mono}`;
                            ctx.fillStyle = pal.sub;
                            ctx.fillText('R*(ηₜ)', sx(HB_TOTAL * 0.68), sy(hbSim.rStar[Math.floor(HB_TOTAL * 0.68)]) + 15);
                            if (tDisp > 85) {
                                ctx.fillStyle = pal.amber;
                                ctx.fillText(zh ? '收缩滞后区' : 'Norm lag gap', sx(HB_TOTAL * 0.56), sy(curNW) - 8);
                            }

                            ctx.textAlign = 'center';
                            ctx.fillStyle = pal.sub;
                            ctx.fillText(
                                zh ? `Cosine 退火步 t = 0 → ${HB_TOTAL}` : `Cosine Annealing Steps t = 0 → ${HB_TOTAL}`,
                                gx + gw * 0.5,
                                gy + gh + 18
                            );
                            ctx.restore();
                        }

                        // Right: Angular Loss Crossover
                        {
                            const padL = 26;
                            const padR = 12;
                            const padT = 26;
                            const padB = 26;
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
                            ctx.font = `600 12px ${pal.sans}`;
                            ctx.fillStyle = pal.titleInk;
                            ctx.fillText(
                                zh ? '尺度不变角误差 Loss (log₁₀)' : 'Scale-Invariant Angular Loss (log₁₀)',
                                rightRect.x + rightRect.w * 0.5,
                                rightRect.y + 14
                            );

                            ctx.strokeStyle = pal.axis;
                            ctx.beginPath();
                            ctx.moveTo(gx, gy);
                            ctx.lineTo(gx, gy + gh);
                            ctx.lineTo(gx + gw, gy + gh);
                            ctx.stroke();

                            const drawCurve = (arr, col, glow) => {
                                ctx.strokeStyle = col;
                                ctx.lineWidth = 2.2;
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
                                ctx.arc(sx(tFloat), sy(curV), 4.0, 0, Math.PI * 2);
                                ctx.fill();
                                ctx.restore();
                            };

                            drawCurve(hbSim.lossW, pal.amber, pal.amberGlow);
                            drawCurve(hbSim.lossH, pal.blue, pal.blueGlow);

                            if (tDisp > 75) {
                                ctx.font = `500 10.5px ${pal.sans}`;
                                ctx.fillStyle = pal.blue;
                                ctx.textAlign = 'right';
                                ctx.fillText(
                                    zh ? 'MuonH 退火期反超' : 'MuonH late overtake',
                                    gx + gw - 4,
                                    sy(hbSim.lossH[Math.min(tDisp, HB_TOTAL)]) - 10
                                );
                            }

                            ctx.textAlign = 'center';
                            ctx.font = `500 10.5px ${pal.mono}`;
                            ctx.fillStyle = pal.sub;
                            ctx.fillText(
                                zh ? '初期小范数高角步长 · 退火期 MuonH 反超' : 'High initial angular rate · Late MuonH overtake',
                                gx + gw * 0.5,
                                gy + gh + 18
                            );
                            ctx.restore();
                        }

                        const curNW = hbSim.normW[tDisp];
                        return [
                            { label: zh ? 'Cosine 退火步' : 'Annealing Step', val: `t = ${tDisp} / ${HB_TOTAL}` },
                            { label: 'MuonW Norm / Loss', val: `${curNW.toFixed(2)}R · ${hbSim.lossW[tDisp].toExponential(2)}`, cls: 'is-amber' },
                            { label: 'MuonH Norm / Loss', val: `1.00R · ${hbSim.lossH[tDisp].toExponential(2)}`, cls: 'is-blue' },
                        ];
                    },
                },

                // -------------------------------------------------------------
                // ACT 3: Cross-Width Optimal LR Transfer (MuonW vs MuonH)
                // -------------------------------------------------------------
                {
                    duration: 6.8,
                    tab: zh ? '3. 跨宽度超参迁移' : '3. Cross-Width LR Transfer',
                    title: zh
                        ? '3. 隐藏层宽度扩展 (d = 128 → 2048)：最优学习率迁移对比'
                        : '3. Width Scaling (d = 128 → 2048): Optimal Learning-Rate Transfer',
                    sub: zh
                        ? '矩阵宽度翻倍会改变 ‖uₜ‖ 与初始范数 R：MuonW 最优学习率随宽度左移 2–4×；MuonH 约去尺度因子，最优学习率几乎垂直对齐。'
                        : 'Scaling hidden width shifts ‖uₜ‖ and R: MuonW optimal LR drifts 2–4× leftward while MuonH keeps optimal LR vertically aligned (~1.4×).',
                    takeaway: zh
                        ? '<strong>核心结论：</strong>tan Δφₜ = ηₜ 从代数上消去了球半径 R 与更新范数 ‖uₜ‖，使小尺度代理实验搜出的最优学习率可直接迁移至千亿大模型。'
                        : '<strong>Key takeaway:</strong> Canceling R and ‖uₜ‖ out of tan Δφₜ = ηₜ lets optimal learning rates tuned on small proxy models transfer directly to large scale.',
                    render(ctx, W, H, prog, pal) {
                        ctx.clearRect(0, 0, W, H);
                        const compact = W < 540;
                        const WIDTHS = [128, 256, 512, 1024, 2048];
                        const revealFloat = clamp(prog / 0.86, 0.15, 1) * WIDTHS.length;
                        const activeCount = Math.min(WIDTHS.length, Math.max(1, Math.ceil(revealFloat)));

                        const leftRect = compact
                            ? { x: 14, y: 8, w: W - 28, h: Math.floor(H * 0.47) }
                            : { x: 20, y: 10, w: Math.floor(W * 0.48) - 18, h: H - 20 };
                        const rightRect = compact
                            ? { x: 14, y: Math.floor(H * 0.52), w: W - 28, h: H - Math.floor(H * 0.52) - 8 }
                            : { x: Math.floor(W * 0.51), y: 10, w: W - Math.floor(W * 0.51) - 20, h: H - 20 };

                        function drawTransferPanel(rect, title, isHyper) {
                            const padL = 28;
                            const padR = 14;
                            const padT = 28;
                            const padB = 26;
                            const gx = rect.x + padL;
                            const gy = rect.y + padT;
                            const gw = rect.w - padL - padR;
                            const gh = rect.h - padT - padB;

                            const xMin = -3.1;
                            const xMax = 1.4;
                            const yMin = 2.15;
                            const yMax = 3.85;
                            const sx = (x) => gx + ((x - xMin) / (xMax - xMin)) * gw;
                            const sy = (y) => gy + gh - ((y - yMin) / (yMax - yMin)) * gh;

                            ctx.save();
                            ctx.textAlign = 'center';
                            ctx.font = `600 12px ${pal.sans}`;
                            ctx.fillStyle = pal.titleInk;
                            ctx.fillText(title, rect.x + rect.w * 0.5, rect.y + 14);

                            ctx.strokeStyle = pal.axis;
                            ctx.beginPath();
                            ctx.moveTo(gx, gy);
                            ctx.lineTo(gx, gy + gh);
                            ctx.lineTo(gx + gw, gy + gh);
                            ctx.stroke();

                            ctx.save();
                            ctx.beginPath();
                            ctx.rect(gx + 1, gy, gw - 2, gh - 1);
                            ctx.clip();

                            const stars = [];
                            for (let i = 0; i < activeCount; i++) {
                                const fracW = i / (WIDTHS.length - 1);
                                const localAlpha = i === activeCount - 1 ? clamp(revealFloat - i, 0.25, 1) : 1;
                                const optX = isHyper ? -0.45 - 0.38 * fracW : 0.25 - 1.80 * fracW;
                                const baseLoss = 3.18 - 0.82 * fracW;
                                stars.push({ x: optX, y: baseLoss, d: WIDTHS[i], a: localAlpha });

                                ctx.save();
                                ctx.globalAlpha = (0.38 + 0.55 * fracW) * localAlpha;
                                ctx.strokeStyle = isHyper ? pal.blue : pal.amber;
                                ctx.lineWidth = i === activeCount - 1 ? 2.2 : 1.5;
                                ctx.beginPath();
                                for (let s = 0; s <= 64; s++) {
                                    const xv = lerp(optX - 1.35, optX + 1.05, s / 64);
                                    const dx = xv - optX;
                                    const bowl = baseLoss + 0.34 * dx * dx + (dx > 0 ? 0.18 * dx * dx * dx : 0);
                                    if (s === 0) ctx.moveTo(sx(xv), sy(bowl));
                                    else ctx.lineTo(sx(xv), sy(bowl));
                                }
                                ctx.stroke();
                                ctx.restore();
                            }
                            ctx.restore();

                            // Connect optimal LR points with dashed drift trajectory
                            if (stars.length > 1) {
                                ctx.save();
                                ctx.setLineDash([4, 3]);
                                ctx.strokeStyle = isHyper ? pal.blue : pal.amber;
                                ctx.lineWidth = 1.6;
                                ctx.beginPath();
                                stars.forEach((st, idx) => {
                                    if (idx === 0) ctx.moveTo(sx(st.x), sy(st.y));
                                    else ctx.lineTo(sx(st.x), sy(st.y));
                                });
                                ctx.stroke();
                                ctx.restore();
                            }

                            // Draw optimal LR markers + d labels
                            stars.forEach((st, idx) => {
                                ctx.save();
                                ctx.globalAlpha = st.a;
                                ctx.fillStyle = isHyper ? pal.blue : pal.amber;
                                ctx.beginPath();
                                ctx.arc(sx(st.x), sy(st.y), 4.0, 0, Math.PI * 2);
                                ctx.fill();
                                if (idx === 0 || idx === stars.length - 1) {
                                    ctx.font = `600 10px ${pal.mono}`;
                                    ctx.textAlign = isHyper ? 'left' : 'right';
                                    ctx.fillText(`d=${st.d}`, sx(st.x) + (isHyper ? 7 : -7), sy(st.y) + 3);
                                }
                                ctx.restore();
                            });

                            ctx.font = `500 10.5px ${pal.mono}`;
                            ctx.fillStyle = pal.sub;
                            ctx.textAlign = 'center';
                            ctx.fillText(
                                isHyper
                                    ? zh ? 'log₂(LR) · 最优点近似垂直对齐 (~1.4×)' : 'log₂(LR) · Optima vertically aligned (~1.4×)'
                                    : zh ? 'log₂(LR) · 最优点随宽度显著左移 (~3.6×)' : 'log₂(LR) · Optima drift leftward (~3.6×)',
                                gx + gw * 0.5,
                                gy + gh + 18
                            );
                            ctx.restore();
                        }

                        drawTransferPanel(
                            leftRect,
                            zh ? 'MuonW / AdamW：最优 LR 随宽度漂移' : 'MuonW / AdamW: Optimal LR Drifts with Width',
                            false
                        );
                        drawTransferPanel(
                            rightRect,
                            zh ? 'MuonH / AdamH：跨宽度最优 LR 准零漂移' : 'MuonH / AdamH: Near-Zero Optimal LR Drift',
                            true
                        );

                        const curMaxD = WIDTHS[activeCount - 1];
                        return [
                            { label: zh ? '扫描隐藏层宽度 d' : 'Swept Hidden Width d', val: `128 → ${curMaxD}` },
                            { label: zh ? 'MuonW 最优 LR 漂移' : 'MuonW Optimal LR Drift', val: '3.6× (需重搜)', cls: 'is-amber' },
                            { label: zh ? 'MuonH 最优 LR 漂移' : 'MuonH Optimal LR Drift', val: '1.35× (直接迁移)', cls: 'is-blue' },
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
                <div class="story-ctrl-right">
                    <label class="story-param" hidden>
                        <span class="story-param-label"></span>
                        <input type="range" class="story-param-slider">
                        <span class="story-param-val"></span>
                    </label>
                    <button type="button" class="story-btn" data-act="replay">${ICON_REPLAY}<span>${zh ? '重播本幕' : 'Replay'}</span></button>
                </div>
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
        const paramWrap = container.querySelector('.story-param');
        const paramLabel = container.querySelector('.story-param-label');
        const paramSlider = container.querySelector('.story-param-slider');
        const paramVal = container.querySelector('.story-param-val');

        // Build DOM stage for Hybrid Architecture Act (Scene 4)
        let domRefs = null;
        if (story.modules) {
            const mh = story.memHeaders;
            const modsHtml = story.modules
                .map(
                    (m, idx) => `
                    <button type="button" class="story-mod-btn ${m.isBlue ? 'is-blue' : 'is-amber'}" data-mod="${idx}">
                        <span class="story-mod-pulse"></span>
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
                    <p class="story-arch-label">${zh ? '优化器状态显存占用对比（每参数）' : 'Optimizer State Memory Footprint (Per Param)'}</p>
                    <div class="story-mem-item">
                        <div class="story-mem-caption"><span>${mh.adamLeft}</span><span class="story-mem-tag is-amber">${mh.adamRight}</span></div>
                        <div class="story-mem-track">
                            <div class="story-mem-bar is-amber" data-bar="adamM"></div>
                            <div class="story-mem-bar is-amber-2" data-bar="adamV"></div>
                        </div>
                    </div>
                    <div class="story-mem-item">
                        <div class="story-mem-caption"><span>${mh.muonLeft}</span><span class="story-mem-tag is-blue">${mh.muonRight}</span></div>
                        <div class="story-mem-track">
                            <div class="story-mem-bar is-blue" data-bar="muonB"></div>
                        </div>
                    </div>
                    <div class="story-formula-card">
                        <p class="story-formula-title"></p>
                        <p class="story-formula-code"></p>
                        <p class="story-formula-desc"></p>
                    </div>
                </div>
            `;

            const modBtns = Array.from(archWrap.querySelectorAll('.story-mod-btn'));
            const barAdamM = archWrap.querySelector('[data-bar="adamM"]');
            const barAdamV = archWrap.querySelector('[data-bar="adamV"]');
            const barMuonB = archWrap.querySelector('[data-bar="muonB"]');
            const fTitle = archWrap.querySelector('.story-formula-title');
            const fCode = archWrap.querySelector('.story-formula-code');
            const fDesc = archWrap.querySelector('.story-formula-desc');

            modBtns.forEach((btn, idx) => {
                btn.addEventListener('click', () => {
                    story.selectMod(idx);
                    renderFrame();
                });
            });

            domRefs = {
                resetBars() {
                    barAdamM.style.width = '0%';
                    barAdamV.style.width = '0%';
                    barMuonB.style.width = '0%';
                },
                syncSelected(selIdx, pulseIdx) {
                    barAdamM.style.width = '49.5%';
                    barAdamV.style.width = '49.5%';
                    barMuonB.style.width = '49.5%';
                    modBtns.forEach((b, i) => {
                        b.classList.toggle('is-active', i === selIdx);
                        b.classList.toggle('is-pulsing', i === pulseIdx);
                    });
                    const mod = story.modules[selIdx];
                    fTitle.textContent = mod.fTitle;
                    fCode.textContent = mod.fCode;
                    fCode.classList.toggle('is-amber', !mod.isBlue);
                    fDesc.textContent = mod.fDesc;
                },
            };
        }

        let actIdx = 0;
        let actProg = prefersReduced ? 1 : 0;
        let playing = !prefersReduced;
        let inViewport = false;
        let rafId = 0;
        let lastTs = 0;

        const hooks = {
            syncParam(val) {
                const act = story.acts[actIdx];
                if (!act.param) return;
                paramSlider.value = String(val);
                paramVal.textContent = act.param.format(val);
            },
        };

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

            if (act.param) {
                paramWrap.hidden = false;
                paramLabel.textContent = act.param.label;
                paramSlider.min = String(act.param.min);
                paramSlider.max = String(act.param.max);
                paramSlider.step = String(act.param.step);
                const curV = act.param.getValue();
                paramSlider.value = String(curV);
                paramVal.textContent = act.param.format(curV);
            } else {
                paramWrap.hidden = true;
            }

            const isDom = !!act.isDomArch;
            canvas.hidden = isDom;
            archWrap.hidden = !isDom;
            canvas.classList.toggle('is-interactive', !!act.interactive);
            canvas.style.cursor = '';

            if (isDom && domRefs) {
                domRefs.resetBars();
                window.requestAnimationFrame(() => renderFrame());
            }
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
                kpis = act.render(ctx, w, h, actProg, pal, hooks);
            }

            if (kpis) {
                for (let i = 0; i < 3; i++) {
                    if (kpis[i]) {
                        kpiLabels[i].textContent = kpis[i].label;
                        kpiVals[i].textContent = kpis[i].val;
                        kpiVals[i].classList.toggle('is-blue', kpis[i].cls === 'is-blue');
                        kpiVals[i].classList.toggle('is-amber', kpis[i].cls === 'is-amber');
                    }
                }
            }
        }

        function goToAct(newIdx, startFromZero, autoPlay) {
            actIdx = ((newIdx % numActs) + numActs) % numActs;
            actProg = startFromZero ? 0 : 1;
            if (story.onActEnter) story.onActEnter(actIdx);
            if (autoPlay !== undefined) playing = autoPlay;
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
                    if (story.onActEnter) story.onActEnter(actIdx);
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
                if (actProg >= 0.999) {
                    if (actIdx === numActs - 1) actIdx = 0;
                    actProg = 0;
                    if (story.onActEnter) story.onActEnter(actIdx);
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

        prevBtn.addEventListener('click', () => goToAct(actIdx - 1, true, true));
        nextBtn.addEventListener('click', () => goToAct(actIdx + 1, true, true));
        replayBtn.addEventListener('click', () => goToAct(actIdx, true, true));

        tabBtns.forEach((btn, idx) => {
            btn.addEventListener('click', () => goToAct(idx, true, true));
        });
        segBtns.forEach((btn, idx) => {
            btn.addEventListener('click', () => goToAct(idx, true, true));
        });

        paramSlider.addEventListener('input', () => {
            const act = story.acts[actIdx];
            if (!act.param) return;
            const val = Number(paramSlider.value);
            paramVal.textContent = act.param.format(val);
            const mode = act.param.onInput(val);
            if (mode === 'pause-redraw') {
                playing = false;
                syncPlayBtn();
                renderFrame();
            } else if (mode === 'replay') {
                actProg = 0;
                playing = true;
                syncPlayBtn();
                renderFrame();
                ensureLoop();
            } else {
                renderFrame();
            }
        });

        canvas.addEventListener('mousemove', (e) => {
            const act = story.acts[actIdx];
            if (!act.onHover) return;
            const rect = canvas.getBoundingClientRect();
            const res = act.onHover(e.clientX - rect.left, e.clientY - rect.top);
            if (res === 'redraw') renderFrame();
        });

        canvas.addEventListener('mouseleave', () => {
            const act = story.acts[actIdx];
            if (!act.onLeave) return;
            const res = act.onLeave();
            if (res === 'redraw') renderFrame();
        });

        canvas.addEventListener('click', (e) => {
            const act = story.acts[actIdx];
            if (!act.onClick) return;
            const rect = canvas.getBoundingClientRect();
            const res = act.onClick(e.clientX - rect.left, e.clientY - rect.top);
            if (res === 'replay') {
                actProg = 0;
                playing = true;
                syncPlayBtn();
                renderFrame();
                ensureLoop();
            } else if (res === 'redraw') {
                renderFrame();
            }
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
        window.addEventListener('resize', () => renderFrame());

        if (story.onActEnter) story.onActEnter(0);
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
