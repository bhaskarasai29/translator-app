/*! Akshara — Telugu Font Studio | Copyright (c) 2026 brotherstwin. All rights reserved. */
/*
 * Canvas text renderer — used for both the gallery previews and the exported images,
 * so what you see is exactly what you download.
 */
(function (global) {
  'use strict';

  const FALLBACK = '"Noto Sans Telugu", "Nirmala UI", "Gautami", "Telugu Sangam MN", "Kohinoor Telugu", sans-serif';
  const REF_GLYPHS = 'కొక్షృౄజ్ఞ';

  // latin: optional CSS family for English letters / numbers. Telugu letters aren't in it,
  // so the browser falls through to the Telugu font for them.
  function fontString(font, weight, px, latin) {
    return `${weight || 400} ${px}px ${latin ? latin + ', ' : ''}${font.css}, ${FALLBACK}`;
  }

  function linearGradient(ctx, angle, x, y, w, h, c1, c2) {
    const t = ((angle || 0) % 360) * Math.PI / 180;
    const dx = Math.sin(t), dy = -Math.cos(t);            // CSS convention: 0° = to top, 90° = to right
    const half = (Math.abs(w * dx) + Math.abs(h * dy)) / 2;
    const cx = x + w / 2, cy = y + h / 2;
    const g = ctx.createLinearGradient(cx - dx * half, cy - dy * half, cx + dx * half, cy + dy * half);
    g.addColorStop(0, c1);
    g.addColorStop(1, c2);
    return g;
  }

  function setSpacing(ctx, px) {
    if ('letterSpacing' in ctx) ctx.letterSpacing = `${px}px`;
  }

  function wrapLines(ctx, text, maxW) {
    const out = [];
    for (const para of text.split('\n')) {
      if (!para.trim()) { out.push(''); continue; }
      let line = '';
      for (const word of para.split(/ +/)) {
        const test = line ? line + ' ' + word : word;
        if (line && ctx.measureText(test).width > maxW) { out.push(line); line = word; }
        else line = test;
      }
      out.push(line);
    }
    return out;
  }

  function measure(ctx, lines, px) {
    const ref = ctx.measureText(REF_GLYPHS);
    const refA = ref.actualBoundingBoxAscent || px * 0.8;
    const refD = ref.actualBoundingBoxDescent || px * 0.35;
    return lines.map((text) => {
      if (!text) return { text, w: 0, inkL: 0, box: 0, asc: refA * 0.7, desc: refD * 0.5 };
      const m = ctx.measureText(text);
      const inkL = Math.max(0, m.actualBoundingBoxLeft || 0);
      const right = Math.max(m.width, m.actualBoundingBoxRight || 0);
      return {
        text, w: m.width, inkL, box: inkL + right,
        asc: m.actualBoundingBoxAscent ?? refA,
        desc: m.actualBoundingBoxDescent ?? refD,
      };
    });
  }

  function effectExtent(style) {
    let e = 0;
    if (style.stroke && style.stroke.on) e += style.stroke.width;
    if (style.shadow && style.shadow.on) e += style.shadow.blur + Math.max(Math.abs(style.shadow.x), Math.abs(style.shadow.y));
    return e;
  }

  /**
   * Render text to a canvas.
   * @param {HTMLCanvasElement} canvas
   * @param {object} o
   *   text, font, style
   *   scale      – pixel multiplier (devicePixelRatio for previews, 1–4 for export)
   *   width      – fixed canvas width in device px (height auto unless `height` is set)
   *   height     – fixed canvas height in device px
   *   maxWidth   – wrap width (design px) when width is auto
   *   padding    – overrides style.padding (design px)
   *   sizeFactor – multiplies the font size (used for fixed social sizes)
   *   opaque     – force a white background when the style is transparent (JPG)
   *   colorFor   – optional (word, index) => colour, for per-word / multi-colour text
   *   latin      – optional CSS font family used for English letters and numbers
   * @returns {{width:number,height:number,fontPx:number}}
   */
  function render(canvas, o) {
    const { font, style } = o;
    const text = o.text && o.text.trim() ? o.text : (o.placeholder || 'నమస్కారం');
    const scale = o.scale || 1;
    const ctx = canvas.getContext('2d');

    const padding = (o.padding ?? style.padding) * scale;
    const basePx = style.size * scale * (o.sizeFactor || 1);
    let px = basePx;
    let k = px / style.size;           // multiplier for design-px values (effects, spacing)
    let lines, metrics, ext, availW, blockW, blockH, A, D, adv;

    for (let iter = 0; iter < 8; iter++) {
      k = px / style.size;
      ext = effectExtent(style) * k;
      ctx.font = fontString(font, style.weight, px, o.latin);
      setSpacing(ctx, style.letterSpacing * k);

      availW = o.width ? o.width - 2 * (padding + ext) : (o.maxWidth || 1000) * scale;
      availW = Math.max(availW, px);
      lines = wrapLines(ctx, text, availW);
      metrics = measure(ctx, lines, px);

      blockW = Math.max(...metrics.map((m) => m.box), 1);
      A = Math.max(...metrics.map((m) => m.asc));
      D = Math.max(...metrics.map((m) => m.desc));
      adv = px * style.lineHeight;
      blockH = A + (lines.length - 1) * adv + D;

      let shrink = 1;
      if (o.width && blockW > availW) shrink = Math.min(shrink, availW / blockW);
      if (o.height) {
        const availH = o.height - 2 * (padding + ext);
        if (blockH > availH) shrink = Math.min(shrink, availH / blockH);
      }
      if (shrink >= 0.999 || px < 6) break;
      px = Math.max(6, px * shrink * 0.98);
    }

    const W = Math.ceil(o.width || blockW + 2 * (padding + ext));
    const H = Math.ceil(o.height || blockH + 2 * (padding + ext));
    canvas.width = W;
    canvas.height = H;

    // canvas resize resets context state
    ctx.font = fontString(font, style.weight, px, o.latin);
    setSpacing(ctx, style.letterSpacing * k);
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.clearRect(0, 0, W, H);

    // background
    const bg = style.bg;
    if (bg.type === 'solid') { ctx.fillStyle = bg.c1; ctx.fillRect(0, 0, W, H); }
    else if (bg.type === 'gradient') { ctx.fillStyle = linearGradient(ctx, bg.angle, 0, 0, W, H, bg.c1, bg.c2); ctx.fillRect(0, 0, W, H); }
    else if (o.opaque) { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H); }

    // layout
    const blockX = (W - blockW) / 2;
    const top = (H - blockH) / 2;
    const pos = metrics.map((m, i) => {
      let left = blockX;
      if (style.align === 'center') left = blockX + (blockW - m.box) / 2;
      else if (style.align === 'right') left = blockX + blockW - m.box;
      return { text: m.text, x: left + m.inkL, y: top + A + i * adv };
    });

    // text fill
    const t = style.text;
    ctx.fillStyle = t.type === 'gradient'
      ? linearGradient(ctx, t.angle, blockX, top, blockW, blockH, t.c1, t.c2)
      : t.c1;

    const sh = style.shadow;
    const applyShadow = (on) => {
      if (on && sh && sh.on) {
        ctx.shadowColor = sh.color;
        ctx.shadowBlur = sh.blur * k;
        ctx.shadowOffsetX = sh.x * k;
        ctx.shadowOffsetY = sh.y * k;
      } else {
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0;
      }
    };

    if (style.stroke && style.stroke.on) {
      ctx.lineJoin = 'round';
      ctx.miterLimit = 2;
      ctx.lineWidth = style.stroke.width * 2 * k;
      ctx.strokeStyle = style.stroke.color;
      applyShadow(true);
      pos.forEach((p) => p.text && ctx.strokeText(p.text, p.x, p.y));
      applyShadow(false);
    } else {
      applyShadow(true);
    }
    if (typeof o.colorFor === 'function') {
      // Per-word colours: draw each word at its offset in the line. Words are split on spaces,
      // so Telugu shaping (conjuncts, vowel signs) is never broken.
      const base = ctx.fillStyle;
      let wi = 0;
      pos.forEach((p) => {
        if (!p.text) return;
        let prefix = '';
        p.text.split(' ').forEach((w, j) => {
          if (j > 0) prefix += ' ';
          if (w) {
            const x = p.x + (prefix ? ctx.measureText(prefix).width : 0);
            ctx.fillStyle = o.colorFor(w, wi++) || base;
            ctx.fillText(w, x, p.y);
          }
          prefix += w;
        });
      });
    } else {
      pos.forEach((p) => p.text && ctx.fillText(p.text, p.x, p.y));
    }
    applyShadow(false);

    return { width: W, height: H, fontPx: px };
  }

  global.TextRenderer = { render, fontString };
})(window);
