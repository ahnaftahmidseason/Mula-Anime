// ==========================================================================
// MULA ANIME — Butter-Smooth Starfield Canvas + Hardware Custom Cursors
// - Default cursor: Chrome (Holographic Metallic Arrow), switchable to
//   Sleek 3D, Pixel Hand, or System (Off) at native OS hardware speed.
// - Works with ALL cursors: crisp twinkling emerald/cyan stars, drifting
//   glowing motes, subtle cursor-lit dot grid & delicate constellation lines
//   in the empty dark spaces — optimized for silky smooth performance!
// ==========================================================================

import { Storage } from './storage.js';
import { applyCursorStyle, CURSOR_STYLES } from './cursors.js';

export { CURSOR_STYLES };

class SmoothStarfieldAndCursors {
  constructor() {
    const prefs = Storage.getPrefs();
    this.cursorMode = prefs.cursorMode || 'chrome';
    this.colorTheme = prefs.colorTheme || 'emerald';
    this.starfieldEnabled = prefs.ambientFx !== false;
    this.isTouch = window.matchMedia('(pointer: coarse)').matches;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.rgb1 = '46, 229, 138';
    this.rgbBright = '82, 247, 166';
    this.rgb2 = '34, 211, 238';

    this.canvas = document.getElementById('ambient-canvas');
    if (!this.canvas) {
      this.canvas = document.createElement('canvas');
      this.canvas.id = 'ambient-canvas';
      this.canvas.setAttribute('aria-hidden', 'true');
      document.body.prepend(this.canvas);
    }
    this.ctx = this.canvas.getContext('2d', { alpha: true });

    this.width = window.innerWidth;
    this.height = window.innerHeight;
    // Cap DPR at 1.5 for silky 60-120fps smooth performance on all screens
    this.dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    this.pointer = { x: this.width * 0.72, y: this.height * 0.28, active: false };
    this.smooth = { x: this.width * 0.72, y: this.height * 0.28 };
    this.stars = [];
    this.bgTwinkles = [];
    this.ripples = [];
    this.rafId = null;
    this.time = 0;

    this.init();
  }

  init() {
    // 0. Apply saved color theme & read its live RGB tokens for the starfield
    this.setColorTheme(this.colorTheme);

    // 1. Always apply chosen native hardware cursor (zero lag!)
    if (!this.isTouch) {
      applyCursorStyle(this.cursorMode);
    }

    // 2. On touch/mobile devices, skip the 60fps JS canvas loop so scrolling is 100% butter-smooth!
    // Mobile gets a crisp zero-CPU CSS starfield instead (see theme.css).
    if (!this.ctx || this.reducedMotion || this.isTouch || window.innerWidth <= 768) {
      this.canvas.style.display = 'none';
      return;
    }

    this.resize();
    this.spawnStars();
    this.bindEvents();
    this.setAmbientGlow(this.starfieldEnabled);
  }

  setColorTheme(themeId) {
    const valid = ['emerald', 'purple', 'yellow', 'orange', 'blue', 'rose'];
    this.colorTheme = valid.includes(themeId) ? themeId : 'emerald';
    document.documentElement.setAttribute('data-theme', this.colorTheme);
    const cs = getComputedStyle(document.documentElement);
    this.rgb1 = cs.getPropertyValue('--accent-rgb').trim() || '46, 229, 138';
    this.rgbBright = cs.getPropertyValue('--accent-bright-rgb').trim() || '82, 247, 166';
    this.rgb2 = cs.getPropertyValue('--accent2-rgb').trim() || '34, 211, 238';
  }

  setMode(modeId) {
    this.cursorMode = applyCursorStyle(modeId);
  }

  setAmbientGlow(enabled) {
    this.starfieldEnabled = Boolean(enabled);
    if (!this.canvas || !this.ctx) return;
    if (this.starfieldEnabled && !this.reducedMotion) {
      this.canvas.style.opacity = '1';
      this.start();
    } else {
      this.stop();
      this.ctx.clearRect(0, 0, this.width, this.height);
      this.canvas.style.opacity = '0';
    }
  }

  resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  spawnStars() {
    const area = this.width * this.height;
    // Floating glowing star motes (interactive with cursor)
    const count = Math.min(46, Math.max(24, Math.floor(area / 30000)));
    this.stars = Array.from({ length: count }, () => ({
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      vx: (Math.random() - 0.5) * 0.28,
      vy: (Math.random() - 0.5) * 0.28 - 0.07,
      r: 1.0 + Math.random() * 1.9,
      alpha: 0.22 + Math.random() * 0.44,
      phase: Math.random() * Math.PI * 2,
      cyan: Math.random() > 0.72,
      sparkle: Math.random() > 0.65,
    }));

    // Subtle distant twinkling micro-stars across the dark sky
    const twinkleCount = Math.min(40, Math.max(18, Math.floor(area / 38000)));
    this.bgTwinkles = Array.from({ length: twinkleCount }, () => ({
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      r: 0.6 + Math.random() * 1.05,
      phase: Math.random() * Math.PI * 2,
      speed: 0.014 + Math.random() * 0.025,
    }));
  }

  bindEvents() {
    let resizeTimer = null;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        this.resize();
        this.spawnStars();
      }, 120);
    });

    window.addEventListener(
      'pointermove',
      (e) => {
        this.pointer.x = e.clientX;
        this.pointer.y = e.clientY;
        this.pointer.active = true;

        // Lightweight category pill rim spotlight
        const pill = e.target?.closest?.('.cat-pill');
        if (pill) {
          const r = pill.getBoundingClientRect();
          pill.style.setProperty('--mx', `${e.clientX - r.left}px`);
          pill.style.setProperty('--my', `${e.clientY - r.top}px`);
        }
      },
      { passive: true }
    );

    window.addEventListener('pointerleave', () => {
      this.pointer.active = false;
    });

    window.addEventListener(
      'pointerdown',
      (e) => {
        if (!this.starfieldEnabled || this.isTouch) return;
        if (this.ripples.length < 4) {
          this.ripples.push({ x: e.clientX, y: e.clientY, r: 8, maxR: 120, alpha: 0.3 });
        }
      },
      { passive: true }
    );

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.stop();
      } else if (this.starfieldEnabled && !this.reducedMotion) {
        this.start();
      }
    });
  }

  start() {
    if (this.rafId) return;
    const loop = () => {
      this.render();
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  stop() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  render() {
    const ctx = this.ctx;
    this.time += 0.016;
    ctx.clearRect(0, 0, this.width, this.height);

    const targetX = this.pointer.active
      ? this.pointer.x
      : this.width * 0.5 + Math.cos(this.time * 0.32) * (this.width * 0.28);
    const targetY = this.pointer.active
      ? this.pointer.y
      : this.height * 0.36 + Math.sin(this.time * 0.25) * (this.height * 0.16);

    this.smooth.x += (targetX - this.smooth.x) * 0.12;
    this.smooth.y += (targetY - this.smooth.y) * 0.12;

    const sx = this.smooth.x;
    const sy = this.smooth.y;

    // 1. Soft Cursor Aurora Wash in Dark Space (adapts to active theme color!)
    const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, 290);
    grad.addColorStop(0, this.pointer.active ? `rgba(${this.rgb1}, 0.12)` : `rgba(${this.rgb1}, 0.065)`);
    grad.addColorStop(0.45, `rgba(${this.rgb2}, 0.04)`);
    grad.addColorStop(1, 'rgba(7, 10, 13, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);

    // 2. Distant Twinkling Micro-Stars
    for (let i = 0; i < this.bgTwinkles.length; i++) {
      const t = this.bgTwinkles[i];
      t.phase += t.speed;
      const a = 0.12 + Math.abs(Math.sin(t.phase)) * 0.36;
      ctx.fillStyle = `rgba(${this.rgbBright}, ${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Subtle Cursor-Illuminated Dot Grid (only computed inside radius!)
    const spacing = 44;
    const revealR = 195;
    const revealRSq = revealR * revealR;
    const startCol = Math.max(0, Math.floor((sx - revealR) / spacing));
    const endCol = Math.min(Math.ceil(this.width / spacing), Math.ceil((sx + revealR) / spacing));
    const startRow = Math.max(0, Math.floor((sy - revealR) / spacing));
    const endRow = Math.min(Math.ceil(this.height / spacing), Math.ceil((sy + revealR) / spacing));

    for (let r = startRow; r <= endRow; r++) {
      for (let c = startCol; c <= endCol; c++) {
        const gx = c * spacing;
        const gy = r * spacing;
        const dx = gx - sx;
        const dy = gy - sy;
        const distSq = dx * dx + dy * dy;
        if (distSq < revealRSq) {
          const dist = Math.sqrt(distSq);
          const eased = (1 - dist / revealR) ** 2;
          ctx.fillStyle = `rgba(${this.rgbBright}, ${(0.04 + eased * 0.3).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(gx - (dx / (dist || 1)) * eased * 4, gy - (dy / (dist || 1)) * eased * 4, 0.85 + eased * 1.0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // 4. Floating Glowing Stars + Delicate Constellation Threads
    const linkR = 148;
    const linkRSq = linkR * linkR;
    for (let i = 0; i < this.stars.length; i++) {
      const s = this.stars[i];
      s.phase += 0.024;
      s.x += s.vx + Math.sin(s.phase) * 0.12;
      s.y += s.vy;

      if (s.x < -10) s.x = this.width + 10;
      if (s.x > this.width + 10) s.x = -10;
      if (s.y < -10) s.y = this.height + 10;
      if (s.y > this.height + 10) s.y = -10;

      const dx = sx - s.x;
      const dy = sy - s.y;
      const distSq = dx * dx + dy * dy;
      let boost = 0;

      if (distSq < linkRSq) {
        const dist = Math.sqrt(distSq);
        boost = 1 - dist / linkR;
        s.x += (dx / (dist || 1)) * boost * 0.25;
        s.y += (dy / (dist || 1)) * boost * 0.25;

        if (this.pointer.active) {
          ctx.beginPath();
          ctx.moveTo(s.x, s.y);
          ctx.lineTo(sx, sy);
          ctx.strokeStyle = s.cyan
            ? `rgba(${this.rgb2}, ${(boost * 0.19).toFixed(3)})`
            : `rgba(${this.rgb1}, ${(boost * 0.22).toFixed(3)})`;
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
      }

      for (let j = i + 1; j < this.stars.length; j++) {
        const s2 = this.stars[j];
        const d2Sq = (s.x - s2.x) ** 2 + (s.y - s2.y) ** 2;
        if (d2Sq < 8400) {
          const lineA = (1 - Math.sqrt(d2Sq) / 92) * (0.06 + boost * 0.12);
          ctx.beginPath();
          ctx.moveTo(s.x, s.y);
          ctx.lineTo(s2.x, s2.y);
          ctx.strokeStyle = `rgba(${this.rgb1}, ${lineA.toFixed(3)})`;
          ctx.lineWidth = 0.6;
          ctx.stroke();
        }
      }

      const twinkle = 0.68 + Math.sin(s.phase * 1.5) * 0.32;
      const alpha = Math.min(0.95, s.alpha * twinkle + boost * 0.42);
      const radius = s.r + boost * 1.15;

      ctx.beginPath();
      ctx.arc(s.x, s.y, radius * 2.2, 0, Math.PI * 2);
      ctx.fillStyle = s.cyan
        ? `rgba(${this.rgb2}, ${(alpha * 0.2).toFixed(3)})`
        : `rgba(${this.rgb1}, ${(alpha * 0.22).toFixed(3)})`;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(s.x, s.y, radius, 0, Math.PI * 2);
      ctx.fillStyle = s.cyan
        ? `rgba(${this.rgb2}, ${alpha.toFixed(3)})`
        : `rgba(${this.rgbBright}, ${alpha.toFixed(3)})`;
      ctx.fill();

      if (s.sparkle && alpha > 0.42) {
        const arm = radius * 2.7;
        ctx.beginPath();
        ctx.moveTo(s.x - arm, s.y);
        ctx.lineTo(s.x + arm, s.y);
        ctx.moveTo(s.x, s.y - arm);
        ctx.lineTo(s.x, s.y + arm);
        ctx.strokeStyle = `rgba(${this.rgbBright}, ${(alpha * 0.5).toFixed(3)})`;
        ctx.lineWidth = 0.7;
        ctx.stroke();
      }
    }

    // 5. Gentle Click Ripples
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const rp = this.ripples[i];
      rp.r += 3.5;
      rp.alpha *= 0.92;
      if (rp.alpha < 0.01 || rp.r >= rp.maxR) {
        this.ripples.splice(i, 1);
        continue;
      }
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${this.rgb1}, ${rp.alpha.toFixed(3)})`;
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
  }
}

export function initAmbientFX() {
  return new SmoothStarfieldAndCursors();
}
