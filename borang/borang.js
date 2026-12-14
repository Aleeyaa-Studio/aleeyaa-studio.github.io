(function(){
'use strict';
var URL_ = 'https://lxcwvczerbgasufuwqzw.supabase.co';
var KEY_ = 'sb_publishable_7hLw_D4WuQiWDZGTAvwXHg_Yj0Zw1Lz';
var $ = function(id){ return document.getElementById(id); };
var f = $('f');

var MSG = {
  nama: 'Isi nama awak (2–60 huruf).',
  telefon: 'Semak nombor telefon. Contoh: 012-345 6789.',
  bisnes: 'Isi nama bisnes.',
  pilihan: 'Ada jawapan terlalu panjang. Pendekkan sedikit.',
  rate: 'Terlalu banyak borang dihantar. Cuba lagi kemudian, atau WhatsApp kami.'
};

function check(){
  if (f.name.value.trim().length < 2) return [f.name, MSG.nama];
  if (!/^01\d{8,9}$/.test(f.phone.value.replace(/\D/g, ''))) return [f.phone, MSG.telefon];
  if (!f.biz.value.trim()) return [f.biz, MSG.bisnes];
  if (!f.type.value.trim()) return [f.type, 'Isi jenis bisnes. Contoh: kek, tudung, servis.'];
  if (!f.users.value.trim()) return [f.users, 'Isi berapa orang akan guna sistem.'];
  if (f.needs.value.trim().length < 3) return [f.needs, 'Ceritakan sedikit masalah dalam urus bisnes.'];
  return null;
}

f.addEventListener('input', function(e){ e.target.removeAttribute('aria-invalid'); });

f.addEventListener('submit', function(e){
  e.preventDefault();
  var msg = $('msg'), btn = $('send');
  msg.className = ''; msg.textContent = '';
  var bad = check();
  if (bad) { bad[0].setAttribute('aria-invalid', 'true'); bad[0].focus(); msg.className = 'bad'; msg.textContent = bad[1]; return; }
  var parts = Array.prototype.filter.call(f.querySelectorAll('input[name=bahagian]'), function(c){ return c.checked; }).map(function(c){ return c.value; });
  btn.disabled = true; btn.textContent = 'Sedang hantar…';
  fetch(URL_ + '/rest/v1/rpc/submit_inquiry', {
    method: 'POST',
    headers: { apikey: KEY_, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      p_name: f.name.value.trim(), p_phone: f.phone.value.replace(/\D/g, ''),
      p_biz: f.biz.value.trim(), p_type: f.type.value.trim(), p_want: 'Sistem dashboard', p_pakej: '',
      p_extra: { pengguna: f.users.value.trim(), masalah: f.needs.value.trim(), bahagian: parts },
      p_hp: f.hp.value
    })
  }).then(function(r){
    return r.json().catch(function(){ return {}; }).then(function(j){ if (!r.ok) throw (j && j.message) || 'gagal'; });
  }).then(function(){
    f.hidden = true; $('done').hidden = false;
    $('doneSum').textContent = f.name.value.trim() + ' · ' + f.biz.value.trim();
    window.scrollTo(0, 0);
  }).catch(function(m){
    msg.className = 'bad';
    msg.textContent = MSG[m] || 'Tak dapat hantar. Semak internet dan cuba lagi, atau WhatsApp kami.';
    btn.disabled = false; btn.textContent = 'Hantar borang';
  });
});
})();
