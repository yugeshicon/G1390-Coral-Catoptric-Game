/* ==========================================================================
   Coral Catoptric — Luminous Reef Canvas Renderer
   ========================================================================== */
(function (root) {
  "use strict";

  const CC = (root.CoralCatoptric = root.CoralCatoptric || {});
  const { DIRS, COLORS, PORTAL_COLORS, GATE_COLORS, ZONES, getZoneForLevel } = CC.CONFIG;
  const UI_FONT = '"Segoe UI", system-ui, -apple-system, sans-serif';

  function createRenderer(canvas) {
    const ctx = canvas.getContext("2d");
    let width = 1280;
    let height = 720;
    let dpr = 1;
    let demoOpticsCache = null;
    let layoutKey = "";
    let layout = { cellSize: 72, originX: 0, originY: 0, cols: 7, rows: 5, boardW: 504, boardH: 360 };

    // Seeded ambient entities (deterministic, zero per-frame allocations)
    const bubbles = Array.from({ length: 42 }, (_, i) => ({
      x: ((i * 0.037 + Math.sin(i * 1.9) * 0.05) % 1 + 1) % 1,
      y: (i * 0.067) % 1,
      r: 1.4 + (i % 6) * 1.15,
      speed: 0.011 + (i % 8) * 0.0038,
      drift: 0.45 + (i % 5) * 0.2,
      phase: i * 0.91,
      alpha: 0.12 + (i % 4) * 0.05
    }));

    const motes = Array.from({ length: 30 }, (_, i) => ({
      x: ((i * 0.053 + 0.11) % 1),
      y: ((i * 0.089 + 0.07) % 1),
      r: 1.0 + (i % 3) * 0.7,
      phase: i * 1.37,
      speed: 0.18 + (i % 4) * 0.09
    }));

    const shafts = Array.from({ length: 6 }, (_, i) => ({
      x: 0.1 + i * 0.16,
      w: 0.065 + (i % 3) * 0.03,
      tilt: -0.14 + (i % 2) * 0.04,
      phase: i * 1.15,
      alpha: 0.045 + (i % 3) * 0.02
    }));

    // Graceful background reef fish schools (deterministic, lightweight)
    const fish = Array.from({ length: 14 }, (_, i) => ({
      x: (i * 0.083) % 1,
      y: 0.16 + ((i * 0.173) % 0.66),
      dir: i % 3 === 0 ? -1 : 1,
      speed: 0.014 + (i % 5) * 0.0045,
      size: 6 + (i % 4) * 2.2,
      phase: i * 1.27,
      hue: i % 3 === 0 ? "rgba(255, 168, 152, 0.34)" : (i % 3 === 1 ? "rgba(130, 236, 244, 0.3)" : "rgba(255, 224, 150, 0.32)")
    }));

    // Shimmering golden sunlit dust flecks moving through the water column
    const flecks = Array.from({ length: 28 }, (_, i) => ({
      x: ((i * 0.047 + 0.09) % 1),
      y: ((i * 0.071 + 0.05) % 1),
      r: 0.9 + (i % 3) * 0.75,
      speedY: 0.005 + (i % 5) * 0.0022,
      phase: i * 1.53
    }));

    // Distant tranquil jellyfish silhouettes in outer water
    const jellies = [
      { x: 0.11, y: 0.28, r: 16, phase: 0.4, tint: "rgba(255, 146, 198, 0.24)" },
      { x: 0.89, y: 0.34, r: 19, phase: 2.3, tint: "rgba(86, 236, 255, 0.22)" }
    ];

    function resize() {
      dpr = Math.min(root.devicePixelRatio || 1, 2);
      width = root.innerWidth;
      height = root.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = width + "px";
      canvas.style.height = height + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function computeLayout(level, isDemo, hasDock) {
      if (!level) return layout;
      const key = `${width}x${height}:${level.cols}x${level.rows}:${isDemo ? 1 : 0}:${hasDock ? 1 : 0}`;
      if (key === layoutKey) return layout;
      layoutKey = key;
      const topPad = isDemo ? 36 : (width < 1240 ? 118 : 84);
      const bottomPad = isDemo ? 36 : (hasDock ? (width < 820 ? 132 : 126) : (width < 820 ? 86 : 98));
      const sidePad = isDemo ? 32 : (width < 520 ? 16 : 42);
      const availW = Math.max(200, width - sidePad * 2);
      const availH = Math.max(160, height - topPad - bottomPad);
      const maxCell = isDemo ? 110 : 88;
      const cellSize = Math.floor(Math.min(availW / level.cols, availH / level.rows, maxCell));
      const boardW = cellSize * level.cols;
      const boardH = cellSize * level.rows;
      layout = {
        cellSize,
        cols: level.cols,
        rows: level.rows,
        boardW,
        boardH,
        originX: Math.round((width - boardW) * 0.5),
        originY: Math.round(topPad + (availH - boardH) * 0.5)
      };
      return layout;
    }

    function cellCenter(c, r) {
      return {
        x: layout.originX + (c + 0.5) * layout.cellSize,
        y: layout.originY + (r + 0.5) * layout.cellSize
      };
    }

    function roundRectPath(x, y, w, h, r) {
      const rr = Math.min(r, w * 0.5, h * 0.5);
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.arcTo(x + w, y, x + w, y + h, rr);
      ctx.arcTo(x + w, y + h, x, y + h, rr);
      ctx.arcTo(x, y + h, x, y, rr);
      ctx.arcTo(x, y, x + w, y, rr);
      ctx.closePath();
    }

    function drawShapeIcon(x, y, r, shape, color) {
      ctx.save();
      ctx.fillStyle = color;
      ctx.beginPath();
      if (shape === "diamond") {
        ctx.moveTo(x, y - r);
        ctx.lineTo(x + r * 0.85, y);
        ctx.lineTo(x, y + r);
        ctx.lineTo(x - r * 0.85, y);
        ctx.closePath();
      } else if (shape === "star") {
        for (let i = 0; i < 8; i++) {
          const rad = i % 2 === 0 ? r * 1.15 : r * 0.45;
          const a = (i * Math.PI) / 4 - Math.PI / 2;
          if (i === 0) ctx.moveTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
          else ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
        }
        ctx.closePath();
      } else {
        ctx.arc(x, y, r * 0.78, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.restore();
    }

    /* ---------------------- Ocean Backdrop ---------------------- */

    // Animated water current flow streaks (direction driven by Ebb / Flood tide)
    function drawCurrentStreaks(t, tideFlow) {
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineWidth = 1.6;
      const dir = tideFlow >= 0 ? 1 : -1;
      for (let i = 0; i < 12; i++) {
        const y = (0.14 + (i * 0.068)) * height;
        const speed = 0.055 + (i % 4) * 0.015;
        const raw = ((i * 0.13) + t * speed * dir) % 1;
        const x = ((raw + 1) % 1) * (width + 120) - 60;
        const len = 36 + (i % 3) * 20;
        ctx.strokeStyle = dir > 0 ? "rgba(102, 240, 255, 0.12)" : "rgba(255, 168, 206, 0.11)";
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + len * dir, y + Math.sin(t * 2 + i) * 3);
        ctx.stroke();
      }
      ctx.restore();
    }

    function drawBackground(time, reduced, zone, tideFlow) {
      const t = reduced ? 0 : time;
      const z = zone || ZONES.shallows;

      // Pelagic depth gradient tuned to current ocean zone
      const grad = ctx.createLinearGradient(0, 0, 0, height);
      grad.addColorStop(0, z.top);
      grad.addColorStop(0.28, z.mid);
      grad.addColorStop(0.68, z.low);
      grad.addColorStop(1, z.deep);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Sun/surface zenith bloom — rich golden sunlight piercing turquoise water
      const sunGrad = ctx.createRadialGradient(width * 0.5, -height * 0.08, 10, width * 0.5, height * 0.1, width * 0.74);
      sunGrad.addColorStop(0, `rgba(255, 226, 138, ${z.id === "abyss" ? 0.22 : 0.36})`);
      sunGrad.addColorStop(0.32, `rgba(54, 232, 255, ${z.id === "abyss" ? 0.12 : 0.18})`);
      sunGrad.addColorStop(0.62, `rgba(20, 184, 176, 0.08)`);
      sunGrad.addColorStop(1, "rgba(10, 60, 116, 0)");
      ctx.fillStyle = sunGrad;
      ctx.fillRect(0, 0, width, height);

      // Animated golden & cyan surface sunlight god-rays
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (let idx = 0; idx < shafts.length; idx++) {
        const s = shafts[idx];
        const sway = Math.sin(t * 0.35 + s.phase) * 0.035;
        const pulse = 0.78 + Math.sin(t * 0.6 + s.phase * 1.4) * 0.22;
        const topX = (s.x + sway) * width;
        const wTop = s.w * width * 0.65;
        const wBot = s.w * width * 2.35;
        const shift = s.tilt * height;
        const rayGrad = ctx.createLinearGradient(topX, 0, topX + shift, height * 0.88);
        const topCol = idx % 2 === 0 ? "255, 226, 140" : z.rayRgba;
        rayGrad.addColorStop(0, `rgba(${topCol}, ${s.alpha * pulse * 1.25})`);
        rayGrad.addColorStop(0.42, `rgba(${z.rayRgba}, ${s.alpha * pulse * 0.62})`);
        rayGrad.addColorStop(1, "rgba(20, 184, 176, 0)");
        ctx.fillStyle = rayGrad;
        ctx.beginPath();
        ctx.moveTo(topX - wTop * 0.5, 0);
        ctx.lineTo(topX + wTop * 0.5, 0);
        ctx.lineTo(topX + shift + wBot * 0.5, height * 0.9);
        ctx.lineTo(topX + shift - wBot * 0.5, height * 0.9);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Undulating ocean surface shimmer where sunlight breaks through
      drawSurfaceWaves(t, z);

      // Background reef silhouettes, corals, sea plants, sunken mirrors & solar receivers
      drawReefSilhouettes(t, z);

      // Animated underwater caustic shimmer ribbons
      drawCausticRibbons(t);

      // Visible Ebb/Flood water current flow streaks
      drawCurrentStreaks(t, typeof tideFlow === "number" ? tideFlow : 1);

      // Distant translucent jellyfish drifting in outer water
      drawJellyfish(t);

      // Graceful ambient reef fish
      drawReefFish(t);

      // Moving golden sunlit water particles
      drawSunFlecks(t);

      // Drifting bioluminescent plankton motes
      ctx.save();
      for (const m of motes) {
        const px = m.x * width + Math.sin(t * m.speed + m.phase) * 18;
        const py = m.y * height + Math.cos(t * m.speed * 0.8 + m.phase) * 12;
        const a = 0.14 + Math.sin(t * 1.4 + m.phase) * 0.1;
        ctx.fillStyle = `rgba(170, 246, 242, ${a})`;
        ctx.beginPath();
        ctx.arc(px, py, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Rising micro-bubbles
      ctx.save();
      for (const b of bubbles) {
        const by = ((b.y - t * b.speed) % 1 + 1) % 1;
        const bx = b.x + Math.sin(t * b.drift + b.phase) * 0.012;
        const cx = bx * width;
        const cy = by * height;
        ctx.beginPath();
        ctx.arc(cx, cy, b.r, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(195, 248, 255, ${b.alpha})`;
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx - b.r * 0.3, cy - b.r * 0.3, b.r * 0.28, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${b.alpha * 1.4})`;
        ctx.fill();
      }
      ctx.restore();
    }

    function drawSurfaceWaves(t, z) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const waveGrad = ctx.createLinearGradient(0, 0, 0, 38);
      waveGrad.addColorStop(0, `rgba(255, 236, 168, ${z.id === "abyss" ? 0.16 : 0.3})`);
      waveGrad.addColorStop(0.55, `rgba(${z.rayRgba}, 0.12)`);
      waveGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = waveGrad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      for (let x = 0; x <= width; x += 32) {
        const y = 14 + Math.sin(x * 0.014 + t * 1.35) * 6 + Math.cos(x * 0.025 - t * 0.9) * 3;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(width, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    function drawSunFlecks(t) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const fl of flecks) {
        const fy = ((fl.y - t * fl.speedY) % 1 + 1) % 1;
        const fx = fl.x * width + Math.sin(t * 0.7 + fl.phase) * 14;
        const twinkle = 0.28 + Math.sin(t * 2.6 + fl.phase) * 0.24;
        ctx.fillStyle = `rgba(255, 232, 152, ${twinkle})`;
        ctx.beginPath();
        ctx.arc(fx, fy * height, fl.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    function drawJellyfish(t) {
      ctx.save();
      for (const jf of jellies) {
        const jx = jf.x * width + Math.sin(t * 0.35 + jf.phase) * 20;
        const jy = jf.y * height + Math.cos(t * 0.55 + jf.phase) * 18;
        const squeeze = 1 + Math.sin(t * 1.9 + jf.phase) * 0.1;
        ctx.save();
        ctx.translate(jx, jy);

        // Trailing delicate tendrils
        ctx.strokeStyle = jf.tint;
        ctx.lineWidth = 1.4;
        for (let k = -2; k <= 2; k++) {
          const sway = Math.sin(t * 1.8 + jf.phase + k * 0.7) * 6;
          ctx.beginPath();
          ctx.moveTo(k * jf.r * 0.24, 0);
          ctx.quadraticCurveTo(k * jf.r * 0.28 + sway, jf.r * 0.9, k * jf.r * 0.2 - sway * 0.5, jf.r * 1.75);
          ctx.stroke();
        }

        // Translucent bell dome
        ctx.fillStyle = jf.tint;
        ctx.beginPath();
        ctx.ellipse(0, 0, jf.r * squeeze, jf.r * 0.68 / squeeze, 0, Math.PI, 0, false);
        ctx.quadraticCurveTo(0, jf.r * 0.18, -jf.r * squeeze, 0);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 240, 250, 0.25)";
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }

    function drawBgObservatoryProps(t) {
      const leftX = width * 0.085;
      const leftY = height * 0.86;
      const rightX = width * 0.915;
      const rightY = height * 0.85;
      const pulse = 0.55 + Math.sin(t * 2.1) * 0.25;

      // Soft ambient distant sun-bounce ray grazing from mirror across background
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const beamG = ctx.createLinearGradient(leftX, leftY - 46, leftX + width * 0.18, height * 0.34);
      beamG.addColorStop(0, `rgba(255, 226, 140, ${0.14 * pulse})`);
      beamG.addColorStop(0.5, `rgba(54, 232, 255, ${0.06 * pulse})`);
      beamG.addColorStop(1, "rgba(54, 232, 255, 0)");
      ctx.strokeStyle = beamG;
      ctx.lineWidth = 8;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(leftX + 4, leftY - 46);
      ctx.lineTo(leftX + width * 0.16, height * 0.38);
      ctx.stroke();
      ctx.restore();

      // Distant sunken pedestal Mirror (left terrace)
      ctx.save();
      ctx.translate(leftX, leftY);
      ctx.fillStyle = "rgba(18, 56, 74, 0.82)";
      ctx.beginPath();
      ctx.moveTo(-16, 8);
      ctx.lineTo(-10, -34);
      ctx.lineTo(10, -34);
      ctx.lineTo(16, 8);
      ctx.closePath();
      ctx.fill();
      ctx.translate(0, -44);
      ctx.rotate(-0.55);
      const mg = ctx.createLinearGradient(-22, -4, 22, 4);
      mg.addColorStop(0, "rgba(120, 236, 248, 0.52)");
      mg.addColorStop(0.5, "rgba(255, 246, 210, 0.78)");
      mg.addColorStop(1, "rgba(120, 236, 248, 0.52)");
      ctx.fillStyle = mg;
      roundRectPath(-22, -4.5, 44, 9, 4);
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 226, 148, 0.65)";
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();

      // Distant glowing Solar Receiver Tower (right terrace)
      ctx.save();
      ctx.translate(rightX, rightY);
      ctx.fillStyle = "rgba(18, 52, 74, 0.82)";
      ctx.beginPath();
      ctx.moveTo(-18, 8);
      ctx.lineTo(-8, -44);
      ctx.lineTo(8, -44);
      ctx.lineTo(18, 8);
      ctx.closePath();
      ctx.fill();

      // Glowing halo around receiver orb
      const rg = ctx.createRadialGradient(0, -54, 2, 0, -54, 34);
      rg.addColorStop(0, `rgba(255, 232, 152, ${0.58 * pulse})`);
      rg.addColorStop(0.5, `rgba(255, 118, 174, ${0.22 * pulse})`);
      rg.addColorStop(1, "rgba(255, 118, 174, 0)");
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(0, -54, 34, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "rgba(255, 226, 148, 0.72)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, -54, 15, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "rgba(255, 246, 206, 0.86)";
      ctx.beginPath();
      ctx.arc(0, -54, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function drawCausticRibbons(t) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.lineWidth = 1.6;
      for (let row = 0; row < 4; row++) {
        const baseY = height * (0.1 + row * 0.22);
        const alpha = 0.035 + (row === 0 ? 0.025 : 0);
        ctx.strokeStyle = `rgba(175, 246, 244, ${alpha})`;
        ctx.beginPath();
        for (let x = 0; x <= width; x += 36) {
          const wave = Math.sin(x * 0.008 + t * 0.75 + row * 1.6) * 18 + Math.cos(x * 0.017 - t * 0.55 + row) * 9;
          if (x === 0) ctx.moveTo(x, baseY + wave);
          else ctx.lineTo(x, baseY + wave);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    function drawReefFish(t) {
      ctx.save();
      for (const f of fish) {
        const travel = (f.x + t * f.speed * f.dir) % 1;
        const fx = ((travel + 1) % 1) * (width + 80) - 40;
        const fy = f.y * height + Math.sin(t * 1.1 + f.phase) * 14;
        const wag = Math.sin(t * 6.5 + f.phase) * 0.28;
        ctx.save();
        ctx.translate(fx, fy);
        if (f.dir < 0) ctx.scale(-1, 1);
        ctx.fillStyle = f.hue;
        // Streamlined body
        ctx.beginPath();
        ctx.ellipse(0, 0, f.size, f.size * 0.42, 0, 0, Math.PI * 2);
        ctx.fill();
        // Animated tail fin
        ctx.beginPath();
        ctx.moveTo(-f.size * 0.85, 0);
        ctx.lineTo(-f.size * 1.55, -f.size * (0.45 + wag));
        ctx.lineTo(-f.size * 1.55, f.size * (0.45 - wag));
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    function drawGlowingBranchCoral(baseX, baseY, scale, dir, colorMid, colorGlow, sway) {
      ctx.save();
      ctx.translate(baseX, baseY);
      ctx.scale(scale, scale);

      // Soft bioluminescent aura around coral
      const aura = ctx.createRadialGradient(dir * 10, -48, 6, dir * 10, -48, 76);
      aura.addColorStop(0, colorGlow);
      aura.addColorStop(1, "rgba(255, 110, 168, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(dir * 10, -48, 76, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = colorMid;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      // Main trunk
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(dir * 8 + sway * 0.4, -34, dir * 14 + sway, -68);
      ctx.stroke();

      // Secondary glowing arms
      const branches = [
        [dir * 6 + sway * 0.3, -24, dir * 34 + sway * 0.7, -46, 7],
        [dir * 8 + sway * 0.4, -38, dir * -22 + sway * 0.7, -64, 6.5],
        [dir * 14 + sway * 0.8, -58, dir * 36 + sway * 1.1, -84, 5.5],
        [dir * 14 + sway, -66, dir * -4 + sway * 1.15, -94, 5]
      ];
      branches.forEach(([x1, y1, x2, y2, w]) => {
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo((x1 + x2) * 0.5, y1 - 12, x2, y2);
        ctx.stroke();
        // Glowing polyp tip
        ctx.fillStyle = "rgba(255, 244, 214, 0.78)";
        ctx.beginPath();
        ctx.arc(x2, y2, w * 0.52, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.restore();
    }

    function drawSeaPlant(baseX, baseY, h, sway, leafCol, tipCol) {
      ctx.save();
      ctx.translate(baseX, baseY);
      ctx.strokeStyle = leafCol;
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(sway * 0.45, -h * 0.5, sway, -h);
      ctx.stroke();

      // Paired swaying emerald kelp leaves
      const steps = 4;
      for (let i = 1; i <= steps; i++) {
        const frac = i / (steps + 0.6);
        const lx = sway * frac * frac;
        const ly = -h * frac;
        const side = i % 2 === 0 ? 1 : -1;
        ctx.fillStyle = i === steps ? tipCol : leafCol;
        ctx.beginPath();
        ctx.ellipse(lx + side * 14, ly, 15, 5.5, side * 0.42 + sway * 0.008, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    function drawReefRock(cx, cy, rx, ry, rimColor) {
      ctx.save();
      const rg = ctx.createRadialGradient(cx - rx * 0.25, cy - ry * 0.45, rx * 0.1, cx, cy, rx * 1.15);
      rg.addColorStop(0, "rgba(42, 102, 126, 0.86)");
      rg.addColorStop(0.55, "rgba(15, 48, 70, 0.92)");
      rg.addColorStop(1, "rgba(5, 19, 34, 0.96)");
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, Math.PI, 0, false);
      ctx.lineTo(cx + rx, cy + ry * 0.65);
      ctx.lineTo(cx - rx, cy + ry * 0.65);
      ctx.closePath();
      ctx.fill();
      // Sunlit turquoise/golden top rim highlight
      ctx.strokeStyle = rimColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx * 0.96, ry * 0.96, 0, Math.PI * 1.12, Math.PI * 1.88, false);
      ctx.stroke();
      ctx.restore();
    }

    function drawReefSilhouettes(t, z) {
      const swaySlow = Math.sin(t * 0.85) * 14;
      const swayAlt = Math.sin(t * 0.95 + 1.9) * 16;
      const glowPulse = 0.28 + Math.sin(t * 1.8) * 0.1;

      ctx.save();
      // Far ocean-blue seabed ridge
      ctx.fillStyle = z && z.id === "abyss" ? "rgba(8, 12, 38, 0.82)" : "rgba(6, 36, 62, 0.72)";
      ctx.beginPath();
      ctx.moveTo(0, height);
      ctx.lineTo(0, height * 0.81);
      ctx.quadraticCurveTo(width * 0.12, height * 0.72, width * 0.22, height * 0.85);
      ctx.quadraticCurveTo(width * 0.36, height * 0.93, width * 0.5, height * 0.88);
      ctx.quadraticCurveTo(width * 0.68, height * 0.95, width * 0.84, height * 0.81);
      ctx.quadraticCurveTo(width * 0.94, height * 0.75, width, height * 0.83);
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fill();

      // Layered sunlit reef rocks framing left, center-low, and right
      drawReefRock(width * 0.08, height * 0.92, Math.max(76, width * 0.11), 62, "rgba(64, 224, 232, 0.42)");
      drawReefRock(width * 0.21, height * 0.97, Math.max(54, width * 0.075), 42, "rgba(255, 224, 138, 0.32)");
      drawReefRock(width * 0.89, height * 0.91, Math.max(82, width * 0.12), 68, "rgba(64, 224, 232, 0.4)");
      drawReefRock(width * 0.76, height * 0.97, Math.max(58, width * 0.08), 44, "rgba(255, 138, 184, 0.34)");

      // Glowing branching pink, golden, and cyan corals
      drawGlowingBranchCoral(
        width * 0.05, height * 0.9, Math.min(1.15, width / 1100 + 0.35), 1,
        "rgba(255, 110, 168, 0.72)", `rgba(255, 110, 168, ${glowPulse})`, swaySlow * 0.35
      );
      drawGlowingBranchCoral(
        width * 0.14, height * 0.95, Math.min(0.82, width / 1350 + 0.25), 1,
        "rgba(255, 206, 98, 0.68)", `rgba(255, 210, 112, ${glowPulse * 0.9})`, swayAlt * 0.28
      );
      drawGlowingBranchCoral(
        width * 0.94, height * 0.89, Math.min(1.18, width / 1100 + 0.35), -1,
        "rgba(255, 118, 174, 0.72)", `rgba(255, 118, 174, ${glowPulse})`, -swayAlt * 0.35
      );
      drawGlowingBranchCoral(
        width * 0.84, height * 0.95, Math.min(0.84, width / 1350 + 0.25), -1,
        "rgba(54, 232, 255, 0.66)", `rgba(54, 232, 255, ${glowPulse * 0.85})`, -swaySlow * 0.3
      );

      // Lush green sea plants & kelp fronds
      drawSeaPlant(width * 0.025, height, height * 0.27, swaySlow, "rgba(22, 168, 118, 0.62)", "rgba(74, 238, 168, 0.76)");
      drawSeaPlant(width * 0.10, height, height * 0.21, swayAlt * 0.85, "rgba(18, 142, 108, 0.56)", "rgba(56, 224, 160, 0.68)");
      drawSeaPlant(width * 0.90, height, height * 0.22, -swaySlow * 0.85, "rgba(18, 148, 112, 0.56)", "rgba(56, 224, 160, 0.68)");
      drawSeaPlant(width * 0.975, height, height * 0.28, -swayAlt, "rgba(22, 174, 122, 0.62)", "rgba(74, 238, 168, 0.76)");

      // Distant sunken mirrors & solar receivers framing the reef sanctuary
      if (width >= 680) {
        drawBgObservatoryProps(t);
      }

      // Foreground turquoise seagrass blades along the bottom border
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      for (let i = 0; i < 16; i++) {
        const bx = (i * 0.064 + 0.02) * width;
        const bh = 22 + (i % 4) * 11;
        const bs = Math.sin(t * 1.4 + i * 0.9) * 8;
        ctx.strokeStyle = i % 3 === 0 ? "rgba(44, 214, 154, 0.42)" : "rgba(28, 182, 172, 0.34)";
        ctx.beginPath();
        ctx.moveTo(bx, height);
        ctx.quadraticCurveTo(bx + bs * 0.5, height - bh * 0.5, bx + bs, height - bh);
        ctx.stroke();
      }
      ctx.restore();
    }

    /* ---------------------- Stone Basin Board ---------------------- */

    function drawBoardFrame(level, state, time, isDemo) {
      const { originX, originY, boardW, boardH, cellSize, cols, rows } = layout;
      const pad = Math.max(12, cellSize * 0.2);

      // Soft seabed drop shadow
      ctx.save();
      ctx.shadowColor = "rgba(0, 6, 12, 0.68)";
      ctx.shadowBlur = 44;
      ctx.shadowOffsetY = 18;
      roundRectPath(originX - pad, originY - pad, boardW + pad * 2, boardH + pad * 2, 22);
      ctx.fillStyle = "rgba(5, 29, 40, 0.92)";
      ctx.fill();
      ctx.restore();

      // Outer carved travertine-teal rim
      const rimGrad = ctx.createLinearGradient(originX - pad, originY - pad, originX + boardW + pad, originY + boardH + pad);
      rimGrad.addColorStop(0, "rgba(148, 224, 232, 0.34)");
      rimGrad.addColorStop(0.5, "rgba(70, 146, 160, 0.16)");
      rimGrad.addColorStop(1, "rgba(255, 226, 152, 0.26)");
      roundRectPath(originX - pad, originY - pad, boardW + pad * 2, boardH + pad * 2, 22);
      ctx.strokeStyle = rimGrad;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Corner brass rivets
      if (!isDemo) {
        const rivetOffset = pad * 0.45;
        const corners = [
          [originX - rivetOffset, originY - rivetOffset],
          [originX + boardW + rivetOffset, originY - rivetOffset],
          [originX - rivetOffset, originY + boardH + rivetOffset],
          [originX + boardW + rivetOffset, originY + boardH + rivetOffset]
        ];
        corners.forEach(([rx, ry]) => {
          ctx.beginPath();
          ctx.arc(rx, ry, 3.2, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(255, 222, 144, 0.55)";
          ctx.fill();
        });
      }

      // Recessed inner basin
      roundRectPath(originX, originY, boardW, boardH, 10);
      ctx.save();
      ctx.clip();

      const basinGrad = ctx.createRadialGradient(
        originX + boardW * 0.5, originY + boardH * 0.3, cellSize * 0.3,
        originX + boardW * 0.5, originY + boardH * 0.5, Math.max(boardW, boardH) * 0.75
      );
      basinGrad.addColorStop(0, isDemo ? "rgba(14, 58, 72, 0.52)" : "rgba(13, 56, 70, 0.9)");
      basinGrad.addColorStop(1, isDemo ? "rgba(6, 28, 38, 0.52)" : "rgba(6, 29, 40, 0.94)");
      ctx.fillStyle = basinGrad;
      ctx.fillRect(originX, originY, boardW, boardH);

      // Alternating stone grid tiles
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = originX + c * cellSize;
          const y = originY + r * cellSize;
          const isAlt = (r + c) % 2 === 0;
          ctx.fillStyle = isAlt ? "rgba(255, 255, 255, 0.025)" : "rgba(0, 12, 18, 0.14)";
          ctx.fillRect(x, y, cellSize, cellSize);
          ctx.strokeStyle = "rgba(140, 220, 232, 0.1)";
          ctx.lineWidth = 1;
          ctx.strokeRect(x + 0.5, y + 0.5, cellSize - 1, cellSize - 1);

          // Tiny engraved compass dot at tile center
          ctx.fillStyle = "rgba(155, 228, 236, 0.1)";
          ctx.beginPath();
          ctx.arc(x + cellSize * 0.5, y + cellSize * 0.5, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Soft dancing underwater caustic light shimmer inside basin
      const reduced = !!(state.save && state.save.settings && state.save.settings.reducedMotion);
      if (!reduced) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        for (let k = 0; k < 3; k++) {
          const cx = originX + boardW * (0.25 + k * 0.25) + Math.sin(time * 0.55 + k * 1.9) * boardW * 0.12;
          const cy = originY + boardH * 0.48 + Math.cos(time * 0.48 + k * 2.1) * boardH * 0.16;
          const cg = ctx.createRadialGradient(cx, cy, 8, cx, cy, Math.max(boardW, boardH) * 0.3);
          cg.addColorStop(0, k === 1 ? "rgba(255, 228, 150, 0.06)" : "rgba(54, 232, 255, 0.055)");
          cg.addColorStop(1, "rgba(0, 0, 0, 0)");
          ctx.fillStyle = cg;
          ctx.fillRect(originX, originY, boardW, boardH);
        }
        ctx.restore();
      }

      // Highlight movable drop sockets
      const dragActive = !isDemo && state.drag && state.drag.active;
      const occupied = new Set();
      if (!isDemo) {
        state.pieces.forEach((p) => {
          if (!dragActive || p.id !== state.drag.pieceId) {
            occupied.add(p.x + "," + p.y);
          }
        });
      }
      (level.sockets || []).forEach((s) => {
        const pt = cellCenter(s.x, s.y);
        const r = cellSize * 0.36;
        const isFree = !occupied.has(s.x + "," + s.y);
        const pulse = 0.65 + Math.sin(time * 3.2) * 0.25;
        ctx.save();
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
        ctx.setLineDash([5, 5]);
        ctx.lineWidth = dragActive && isFree ? 2.4 : 1.5;
        ctx.strokeStyle = dragActive && isFree
          ? `rgba(255, 226, 148, ${0.85 * pulse})`
          : "rgba(182, 238, 242, 0.28)";
        ctx.stroke();
        ctx.setLineDash([]);
        if (dragActive && isFree && state.drag.validCell && state.drag.validCell.x === s.x && state.drag.validCell.y === s.y) {
          ctx.fillStyle = "rgba(255, 226, 148, 0.2)";
          ctx.fill();
        }
        ctx.restore();
      });

      // Subtle hover highlight
      if (!isDemo && state.hoverCell && !state.paused) {
        const hx = originX + state.hoverCell.x * cellSize;
        const hy = originY + state.hoverCell.y * cellSize;
        ctx.fillStyle = "rgba(152, 238, 244, 0.06)";
        ctx.fillRect(hx + 1, hy + 1, cellSize - 2, cellSize - 2);
      }

      ctx.restore();
    }

    /* ---------------------- Static Reef Elements ---------------------- */

    function drawWalls(walls, optics) {
      const cs = layout.cellSize;
      const wallGlows = optics && optics.wallGlows ? optics.wallGlows : null;
      (walls || []).forEach((w) => {
        const pt = cellCenter(w.x, w.y);
        const r = cs * 0.42;
        const glowColorKey = wallGlows ? wallGlows.get(w.x + "," + w.y) : null;
        const glowCol = glowColorKey ? COLORS[glowColorKey] : null;
        ctx.save();
        ctx.translate(pt.x, pt.y);

        // Dynamic light-cast rim when struck by a beam
        if (glowCol) {
          const lg = ctx.createRadialGradient(0, 0, r * 0.5, 0, 0, r * 1.48);
          lg.addColorStop(0, `rgba(${glowCol.rgba}, 0.42)`);
          lg.addColorStop(1, `rgba(${glowCol.rgba}, 0)`);
          ctx.fillStyle = lg;
          ctx.beginPath();
          ctx.arc(0, 0, r * 1.48, 0, Math.PI * 2);
          ctx.fill();
        }

        // Soft shadow under coral outcrop
        ctx.beginPath();
        ctx.arc(0, 4, r * 1.02, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(0, 8, 14, 0.48)";
        ctx.fill();

        // Organic brain coral body
        const g = ctx.createRadialGradient(-r * 0.28, -r * 0.28, r * 0.1, 0, 0, r * 1.08);
        g.addColorStop(0, "#4c6c78");
        g.addColorStop(0.55, "#25404d");
        g.addColorStop(1, "#12242e");
        ctx.fillStyle = g;
        ctx.beginPath();
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          const wobble = 0.88 + Math.sin(i * 3 + w.x * 1.7 + w.y * 2.3) * 0.12;
          const px = Math.cos(a) * r * wobble;
          const py = Math.sin(a) * r * wobble;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "rgba(130, 185, 198, 0.26)";
        ctx.lineWidth = 1.4;
        ctx.stroke();

        // Engraved reef grooves (coral ridges)
        ctx.strokeStyle = "rgba(218, 128, 134, 0.26)";
        ctx.lineWidth = 1.8;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(-r * 0.16, -r * 0.1, r * 0.38, 0.4, 2.7);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(r * 0.2, r * 0.12, r * 0.3, 3.4, 5.7);
        ctx.stroke();

        ctx.restore();
      });
    }

    function drawPortals(portals, optics, time) {
      const cs = layout.cellSize;
      (portals || []).forEach((pt) => {
        const c = cellCenter(pt.x, pt.y);
        const pal = PORTAL_COLORS[pt.group] || PORTAL_COLORS.A;
        const active = optics && optics.portalEnergized && optics.portalEnergized.has(pt.group);
        const r = cs * 0.35;

        ctx.save();
        ctx.translate(c.x, c.y);

        // Glow aura
        const glow = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.45);
        glow.addColorStop(0, `rgba(${pal.glow}, ${active ? 0.58 : 0.26})`);
        glow.addColorStop(1, `rgba(${pal.glow}, 0)`);
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.45, 0, Math.PI * 2);
        ctx.fill();

        // Spinning vortex arcs
        ctx.rotate(time * (active ? 1.9 : 0.85));
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          const start = (i * Math.PI * 2) / 3;
          ctx.arc(0, 0, r * 0.9, start, start + 1.35);
          ctx.strokeStyle = pal.rim;
          ctx.lineWidth = active ? 3.2 : 2.2;
          ctx.lineCap = "round";
          ctx.stroke();
        }
        ctx.rotate(-time * (active ? 3.2 : 1.5));
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.52, 0, Math.PI * 1.5);
        ctx.strokeStyle = pal.core;
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.restore();

        // Crisp label badge
        ctx.save();
        ctx.fillStyle = pal.core;
        ctx.font = `700 ${Math.round(cs * 0.19)}px ${UI_FONT}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(pt.group, c.x, c.y + 0.5);
        ctx.restore();
      });
    }

    function drawSwitches(switches, optics, time) {
      const cs = layout.cellSize;
      (switches || []).forEach((sw) => {
        const c = cellCenter(sw.x, sw.y);
        const pal = GATE_COLORS[sw.group] || GATE_COLORS.A;
        const active = optics && optics.activeSwitches && optics.activeSwitches.has(sw.group);
        const col = sw.color && sw.color !== "any" ? COLORS[sw.color] : null;
        const r = cs * 0.3;

        ctx.save();
        ctx.translate(c.x, c.y);

        const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 1.5);
        glow.addColorStop(0, `rgba(${pal.glow}, ${active ? 0.58 : 0.18})`);
        glow.addColorStop(1, `rgba(${pal.glow}, 0)`);
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.5, 0, Math.PI * 2);
        ctx.fill();

        // Outer octagon pressure ring
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4 + Math.PI / 8;
          const px = Math.cos(a) * r;
          const py = Math.sin(a) * r;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = active ? `rgba(${pal.glow}, 0.32)` : "rgba(10, 42, 54, 0.72)";
        ctx.fill();
        ctx.strokeStyle = active ? "#fff6d2" : pal.rim;
        ctx.lineWidth = active ? 2.6 : 1.8;
        ctx.stroke();

        // Required color hint or neutral glyph
        const pulse = active ? 1 + Math.sin(time * 6) * 0.1 : 1;
        drawShapeIcon(0, 0, r * 0.42 * pulse, col ? col.shape : "circle", active ? "#fffdf2" : (col ? col.mid : pal.rim));

        ctx.restore();
      });
    }

    function drawTideBarriers(barriers, barrierStates, time) {
      const cs = layout.cellSize;
      (barriers || []).forEach((tb) => {
        const c = cellCenter(tb.x, tb.y);
        const info = barrierStates && barrierStates[tb.id] ? barrierStates[tb.id] : { status: "open", timeLeft: 0 };
        const r = cs * 0.41;

        ctx.save();
        ctx.translate(c.x, c.y);

        if (info.status === "open") {
          // Faint receding calcification outline
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2);
          ctx.setLineDash([4, 6]);
          ctx.strokeStyle = "rgba(255, 198, 220, 0.24)";
          ctx.lineWidth = 1.4;
          ctx.stroke();
          ctx.setLineDash([]);
        } else if (info.status === "warning") {
          // High-visibility pulsing amber/pink pre-calcification warning!
          const pulse = 0.55 + Math.sin(time * 10) * 0.45;
          const wg = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 1.35);
          wg.addColorStop(0, `rgba(255, 186, 86, ${0.32 * pulse})`);
          wg.addColorStop(1, "rgba(255, 102, 138, 0)");
          ctx.fillStyle = wg;
          ctx.beginPath();
          ctx.arc(0, 0, r * 1.35, 0, Math.PI * 2);
          ctx.fill();

          roundRectPath(-r * 0.84, -r * 0.84, r * 1.68, r * 1.68, 10);
          ctx.strokeStyle = `rgba(255, 206, 98, ${0.65 + pulse * 0.35})`;
          ctx.lineWidth = 2.6;
          ctx.setLineDash([6, 4]);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.fillStyle = "#fff3c4";
          ctx.font = `700 ${Math.max(10, Math.round(cs * 0.17))}px ${UI_FONT}`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(`! ${info.timeLeft}s`, 0, 0);
        } else {
          // Hardened glowing calcified coral tide barrier (blocks light & mirrors!)
          const glow = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.38);
          glow.addColorStop(0, "rgba(255, 166, 204, 0.42)");
          glow.addColorStop(1, "rgba(255, 166, 204, 0)");
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(0, 0, r * 1.38, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = "#e6d8e4";
          ctx.strokeStyle = "#ff8ab8";
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          for (let i = 0; i < 12; i++) {
            const rad = i % 2 === 0 ? r * 0.96 : r * 0.72;
            const a = (i / 12) * Math.PI * 2 + 0.15;
            const px = Math.cos(a) * rad;
            const py = Math.sin(a) * rad;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Crossed calcification ridges
          ctx.strokeStyle = "rgba(86, 42, 74, 0.48)";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(-r * 0.42, -r * 0.28);
          ctx.lineTo(r * 0.36, r * 0.32);
          ctx.moveTo(r * 0.38, -r * 0.24);
          ctx.lineTo(-r * 0.34, r * 0.34);
          ctx.stroke();
        }

        ctx.restore();
      });
    }

    function drawGates(gates, optics, time) {
      const cs = layout.cellSize;
      (gates || []).forEach((g) => {
        const c = cellCenter(g.x, g.y);
        const pal = GATE_COLORS[g.group] || GATE_COLORS.A;
        const isOpen = optics && optics.openGates && optics.openGates.has(g.group);
        const r = cs * 0.4;

        ctx.save();
        ctx.translate(c.x, c.y);

        if (isOpen) {
          // Open bubble arch — clearly passable!
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2);
          ctx.setLineDash([4, 6]);
          ctx.strokeStyle = `rgba(${pal.glow}, 0.48)`;
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.setLineDash([]);
        } else {
          // Closed scalloped shell barrier
          const grad = ctx.createLinearGradient(-r, -r, r, r);
          grad.addColorStop(0, "rgba(72, 62, 34, 0.92)");
          grad.addColorStop(0.5, "rgba(42, 54, 62, 0.96)");
          grad.addColorStop(1, "rgba(28, 36, 44, 0.98)");
          roundRectPath(-r * 0.88, -r * 0.88, r * 1.76, r * 1.76, 10);
          ctx.fillStyle = grad;
          ctx.fill();
          ctx.strokeStyle = pal.rim;
          ctx.lineWidth = 2.4;
          ctx.stroke();

          // Locked scallop bars
          ctx.strokeStyle = `rgba(${pal.glow}, ${0.58 + Math.sin(time * 3) * 0.16})`;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(-r * 0.55, -r * 0.4);
          ctx.lineTo(r * 0.55, r * 0.4);
          ctx.moveTo(r * 0.55, -r * 0.4);
          ctx.lineTo(-r * 0.55, r * 0.4);
          ctx.stroke();

          // Center keyhole diamond
          ctx.fillStyle = pal.rim;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      });
    }

    function drawFilters(filters, optics) {
      const cs = layout.cellSize;
      (filters || []).forEach((f) => {
        const c = cellCenter(f.x, f.y);
        const col = COLORS[f.color] || COLORS.coral;
        const lit = optics && optics.filterEnergized && optics.filterEnergized.has(f.x + "," + f.y);
        const r = cs * 0.34;

        ctx.save();
        ctx.translate(c.x, c.y);

        // Stained sea-glass halo
        const g = ctx.createRadialGradient(0, 0, r * 0.15, 0, 0, r * 1.4);
        g.addColorStop(0, `rgba(${col.rgba}, ${lit ? 0.62 : 0.3})`);
        g.addColorStop(1, `rgba(${col.rgba}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.4, 0, Math.PI * 2);
        ctx.fill();

        // Glass lens disk
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${col.rgba}, ${lit ? 0.42 : 0.22})`;
        ctx.fill();
        ctx.lineWidth = lit ? 3 : 2.2;
        ctx.strokeStyle = lit ? col.core : col.mid;
        ctx.stroke();

        // Specular crescent
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.72, -Math.PI * 0.85, -Math.PI * 0.25);
        ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
        ctx.lineWidth = 2;
        ctx.lineCap = "round";
        ctx.stroke();

        // High-contrast accessibility shape
        drawShapeIcon(0, 0, r * 0.34, col.shape, lit ? "#fffef6" : col.core);

        ctx.restore();
      });
    }

    function drawPearls(pearls, optics, time) {
      const cs = layout.cellSize;
      (pearls || []).forEach((p, idx) => {
        const c = cellCenter(p.x, p.y);
        const hit = optics && optics.hitPearls && optics.hitPearls.has(p.id);
        const bob = Math.sin(time * 2.8 + idx * 1.3) * (cs * 0.03);
        const r = cs * (hit ? 0.19 : 0.16);

        ctx.save();
        ctx.translate(c.x, c.y + bob);

        // Golden shimmer aura
        const aura = ctx.createRadialGradient(0, 0, 1, 0, 0, r * (hit ? 2.8 : 1.9));
        aura.addColorStop(0, hit ? "rgba(255, 240, 160, 0.82)" : "rgba(255, 224, 138, 0.34)");
        aura.addColorStop(1, "rgba(255, 224, 138, 0)");
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(0, 0, r * (hit ? 2.8 : 1.9), 0, Math.PI * 2);
        ctx.fill();

        // Iridescent pearl sphere
        const pg = ctx.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.1, 0, 0, r);
        pg.addColorStop(0, "#ffffff");
        pg.addColorStop(0.5, hit ? "#fff0a8" : "#ffe09a");
        pg.addColorStop(1, hit ? "#e0a22e" : "#a87e3c");
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fillStyle = pg;
        ctx.fill();
        ctx.strokeStyle = hit ? "#fffbe6" : "rgba(255, 240, 195, 0.65)";
        ctx.lineWidth = hit ? 2 : 1.2;
        ctx.stroke();

        ctx.restore();
      });
    }

    function drawEmitters(emitters, time) {
      const cs = layout.cellSize;
      (emitters || []).forEach((e) => {
        const c = cellCenter(e.x, e.y);
        const col = COLORS[e.color || "sun"] || COLORS.sun;
        const dirAngle = DIRS[e.dir].angle;
        const r = cs * 0.34;

        ctx.save();
        ctx.translate(c.x, c.y);

        // Ambient glow
        const g = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 1.65);
        g.addColorStop(0, `rgba(${col.rgba}, 0.52)`);
        g.addColorStop(1, `rgba(${col.rgba}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.65, 0, Math.PI * 2);
        ctx.fill();

        ctx.rotate(dirAngle);

        // Nozzle barrel
        ctx.fillStyle = "#213c48";
        ctx.strokeStyle = col.mid;
        ctx.lineWidth = 2;
        roundRectPath(0, -r * 0.36, r * 1.08, r * 0.72, 6);
        ctx.fill();
        ctx.stroke();

        // Ornate brass solar body
        const bg = ctx.createRadialGradient(-r * 0.25, -r * 0.25, 2, 0, 0, r * 0.9);
        bg.addColorStop(0, "#687a78");
        bg.addColorStop(0.55, "#2b424c");
        bg.addColorStop(1, "#132630");
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.86, 0, Math.PI * 2);
        ctx.fillStyle = bg;
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 224, 150, 0.72)";
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // Pulsing lens core
        const pulse = 0.9 + Math.sin(time * 4.2) * 0.1;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.42 * pulse, 0, Math.PI * 2);
        ctx.fillStyle = col.core;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(r * 0.92, 0, r * 0.22 * pulse, 0, Math.PI * 2);
        ctx.fillStyle = col.core;
        ctx.fill();

        ctx.restore();
      });
    }

    function drawBeacons(beacons, optics, chargeMap, time) {
      const cs = layout.cellSize;
      (beacons || []).forEach((b) => {
        const c = cellCenter(b.x, b.y);
        const col = COLORS[b.color && b.color !== "any" ? b.color : "sun"] || COLORS.sun;
        const charge = chargeMap ? (chargeMap[b.id] || 0) : (optics && optics.litBeacons.has(b.id) ? 1 : 0);
        const isLit = optics && optics.litBeacons.has(b.id);
        const info = optics && optics.beaconColors ? optics.beaconColors[b.id] : null;
        const r = cs * 0.35;

        ctx.save();
        ctx.translate(c.x, c.y);

        // Radiant bloom when lit + expanding focus corona
        const glowRadius = r * (1.55 + charge * 1.15);
        const g = ctx.createRadialGradient(0, 0, r * 0.15, 0, 0, glowRadius);
        g.addColorStop(0, `rgba(${col.rgba}, ${0.22 + charge * 0.68})`);
        g.addColorStop(1, `rgba(${col.rgba}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, glowRadius, 0, Math.PI * 2);
        ctx.fill();

        if (isLit) {
          // Animated activation pulse halo
          const wave = (time * 1.15) % 1;
          ctx.beginPath();
          ctx.arc(0, 0, r * (0.95 + wave * 0.9), 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(${col.rgba}, ${(1 - wave) * 0.65})`;
          ctx.lineWidth = 2.4;
          ctx.stroke();

          // Rotating golden corona rays indicating active solar lock
          ctx.save();
          ctx.rotate(-time * 0.55);
          ctx.strokeStyle = "rgba(255, 246, 200, 0.72)";
          ctx.lineWidth = 1.8;
          ctx.lineCap = "round";
          for (let k = 0; k < 12; k++) {
            const a = (k / 12) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * r * 1.04, Math.sin(a) * r * 1.04);
            ctx.lineTo(Math.cos(a) * r * 1.24, Math.sin(a) * r * 1.24);
            ctx.stroke();
          }
          ctx.restore();

          // Orbiting shining sparkle motes around activated solar receiver
          for (let m = 0; m < 4; m++) {
            const ma = time * 1.8 + m * (Math.PI * 0.5);
            const mx = Math.cos(ma) * r * 1.18;
            const my = Math.sin(ma) * r * 1.18;
            ctx.fillStyle = "rgba(255, 255, 240, 0.9)";
            ctx.beginPath();
            ctx.arc(mx, my, Math.max(2, cs * 0.032), 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Breathing anemone petals
        const petalCount = 8;
        const breathe = isLit ? Math.sin(time * 4.2) * 0.06 : Math.sin(time * 1.6) * 0.025;
        ctx.save();
        ctx.rotate(time * (isLit ? 0.32 : 0.08));
        for (let i = 0; i < petalCount; i++) {
          const a = (i / petalCount) * Math.PI * 2;
          ctx.save();
          ctx.rotate(a);
          const len = r * (0.72 + charge * 0.28 + breathe);
          ctx.beginPath();
          ctx.ellipse(len * 0.56, 0, len * 0.42, r * (0.16 + charge * 0.04), 0, 0, Math.PI * 2);
          ctx.fillStyle = isLit ? col.mid : `rgba(${col.rgba}, 0.28)`;
          ctx.fill();
          ctx.strokeStyle = isLit ? col.core : `rgba(${col.rgba}, 0.46)`;
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();

        // Inner lantern cup
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2);
        ctx.fillStyle = isLit ? col.core : "#102833";
        ctx.fill();
        ctx.strokeStyle = isLit ? "#fffef4" : col.mid;
        ctx.lineWidth = isLit ? 2.6 : 2;
        ctx.stroke();

        // Partial input indicator for Orchid beacons receiving only 1 of 2 colors!
        if (b.color === "orchid" && info && !isLit && info.inputs.length > 0) {
          const inCol = COLORS[info.inputs[0]];
          if (inCol) {
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.72, -Math.PI * 0.5, Math.PI * 0.5);
            ctx.strokeStyle = inCol.mid;
            ctx.lineWidth = 3.2;
            ctx.stroke();
          }
        }

        // Charge ring
        if (charge > 0 && charge < 1) {
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.96, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * charge);
          ctx.strokeStyle = col.core;
          ctx.lineWidth = 3;
          ctx.stroke();
        }

        // Accessibility shape emblem
        drawShapeIcon(0, 0, r * 0.28, col.shape, isLit ? col.glow : col.mid);

        // Clear "ACTIVE" status micro-badge once solar receiver locks on
        if (isLit && charge >= 0.85) {
          ctx.fillStyle = "rgba(6, 36, 54, 0.88)";
          roundRectPath(-r * 0.82, r * 0.88, r * 1.64, Math.max(12, cs * 0.17), 99);
          ctx.fill();
          ctx.strokeStyle = col.core;
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.fillStyle = "#fff9dc";
          ctx.font = `700 ${Math.max(8, Math.round(cs * 0.115))}px ${UI_FONT}`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("ACTIVE", 0, r * 0.88 + Math.max(6, cs * 0.085));
        }

        ctx.restore();
      });
    }

    /* ---------------------- Light Beams & Flares ---------------------- */

    function drawBeams(optics, time, reduced, settings) {
      if (!optics || !optics.segments || optics.segments.length === 0) return;
      const t = reduced ? 0 : time;
      const cs = layout.cellSize;
      const showFlow = !settings || settings.showFlow !== false;
      const hiContrast = !!(settings && settings.highContrast);

      // Pass 1 & 2: Additive luminous glow with attenuation support
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.lineCap = "round";

      for (const seg of optics.segments) {
        const a = cellCenter(seg.x1, seg.y1);
        const b = cellCenter(seg.x2, seg.y2);
        const col = COLORS[seg.color] || COLORS.sun;
        const pwr = typeof seg.power === "number" ? seg.power : 1;
        const wMul = (0.72 + pwr * 0.28) * (hiContrast ? 1.2 : 1);

        // Wide bloom with gentle breathing sunlight pulse
        const sunPulse = 0.9 + Math.sin(t * 3.8 + seg.x1 * 0.7 + seg.y1 * 0.5) * 0.1;
        ctx.strokeStyle = `rgba(${col.rgba}, ${(hiContrast ? 0.34 : 0.26) * pwr * sunPulse})`;
        ctx.lineWidth = Math.max(12, cs * 0.27) * wMul * sunPulse;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();

        // Saturated inner halo
        ctx.strokeStyle = `rgba(${col.rgba}, ${(hiContrast ? 0.88 : 0.72) * (0.45 + pwr * 0.55)})`;
        ctx.lineWidth = Math.max(5, cs * 0.1) * wMul;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      ctx.restore();

      // Pass 3: White-hot beam core
      ctx.save();
      ctx.lineCap = "round";
      for (const seg of optics.segments) {
        const a = cellCenter(seg.x1, seg.y1);
        const b = cellCenter(seg.x2, seg.y2);
        const col = COLORS[seg.color] || COLORS.sun;
        const pwr = typeof seg.power === "number" ? seg.power : 1;
        ctx.strokeStyle = hiContrast ? "#ffffff" : col.core;
        ctx.globalAlpha = 0.5 + pwr * 0.5;
        ctx.lineWidth = Math.max(2.2, cs * (hiContrast ? 0.055 : 0.04)) * (0.75 + pwr * 0.25);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();

        // Animated flowing photon pulses showing beam direction
        if (!reduced && showFlow) {
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const len = Math.hypot(dx, dy);
          if (len > 12) {
            const spacing = Math.max(28, cs * 0.52);
            const offset = ((t * cs * 1.6) % spacing);
            for (let d = offset; d < len; d += spacing) {
              const frac = d / len;
              const px = a.x + dx * frac;
              const py = a.y + dy * frac;
              ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
              ctx.beginPath();
              ctx.arc(px, py, Math.max(2, cs * 0.036 * (0.7 + pwr * 0.3)), 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      // Pass 4: Starburst contact flares + splitter chromatic dispersion glint
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const hit of optics.hits || []) {
        const pt = cellCenter(hit.x, hit.y);
        const col = COLORS[hit.color] || COLORS.sun;
        const size = cs * (hit.kind === "beacon" || hit.kind === "split" || hit.kind === "relay" ? 0.36 : (hit.kind === "filter_block" || hit.kind === "spore_block" ? 0.24 : 0.22));
        const g = ctx.createRadialGradient(pt.x, pt.y, 1, pt.x, pt.y, size);
        g.addColorStop(0, "rgba(255, 255, 255, 0.92)");
        g.addColorStop(0.4, `rgba(${col.rgba}, 0.58)`);
        g.addColorStop(1, `rgba(${col.rgba}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, size, 0, Math.PI * 2);
        ctx.fill();

        if (hit.kind === "split") {
          // Subtle prismatic dispersion halo on splitter hits
          const ringR = cs * (0.26 + Math.sin(t * 4.2) * 0.03);
          ctx.strokeStyle = "rgba(120, 240, 255, 0.42)";
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, ringR, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Pass 5: Crossing-beam sparkle nodes
      for (const ix of optics.intersections || []) {
        const pt = cellCenter(ix.x, ix.y);
        const col = COLORS[ix.color] || COLORS.sun;
        const spR = cs * (0.12 + Math.sin(t * 5.2 + ix.x + ix.y) * 0.03);
        const sg = ctx.createRadialGradient(pt.x, pt.y, 1, pt.x, pt.y, spR * 1.9);
        sg.addColorStop(0, "rgba(255,255,255,0.9)");
        sg.addColorStop(0.45, `rgba(${col.rgba}, 0.5)`);
        sg.addColorStop(1, `rgba(${col.rgba}, 0)`);
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, spR * 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    /* ---------------------- Interactive Pieces ---------------------- */

    function drawPiece(piece, x, y, visualOrient, state, time, isDemo, isGhost, nodeNum) {
      const cs = layout.cellSize;
      const r = cs * 0.36;
      const angle = visualOrient * (Math.PI * 0.25);
      const isSelected = !isDemo && state.selectedPieceId === piece.id;
      const isHovered = !isDemo && state.hoverCell && state.hoverCell.x === piece.x && state.hoverCell.y === piece.y && !state.paused;
      const showGuides = !isDemo && state.save && state.save.settings && state.save.settings.guides;
      const energized = state.optics && state.optics.mirrorEnergized && state.optics.mirrorEnergized.has(piece.id);

      ctx.save();
      ctx.translate(x, y);
      if (isGhost) ctx.globalAlpha = 0.85;

      // Movable pearl-socket halo base
      if (piece.movable) {
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.12, 0, Math.PI * 2);
        ctx.strokeStyle = isGhost ? "#ffe89e" : "rgba(255, 232, 162, 0.78)";
        ctx.lineWidth = isGhost ? 2.6 : 2;
        ctx.setLineDash([4, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
        // Tiny pearl dots N/S/E/W so movable pieces read immediately!
        for (let i = 0; i < 4; i++) {
          const a = i * Math.PI * 0.5;
          ctx.fillStyle = "#fff1c2";
          ctx.beginPath();
          ctx.arc(Math.cos(a) * r * 1.12, Math.sin(a) * r * 1.12, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Selection / hover ring
      if (isSelected || isHovered) {
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.24, 0, Math.PI * 2);
        ctx.strokeStyle = isSelected ? "rgba(255, 226, 148, 0.92)" : "rgba(130, 238, 245, 0.58)";
        ctx.lineWidth = isSelected ? 2.4 : 1.6;
        ctx.stroke();
      }

      // Subtle 45° angle guide ticks around rotatable pieces
      if (piece.rotatable && showGuides) {
        ctx.strokeStyle = "rgba(175, 238, 245, 0.24)";
        ctx.lineWidth = 1.2;
        for (let i = 0; i < 8; i++) {
          const a = i * Math.PI * 0.25;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92);
          ctx.lineTo(Math.cos(a) * r * 1.04, Math.sin(a) * r * 1.04);
          ctx.stroke();
        }
      }

      // Base pedestal disc
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
      ctx.fillStyle = energized ? "rgba(26, 78, 92, 0.9)" : "rgba(10, 38, 50, 0.85)";
      ctx.fill();
      ctx.strokeStyle = piece.rotatable ? "rgba(162, 232, 238, 0.3)" : "rgba(130, 152, 160, 0.28)";
      ctx.lineWidth = 1.3;
      ctx.stroke();

      // Rotate into piece orientation
      ctx.rotate(angle);

      if (piece.type === "mirror") {
        // Sculpted dual-faced parabolic solar reflector dish
        const half = r * 1.02;
        const thick = Math.max(7, cs * 0.13);
        const curve = thick * 1.15;

        if (energized) {
          // Soft ambient outer bloom when mirror reflects sunlight
          const mirrorGlow = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 1.28);
          mirrorGlow.addColorStop(0, "rgba(255, 244, 198, 0.44)");
          mirrorGlow.addColorStop(0.55, "rgba(54, 232, 255, 0.16)");
          mirrorGlow.addColorStop(1, "rgba(54, 232, 255, 0)");
          ctx.fillStyle = mirrorGlow;
          ctx.beginPath();
          ctx.arc(0, 0, r * 1.28, 0, Math.PI * 2);
          ctx.fill();

          ctx.shadowColor = "rgba(255, 226, 138, 0.78)";
          ctx.shadowBlur = 14;
        }

        // Curved parabolic outer brass shell (concave reflective wings on both faces)
        ctx.beginPath();
        ctx.moveTo(-half, -thick * 0.72);
        ctx.quadraticCurveTo(0, -thick * 0.15 + curve * 0.25, half, -thick * 0.72);
        ctx.lineTo(half, thick * 0.72);
        ctx.quadraticCurveTo(0, thick * 0.15 - curve * 0.25, -half, thick * 0.72);
        ctx.closePath();

        const mg = ctx.createLinearGradient(0, -thick * 0.8, 0, thick * 0.8);
        mg.addColorStop(0, "#f2ffff");
        mg.addColorStop(0.24, "#6be4f2");
        mg.addColorStop(0.5, "#193a4d");
        mg.addColorStop(0.76, "#6be4f2");
        mg.addColorStop(1, "#f2ffff");
        ctx.fillStyle = mg;
        ctx.fill();
        ctx.shadowBlur = 0;

        ctx.strokeStyle = piece.rotatable ? "#ffe7a0" : "#8fa9b2";
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Twin inner parabolic mirror shine arcs
        ctx.strokeStyle = energized ? "#ffffff" : "rgba(232, 252, 255, 0.85)";
        ctx.lineWidth = 2;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(-half * 0.86, -thick * 0.56);
        ctx.quadraticCurveTo(0, -thick * 0.05, half * 0.86, -thick * 0.56);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-half * 0.86, thick * 0.56);
        ctx.quadraticCurveTo(0, thick * 0.05, half * 0.86, thick * 0.56);
        ctx.stroke();

        // Golden brass end pivots
        ctx.fillStyle = piece.rotatable ? "#ffde82" : "#7e9299";
        ctx.beginPath();
        ctx.arc(-half, 0, thick * 0.44, 0, Math.PI * 2);
        ctx.arc(half, 0, thick * 0.44, 0, Math.PI * 2);
        ctx.fill();

        // Glowing central focal prism gem
        ctx.fillStyle = energized ? "#fffef4" : "#d8f8ff";
        ctx.beginPath();
        ctx.arc(0, 0, thick * 0.32, 0, Math.PI * 2);
        ctx.fill();
      } else if (piece.type === "splitter") {
        // Prismatic Half-Silvered Pearl Splitter
        const half = r * 0.96;
        if (energized) {
          ctx.shadowColor = "rgba(130, 240, 255, 0.72)";
          ctx.shadowBlur = 14;
        }

        // Translucent crystal diamond frame
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.76);
        ctx.lineTo(r * 0.76, 0);
        ctx.lineTo(0, r * 0.76);
        ctx.lineTo(-r * 0.76, 0);
        ctx.closePath();
        ctx.fillStyle = energized ? "rgba(132, 238, 252, 0.3)" : "rgba(92, 210, 228, 0.16)";
        ctx.fill();
        ctx.strokeStyle = energized ? "#fff6df" : "rgba(148, 236, 245, 0.78)";
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Half-silvered dashed plane along the mirror axis
        ctx.strokeStyle = "#fff7de";
        ctx.lineWidth = Math.max(3.5, cs * 0.06);
        ctx.lineCap = "round";
        ctx.setLineDash([half * 0.42, half * 0.22]);
        ctx.beginPath();
        ctx.moveTo(-half, 0);
        ctx.lineTo(half, 0);
        ctx.stroke();
        ctx.setLineDash([]);

        // Prismatic center star
        drawShapeIcon(0, 0, r * 0.26, "diamond", "#ffe8a0");
      }

      ctx.restore();

      // Subtle numeric Node badge for quick keyboard switching (1–9)
      if (!isDemo && !isGhost && nodeNum > 0 && piece.rotatable) {
        const bx = x + r * 0.92;
        const by = y - r * 0.92;
        ctx.save();
        ctx.beginPath();
        ctx.arc(bx, by, Math.max(8, cs * 0.12), 0, Math.PI * 2);
        ctx.fillStyle = isSelected ? "#ffe28a" : "rgba(6, 36, 56, 0.88)";
        ctx.fill();
        ctx.strokeStyle = isSelected ? "#fff8dc" : "rgba(110, 232, 246, 0.55)";
        ctx.lineWidth = 1.3;
        ctx.stroke();
        ctx.fillStyle = isSelected ? "#102838" : "#d8f6ff";
        ctx.font = `700 ${Math.max(9, Math.round(cs * 0.14))}px ${UI_FONT}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(nodeNum), bx, by + 0.5);
        ctx.restore();
      }

      // Hint pulse ring
      if (!isDemo && state.hint && state.hint.pieceId === piece.id && !isGhost) {
        const pulse = 0.55 + Math.sin(time * 6.5) * 0.45;
        ctx.save();
        ctx.translate(x, y);
        ctx.beginPath();
        ctx.arc(0, 0, r * (1.28 + pulse * 0.18), 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255, 226, 128, ${0.45 + pulse * 0.5})`;
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();
      }
    }

    function drawRelays(relays, optics, time) {
      const cs = layout.cellSize;
      (relays || []).forEach((rel) => {
        const c = cellCenter(rel.x, rel.y);
        const lit = optics && optics.hitRelays && optics.hitRelays.has(rel.id);
        const r = cs * 0.3;
        ctx.save();
        ctx.translate(c.x, c.y);

        // Energy aura
        const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, r * (lit ? 1.8 : 1.2));
        aura.addColorStop(0, lit ? "rgba(130, 252, 232, 0.72)" : "rgba(110, 210, 224, 0.22)");
        aura.addColorStop(1, "rgba(110, 210, 224, 0)");
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.8, 0, Math.PI * 2);
        ctx.fill();

        // Rotating hex amplifier ring
        ctx.save();
        ctx.rotate(time * (lit ? 1.3 : 0.28));
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3;
          const px = Math.cos(a) * r;
          const py = Math.sin(a) * r;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = lit ? "rgba(128, 250, 228, 0.34)" : "rgba(12, 48, 62, 0.78)";
        ctx.fill();
        ctx.strokeStyle = lit ? "#e8fff9" : "#62e2d4";
        ctx.lineWidth = lit ? 2.4 : 1.8;
        ctx.stroke();
        ctx.restore();

        // Core boost lightning diamond
        drawShapeIcon(0, 0, r * 0.42, "star", lit ? "#ffffff" : "#80f0e0");
        ctx.restore();
      });
    }

    function drawSpores(spores, optics, time) {
      const cs = layout.cellSize;
      (spores || []).forEach((sp) => {
        const c = cellCenter(sp.x, sp.y);
        const purified = optics && optics.purifiedSpores && optics.purifiedSpores.has(sp.id);
        const col = sp.color && sp.color !== "any" ? COLORS[sp.color] : null;
        const r = cs * 0.34;
        ctx.save();
        ctx.translate(c.x, c.y);

        if (purified) {
          // Purified blooming coral halo (light now flows freely!)
          const pg = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 1.45);
          pg.addColorStop(0, "rgba(255, 226, 178, 0.45)");
          pg.addColorStop(1, "rgba(120, 240, 220, 0)");
          ctx.fillStyle = pg;
          ctx.beginPath();
          ctx.arc(0, 0, r * 1.45, 0, Math.PI * 2);
          ctx.fill();

          ctx.beginPath();
          ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = col ? col.mid : "rgba(142, 248, 228, 0.72)";
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.setLineDash([]);
        } else {
          // Dark thorny abyssal blight urchin
          const pulse = 0.94 + Math.sin(time * 3.6 + sp.x * 1.5) * 0.06;
          ctx.save();
          ctx.rotate(-time * 0.45);
          ctx.fillStyle = "#1a1130";
          ctx.strokeStyle = col ? col.mid : "#b26bff";
          ctx.lineWidth = 2;
          ctx.beginPath();
          for (let i = 0; i < 16; i++) {
            const rad = (i % 2 === 0 ? r * 1.05 : r * 0.62) * pulse;
            const a = (i * Math.PI) / 8;
            const px = Math.cos(a) * rad;
            const py = Math.sin(a) * rad;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();

          // Required purifying color glyph inside
          drawShapeIcon(0, 0, r * 0.3, col ? col.shape : "circle", col ? col.mid : "#d8a8ff");
        }
        ctx.restore();
      });
    }

    function drawValves(valves, optics, time) {
      const cs = layout.cellSize;
      (valves || []).forEach((v) => {
        const c = cellCenter(v.x, v.y);
        const lit = optics && optics.valveEnergized && optics.valveEnergized.has(v.x + "," + v.y);
        const r = cs * 0.34;
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(DIRS[v.dir].angle);

        // Arch body
        ctx.beginPath();
        ctx.arc(0, 0, r, -Math.PI * 0.52, Math.PI * 0.52);
        ctx.strokeStyle = lit ? "#fff6d8" : "rgba(148, 224, 232, 0.72)";
        ctx.lineWidth = 3;
        ctx.stroke();

        // Back flat blocker bar
        ctx.beginPath();
        ctx.moveTo(-r * 0.45, -r * 0.62);
        ctx.lineTo(-r * 0.45, r * 0.62);
        ctx.strokeStyle = "rgba(255, 130, 148, 0.72)";
        ctx.lineWidth = 3;
        ctx.lineCap = "round";
        ctx.stroke();

        // Animated forward chevron arrow
        const slide = Math.sin(time * 4.5) * (r * 0.08);
        ctx.strokeStyle = lit ? "#fffef4" : "#80f0f8";
        ctx.lineWidth = 2.6;
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(-r * 0.1 + slide, -r * 0.34);
        ctx.lineTo(r * 0.34 + slide, 0);
        ctx.lineTo(-r * 0.1 + slide, r * 0.34);
        ctx.stroke();

        ctx.restore();
      });
    }

    function drawCoordinates(level) {
      const { originX, originY, cellSize, cols, rows } = layout;
      ctx.save();
      ctx.fillStyle = "rgba(170, 226, 236, 0.42)";
      ctx.font = `600 ${Math.max(10, Math.round(cellSize * 0.16))}px ${UI_FONT}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (let c = 0; c < cols; c++) {
        ctx.fillText(String.fromCharCode(65 + c), originX + (c + 0.5) * cellSize, originY - Math.max(10, cellSize * 0.14));
      }
      ctx.textAlign = "right";
      for (let r = 0; r < rows; r++) {
        ctx.fillText(String(r + 1), originX - Math.max(10, cellSize * 0.14), originY + (r + 0.5) * cellSize);
      }
      ctx.restore();
    }

    function drawGhostPreview(state, time) {
      const gp = state.ghostPreview;
      if (!gp || !gp.optics || !gp.optics.segments) return;
      const cs = layout.cellSize;
      ctx.save();
      ctx.setLineDash([7, 7]);
      ctx.lineDashOffset = -time * 38;
      ctx.lineCap = "round";
      for (const seg of gp.optics.segments) {
        const a = cellCenter(seg.x1, seg.y1);
        const b = cellCenter(seg.x2, seg.y2);
        const col = COLORS[seg.color] || COLORS.sun;
        ctx.strokeStyle = `rgba(${col.rgba}, 0.52)`;
        ctx.lineWidth = Math.max(2, cs * 0.045);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      // Highlight target tile frame
      const tc = cellCenter(gp.gx, gp.gy);
      ctx.strokeStyle = "rgba(255, 226, 148, 0.72)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(tc.x, tc.y, cs * 0.4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      if (gp.type) {
        drawPiece({ id: "__preview__", type: gp.type, x: gp.gx, y: gp.gy, orient: gp.orient || 3, rotatable: true, movable: true }, tc.x, tc.y, gp.orient || 3, state, time, false, true);
      }
    }

    function drawLevel1Guide(level, state, time) {
      if (!level || level.id !== "first-caustic" || state.levelWon) return;
      const optics = state.optics;
      if (optics && optics.litBeacons.size >= level.beacons.length) return;

      const m1 = state.pieces.find((p) => p.id === "m1");
      const m2 = state.pieces.find((p) => p.id === "m2");
      const b1 = (level.beacons || [])[0];
      const cs = layout.cellSize;
      const bob = Math.sin(time * 3.4) * 3;

      function pill(gx, gy, text, accent) {
        const pt = cellCenter(gx, gy);
        const y = pt.y - cs * 0.62 + bob;
        ctx.save();
        ctx.font = `700 ${Math.max(10, Math.round(cs * 0.14))}px ${UI_FONT}`;
        const tw = ctx.measureText(text).width + 18;
        const th = Math.max(20, Math.round(cs * 0.25));
        roundRectPath(pt.x - tw * 0.5, y - th * 0.5, tw, th, 99);
        ctx.fillStyle = "rgba(5, 28, 46, 0.9)";
        ctx.fill();
        ctx.strokeStyle = accent;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.fillStyle = "#fff9e0";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(text, pt.x, y + 0.5);
        ctx.restore();
      }

      if (m1 && m1.orient !== 3) {
        pill(m1.x, m1.y, "1. Tilt Mirror (Click / E)", "#ffe28a");
      } else if (m2 && m2.orient !== 3) {
        pill(m2.x, m2.y, "2. Switch & Tilt Node 2", "#36e8ff");
      }
      if (b1) {
        pill(b1.x, b1.y, "Focus sunlight here", "#ff99c2");
      }
    }

    function drawHintGhost(state, time) {
      const hint = state.hint;
      if (!hint) return;
      const p = hint.pieceId ? state.pieces.find((item) => item.id === hint.pieceId) : null;
      if (!hint.isStockPlacement && !p) return;
      const target = cellCenter(hint.targetX, hint.targetY);
      const cs = layout.cellSize;
      const pulse = 0.35 + Math.sin(time * 5.2) * 0.25;

      ctx.save();
      ctx.translate(target.x, target.y);

      // Highlight target socket if piece needs to move or be placed from Toolkit
      if (hint.isStockPlacement || (p && (hint.targetX !== p.x || hint.targetY !== p.y))) {
        ctx.beginPath();
        ctx.arc(0, 0, cs * 0.42, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255, 226, 128, ${0.5 + pulse * 0.45})`;
        ctx.lineWidth = 2.6;
        ctx.setLineDash([5, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Draw translucent target angle line
      ctx.rotate(hint.targetOrient * Math.PI * 0.25);
      ctx.strokeStyle = `rgba(255, 234, 156, ${0.55 + pulse * 0.35})`;
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-cs * 0.34, 0);
      ctx.lineTo(cs * 0.34, 0);
      ctx.stroke();

      ctx.restore();
    }

    function drawEffects(effects) {
      if (!effects || effects.length === 0) return;
      ctx.save();
      for (const fx of effects) {
        const life = fx.life / fx.maxLife;
        if (fx.kind === "ripple") {
          const pt = cellCenter(fx.gx, fx.gy);
          const rad = layout.cellSize * (0.25 + (1 - life) * (fx.radius || 1.1));
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, rad, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(${fx.rgba || "255, 226, 148"}, ${life * 0.78})`;
          ctx.lineWidth = 2.8 * life;
          ctx.stroke();
        } else if (fx.kind === "tide_surge") {
          // Smooth sweeping ocean wave curtain across screen on Flood/Ebb reversal
          const p = 1 - life;
          const x = fx.dir > 0 ? p * (width + 260) - 130 : (1 - p) * (width + 260) - 130;
          const sg = ctx.createLinearGradient(x - 130, 0, x + 130, 0);
          const col = fx.dir > 0 ? "54, 232, 255" : "255, 138, 184";
          sg.addColorStop(0, `rgba(${col}, 0)`);
          sg.addColorStop(0.5, `rgba(${col}, ${life * 0.22})`);
          sg.addColorStop(1, `rgba(${col}, 0)`);
          ctx.fillStyle = sg;
          ctx.fillRect(x - 130, 0, 260, height);
        } else if (fx.kind === "spark") {
          ctx.fillStyle = `rgba(${fx.rgba || "255, 232, 160"}, ${life})`;
          ctx.beginPath();
          ctx.arc(fx.x, fx.y, Math.max(1.2, fx.r * life), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    /* ---------------------- Main Render ---------------------- */

    function render(state, time) {
      const reduced = !!(state.save && state.save.settings && state.save.settings.reducedMotion);
      const isDemo = state.screen === "title";
      const zone = isDemo ? ZONES.lagoon : (state.screen === "endless" ? ZONES.abyss : getZoneForLevel(state.levelIndex, state.level));
      const tideFlow = state.tide ? state.tide.flow : 1;
      drawBackground(time, reduced, zone, tideFlow);

      const activeLevel = isDemo ? CC.TITLE_DEMO : state.level;
      if (!activeLevel) return;

      const activePieces = isDemo ? activeLevel.pieces : state.pieces;
      const activeOptics = isDemo ? (demoOpticsCache || (demoOpticsCache = CC.Optics.traceLevel(activeLevel, activePieces))) : state.optics;

      const hasDock = !isDemo && ((activeLevel.inventory && ((activeLevel.inventory.mirror || 0) > 0 || (activeLevel.inventory.splitter || 0) > 0)) ||
        (state.pieces || []).some((p) => p.fromStock));
      computeLayout(activeLevel, isDemo, hasDock);

      // On Title screen, render the live luminous observatory gently dimmed behind the card
      ctx.save();
      if (isDemo) ctx.globalAlpha = 0.72;

      drawBoardFrame(activeLevel, state, time, isDemo);
      if (!isDemo && state.save && state.save.settings && state.save.settings.showCoords) {
        drawCoordinates(activeLevel);
      }
      drawWalls(activeLevel.walls, activeOptics);
      drawPortals(activeLevel.portals, activeOptics, reduced ? 0 : time);
      drawSwitches(activeLevel.switches, activeOptics, reduced ? 0 : time);
      drawGates(activeLevel.gates, activeOptics, reduced ? 0 : time);
      drawTideBarriers(activeLevel.tideBarriers, isDemo ? null : state.barrierStates, reduced ? 0 : time);
      drawValves(activeLevel.valves, activeOptics, reduced ? 0 : time);
      drawFilters(activeLevel.filters, activeOptics);
      drawRelays(activeLevel.relays, activeOptics, reduced ? 0 : time);
      drawSpores(activeLevel.spores, activeOptics, reduced ? 0 : time);
      drawPearls(activeLevel.pearls, activeOptics, reduced ? 0 : time);
      drawBeams(activeOptics, time, reduced, state.save && state.save.settings);
      drawEmitters(activeLevel.emitters, reduced ? 0 : time);
      drawBeacons(activeLevel.beacons, activeOptics, isDemo ? null : state.beaconCharge, reduced ? 0 : time);

      if (!isDemo) {
        drawGhostPreview(state, time);
        drawHintGhost(state, time);
        drawLevel1Guide(activeLevel, state, time);
      }

      // Draw interactive pieces with 1-based node badges
      const dragActive = !isDemo && state.drag && state.drag.active;
      let nodeCounter = 0;
      activePieces.forEach((p) => {
        const nNum = (p.rotatable || p.movable) ? ++nodeCounter : 0;
        if (dragActive && state.drag.pieceId === p.id) return;
        const vPos = !isDemo && state.visualPos[p.id] ? state.visualPos[p.id] : { x: p.x, y: p.y };
        const vAng = !isDemo && state.visualAngles[p.id] !== undefined ? state.visualAngles[p.id] : p.orient;
        const pt = cellCenter(vPos.x, vPos.y);
        drawPiece(p, pt.x, pt.y, vAng, state, time, isDemo, false, nNum);
      });

      // Draw dragged piece floating under pointer
      if (dragActive) {
        const dp = activePieces.find((p) => p.id === state.drag.pieceId);
        if (dp) {
          const vAng = state.visualAngles[dp.id] !== undefined ? state.visualAngles[dp.id] : dp.orient;
          drawPiece(dp, state.drag.curX, state.drag.curY, vAng, state, time, false, true);
        }
      }

      if (!isDemo) drawEffects(state.effects);

      ctx.restore();
    }

    resize();

    return {
      resize,
      render,
      getLayout: () => layout,
      cellCenter,
      screenToCell(x, y) {
        const c = Math.floor((x - layout.originX) / layout.cellSize);
        const r = Math.floor((y - layout.originY) / layout.cellSize);
        if (c < 0 || r < 0 || c >= layout.cols || r >= layout.rows) return null;
        return { x: c, y: r };
      }
    };
  }

  CC.Renderer = { createRenderer };
})(window);
