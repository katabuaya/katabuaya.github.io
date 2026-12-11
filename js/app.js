// Kata Buaya v2 — interaksi ringan, tanpa library
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const conn = navigator.connection || {};
  const hemat = conn.saveData || /(^|-)2g|3g/.test(conn.effectiveType || '');
  document.documentElement.classList.add('js');

  // ---------- film satin di latar ----------
  const vid = $('#satin');
  if (vid && !reduce && !hemat) {
    const kecil = Math.min(innerWidth, innerHeight) <= 820;
    vid.src = kecil ? 'media/satin-720.mp4' : 'media/satin.mp4';
    vid.muted = true;
    const main = () => { const p = vid.play(); if (p && p.catch) p.catch(() => {}); };
    vid.addEventListener('canplay', main, { once: true });
    vid.load();
    document.addEventListener('visibilitychange', () => { document.hidden ? vid.pause() : main(); });
    // beberapa browser in-app butuh sentuhan pertama sebelum video jalan
    addEventListener('touchstart', main, { once: true, passive: true });
  }

  // ---------- pantulan cover di rak kaca ----------
  const setPantul = (img) => {
    const src = img.getAttribute('src');
    if (src) img.parentElement.style.setProperty('--pantul', `url("${new URL(src, location.href).href}")`);
  };
  $$('.buku img').forEach(setPantul);

  // ---------- zona (warna tirai) ----------
  const zonaIO = new IntersectionObserver((es) => {
    es.forEach((e) => { if (e.isIntersecting) document.body.dataset.zona = e.target.dataset.zona; });
  }, { rootMargin: '-45% 0px -50% 0px' });
  $$('section[data-zona]').forEach((s) => zonaIO.observe(s));

  // ---------- nav & bar beli ----------
  const nav = $('#nav'), bar = $('#bar-beli');
  const penutup = $('#penutup');
  // bar beli: muncul setelah lewat layar pertama, sembunyi kalau tombol beli asli lagi kelihatan
  let diPenutup = false; const beliTampil = new Set();
  new IntersectionObserver(([e]) => { diPenutup = e.isIntersecting; segarkan(); }, { threshold: 0.15 }).observe(penutup);
  const beliIO = new IntersectionObserver((es) => {
    es.forEach((e) => { e.isIntersecting ? beliTampil.add(e.target) : beliTampil.delete(e.target); });
    segarkan();
  });
  $$('.beli, .tg-besar').forEach((el) => beliIO.observe(el));
  function segarkan() { bar.classList.toggle('tampil', scrollY > innerHeight * 1.1 && !diPenutup && beliTampil.size === 0); }
  const onScroll = () => { nav.classList.toggle('solid', scrollY > 24); segarkan(); };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // ---------- muncul saat discroll ----------
  const munculIO = new IntersectionObserver((es) => {
    es.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('tampil');
      munculIO.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  $$('.muncul').forEach((el) => munculIO.observe(el));

  // tanda tangan nulis sendiri
  const ttdIO = new IntersectionObserver((es) => {
    es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('tampil'); ttdIO.unobserve(e.target); } });
  }, { threshold: 0.6 });
  $$('.ttd-wrap').forEach((el) => ttdIO.observe(el));

  // angka bergulir
  const fmt = (v, d) => v.toFixed(d).replace('.', ',');
  const angkaIO = new IntersectionObserver((es) => {
    es.forEach((e) => {
      if (!e.isIntersecting) return;
      angkaIO.unobserve(e.target);
      $$('[data-count]', e.target).forEach((el) => {
        const to = parseFloat(el.dataset.count), suf = el.dataset.suffix || '', d = String(el.dataset.count).includes('.') ? 1 : 0;
        if (reduce) { el.textContent = fmt(to, d) + suf; return; }
        const t0 = performance.now(), dur = 1400;
        const step = (t) => {
          const k = Math.min(1, (t - t0) / dur), ease = 1 - Math.pow(1 - k, 3);
          el.textContent = fmt(to * ease, d) + suf;
          if (k < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });
    });
  }, { threshold: 0.4 });
  const angka = $('#angka'); if (angka) angkaIO.observe(angka);

  // ---------- carousel geser ----------
  function carousel(root) {
    const track = $('.geser', root), slides = $$('.slide', track);
    const titik = $('.titik', root), hitung = $('.hitung', root);
    const toc = root.dataset.toc ? document.getElementById(root.dataset.toc) : null;
    const dots = slides.map((_, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.setAttribute('aria-label', `Ke ${i + 1}`);
      b.addEventListener('click', () => ke(i));
      titik.appendChild(b); return b;
    });
    let aktif = -1;
    function ke(i) {
      i = Math.max(0, Math.min(slides.length - 1, i));
      const s = slides[i];
      track.scrollTo({ left: s.offsetLeft - (track.clientWidth - s.offsetWidth) / 2, behavior: reduce ? 'auto' : 'smooth' });
    }
    function cek() {
      const mid = track.scrollLeft + track.clientWidth / 2;
      let best = 0, bd = Infinity;
      slides.forEach((s, i) => { const d = Math.abs(s.offsetLeft + s.offsetWidth / 2 - mid); if (d < bd) { bd = d; best = i; } });
      if (best === aktif) return;
      aktif = best;
      slides.forEach((s, i) => s.classList.toggle('aktif', i === best));
      dots.forEach((d, i) => d.classList.toggle('aktif', i === best));
      if (hitung) hitung.textContent = `${best + 1} / ${slides.length}`;
      if (toc) {
        const lbl = $('.isi-vol', toc); if (lbl) lbl.textContent = `Vol. ${best + 1}`;
        $$('.toc[data-vol]', toc).forEach((u) => { u.hidden = Number(u.dataset.vol) !== best + 1; });
      }
    }
    let raf = 0;
    track.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(cek); }, { passive: true });
    addEventListener('resize', cek);
    $$('.panah', root).forEach((p) => p.addEventListener('click', () => ke(aktif + Number(p.dataset.arah))));
    track.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); ke(aktif + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); ke(aktif - 1); }
    });
    root._cek = cek;
    cek();
  }
  $$('[data-carousel]').forEach(carousel);

  // testimoni: baca semua
  $$('.testi-buka').forEach((b) => b.addEventListener('click', () => b.closest('.testi').classList.add('buka')));


  // ---------- animasi logo: garis nggambar sendiri, lalu cambuk dilecut ----------
  (function logoHidup() {
    const wrap = $('#logo-hero');
    if (!wrap || reduce) return;
    const muat = (src) => new Promise((ok, gagal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = gagal; i.src = src; });
    Promise.all([muat('img/logo-badan.webp'), muat('img/logo-cambuk.webp'), muat('img/logo-waktu.png')]).then(([badan, cambuk, waktu]) => {
      const W = 480, H = 776;
      const ambil = (img) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0); return x.getImageData(0, 0, W, H).data; };
      const bd = ambil(badan), cb = ambil(cambuk), wt = ambil(waktu);
      const idx = []; for (let i = 0; i < W * H; i++) if (bd[i * 4 + 3] || cb[i * 4 + 3]) idx.push(i);
      const kanvas = document.createElement('canvas'); kanvas.width = W; kanvas.height = H; kanvas.setAttribute('aria-hidden', 'true');
      const ctx = kanvas.getContext('2d');
      wrap.appendChild(kanvas); wrap.classList.add('main');
      const img = ctx.createImageData(W, H), o = img.data;
      const lukis = (T) => {
        for (const i of idx) {
          const p = i * 4, src = bd[p + 3] ? bd : cb;
          const tp = wt[p] / 254, d = T - tp;
          if (d <= 0) { o[p + 3] = 0; continue; }
          const k = Math.min(1, d / 0.025), panas = d < 0.07 ? (1 - d / 0.07) * 0.9 : 0;
          o[p] = src[p] + (255 - src[p]) * panas; o[p + 1] = src[p + 1] + (255 - src[p + 1]) * panas; o[p + 2] = src[p + 2] + (255 - src[p + 2]) * panas;
          o[p + 3] = src[p + 3] * k;
        }
        ctx.putImageData(img, 0, 0);
      };
      // lapisan akhir buat fase lecut
      const lapis = (data) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); const d = x.createImageData(W, H); d.data.set(data); x.putImageData(d, 0, 0); return c; };
      const kBadan = lapis(bd), kCambuk = lapis(cb);
      const GAMBAR = 1500, LECUT = 750;
      let t0 = 0;
      const lecut = (u) => {
        ctx.clearRect(0, 0, W, H); ctx.drawImage(kBadan, 0, 0);
        const env = Math.pow(Math.sin(Math.PI * u), 0.8) * (1 - 0.35 * u);
        for (let y = 292; y < 604; y += 2) {
          const s = Math.max(0, (y - 300) / 280);
          const dx = 58 * env * Math.pow(s, 1.5) * Math.sin(2 * Math.PI * (s * 1.15 - 1.9 * u));
          ctx.drawImage(kCambuk, 0, y, W, 2, dx, y, W, 2);
        }
        const kilat = Math.exp(-Math.pow((u - 0.45) / 0.11, 2));
        if (kilat > 0.02) {
          const tipX = 84 + 58 * env * Math.sin(2 * Math.PI * (1.15 - 1.9 * u)), tipY = 574;
          const g = ctx.createRadialGradient(tipX, tipY, 0, tipX, tipY, 110);
          g.addColorStop(0, `rgba(255,240,246,${0.95 * kilat})`); g.addColorStop(0.35, `rgba(240,57,127,${0.5 * kilat})`); g.addColorStop(1, 'rgba(224,16,60,0)');
          ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(tipX - 112, tipY - 112, 224, 224); ctx.globalCompositeOperation = 'source-over';
        }
      };
      const langkah = (now) => {
        if (!t0) t0 = now;
        const e = now - t0;
        if (e < GAMBAR) { const u = e / GAMBAR; lukis(1 - Math.pow(1 - u, 1.6) * 1.0 + 0.0); }
        else if (e < GAMBAR + LECUT) lecut((e - GAMBAR) / LECUT);
        else { ctx.clearRect(0, 0, W, H); ctx.drawImage(kBadan, 0, 0); ctx.drawImage(kCambuk, 0, 0); wrap.classList.add('selesai'); return; }
        requestAnimationFrame(langkah);
      };
      lukis(0);
      requestAnimationFrame(langkah);
    }).catch(() => {});
  })();

  // ---------- buku 3D Vol. 1: sampul kebuka sendiri waktu kelihatan ----------
  (function bukuKebuka() {
    const el = $('.buku-3d');
    if (!el) return;
    const N = Number(el.dataset.frames), base = el.dataset.src;
    const img = $('img', el), kanvas = $('canvas', el), ctx = kanvas.getContext('2d');
    const slide = el.closest('.slide');
    const nama = (i) => `${base}${String(i).padStart(2, '0')}.webp`;
    if (reduce) { img.src = nama(N - 1); return; }
    let frames = null, siap = false, sudah = false, terlihat = false;
    const muat = () => {
      if (frames) return;
      frames = Array.from({ length: N }, (_, i) => { const f = new Image(); f.decoding = 'async'; f.src = nama(i); return f; });
      Promise.all(frames.map((f) => (f.decode ? f.decode() : new Promise((r) => { f.onload = r; })).catch(() => {}))).then(() => { siap = true; coba(); });
    };
    const coba = () => {
      if (!siap || sudah || !terlihat || !slide.classList.contains('aktif')) return;
      sudah = true;
      el.classList.add('main');
      let t0 = 0;
      const step = (now) => {
        if (!t0) t0 = now;
        const i = Math.min(N - 1, Math.floor(((now - t0) / 1000) * 24));
        ctx.clearRect(0, 0, kanvas.width, kanvas.height);
        if (frames[i].complete) ctx.drawImage(frames[i], 0, 0, kanvas.width, kanvas.height);
        if (i < N - 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    new IntersectionObserver(([e]) => { if (e.isIntersecting) muat(); }, { rootMargin: '900px 0px' }).observe(el);
    new IntersectionObserver(([e]) => { terlihat = e.isIntersecting; coba(); }, { threshold: 0.6 }).observe(el);
    new MutationObserver(coba).observe(slide, { attributes: true, attributeFilter: ['class'] });
  })();
})();
