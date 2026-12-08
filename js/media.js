/*! Akshara — Telugu Font Studio | Copyright (c) 2026 brotherstwin. All rights reserved. */
/*
 * Photo & Video tab: upload a photo or video, add Telugu / English captions, drag them into
 * place, style them, set when they show (videos), and download the finished photo or video.
 * Everything happens on the device: nothing is uploaded anywhere.
 */
(function () {
  'use strict';

  const A = window.AksharaApp;
  const { render } = window.TextRenderer;
  if (!A) return;

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const SWATCHES = ['#ffffff', '#000000', '#ffe14d', '#f2c335', '#ff9a3c', '#ff6a1a', '#e5293a', '#ff5fa2',
                    '#9152f7', '#2f7cf6', '#19b3a6', '#2fbf5f'];
  const BOX = { none: null, dark: 'rgba(0,0,0,0.62)', light: 'rgba(255,255,255,0.88)' };
  const PREVIEW_MAX = 1600;   // longest side of the on-screen canvas
  const PHOTO_MAX = 4096;     // longest side of a downloaded photo
  const VIDEO_MAX = 1920;     // longest side of a downloaded video

  const M = {
    kind: null,        // 'image' | 'video'
    url: '', name: '', w: 0, h: 0,
    img: null, video: null,
    captions: [], sel: null,
    exporting: null,   // { cancel() }
  };
  let nextId = 1;

  /* ------------------------------------------------------------------ fonts */
  const loadedFonts = new Set();
  function fontOf(cap) { return A.FONT_BY_ID.get(cap.font) || A.FONTS[0]; }
  function ensureCapFont(cap) {
    const f = fontOf(cap);
    if (loadedFonts.has(f.id + '|' + cap.text)) return;
    A.ensureFont(f, cap.text || 'అA').then(() => { loadedFonts.add(f.id + '|' + cap.text); bitmapCache.clear(); draw(); });
  }

  /* ------------------------------------------------------------------ caption drawing */
  const bitmapCache = new Map();

  function captionStyle(cap, H) {
    const size = Math.max(8, (cap.sizePct / 100) * H);
    return {
      size, weight: cap.bold ? 700 : 400, align: 'center', lineHeight: 1.25, letterSpacing: 0, padding: 0,
      text: { type: 'solid', c1: cap.color, c2: cap.color, angle: 90 },
      bg: { type: 'none' },
      shadow: cap.shadow ? { on: true, color: 'rgba(0,0,0,0.55)', blur: size * 0.14, x: 0, y: size * 0.05 } : { on: false },
      stroke: cap.outline ? { on: true, color: cap.color.toLowerCase() === '#000000' ? '#ffffff' : '#000000', width: Math.max(1, size * 0.055) } : { on: false },
    };
  }

  function captionBitmap(cap, W, H) {
    const key = [cap.text, cap.font, cap.sizePct, cap.color, cap.bold, cap.shadow, cap.outline, W, H].join('|');
    let bmp = bitmapCache.get(cap.id);
    if (bmp && bmp.key === key) return bmp;
    const style = captionStyle(cap, H);
    const c = document.createElement('canvas');
    render(c, {
      text: cap.text || ' ', font: fontOf(cap), style, scale: 1,
      maxWidth: W * 0.9, padding: style.size * (cap.box === 'none' ? 0.1 : 0.32), placeholder: ' ',
    });
    bmp = { key, canvas: c };
    bitmapCache.set(cap.id, bmp);
    return bmp;
  }

  function isActive(cap, t) {
    if (M.kind !== 'video') return true;
    const end = cap.end == null ? Infinity : cap.end;
    return t >= cap.start && t <= end;
  }

  // Draw media + active captions onto ctx at W×H. Returns caption boxes (for dragging).
  function compose(ctx, W, H, t, mediaEl) {
    ctx.clearRect(0, 0, W, H);
    if (mediaEl) ctx.drawImage(mediaEl, 0, 0, W, H);
    const boxes = [];
    for (const cap of M.captions) {
      if (!cap.text.trim() || !isActive(cap, t)) continue;
      const { canvas: b } = captionBitmap(cap, W, H);
      const x = cap.x * W - b.width / 2, y = cap.y * H - b.height / 2;
      const fill = cap.box === 'colour' ? cap.boxColor : BOX[cap.box];
      if (fill) {
        ctx.save();
        ctx.fillStyle = fill;
        ctx.beginPath();
        const r = Math.min(b.height * 0.25, 24 * (H / 1080) + 6);
        if (ctx.roundRect) ctx.roundRect(x, y, b.width, b.height, r); else ctx.rect(x, y, b.width, b.height);
        ctx.fill();
        ctx.restore();
      }
      ctx.drawImage(b, x, y);
      boxes.push({ id: cap.id, x, y, w: b.width, h: b.height });
    }
    return boxes;
  }

  /* ------------------------------------------------------------------ stage */
  let stage, sctx, boxes = [], raf = 0;

  function fitSize(w, h, max) {
    const k = Math.min(1, max / Math.max(w, h));
    const even = (n) => Math.max(2, Math.round((n * k) / 2) * 2);
    return [even(w), even(h)];
  }

  function draw() {
    if (!M.kind) return;
    const t = M.kind === 'video' ? M.video.currentTime : 0;
    boxes = compose(sctx, stage.width, stage.height, t, M.kind === 'video' ? M.video : M.img);
    // selection outline
    const b = boxes.find((x) => x.id === M.sel);
    if (b) {
      sctx.save();
      sctx.strokeStyle = '#ee3d6e';
      sctx.lineWidth = Math.max(2, stage.width / 500);
      sctx.setLineDash([sctx.lineWidth * 4, sctx.lineWidth * 3]);
      sctx.strokeRect(b.x - 4, b.y - 4, b.w + 8, b.h + 8);
      sctx.restore();
    }
    if (M.kind === 'video') updateTime();
  }

  function loop() {
    draw();
    raf = M.kind === 'video' && !M.video.paused && !M.video.ended ? requestAnimationFrame(loop) : 0;
  }

  /* ------------------------------------------------------------------ loading media */
  function openFile(file) {
    if (!file) return;
    const isVideo = file.type.startsWith('video/');
    const isImage = file.type.startsWith('image/');
    if (!isVideo && !isImage) return A.toast('Please choose a photo or a video');
    if (M.exporting) M.exporting.cancel();
    if (M.url) URL.revokeObjectURL(M.url);
    if (M.video) { M.video.pause(); M.video.removeAttribute('src'); M.video.load(); }
    M.url = URL.createObjectURL(file);
    M.name = file.name.replace(/\.[^.]+$/, '') || 'akshara';
    bitmapCache.clear();

    if (isImage) {
      const img = new Image();
      img.onload = () => {
        M.kind = 'image'; M.img = img; M.video = null; M.w = img.naturalWidth; M.h = img.naturalHeight;
        afterLoad();
      };
      img.onerror = () => A.toast('This photo format isn’t supported here. Try a JPG or PNG.');
      img.src = M.url;
    } else {
      const v = M.videoEl;
      v.src = M.url;
      v.onloadedmetadata = () => {
        M.kind = 'video'; M.video = v; M.img = null; M.w = v.videoWidth; M.h = v.videoHeight;
        if (!M.w) return A.toast('This video format isn’t supported here. Try an MP4.');
        v.currentTime = 0.01;
        afterLoad();
      };
      v.onerror = () => A.toast('This video format isn’t supported here. Try an MP4.');
    }
  }

  function afterLoad() {
    [stage.width, stage.height] = fitSize(M.w, M.h, PREVIEW_MAX);
    $('#mdEmpty').hidden = true;
    $('#mdWork').hidden = false;
    $('#mdFileName').textContent = M.name;
    $('#mdVideoBar').hidden = M.kind !== 'video';
    $('#mdPhotoExport').hidden = M.kind !== 'image';
    $('#mdVideoExport').hidden = M.kind !== 'video';
    if (M.kind === 'video') {
      $('#mdSeek').max = M.video.duration || 0;
      $('#mdFormatNote').textContent = 'Saves as ' + (pickMime().includes('mp4') ? 'MP4' : 'WebM') + ', with the original sound.';
    }
    if (!M.captions.length) addCaption(A.getText ? A.getText() : '');
    renderList();
    draw();
  }

  /* ------------------------------------------------------------------ captions */
  function addCaption(text) {
    const telugu = /[ఀ-౿]/.test(text || '');
    const cap = {
      id: nextId++, raw: text || '', phonetic: !telugu, text: text || '',
      font: telugu || !text ? A.FONTS[0].id : (A.EN_FONTS[0] ? A.EN_FONTS[0].id : A.FONTS[0].id),
      sizePct: 8, color: '#ffffff', bold: false, box: 'none', boxColor: '#e5293a', outline: true, shadow: true,
      x: 0.5, y: Math.min(0.88, 0.82 - (M.captions.length % 4) * 0.12 + 0.06),
      start: 0, end: null,
    };
    if (cap.phonetic) cap.text = A.toTelugu(cap.raw);
    if (M.kind === 'video' && M.video) cap.start = Math.max(0, +M.video.currentTime.toFixed(1));
    M.captions.push(cap);
    M.sel = cap.id;
    ensureCapFont(cap);
    renderList();
    draw();
    return cap;
  }

  function capById(id) { return M.captions.find((c) => c.id === id); }

  function fontOptions(selected) {
    const te = A.FONTS.map((f) => `<option value="${f.id}"${f.id === selected ? ' selected' : ''}>${esc(f.name)}</option>`).join('');
    const enList = A.EN_FONTS.filter((f) => f.featured || f.id === selected);
    const en = enList.map((f) => `<option value="${f.id}"${f.id === selected ? ' selected' : ''}>${esc(f.name)}</option>`).join('');
    return `<optgroup label="Telugu fonts">${te}</optgroup><optgroup label="English fonts">${en}</optgroup>`;
  }

  const fmt = (t) => {
    if (t == null || !isFinite(t)) return 'end';
    const m = Math.floor(t / 60), s = t - m * 60;
    return `${m}:${s.toFixed(1).padStart(4, '0')}`;
  };

  function renderList() {
    const list = $('#mdCaptions');
    list.innerHTML = M.captions.map((c, i) => `
      <div class="md-cap${c.id === M.sel ? ' sel' : ''}" data-id="${c.id}">
        <div class="md-cap-head">
          <b>Caption ${i + 1}</b>
          <label class="md-check"><input type="checkbox" data-k="phonetic"${c.phonetic ? ' checked' : ''}> English letters → తెలుగు</label>
          <button class="icon-btn sm" data-act="delete" title="Delete caption" aria-label="Delete caption"><svg><use href="#i-trash"/></svg></button>
        </div>
        <textarea rows="2" data-k="raw" placeholder="${c.phonetic ? 'Type in English letters, e.g. subhodayam' : 'Type your caption'}" spellcheck="false">${esc(c.raw)}</textarea>
        ${c.phonetic ? `<div class="md-preview" lang="te">${esc(c.text) || '&nbsp;'}</div>` : ''}
        <div class="md-row">
          <label class="select grow"><span>Font</span><select data-k="font">${fontOptions(c.font)}</select></label>
          <label class="range md-size"><span>Size <output>${c.sizePct}</output></span><input type="range" min="2" max="24" step="0.5" value="${c.sizePct}" data-k="sizePct"></label>
        </div>
        <div class="md-swatches">${SWATCHES.map((col) => `<button class="swatch sm" style="--c:${col}" data-color="${col}" aria-label="${col}" aria-pressed="${c.color.toLowerCase() === col}"></button>`).join('')}
          <label class="swatch-custom sm" style="--c:${c.color}" title="Custom colour"><input type="color" value="${c.color}" data-k="color"><i></i></label></div>
        <div class="md-row wrap">
          <span class="md-lbl">Box</span>
          <div class="seg md-box" role="group" aria-label="Background box">
            ${['none', 'dark', 'light', 'colour'].map((b) => `<button data-box="${b}" aria-pressed="${c.box === b}">${{ none: 'None', dark: 'Dark', light: 'Light', colour: 'Colour' }[b]}</button>`).join('')}
          </div>
          ${c.box === 'colour' ? `<label class="swatch-custom sm" style="--c:${c.boxColor}" title="Box colour"><input type="color" value="${c.boxColor}" data-k="boxColor"><i></i></label>` : ''}
        </div>
        <div class="md-row wrap md-toggles">
          <label class="md-check"><input type="checkbox" data-k="outline"${c.outline ? ' checked' : ''}> Outline</label>
          <label class="md-check"><input type="checkbox" data-k="shadow"${c.shadow ? ' checked' : ''}> Shadow</label>
          <label class="md-check"><input type="checkbox" data-k="bold"${c.bold ? ' checked' : ''}> Bold</label>
        </div>
        ${M.kind === 'video' ? `
        <div class="md-row md-time">
          <span>Show from</span><b>${fmt(c.start)}</b><button class="btn ghost sm" data-act="start">Set to now</button>
          <span>until</span><b>${fmt(c.end)}</b><button class="btn ghost sm" data-act="end">Set to now</button>
          ${c.end != null ? '<button class="btn ghost sm" data-act="endclear">Till end</button>' : ''}
        </div>` : ''}
      </div>`).join('') || '<p class="hint">No captions yet. Press <b>Add caption</b>.</p>';
  }

  function onListInput(e) {
    const card = e.target.closest('.md-cap');
    if (!card) return;
    const cap = capById(+card.dataset.id);
    const k = e.target.dataset.k;
    if (!cap || !k) return;
    M.sel = cap.id;
    if (k === 'raw') {
      cap.raw = e.target.value;
      cap.text = cap.phonetic ? A.toTelugu(cap.raw) : cap.raw;
      const pv = $('.md-preview', card);
      if (pv) pv.textContent = cap.text || ' ';
      ensureCapFont(cap);
    } else if (k === 'phonetic') {
      cap.phonetic = e.target.checked;
      cap.text = cap.phonetic ? A.toTelugu(cap.raw) : cap.raw;
      ensureCapFont(cap);
      renderList();
    } else if (k === 'sizePct') {
      cap.sizePct = +e.target.value;
      $('output', e.target.closest('.range')).textContent = cap.sizePct;
    } else if (k === 'font') {
      cap.font = e.target.value;
      ensureCapFont(cap);
    } else if (k === 'color' || k === 'boxColor') {
      cap[k] = e.target.value;
      e.target.parentElement.style.setProperty('--c', e.target.value);
      if (k === 'color') $$('.swatch', card).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.color === cap.color.toLowerCase())));
    } else if (k === 'outline' || k === 'shadow' || k === 'bold') {
      cap[k] = e.target.checked;
    }
    $$('.md-cap', $('#mdCaptions')).forEach((el) => el.classList.toggle('sel', +el.dataset.id === M.sel));
    draw();
  }

  function onListClick(e) {
    const card = e.target.closest('.md-cap');
    if (!card) return;
    const cap = capById(+card.dataset.id);
    if (!cap) return;
    const act = e.target.closest('[data-act]');
    const sw = e.target.closest('[data-color]');
    const box = e.target.closest('[data-box]');
    const t = M.video ? +M.video.currentTime.toFixed(1) : 0;
    if (act) {
      const a = act.dataset.act;
      if (a === 'delete') { M.captions = M.captions.filter((c) => c !== cap); bitmapCache.delete(cap.id); if (M.sel === cap.id) M.sel = null; }
      if (a === 'start') { cap.start = t; if (cap.end != null && cap.end < t) cap.end = null; }
      if (a === 'end') { cap.end = Math.max(t, cap.start + 0.1); }
      if (a === 'endclear') cap.end = null;
      renderList();
    } else if (sw) {
      cap.color = sw.dataset.color;
      renderList();
    } else if (box) {
      cap.box = box.dataset.box;
      bitmapCache.delete(cap.id);
      renderList();
    } else if (M.sel !== cap.id) {
      M.sel = cap.id;
      $$('.md-cap', $('#mdCaptions')).forEach((el) => el.classList.toggle('sel', +el.dataset.id === M.sel));
    }
    draw();
  }

  /* ------------------------------------------------------------------ dragging captions on the picture */
  let drag = null;
  function stagePoint(e) {
    const r = stage.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * stage.width, y: ((e.clientY - r.top) / r.height) * stage.height };
  }
  function onDown(e) {
    if (!M.kind) return;
    const p = stagePoint(e);
    const hit = [...boxes].reverse().find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
    if (!hit) {
      if (M.kind === 'video') togglePlay();
      return;
    }
    const cap = capById(hit.id);
    M.sel = cap.id;
    drag = { cap, dx: p.x - cap.x * stage.width, dy: p.y - cap.y * stage.height };
    stage.setPointerCapture(e.pointerId);
    $$('.md-cap', $('#mdCaptions')).forEach((el) => el.classList.toggle('sel', +el.dataset.id === M.sel));
    const card = $(`.md-cap[data-id="${cap.id}"]`);
    if (card && card.scrollIntoView) card.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    draw();
  }
  function onMove(e) {
    if (!drag) return;
    const p = stagePoint(e);
    drag.cap.x = Math.min(1, Math.max(0, (p.x - drag.dx) / stage.width));
    drag.cap.y = Math.min(1, Math.max(0, (p.y - drag.dy) / stage.height));
    draw();
  }
  function onUp() { drag = null; }

  /* ------------------------------------------------------------------ video controls */
  function togglePlay() {
    const v = M.video;
    if (!v) return;
    if (v.paused || v.ended) { v.play().catch(() => {}); } else v.pause();
  }
  function updateTime() {
    const v = M.video;
    $('#mdTime').textContent = `${fmt(v.currentTime)} / ${fmt(v.duration)}`;
    if (document.activeElement !== $('#mdSeek')) $('#mdSeek').value = v.currentTime;
    $('#mdPlay').innerHTML = v.paused || v.ended ? '▶' : '❚❚';
  }

  /* ------------------------------------------------------------------ export */
  function pickMime() {
    if (!window.MediaRecorder) return '';
    // H.264 MP4 plays everywhere (WhatsApp, Instagram, iPhone); fall back to whatever the device can record.
    const list = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1.4D0028,mp4a.40.2',
                  'video/mp4;codecs=avc1.42E01E,opus', 'video/mp4;codecs=avc1.42E01E', 'video/mp4',
                  'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
    return list.find((m) => MediaRecorder.isTypeSupported(m)) || '';
  }

  async function ensureAllFonts() {
    await Promise.all(M.captions.map((c) => A.ensureFont(fontOf(c), c.text || 'అ')));
    bitmapCache.clear();
  }

  async function exportPhoto() {
    await ensureAllFonts();
    const [W, H] = fitSize(M.w, M.h, PHOTO_MAX);
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const ctx = c.getContext('2d');
    const jpg = $('#mdPhotoFormat').value === 'jpeg';
    if (jpg) { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H); }
    compose(ctx, W, H, 0, M.img);
    bitmapCache.clear();
    const blob = await new Promise((res) => c.toBlob(res, jpg ? 'image/jpeg' : 'image/png', 0.95));
    if (!blob) return A.toast('Couldn’t create the photo');
    if (await A.downloadBlob(blob, `${M.name}-akshara.${jpg ? 'jpg' : 'png'}`)) A.toast('Photo downloaded');
    draw();
  }

  async function exportVideo() {
    const mime = pickMime();
    if (!mime || !HTMLCanvasElement.prototype.captureStream) {
      return A.toast('This browser can’t save videos. Try Chrome on Android or a computer.');
    }
    if (M.exporting) return;
    await ensureAllFonts();
    if (M.video) M.video.pause();

    const [W, H] = fitSize(M.w, M.h, VIDEO_MAX);
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');

    const v = document.createElement('video');
    v.className = 'md-video-el';          // attached (hidden) so every browser keeps decoding frames
    v.src = M.url;
    v.playsInline = true;
    v.preload = 'auto';
    document.body.appendChild(v);
    await new Promise((res, rej) => { v.onloadeddata = res; v.onerror = rej; }).catch(() => null);
    if (!v.videoWidth) return A.toast('Couldn’t read this video');

    const stream = canvas.captureStream(30);
    let actx = null;
    try {   // keep the original sound (routed into the recording, not to the speakers)
      actx = new (window.AudioContext || window.webkitAudioContext)();
      const src = actx.createMediaElementSource(v);
      const dest = actx.createMediaStreamDestination();
      src.connect(dest);
      dest.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
    } catch (e) { actx = null; }

    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: Math.min(12e6, Math.round(W * H * 30 * 0.1)) });
    const chunks = [];
    rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    let cancelled = false;
    const ui = $('#mdProgress');
    ui.hidden = false;
    $('#mdExportVideo').disabled = true;
    const setProgress = (p) => {
      $('#mdProgressBar').style.width = (p * 100).toFixed(1) + '%';
      $('#mdProgressText').textContent = `Making your video… ${Math.round(p * 100)}%`;
    };
    setProgress(0);

    const finish = () => new Promise((res) => { rec.onstop = res; if (rec.state !== 'inactive') rec.stop(); else res(); });
    M.exporting = { cancel: () => { cancelled = true; v.pause(); finish(); } };

    const drawFrame = () => {
      compose(ctx, W, H, v.currentTime, v);
      setProgress(v.duration ? Math.min(1, v.currentTime / v.duration) : 0);
    };
    let stopLoop = false;
    if ('requestVideoFrameCallback' in v) {
      const onFrame = () => { if (stopLoop) return; drawFrame(); v.requestVideoFrameCallback(onFrame); };
      v.requestVideoFrameCallback(onFrame);
    } else {
      const tick = () => { if (stopLoop) return; drawFrame(); requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    }

    try {
      drawFrame();
      rec.start(500);
      if (actx && actx.state === 'suspended') await actx.resume();
      await v.play();
      await new Promise((res) => { v.onended = res; v.onpause = () => { if (cancelled) res(); }; });
      drawFrame();
      await new Promise((r) => setTimeout(r, 250));
    } catch (e) {
      cancelled = true;
      A.toast('Video export stopped. Keep the screen on and try again.');
    }
    stopLoop = true;
    await finish();
    stream.getTracks().forEach((t) => t.stop());
    if (actx) actx.close().catch(() => {});
    v.removeAttribute('src'); v.load(); v.remove();
    ui.hidden = true;
    $('#mdExportVideo').disabled = false;
    M.exporting = null;
    bitmapCache.clear();
    draw();
    if (cancelled) return;
    const type = mime.split(';')[0];
    const blob = new Blob(chunks, { type });
    const ext = type.includes('mp4') ? 'mp4' : 'webm';
    if (await A.downloadBlob(blob, `${M.name}-akshara.${ext}`)) A.toast('Video downloaded');
  }

  /* ------------------------------------------------------------------ tabs (Your text | Photo & Video) */
  function setWork(tab) {
    const media = tab === 'media';
    document.body.classList.toggle('work-media', media);
    $$('#workTabs [data-work]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.work === tab)));
    $('#mediaEditor').hidden = !media;
    try { localStorage.setItem('akshara:tab', tab); } catch (e) { /* ignore */ }
    if (media) { requestAnimationFrame(draw); } else if (M.video) M.video.pause();
  }

  /* ------------------------------------------------------------------ init */
  function init() {
    stage = $('#mdStage');
    sctx = stage.getContext('2d');
    M.videoEl = $('#mdVideo');

    $$('#workTabs [data-work]').forEach((b) => b.addEventListener('click', () => setWork(b.dataset.work)));
    const file = $('#mdFile');
    file.addEventListener('change', () => { openFile(file.files[0]); file.value = ''; });
    $$('[data-md-open]').forEach((b) => b.addEventListener('click', () => file.click()));
    const drop = $('#mediaEditor');
    drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('dragging'); });
    drop.addEventListener('dragleave', () => drop.classList.remove('dragging'));
    drop.addEventListener('drop', (e) => { e.preventDefault(); drop.classList.remove('dragging'); openFile(e.dataTransfer.files[0]); });

    stage.addEventListener('pointerdown', onDown);
    stage.addEventListener('pointermove', onMove);
    stage.addEventListener('pointerup', onUp);
    stage.addEventListener('pointercancel', onUp);

    $('#mdAdd').onclick = () => addCaption('');
    $('#mdUseText').onclick = () => {
      const t = A.getText ? A.getText() : '';
      if (!t.trim()) return A.toast('Type something in "Your text" first');
      addCaption(t);
    };
    $('#mdCaptions').addEventListener('input', onListInput);
    $('#mdCaptions').addEventListener('change', onListInput);
    $('#mdCaptions').addEventListener('click', onListClick);

    const v = M.videoEl;
    v.addEventListener('play', () => { if (!raf) loop(); });
    v.addEventListener('pause', draw);
    v.addEventListener('seeked', draw);
    v.addEventListener('ended', draw);
    $('#mdPlay').onclick = togglePlay;
    $('#mdSeek').addEventListener('input', (e) => { v.currentTime = +e.target.value; draw(); });

    $('#mdExportPhoto').onclick = () => exportPhoto().catch(() => A.toast('Couldn’t create the photo'));
    $('#mdExportVideo').onclick = () => exportVideo().catch(() => A.toast('Couldn’t create the video'));
    $('#mdCancel').onclick = () => { if (M.exporting) M.exporting.cancel(); };

    let tab = 'text';
    try { tab = localStorage.getItem('akshara:tab') || 'text'; } catch (e) { /* ignore */ }
    setWork(tab === 'media' ? 'media' : 'text');
  }

  init();
})();
