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


  // ---------- khusus dibuka dari TikTok: petunjuk buka di browser ----------
  (function petunjukTikTok() {
    const diTikTok = /musical_ly|BytedanceWebview|TikTok|trill_/i.test(navigator.userAgent) || /[?&]tiktok=1/.test(location.search);
    if (!diTikTok) return;
    document.documentElement.classList.add('tiktok');
    $$('.tt-catatan').forEach((p) => { p.hidden = false; });
    const pita = $('#pita-tt');
    if (!pita) return;
    let ditutup = false;
    try { ditutup = sessionStorage.getItem('kbPitaTT') === '1'; } catch (e) {}
    if (ditutup) return;
    pita.hidden = false;
    $('.tt-tutup', pita).addEventListener('click', () => {
      pita.hidden = true;
      try { sessionStorage.setItem('kbPitaTT', '1'); } catch (e) {}
    });
  })();
})();
