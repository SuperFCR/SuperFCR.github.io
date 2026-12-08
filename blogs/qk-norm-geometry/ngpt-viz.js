// Interactive dual-manifold visualizer for Fig. 3:
// Standard Transformer Euclidean residual drift vs. nGPT hypersphere LERP + Retraction.
// Zero external dependencies; follows site light/dark theme via documentElement.dataset.theme.
(() => {
    const TARGET_DEGS = [48, 66, 82, 98, 114, 130];
    const START_DEG = -18;
    const TOTAL_STEPS = TARGET_DEGS.length;
    const STEP_DURATION = 1.75; // seconds per layer
    const HOLD_AT_END = 2.0;    // pause on Layer 6 before looping
    const DEFAULT_ALPHA = 0.42;

    const COPY = {
        en: {
            headerTitle: 'MANIFOLD TELEMETRY · EUCLIDEAN vs. HYPERSPHERE',
            euclTitle: '(a) Standard Transformer · Euclidean',
            ngptTitle: '(b) nGPT · Hypersphere S<sup>d−1</sup>',
            driftBadge: 'NORM DRIFT',
            lockBadge: 'LOCKED ‖h‖₂ = 1',
            phaseIdle: (l) => `LAYER ${l} / ${TOTAL_STEPS} · READY`,
            phaseLerp: (l) => `L${l} · PHASE 1 · LERP CHORD`,
            phaseRetract: (l) => `L${l} · PHASE 2 · RETRACTION → S^(d−1)`,
            phaseDone: (l) => `L${l} / ${TOTAL_STEPS} · LOCKED`,
            play: 'Play',
            pause: 'Pause',
            step: 'Step +1',
            reset: 'Reset',
            alphaLabel: 'Step α',
            normKey: 'State Norm ‖h‖₂',
            dThetaKey: 'Angular Step Δθ',
            chordKey: 'LERP ‖h̃‖₂ → 1',
            layerTip: (i) => `Jump to Layer ${i}`,
            unitRing: '‖x‖₂ = 1',
            slerpLegend: 'SLERP',
            retractLabel: 'Norm(·)',
            lerpLabel: 'h̃',
            driftTag: 'r=',
        },
        zh: {
            headerTitle: '流形轨迹观测 · 欧氏累加 vs. 超球面测地线',
            euclTitle: '(a) 标准 Transformer · 欧氏空间',
            ngptTitle: '(b) nGPT · 单位超球面 S<sup>d−1</sup>',
            driftBadge: '模长外漂',
            lockBadge: '锁定 ‖h‖₂ = 1',
            phaseIdle: (l) => `第 ${l} / ${TOTAL_STEPS} 层 · 就绪`,
            phaseLerp: (l) => `L${l} · 第 1 拍 · LERP 沿弦移动`,
            phaseRetract: (l) => `L${l} · 第 2 拍 · 球面投影回弹`,
            phaseDone: (l) => `L${l} / ${TOTAL_STEPS} · 单位范数锁定`,
            play: '播放',
            pause: '暂停',
            step: '单步 +1',
            reset: '重置',
            alphaLabel: '步长 α',
            normKey: '隐状态模长 ‖h‖₂',
            dThetaKey: '本步转角 Δθ',
            chordKey: '弦点 ‖h̃‖₂ → 1',
            layerTip: (i) => `跳至第 ${i} 层`,
            unitRing: '‖x‖₂ = 1',
            slerpLegend: 'SLERP',
            retractLabel: 'Norm(·)',
            lerpLabel: 'h̃',
            driftTag: 'r=',
        }
    };

    const PLAY_SVG = '<svg width="11" height="11" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><path d="M2.5 1.8L10.2 6L2.5 10.2Z"/></svg>';
    const PAUSE_SVG = '<svg width="11" height="11" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><rect x="2.2" y="1.8" width="2.6" height="8.4" rx="0.6"/><rect x="7.2" y="1.8" width="2.6" height="8.4" rx="0.6"/></svg>';

    const rad = (deg) => (deg * Math.PI) / 180;
    const deg = (r) => (r * 180) / Math.PI;
    const hypot = (v) => Math.hypot(v[0], v[1]);
    const norm = (v) => {
        const r = hypot(v) || 1;
        return [v[0] / r, v[1] / r];
    };
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
    const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
    const lerpVec = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    const angleBetween = (a, b) => {
        const denom = hypot(a) * hypot(b);
        if (!denom) return 0;
        return Math.acos(clamp(dot(a, b) / denom, -1, 1));
    };
    const slerpVec = (a, b, t) => {
        const theta = angleBetween(a, b);
        if (theta < 1e-5) return a.slice();
        const s = Math.sin(theta);
        const w1 = Math.sin((1 - t) * theta) / s;
        const w2 = Math.sin(t * theta) / s;
        return [w1 * a[0] + w2 * b[0], w1 * a[1] + w2 * b[1]];
    };
    const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
    const easeInOutCubic = (t) => {
        const x = clamp(t, 0, 1);
        return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    };

    function computeTrajectory(alpha) {
        const start = [Math.cos(rad(START_DEG)), Math.sin(rad(START_DEG))];
        const eucl = [{ v: start, r: 1, dTheta: 0, ha: null, delta: null }];
        const ngpt = [{ v: start, lerpV: start, lerpR: 1, slerpV: start, dTheta: 0, ha: null }];
        const euclScale = alpha * 1.45;

        for (let i = 0; i < TOTAL_STEPS; i++) {
            const a = rad(TARGET_DEGS[i]);
            const ha = [Math.cos(a), Math.sin(a)];

            // Euclidean residual addition
            const prevE = eucl[i].v;
            const delta = [euclScale * ha[0], euclScale * ha[1]];
            const nextE = [prevE[0] + delta[0], prevE[1] + delta[1]];
            eucl.push({
                v: nextE,
                r: hypot(nextE),
                dTheta: deg(angleBetween(prevE, nextE)),
                ha,
                delta,
            });

            // nGPT LERP + Spherical Retraction
            const prevN = ngpt[i].v;
            const lerpV = lerpVec(prevN, ha, alpha);
            const lerpR = hypot(lerpV);
            const nextN = norm(lerpV);
            const slerpV = slerpVec(prevN, ha, alpha);
            ngpt.push({
                v: nextN,
                lerpV,
                lerpR,
                slerpV,
                dTheta: deg(angleBetween(prevN, nextN)),
                ha,
            });
        }
        return { eucl, ngpt };
    }

    function getPalette() {
        const dark = document.documentElement.dataset.theme === 'dark';
        if (dark) {
            return {
                dark: true,
                bgInner: '#151a27',
                bgOuter: '#0d1017',
                grid: 'rgba(130, 173, 217, 0.11)',
                gridMajor: 'rgba(130, 173, 217, 0.22)',
                reticle: 'rgba(130, 173, 217, 0.34)',
                axisText: 'rgba(176, 198, 224, 0.52)',
                primary: '#82add9',
                primarySoft: 'rgba(130, 173, 217, 0.28)',
                primaryTrail: 'rgba(130, 173, 217, 0.45)',
                drift: '#e3a764',
                driftGlow: 'rgba(227, 167, 100, 0.34)',
                driftWedge: 'rgba(227, 167, 100, 0.17)',
                driftRingHot: 'rgba(227, 167, 100, 0.36)',
                lock: '#68cfa7',
                lockGlow: 'rgba(104, 207, 167, 0.32)',
                lockArc: 'rgba(104, 207, 167, 0.88)',
                lockFill: 'rgba(104, 207, 167, 0.055)',
                target: '#a7c4e4',
                chord: 'rgba(227, 167, 100, 0.65)',
                slerp: '#b9a4e8',
                labelBg: 'rgba(14, 17, 24, 0.78)',
                ink: '#efede8',
                muted: '#8f96a6',
            };
        }
        return {
            dark: false,
            bgInner: '#fdfcf8',
            bgOuter: '#f2efe6',
            grid: 'rgba(31, 78, 121, 0.085)',
            gridMajor: 'rgba(31, 78, 121, 0.18)',
            reticle: 'rgba(31, 78, 121, 0.32)',
            axisText: 'rgba(31, 78, 121, 0.56)',
            primary: '#1f4e79',
            primarySoft: 'rgba(31, 78, 121, 0.22)',
            primaryTrail: 'rgba(31, 78, 121, 0.42)',
            drift: '#c2410c',
            driftGlow: 'rgba(194, 65, 12, 0.22)',
            driftWedge: 'rgba(194, 65, 12, 0.13)',
            driftRingHot: 'rgba(194, 65, 12, 0.34)',
            lock: '#0f766e',
            lockGlow: 'rgba(15, 118, 110, 0.24)',
            lockArc: 'rgba(15, 118, 110, 0.88)',
            lockFill: 'rgba(15, 118, 110, 0.05)',
            target: '#355c7d',
            chord: 'rgba(194, 65, 12, 0.55)',
            slerp: '#5b4b8a',
            labelBg: 'rgba(251, 250, 246, 0.86)',
            ink: '#141923',
            muted: '#5f6775',
        };
    }

    function drawArrow(ctx, x1, y1, x2, y2, color, width, headLen = 8, glow = null) {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const len = Math.hypot(dx, dy);
        if (len < 1.5) return;
        const ang = Math.atan2(dy, dx);
        const h = Math.min(headLen, len * 0.45);

        ctx.save();
        if (glow) {
            ctx.shadowColor = glow;
            ctx.shadowBlur = 10;
        }
        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.lineWidth = width;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2 - Math.cos(ang) * (h * 0.72), y2 - Math.sin(ang) * (h * 0.72));
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(x2, y2);
        ctx.lineTo(x2 - h * Math.cos(ang - 0.42), y2 - h * Math.sin(ang - 0.42));
        ctx.lineTo(x2 - h * Math.cos(ang + 0.42), y2 - h * Math.sin(ang + 0.42));
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }

    function drawTag(ctx, text, x, y, color, bg, align = 'center', font = '600 11px ui-monospace, SFMono-Regular, Consolas, monospace') {
        ctx.save();
        ctx.font = font;
        const w = ctx.measureText(text).width;
        const padX = 5;
        const h = 16;
        let rx = x - w / 2 - padX;
        if (align === 'left') rx = x - padX;
        if (align === 'right') rx = x - w - padX;
        const ry = y - h / 2;

        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.roundRect(rx, ry, w + padX * 2, h, 4);
        ctx.fill();

        ctx.fillStyle = color;
        ctx.textAlign = align;
        ctx.textBaseline = 'middle';
        ctx.fillText(text, x, y + 0.5);
        ctx.restore();
    }

    function drawObservatoryFrame(ctx, W, H, cx, cy, pal) {
        const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, Math.max(W, H) * 0.85);
        grad.addColorStop(0, pal.bgInner);
        grad.addColorStop(1, pal.bgOuter);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);

        // Subtle optical corner brackets
        const m = 10;
        const b = 8;
        ctx.save();
        ctx.strokeStyle = pal.reticle;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(m, m + b); ctx.lineTo(m, m); ctx.lineTo(m + b, m);
        ctx.moveTo(W - m - b, m); ctx.lineTo(W - m, m); ctx.lineTo(W - m, m + b);
        ctx.moveTo(m, H - m - b); ctx.lineTo(m, H - m); ctx.lineTo(m + b, H - m);
        ctx.moveTo(W - m - b, H - m); ctx.lineTo(W - m, H - m); ctx.lineTo(W - m, H - m - b);
        ctx.stroke();
        ctx.restore();
    }

    function drawEuclideanPanel(ctx, W, H, traj, stepIdx, progress, pal, labels) {
        const cx = W * 0.23;
        const cy = H * 0.79;
        const maxR = traj.eucl[TOTAL_STEPS].r;
        const scale = Math.min((W * 0.70) / Math.max(2.9, maxR * 1.04), (H * 0.69) / Math.max(2.9, maxR * 1.04));

        drawObservatoryFrame(ctx, W, H, cx, cy, pal);

        const toXY = (v) => [cx + v[0] * scale, cy - v[1] * scale];

        // Current interpolated state
        let activeLayer = stepIdx;
        let curVec = traj.eucl[0].v;
        let prevVec = traj.eucl[0].v;
        let stepEased = 0;
        if (stepIdx > 0) {
            prevVec = traj.eucl[stepIdx - 1].v;
            stepEased = easeOutCubic(Math.min(progress / 0.78, 1));
            curVec = lerpVec(prevVec, traj.eucl[stepIdx].v, stepEased);
        }
        const curR = hypot(curVec);

        // Radial spokes & axes
        ctx.save();
        ctx.strokeStyle = pal.grid;
        ctx.lineWidth = 1;
        for (let a = -30; a <= 120; a += 30) {
            const ar = rad(a);
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(cx + Math.cos(ar) * scale * (Math.ceil(maxR) + 0.35), cy - Math.sin(ar) * scale * (Math.ceil(maxR) + 0.35));
            ctx.stroke();
        }
        // Main X/Y hairline axes
        ctx.strokeStyle = pal.gridMajor;
        ctx.beginPath();
        ctx.moveTo(cx - 26, cy);
        ctx.lineTo(W - 14, cy);
        ctx.moveTo(cx, cy + 22);
        ctx.lineTo(cx, 14);
        ctx.stroke();

        // Concentric drift rings r = 1, 2, 3, (4)
        const maxRing = Math.max(3, Math.ceil(maxR));
        for (let r = 1; r <= maxRing; r++) {
            const rr = r * scale;
            const crossed = curR >= r - 0.02 && r > 1;
            ctx.save();
            ctx.beginPath();
            ctx.arc(cx, cy, rr, -rad(108), rad(28), false);
            if (r === 1) {
                ctx.strokeStyle = pal.primarySoft;
                ctx.lineWidth = 1.4;
                ctx.setLineDash([4, 3]);
            } else {
                ctx.strokeStyle = crossed ? pal.driftRingHot : pal.grid;
                ctx.lineWidth = crossed ? 1.25 : 1;
                ctx.setLineDash([3, 4]);
            }
            ctx.stroke();
            ctx.restore();

            // Ring radius label along upper-left arc
            const lx = cx - 4;
            const ly = cy - rr;
            if (ly > 18) {
                ctx.font = '500 10px ui-monospace, SFMono-Regular, Consolas, monospace';
                ctx.fillStyle = crossed ? pal.drift : pal.axisText;
                ctx.textAlign = 'right';
                ctx.textBaseline = 'middle';
                ctx.fillText(`r=${r}`, lx - 4, ly);
            }
        }
        ctx.restore();

        // Active angular wedge Δθ between prevVec and curVec
        if (activeLayer > 0 && stepEased > 0.02) {
            const aPrev = Math.atan2(prevVec[1], prevVec[0]);
            const aCur = Math.atan2(curVec[1], curVec[0]);
            const wedgeR = Math.min(hypot(prevVec) * scale * 0.52, 62);
            ctx.save();
            ctx.fillStyle = pal.driftWedge;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.arc(cx, cy, wedgeR, -aPrev, -aCur, true);
            ctx.closePath();
            ctx.fill();

            ctx.strokeStyle = pal.drift;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.arc(cx, cy, wedgeR, -aPrev, -aCur, true);
            ctx.stroke();

            // Δθ label near mid-angle (only when clear of tip)
            const aMid = (aPrev + aCur) / 2;
            const dAng = deg(angleBetween(prevVec, curVec));
            if (dAng > 6.5 && hypot(prevVec) * scale > 44) {
                const tx = cx + Math.cos(aMid) * (wedgeR + 24);
                const ty = cy - Math.sin(aMid) * (wedgeR + 24);
                drawTag(ctx, `Δθ ${dAng.toFixed(1)}°`, clamp(tx, 46, W - 46), clamp(ty, 22, H - 18), pal.drift, pal.labelBg);
            }
            ctx.restore();
        }

        // Historical trajectory polyline & step nodes
        ctx.save();
        ctx.strokeStyle = pal.primaryTrail;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        const p0 = toXY(traj.eucl[0].v);
        ctx.moveTo(p0[0], p0[1]);
        const doneCount = Math.max(0, activeLayer - 1);
        for (let i = 1; i <= doneCount; i++) {
            const pt = toXY(traj.eucl[i].v);
            ctx.lineTo(pt[0], pt[1]);
        }
        ctx.stroke();

        // Past rays (subtle) & nodes
        for (let i = 0; i <= doneCount; i++) {
            const pt = toXY(traj.eucl[i].v);
            ctx.fillStyle = i === 0 ? pal.primary : pal.primaryTrail;
            ctx.beginPath();
            ctx.arc(pt[0], pt[1], i === 0 ? 3.5 : 2.8, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();

        // Previous ray ghost + active residual vector h_A + new state vector
        const [px, py] = toXY(prevVec);
        const [nx, ny] = toXY(curVec);

        if (activeLayer > 0) {
            // Dashed previous ray
            ctx.save();
            ctx.strokeStyle = pal.primarySoft;
            ctx.lineWidth = 1.3;
            ctx.setLineDash([4, 3]);
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(px, py);
            ctx.stroke();
            ctx.restore();

            // Residual step vector h_A tip-to-tail
            drawArrow(ctx, px, py, nx, ny, pal.primary, 1.8, 7);

            // Resulting vector h + h_A from origin (drifting outward)
            drawArrow(ctx, cx, cy, nx, ny, pal.drift, 2.5, 9, pal.driftGlow);

            // Glowing beacon at tip
            ctx.save();
            ctx.fillStyle = pal.driftGlow;
            ctx.beginPath();
            ctx.arc(nx, ny, 7.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = pal.drift;
            ctx.beginPath();
            ctx.arc(nx, ny, 3.6, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            // Compact tip label
            const tipAng = Math.atan2(curVec[1], curVec[0]);
            const lx = clamp(nx + Math.cos(tipAng) * 14 + 6, 48, W - 52);
            const ly = clamp(ny - Math.sin(tipAng) * 14 - 8, 18, H - 20);
            drawTag(ctx, `h${activeLayer} (${labels.driftTag}${curR.toFixed(2)})`, lx, ly, pal.drift, pal.labelBg, nx > W * 0.62 ? 'right' : 'left');
        } else {
            drawArrow(ctx, cx, cy, nx, ny, pal.primary, 2.4, 9);
            drawTag(ctx, 'h0 (r=1.00)', clamp(nx + 10, 42, W - 44), clamp(ny - 12, 18, H - 18), pal.primary, pal.labelBg, 'left');
        }

        // Origin marker
        ctx.fillStyle = pal.ink;
        ctx.beginPath();
        ctx.arc(cx, cy, 3, 0, Math.PI * 2);
        ctx.fill();

        return {
            norm: curR,
            dTheta: activeLayer > 0 ? deg(angleBetween(prevVec, curVec)) : 0,
        };
    }

    function drawSpherePanel(ctx, W, H, traj, stepIdx, progress, pal, labels) {
        const cx = W * 0.50;
        const cy = H * 0.53;
        const R = Math.min(W, H) * 0.365;

        drawObservatoryFrame(ctx, W, H, cx, cy, pal);

        const toXY = (v) => [cx + v[0] * R, cy - v[1] * R];

        // Polar degree spokes
        ctx.save();
        ctx.strokeStyle = pal.grid;
        ctx.lineWidth = 1;
        for (let a = 0; a < 360; a += 30) {
            const ar = rad(a);
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(ar) * (R * 0.16), cy - Math.sin(ar) * (R * 0.16));
            ctx.lineTo(cx + Math.cos(ar) * (R * 1.12), cy - Math.sin(ar) * (R * 1.12));
            ctx.stroke();
        }
        // Subtle interior fill of unit sphere
        ctx.fillStyle = pal.lockFill;
        ctx.beginPath();
        ctx.arc(cx, cy, R, 0, Math.PI * 2);
        ctx.fill();

        // Outer faint orbital halo ring
        ctx.strokeStyle = pal.grid;
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 5]);
        ctx.beginPath();
        ctx.arc(cx, cy, R + 8, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Glowing Unit Hypersphere S^(d-1)
        ctx.shadowColor = pal.lockGlow;
        ctx.shadowBlur = pal.dark ? 14 : 6;
        ctx.strokeStyle = pal.lock;
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.arc(cx, cy, R, 0, Math.PI * 2);
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Tick marks every 15 deg along unit circle
        ctx.strokeStyle = pal.gridMajor;
        ctx.lineWidth = 1;
        for (let a = 0; a < 360; a += 15) {
            const ar = rad(a);
            const len = a % 45 === 0 ? 5 : 2.5;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(ar) * (R - len), cy - Math.sin(ar) * (R - len));
            ctx.lineTo(cx + Math.cos(ar) * R, cy - Math.sin(ar) * R);
            ctx.stroke();
        }
        ctx.restore();

        // Unit sphere tag at bottom-left
        drawTag(ctx, labels.unitRing, cx - R * 0.78, cy + R * 0.88, pal.lock, pal.labelBg);

        // Traversed geodesic arc along S^(d-1)
        const doneCount = Math.max(0, stepIdx - 1);
        const startAng = Math.atan2(traj.ngpt[0].v[1], traj.ngpt[0].v[0]);
        if (doneCount > 0) {
            const endDoneAng = Math.atan2(traj.ngpt[doneCount].v[1], traj.ngpt[doneCount].v[0]);
            ctx.save();
            ctx.strokeStyle = pal.lockArc;
            ctx.lineWidth = 3.2;
            ctx.shadowColor = pal.lockGlow;
            ctx.shadowBlur = 10;
            ctx.beginPath();
            ctx.arc(cx, cy, R, -startAng, -endDoneAng, true);
            ctx.stroke();
            ctx.restore();
        }

        // Past layer nodes along sphere
        for (let i = 0; i <= doneCount; i++) {
            const [px, py] = toXY(traj.ngpt[i].v);
            ctx.fillStyle = i === 0 ? pal.primary : pal.lock;
            ctx.beginPath();
            ctx.arc(px, py, i === 0 ? 3.5 : 2.7, 0, Math.PI * 2);
            ctx.fill();
        }

        let displayNorm = 1.0;
        let displayLerpR = 1.0;
        let displayDTheta = 0;
        let stage = 'idle';

        if (stepIdx === 0) {
            const [x0, y0] = toXY(traj.ngpt[0].v);
            drawArrow(ctx, cx, cy, x0, y0, pal.primary, 2.4, 9);
            drawTag(ctx, 'h0', clamp(x0 + 14, 24, W - 24), clamp(y0 + 12, 18, H - 18), pal.primary, pal.labelBg);
        } else {
            const prevV = traj.ngpt[stepIdx - 1].v;
            const stepData = traj.ngpt[stepIdx];
            const ha = stepData.ha;
            const lerpV = stepData.lerpV;
            const nextV = stepData.v;
            const slerpV = stepData.slerpV;

            const [px, py] = toXY(prevV);
            const [ax, ay] = toXY(ha);
            const [lx, ly] = toXY(lerpV);
            const [nx, ny] = toXY(nextV);
            const [sx, sy] = toXY(slerpV);

            // Beat 1: LERP chord [0 -> 0.46]
            // Beat 2: Spherical Retraction [0.46 -> 0.88]
            // Dwell: [0.88 -> 1.0]
            const tLerp = easeInOutCubic(progress / 0.46);
            const tRetract = progress <= 0.46 ? 0 : easeOutCubic((progress - 0.46) / 0.42);
            stage = progress < 0.46 ? 'lerp' : (progress < 0.90 ? 'retract' : 'done');

            // Subtle previous vector ray
            ctx.save();
            ctx.strokeStyle = pal.primarySoft;
            ctx.lineWidth = 1.3;
            ctx.setLineDash([4, 3]);
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(px, py);
            ctx.stroke();

            // Target attention vector h_A on sphere
            ctx.strokeStyle = pal.gridMajor;
            ctx.lineWidth = 1.2;
            ctx.setLineDash([3, 3]);
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(ax, ay);
            ctx.stroke();
            ctx.setLineDash([]);

            // Target reticle diamond at h_A
            ctx.strokeStyle = pal.target;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(ax, ay - 5); ctx.lineTo(ax + 5, ay);
            ctx.lineTo(ax, ay + 5); ctx.lineTo(ax - 5, ay);
            ctx.closePath();
            ctx.stroke();

            // LERP chord line connecting h_{l-1} -> h_A
            ctx.strokeStyle = pal.chord;
            ctx.lineWidth = 1.4;
            ctx.setLineDash([4, 3]);
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(ax, ay);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();

            // Label h_A outside sphere
            const haAng = Math.atan2(ha[1], ha[0]);
            drawTag(
                ctx,
                `hA`,
                clamp(cx + Math.cos(haAng) * (R + 20), 24, W - 24),
                clamp(cy - Math.sin(haAng) * (R + 18), 18, H - 18),
                pal.target,
                pal.labelBg
            );

            // Exact SLERP reference diamond on arc
            ctx.save();
            ctx.strokeStyle = pal.slerp;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(sx, sy - 4); ctx.lineTo(sx + 4, sy);
            ctx.lineTo(sx, sy + 4); ctx.lineTo(sx - 4, sy);
            ctx.closePath();
            ctx.stroke();
            ctx.restore();

            if (progress <= 0.46) {
                // Phase 1: gliding along the LERP chord inside the sphere
                const curV = lerpVec(prevV, lerpV, tLerp);
                const [ux, uy] = toXY(curV);
                displayNorm = hypot(curV);
                displayLerpR = displayNorm;
                displayDTheta = deg(angleBetween(prevV, curV));

                // Highlight chord segment traversed so far
                ctx.save();
                ctx.strokeStyle = pal.drift;
                ctx.lineWidth = 2.4;
                ctx.shadowColor = pal.driftGlow;
                ctx.shadowBlur = 8;
                ctx.beginPath();
                ctx.moveTo(px, py);
                ctx.lineTo(ux, uy);
                ctx.stroke();
                ctx.restore();

                // State vector inside sphere
                drawArrow(ctx, cx, cy, ux, uy, pal.drift, 2.2, 8, pal.driftGlow);

                ctx.fillStyle = pal.drift;
                ctx.beginPath();
                ctx.arc(ux, uy, 3.8, 0, Math.PI * 2);
                ctx.fill();

                if (tLerp > 0.35) {
                    drawTag(ctx, `${labels.lerpLabel} ${displayNorm.toFixed(2)}`, clamp(ux, 48, W - 48), clamp(uy + 16, 18, H - 18), pal.drift, pal.labelBg);
                }
            } else {
                // Phase 2: radial retraction beam from h̃ outward onto S^(d-1)
                const curV = lerpVec(lerpV, nextV, tRetract);
                const [ux, uy] = toXY(curV);
                displayNorm = hypot(curV);
                displayLerpR = stepData.lerpR;
                displayDTheta = stepData.dTheta * tRetract;

                // Keep chord segment & h̃ marker visible
                ctx.save();
                ctx.strokeStyle = pal.drift;
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.moveTo(px, py);
                ctx.lineTo(lx, ly);
                ctx.stroke();
                ctx.fillStyle = pal.drift;
                ctx.beginPath();
                ctx.arc(lx, ly, 3.2, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();

                // Active geodesic arc sweeping along unit sphere
                const aPrev = Math.atan2(prevV[1], prevV[0]);
                const aNext = Math.atan2(nextV[1], nextV[0]);
                const aSweep = aPrev + (aNext - aPrev) * tRetract;
                ctx.save();
                ctx.strokeStyle = pal.lockArc;
                ctx.lineWidth = 3.5;
                ctx.shadowColor = pal.lockGlow;
                ctx.shadowBlur = 12;
                ctx.beginPath();
                ctx.arc(cx, cy, R, -aPrev, -aSweep, true);
                ctx.stroke();
                ctx.restore();

                // Radial retraction projection ray from origin -> h̃ -> current retracted point
                drawArrow(ctx, cx, cy, ux, uy, pal.lock, 2.5, 9, pal.lockGlow);

                // Extra crisp retraction segment highlight from h̃ -> ux
                ctx.save();
                ctx.strokeStyle = pal.drift;
                ctx.lineWidth = 2.0;
                ctx.beginPath();
                ctx.moveTo(lx, ly);
                ctx.lineTo(ux, uy);
                ctx.stroke();
                ctx.restore();

                // Lock-on ripple pulse when snapping onto S^(d-1)
                if (tRetract > 0.72) {
                    const ripT = (tRetract - 0.72) / 0.28;
                    ctx.save();
                    ctx.strokeStyle = pal.lock;
                    ctx.globalAlpha = Math.max(0, (1 - ripT) * 0.75);
                    ctx.lineWidth = 1.6;
                    ctx.beginPath();
                    ctx.arc(nx, ny, 4 + ripT * 14, 0, Math.PI * 2);
                    ctx.stroke();
                    ctx.restore();
                }

                // Glowing locked state node
                ctx.save();
                ctx.fillStyle = pal.lockGlow;
                ctx.beginPath();
                ctx.arc(ux, uy, 7.5, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = pal.lock;
                ctx.beginPath();
                ctx.arc(ux, uy, 3.8, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();

                const nAng = Math.atan2(nextV[1], nextV[0]);
                drawTag(
                    ctx,
                    tRetract > 0.85 ? `h${stepIdx} (1.00)` : labels.retractLabel,
                    clamp(cx + Math.cos(nAng) * (R + 24), 42, W - 42),
                    clamp(cy - Math.sin(nAng) * (R + 20), 18, H - 18),
                    pal.lock,
                    pal.labelBg
                );
            }
        }

        // Also show a compact legend in top-left of sphere viewport for SLERP diamond
        ctx.save();
        const lgX = 24;
        const lgY = 24;
        ctx.strokeStyle = pal.slerp;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(lgX, lgY - 4); ctx.lineTo(lgX + 4, lgY);
        ctx.lineTo(lgX, lgY + 4); ctx.lineTo(lgX - 4, lgY);
        ctx.closePath();
        ctx.stroke();
        ctx.font = '600 10px ui-monospace, SFMono-Regular, Consolas, monospace';
        ctx.fillStyle = pal.slerp;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(labels.slerpLegend, lgX + 8, lgY + 0.5);
        ctx.restore();

        // Origin marker
        ctx.fillStyle = pal.ink;
        ctx.beginPath();
        ctx.arc(cx, cy, 3, 0, Math.PI * 2);
        ctx.fill();

        return {
            norm: displayNorm,
            lerpR: displayLerpR,
            dTheta: displayDTheta,
            stage,
        };
    }

    function mountWidget(root) {
        const lang = root.dataset.lang === 'zh' ? 'zh' : 'en';
        const labels = COPY[lang];
        const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        let alpha = DEFAULT_ALPHA;
        let traj = computeTrajectory(alpha);
        let playing = !reduceMotion;
        let inView = true;
        // Start on Layer 3 completed if reduced-motion, else animate smoothly from Layer 1
        let elapsed = reduceMotion ? STEP_DURATION * 3.82 : 0;
        let lastTs = null;
        let rafId = null;

        root.dataset.playing = String(playing);
        root.innerHTML = `
            <div class="ngpt-head">
                <div class="ngpt-title-wrap">
                    <span class="ngpt-led" aria-hidden="true"></span>
                    <span class="ngpt-title">${labels.headerTitle}</span>
                </div>
                <div class="ngpt-head-right">
                    <span class="ngpt-phase" data-role="phase" data-stage="done">${labels.phaseIdle(0)}</span>
                    <div class="ngpt-pips" role="group" aria-label="Layer selector">
                        ${Array.from({ length: TOTAL_STEPS }, (_, i) =>
                            `<button type="button" class="ngpt-pip" data-pip="${i + 1}" title="${labels.layerTip(i + 1)}" aria-label="${labels.layerTip(i + 1)}"></button>`
                        ).join('')}
                    </div>
                </div>
            </div>
            <div class="ngpt-grid">
                <div class="ngpt-panel ngpt-panel-eucl">
                    <div class="ngpt-panel-head">
                        <span class="ngpt-panel-name">${labels.euclTitle}</span>
                        <span class="ngpt-badge ngpt-badge-drift">${labels.driftBadge}</span>
                    </div>
                    <div class="ngpt-canvas-wrap"><canvas class="ngpt-canvas" data-canvas="eucl"></canvas></div>
                    <div class="ngpt-telemetry">
                        <div class="ngpt-metric">
                            <span class="ngpt-metric-k">${labels.normKey}</span>
                            <span class="ngpt-metric-v is-drift" data-out="eucl-norm">1.00</span>
                        </div>
                        <div class="ngpt-metric">
                            <span class="ngpt-metric-k">${labels.dThetaKey}</span>
                            <span class="ngpt-metric-v" data-out="eucl-theta">0.0°</span>
                        </div>
                    </div>
                </div>
                <div class="ngpt-panel ngpt-panel-sphere">
                    <div class="ngpt-panel-head">
                        <span class="ngpt-panel-name">${labels.ngptTitle}</span>
                        <span class="ngpt-badge ngpt-badge-lock">${labels.lockBadge}</span>
                    </div>
                    <div class="ngpt-canvas-wrap"><canvas class="ngpt-canvas" data-canvas="sphere"></canvas></div>
                    <div class="ngpt-telemetry">
                        <div class="ngpt-metric">
                            <span class="ngpt-metric-k">${labels.normKey}</span>
                            <span class="ngpt-metric-v is-lock" data-out="ngpt-norm">1.00</span>
                        </div>
                        <div class="ngpt-metric">
                            <span class="ngpt-metric-k">${labels.dThetaKey}</span>
                            <span class="ngpt-metric-v" data-out="ngpt-theta">0.0°</span>
                        </div>
                        <div class="ngpt-metric">
                            <span class="ngpt-metric-k">${labels.chordKey}</span>
                            <span class="ngpt-metric-v" data-out="ngpt-lerp">1.00</span>
                        </div>
                    </div>
                </div>
            </div>
            <div class="ngpt-controls">
                <div class="ngpt-btn-group">
                    <button type="button" class="ngpt-btn ngpt-btn-primary" data-act="toggle">${playing ? PAUSE_SVG + labels.pause : PLAY_SVG + labels.play}</button>
                    <button type="button" class="ngpt-btn" data-act="step">${labels.step}</button>
                    <button type="button" class="ngpt-btn" data-act="reset">${labels.reset}</button>
                </div>
                <label class="ngpt-slider-wrap">
                    <span>${labels.alphaLabel}</span>
                    <input class="ngpt-slider" type="range" min="0.20" max="0.70" step="0.02" value="${alpha.toFixed(2)}" data-act="alpha">
                    <span class="ngpt-slider-val" data-out="alpha">α = ${alpha.toFixed(2)}</span>
                </label>
            </div>
        `;

        const cEucl = root.querySelector('[data-canvas="eucl"]');
        const cSphere = root.querySelector('[data-canvas="sphere"]');
        const outEuclNorm = root.querySelector('[data-out="eucl-norm"]');
        const outEuclTheta = root.querySelector('[data-out="eucl-theta"]');
        const outNgptNorm = root.querySelector('[data-out="ngpt-norm"]');
        const outNgptTheta = root.querySelector('[data-out="ngpt-theta"]');
        const outNgptLerp = root.querySelector('[data-out="ngpt-lerp"]');
        const outAlpha = root.querySelector('[data-out="alpha"]');
        const phaseEl = root.querySelector('[data-role="phase"]');
        const toggleBtn = root.querySelector('[data-act="toggle"]');
        const stepBtn = root.querySelector('[data-act="step"]');
        const resetBtn = root.querySelector('[data-act="reset"]');
        const slider = root.querySelector('[data-act="alpha"]');
        const pips = Array.from(root.querySelectorAll('[data-pip]'));

        function sizeCanvas(canvas) {
            const rect = canvas.parentElement.getBoundingClientRect();
            const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
            const w = Math.max(220, Math.round(rect.width));
            const h = Math.max(220, Math.round(rect.height));
            if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
                canvas.width = Math.round(w * dpr);
                canvas.height = Math.round(h * dpr);
            }
            const ctx = canvas.getContext('2d');
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            return { ctx, w, h };
        }

        function currentStepAndProgress() {
            const totalAnim = TOTAL_STEPS * STEP_DURATION;
            if (elapsed <= 0) return { stepIdx: 0, progress: 0 };
            if (elapsed >= totalAnim) return { stepIdx: TOTAL_STEPS, progress: 1 };
            const idx = Math.floor(elapsed / STEP_DURATION) + 1;
            const prog = (elapsed % STEP_DURATION) / STEP_DURATION;
            return { stepIdx: Math.min(idx, TOTAL_STEPS), progress: prog };
        }

        function render() {
            const pal = getPalette();
            const { stepIdx, progress } = currentStepAndProgress();

            const eCan = sizeCanvas(cEucl);
            const sCan = sizeCanvas(cSphere);

            const eStat = drawEuclideanPanel(eCan.ctx, eCan.w, eCan.h, traj, stepIdx, progress, pal, labels);
            const sStat = drawSpherePanel(sCan.ctx, sCan.w, sCan.h, traj, stepIdx, progress, pal, labels);

            outEuclNorm.textContent = eStat.norm.toFixed(2);
            outEuclTheta.textContent = `${eStat.dTheta.toFixed(1)}°`;
            outNgptNorm.textContent = sStat.norm.toFixed(2);
            outNgptTheta.textContent = `${sStat.dTheta.toFixed(1)}°`;
            outNgptLerp.textContent = `${sStat.lerpR.toFixed(2)} → 1.00`;

            if (stepIdx === 0) {
                phaseEl.textContent = labels.phaseIdle(0);
                phaseEl.dataset.stage = 'done';
            } else if (sStat.stage === 'lerp') {
                phaseEl.textContent = labels.phaseLerp(stepIdx);
                phaseEl.dataset.stage = 'lerp';
            } else if (sStat.stage === 'retract') {
                phaseEl.textContent = labels.phaseRetract(stepIdx);
                phaseEl.dataset.stage = 'retract';
            } else {
                phaseEl.textContent = labels.phaseDone(stepIdx);
                phaseEl.dataset.stage = 'done';
            }

            pips.forEach((pip, i) => {
                const layer = i + 1;
                pip.classList.toggle('is-active', layer === stepIdx);
                pip.classList.toggle('is-done', layer < stepIdx);
            });
        }

        function syncPlayButton() {
            root.dataset.playing = String(playing);
            toggleBtn.innerHTML = playing ? (PAUSE_SVG + labels.pause) : (PLAY_SVG + labels.play);
            toggleBtn.setAttribute('aria-pressed', String(playing));
        }

        function tick(ts) {
            if (playing && inView) {
                if (lastTs !== null) {
                    const dt = Math.min(0.05, (ts - lastTs) / 1000);
                    const cycle = TOTAL_STEPS * STEP_DURATION + HOLD_AT_END;
                    elapsed = (elapsed + dt) % cycle;
                }
                lastTs = ts;
                render();
                rafId = requestAnimationFrame(tick);
            } else {
                lastTs = null;
                rafId = null;
            }
        }

        function ensureLoop() {
            if (playing && inView && !rafId) {
                lastTs = null;
                rafId = requestAnimationFrame(tick);
            }
        }

        toggleBtn.addEventListener('click', () => {
            playing = !playing;
            syncPlayButton();
            if (playing) ensureLoop();
            else render();
        });

        stepBtn.addEventListener('click', () => {
            playing = false;
            syncPlayButton();
            const { stepIdx } = currentStepAndProgress();
            const nextLayer = stepIdx >= TOTAL_STEPS ? 1 : stepIdx + 1;
            elapsed = (nextLayer - 1) * STEP_DURATION + STEP_DURATION * 0.96;
            render();
        });

        resetBtn.addEventListener('click', () => {
            elapsed = 0.001;
            playing = true;
            syncPlayButton();
            render();
            ensureLoop();
        });

        slider.addEventListener('input', () => {
            alpha = parseFloat(slider.value);
            outAlpha.textContent = `α = ${alpha.toFixed(2)}`;
            traj = computeTrajectory(alpha);
            render();
        });

        pips.forEach((pip) => {
            pip.addEventListener('click', () => {
                const target = parseInt(pip.dataset.pip, 10);
                playing = false;
                syncPlayButton();
                elapsed = (target - 1) * STEP_DURATION + STEP_DURATION * 0.96;
                render();
            });
        });

        // Re-render crisply when theme toggles or container resizes
        const themeObs = new MutationObserver(() => render());
        themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

        if (typeof ResizeObserver !== 'undefined') {
            const resizeObs = new ResizeObserver(() => render());
            resizeObs.observe(root);
        } else {
            window.addEventListener('resize', render);
        }

        if (typeof IntersectionObserver !== 'undefined') {
            const viewObs = new IntersectionObserver((entries) => {
                inView = entries[0] ? entries[0].isIntersecting : true;
                if (inView) ensureLoop();
            }, { threshold: 0.1 });
            viewObs.observe(root);
        }

        render();
        ensureLoop();
    }

    const init = () => {
        document.querySelectorAll('.ngpt-viz').forEach(mountWidget);
    };
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
