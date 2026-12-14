(function(){
'use strict';
var URL_ = 'https://lxcwvczerbgasufuwqzw.supabase.co';
var KEY_ = 'sb_publishable_7hLw_D4WuQiWDZGTAvwXHg_Yj0Zw1Lz';
var KEY = (location.hash || '').replace(/^#/, '').trim();
var PRODS = [];
var $ = function(id){ return document.getElementById(id); };
var f = $('f');

var MSG = {
  link: 'Pautan tak sah atau dah ditukar. Minta pautan baru daripada kami.',
  nama: 'Isi nama penerima (2–60 huruf).',
  telefon: 'Semak nombor telefon. Contoh: 012-345 6789.',
  alamat: 'Isi alamat penghantaran yang lengkap.',
  tarikh: 'Pilih tarikh dalam 60 hari akan datang.',
  kaedah: 'Pilih cara terima.',
  nota: 'Nota terlalu panjang.',
  item: 'Semak produk dan bilangan (1–20 setiap item).',
  rate: 'Terlalu banyak order dalam masa singkat. Cuba lagi sejam nanti.',
  owner: 'Sistem belum sedia. Cuba lagi nanti.'
};

function rpc(fn, body){
  return fetch(URL_ + '/rest/v1/rpc/' + fn, {
    method: 'POST',
    headers: { apikey: KEY_, 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  }).then(function(r){
    return r.text().then(function(t){
      var j = t ? JSON.parse(t) : null;
      if (!r.ok) throw { msg: (j && j.message) || '', net: false };
      return j;
    });
  }, function(){ throw { msg: '', net: true }; });
}

function rm(n){ return 'RM' + (Number(n) || 0).toFixed(2); }

function msgOf(e){
  if (e && e.net) return 'Tak dapat hantar. Semak internet dan cuba lagi.';
  var k = e && e.msg;
  for (var key in MSG) if (k === key) return MSG[key];
  return 'Tak berjaya hantar. Cuba lagi.';
}

function itemRow(){
  var d = document.createElement('div'); d.className = 'row';
  var s = document.createElement('select'); s.setAttribute('aria-label', 'Produk');
  PRODS.forEach(function(p){
    var o = document.createElement('option');
    o.value = p.name; o.textContent = p.name + ' · ' + rm(p.price) + (p.unit ? ' (' + p.unit + ')' : '');
    s.appendChild(o);
  });
  var q = document.createElement('input');
  q.type = 'number'; q.min = '1'; q.max = '20'; q.step = '1'; q.value = '1'; q.inputMode = 'numeric'; q.setAttribute('aria-label', 'Bilangan');
  var b = document.createElement('button'); b.type = 'button'; b.className = 'rm'; b.textContent = '×'; b.setAttribute('aria-label', 'Buang produk');
  b.onclick = function(){ d.remove(); sum(); };
  s.onchange = sum; q.oninput = sum;
  d.appendChild(s); d.appendChild(q); d.appendChild(b);
  $('items').appendChild(d);
  sum();
}

function lines(){
  return Array.prototype.map.call($('items').querySelectorAll('.row'), function(r){
    return { product: r.querySelector('select').value, qty: r.querySelector('input').value };
  });
}

function sum(){
  var t = 0;
  $('items').querySelectorAll('.row').forEach(function(r){
    var name = r.querySelector('select').value, q = parseInt(r.querySelector('input').value, 10) || 0;
    var p = PRODS.find(function(x){ return x.name === name; });
    if (p && q > 0) t += Number(p.price) * q;
  });
  $('total').textContent = rm(t);
}

function setDates(){
  var d = new Date(), pad = function(n){ return ('0' + n).slice(-2); };
  var fmt = function(x){ return x.getFullYear() + '-' + pad(x.getMonth() + 1) + '-' + pad(x.getDate()); };
  var max = new Date(d.getTime() + 60 * 86400000);
  f.due.min = fmt(d); f.due.max = fmt(max);
}

function boot(){
  if (!/^[a-f0-9]{32,64}$/i.test(KEY)) { $('status').textContent = 'Pautan tak sah. Minta pautan baru daripada kami.'; return; }
  rpc('booking_products', { p_key: KEY }).then(function(list){
    if (list === null) { $('status').textContent = MSG.link; return; }
    PRODS = list;
    if (!PRODS.length) { $('status').textContent = 'Tiada produk tersedia buat masa ini.'; return; }
    $('status').textContent = 'Isi maklumat di bawah. Harga anggaran akan dikira semula oleh kami.';
    setDates(); itemRow(); f.hidden = false;
  }).catch(function(e){ $('status').textContent = msgOf(e); });
}

$('add').onclick = function(){ if ($('items').querySelectorAll('.row').length < 20) itemRow(); };
f.addEventListener('input', sum);

f.addEventListener('submit', function(e){
  e.preventDefault();
  var msg = $('msg'); msg.className = ''; msg.textContent = '';
  var btn = $('send');
  var items = lines();
  if (!items.length) { msg.className = 'bad'; msg.textContent = MSG.item; return; }
  btn.disabled = true; btn.textContent = 'Sedang hantar…';
  rpc('submit_booking', {
    p_key: KEY, p_name: f.name.value.trim(), p_phone: f.phone.value, p_addr: f.addr.value.trim(),
    p_due: f.due.value, p_method: f.querySelector('input[name=method]:checked').value,
    p_items: items, p_note: f.note.value.trim(), p_hp: f.hp.value
  }).then(function(){
    f.hidden = true;
    $('done').hidden = false;
    $('doneSum').textContent = f.name.value.trim() + ' · ' + items.length + ' item · anggaran ' + $('total').textContent;
    window.scrollTo(0, 0);
  }).catch(function(err){
    msg.className = 'bad'; msg.textContent = msgOf(err);
  }).then(function(){
    if (!$('done').hidden) return;
    btn.disabled = false; btn.textContent = 'Hantar order';
  });
});

boot();
})();
