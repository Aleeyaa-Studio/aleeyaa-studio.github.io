(function(){
'use strict';
var URL_ = 'https://lxcwvczerbgasufuwqzw.supabase.co';
var KEY_ = 'sb_publishable_7hLw_D4WuQiWDZGTAvwXHg_Yj0Zw1Lz';
var KEY = (location.hash || '').replace(/^#/, '').trim();
var $ = function(id){ return document.getElementById(id); };
var f = $('f');

var MSG = {
  link: 'Pautan tak sah atau dah ditukar. Minta pautan baru daripada kami.',
  nama: 'Isi nama anda (2–60 huruf).',
  telefon: 'Semak nombor telefon. Contoh: 012-345 6789.',
  bisnes: 'Isi nama bisnes.',
  jenis: 'Isi jenis bisnes. Contoh: kek, tudung, servis.',
  pengguna: 'Isi berapa orang akan guna sistem.',
  keperluan: 'Ceritakan sedikit masalah dalam urus bisnes (sekurang-kurangnya 5 huruf).',
  bahagian: 'Pilihan bahagian tak sah. Muat semula halaman dan cuba lagi.',
  rate: 'Terlalu banyak borang dalam masa singkat. Cuba lagi sejam nanti.',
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

function msgOf(e){
  if (e && e.net) return 'Tak dapat hantar. Semak internet dan cuba lagi.';
  return (e && Object.prototype.hasOwnProperty.call(MSG, e.msg)) ? MSG[e.msg] : 'Tak berjaya hantar. Cuba lagi.';
}

function boot(){
  if (!/^[a-f0-9]{32,64}$/i.test(KEY)) { $('status').textContent = MSG.link; return; }
  rpc('booking_check', { p_key: KEY }).then(function(ok){
    if (ok !== true) { $('status').textContent = MSG.link; return; }
    $('status').textContent = 'Isi maklumat di bawah. Kami akan hubungi anda selepas ini.';
    f.hidden = false;
  }).catch(function(e){ $('status').textContent = msgOf(e); });
}

f.addEventListener('submit', function(e){
  e.preventDefault();
  var msg = $('msg'), btn = $('send');
  msg.className = ''; msg.textContent = '';
  btn.disabled = true; btn.textContent = 'Sedang hantar…';
  rpc('submit_booking', {
    p_key: KEY, p_name: f.name.value.trim(), p_phone: f.phone.value,
    p_biz: f.biz.value.trim(), p_type: f.type.value.trim(),
    p_users: f.users.value.trim(), p_needs: f.needs.value.trim(),
    p_parts: Array.prototype.map.call(f.querySelectorAll('input[name=parts]:checked'), function(c){ return c.value; }),
    p_hp: f.hp.value
  }).then(function(){
    f.hidden = true; $('status').hidden = true;
    $('done').hidden = false;
    $('doneSum').textContent = f.name.value.trim() + ' · ' + f.biz.value.trim();
    window.scrollTo(0, 0);
  }).catch(function(err){
    msg.className = 'bad'; msg.textContent = msgOf(err);
    btn.disabled = false; btn.textContent = 'Hantar';
  });
});

boot();
})();
