// Aleeyaa Studio · Learning Room.
// Link pembeli: /learn/#<slug>.<token>   (token selepas # tak dihantar ke server hosting)
// Semua bahan berbayar datang dari fungsi Edge learn-room selepas semakan di server.
(() => {
  const FN = 'https://lxcwvczerbgasufuwqzw.supabase.co/functions/v1/learn-room';
  const WA = '60139307238';
  const $ = id => document.getElementById(id);
  const DEMO = /[?&]demo=1(&|$)/.test(location.search);
  const DEMO_ROOM = {
    ok: true, title: 'Make It Move.', subtitle: 'The Visual Quick-Start Guide.', edition: 'Issue 001 · The Animation Edition',
    cover: '/img/make-it-move-cover.png', pdf: null, video: null,
    prompt: 'CONTOH SAHAJA.\n\nMaster prompt sebenar hanya dipaparkan kepada pembeli selepas pembayaran disahkan.'
  };

  let slug = '', token = '', room = null, gotAt = 0;

  function parse() {
    let h = location.hash.slice(1);
    try { h = decodeURIComponent(h); } catch (e) { /* biar */ }
    const i = h.indexOf('.');
    slug = (i < 0 ? h : h.slice(0, i)).toLowerCase();
    token = i < 0 ? '' : h.slice(i + 1);
  }

  function view(v) { ['vLoad', 'vDeny', 'vErr', 'vRoom'].forEach(k => { $(k).hidden = k !== v; }); }

  async function fetchRoom() {
    if (DEMO) return DEMO_ROOM;
    if (!/^[a-z0-9-]{2,60}$/.test(slug) || !/^[A-Za-z0-9_-]{32}$/.test(token)) throw new Error('deny');
    let r;
    try {
      r = await fetch(FN, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ slug, token }), cache: 'no-store', referrerPolicy: 'no-referrer' });
    } catch (e) { throw new Error('net'); }
    const j = await r.json().catch(() => ({}));
    if (r.status === 403) throw new Error('deny');
    if (!r.ok || !j.ok) throw new Error('net');
    return j;
  }

  // Signed URL ada tempoh. Kalau dah hampir tamat, minta yang baru dulu.
  const fresh = ttl => Date.now() - gotAt < (ttl - 60) * 1000;
  async function refresh() { room = await fetchRoom(); gotAt = Date.now(); paintFiles(); }

  function paintFiles() {
    const has = !!(room.pdf && room.pdf.view);
    $('pdfBtns').hidden = !has; $('pdfNone').hidden = has;
    if (has) { $('pdfView').href = room.pdf.view; $('pdfDl').href = room.pdf.download || room.pdf.view; }
    const v = $('video'), hv = !!(room.video && room.video.url);
    v.hidden = !hv; $('videoNone').hidden = hv;
    if (hv && v.dataset.src !== room.video.url) { v.dataset.src = room.video.url; v.src = room.video.url; }
  }

  function paint() {
    document.title = `${room.title} · Your little learning room`;
    $('title').textContent = room.title || '';
    $('subtitle').textContent = room.subtitle || '';
    $('edition').textContent = room.edition || ''; $('edition').hidden = !room.edition;
    if (room.cover && /^\/[A-Za-z0-9/_.-]+$/.test(room.cover)) { $('cover').src = room.cover; $('cover').hidden = false; }
    $('prompt').textContent = room.prompt || '';
    $('copy').disabled = !room.prompt;
    paintFiles();
    view('vRoom');
  }

  async function open() {
    parse(); view('vLoad');
    try { room = await fetchRoom(); gotAt = Date.now(); paint(); }
    catch (e) { view(e.message === 'deny' ? 'vDeny' : 'vErr'); }
  }

  // PDF: kalau link dah lama, ambil link baru kemudian buka di tab yang sama
  ['pdfView', 'pdfDl'].forEach(id => $(id).addEventListener('click', async e => {
    if (!room || !room.pdf || fresh(room.pdf.ttl)) return;
    e.preventDefault();
    try { await refresh(); if (room.pdf) location.href = id === 'pdfDl' ? room.pdf.download : room.pdf.view; }
    catch (err) { view(err.message === 'deny' ? 'vDeny' : 'vErr'); }
  }));

  // Video: kalau link tamat semasa menonton, ambil yang baru sekali
  let vRetry = false;
  $('video').addEventListener('error', async () => {
    if (vRetry || !room || !room.video) return; vRetry = true;
    const t = $('video').currentTime;
    try { await refresh(); $('video').currentTime = t; } catch (e) { /* biar mesej browser */ }
  });

  // Salin prompt: tunjuk ✓ hanya bila betul-betul berjaya
  function selectPrompt() {
    $('pBox').open = true;
    const r = document.createRange(); r.selectNodeContents($('prompt'));
    const s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
    $('prompt').focus();
  }
  $('copy').addEventListener('click', async () => {
    $('copyOk').hidden = true; $('copyFail').hidden = true;
    const text = room && room.prompt;
    if (!text) return;
    try {
      if (!navigator.clipboard || !window.isSecureContext) throw new Error('no-clip');
      await navigator.clipboard.writeText(text);
      $('copyOk').hidden = false;
      setTimeout(() => { $('copyOk').hidden = true; }, 4000);
    } catch (e) {
      $('copyFail').hidden = false; selectPrompt();
    }
  });

  $('retry').addEventListener('click', open);
  $('waHelp').href = `https://wa.me/${WA}?text=` + encodeURIComponent('Hai Aleeyaa Studio! Link Learning Room saya tak dapat dibuka. Boleh tolong semak?');
  $('demoBar').hidden = !DEMO;
  window.addEventListener('hashchange', open);
  open();
})();
