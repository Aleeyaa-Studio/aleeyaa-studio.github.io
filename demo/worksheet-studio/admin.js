'use strict';
{
const {$,esc,rm,num,normTel,blob,api,auth,DEMO,KAT,katOf}=window.WS;
const FMT={pdf:'PDF',hard:'Hardcopy'};
const MON=['Januari','Februari','Mac','April','Mei','Jun','Julai','Ogos','September','Oktober','November','Disember'];
const CATS=['Cetakan & jilid','Kertas & alat tulis','Pos & bungkusan','Iklan','Lain-lain'];
const SV=(p)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const IC={
bak:'<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19h14"/>',
dash:'<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',
order:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4h6v3H9zM9 12h6M9 16h6"/>',
kal:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
jual:'<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>',
bel:'<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
kira:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01"/>',
prod:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
cust:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.4-5 6.5-5s5.7 1.5 6.5 5"/><circle cx="17" cy="9" r="2.5"/><path d="M17 14.5c2.4 0 4 1.2 4.5 4"/>',
lap:'<path d="M4 20V4M4 20h16"/><path d="M8 20v-6M13 20V9M18 20v-9"/>',
tet:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>'};
const MENU=[['Utama',[['dash','Dashboard','t2'],['order','Order','t1'],['kal','Kalendar','t3']]],['Kewangan',[['jual','Jualan','t4'],['bel','Belanja','t2'],['kira','Kira Kos','t2']]],['Kedai',[['prod','Produk','t1']]],['Analisis',[['cust','Pelanggan','t4'],['lap','Laporan','t2']]],['Tetapan',[['tet','Bayaran & WhatsApp','t1'],['bak','Backup data','t3']]]];
const TITLE={};MENU.forEach(g=>g[1].forEach(i=>TITLE[i[0]]=i[1]));

/* ---------- keadaan & pembantu ---------- */
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>{d=new Date(d);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const ym=d=>ymd(d).slice(0,7);
let P=[],S={},O=[],E=[],page='dash',M=ym(new Date()),ed=null,oFil='Semua',oQ='',cQ='',calSel=null,qrNew=null;
const paid=o=>o.status==='Dibayar'||o.status==='Dihantar';
const sales=m=>O.filter(o=>paid(o)&&ym(o.created_at)===m);
const exps=m=>E.filter(e=>(e.date||'').slice(0,7)===m);
const sum=(a,f)=>a.reduce((s,x)=>s+(+f(x)||0),0);
const fmtD=d=>new Date(d).toLocaleDateString('ms-MY',{day:'numeric',month:'short',year:'numeric'});
const monthName=m=>{const[y,mo]=m.split('-').map(Number);return MON[mo-1]+' '+y};
const tag=s=>`<span class="tag ${s==='Baru'?'new':s==='Batal'?'no':'ok'}">${esc(s)}</span>`;
const sure=b=>{if(b.dataset.sure){return true}const o=b.textContent;b.dataset.sure='1';b.textContent='Pasti?';setTimeout(()=>{b.textContent=o;delete b.dataset.sure},3000);return false};
const waLink=t=>'https://wa.me/'+String(t||'').replace(/\D/g,'').replace(/^0/,'60');
const oLine=o=>`<div class="li"><div><b>${esc(o.code)}</b> ${tag(o.status)}<small>${esc(o.nama)} · ${fmtD(o.created_at)}</small></div><b class="num">${rm(o.total)}</b></div>`;
const bar=(l,v,max,cls)=>`<div class="br ${cls||''}"><span>${esc(l)}</span><div class="tr"><div class="fl" style="width:${max?Math.max(2,Math.round(v/max*100)):0}%"></div></div><b class="num">${typeof v==='number'&&cls!=='q'?rm(v):v}</b></div>`;

/* ---------- halaman ---------- */
const PAGES={
dash(){
  const s=sales(M),e=exps(M),sv=sum(s,o=>o.total),ev=sum(e,x=>x.amount),pend=O.filter(o=>o.status==='Baru');
  const si=(em,l,v,sub)=>`<div><span class="em">${em}</span><span><small>${l}</small><b class="num">${v}</b><em>${sub}</em></span></div>`;
  return `<section class="dhero"><div><h2>Hai, bos!</h2><p>${pend.length?`Ada ${pend.length} order menunggu semakan bayaran.`:'Belum ada order baru. Semua dah disemak.'}</p>
    <div class="acts"><button class="btn dark" data-p="order">Semak order</button><button class="btn wht" data-p="prod">Tambah produk</button></div></div>
    <img src="logo.png" alt="Logo Worksheet Studio"></section>
  <div class="dstrip">${si('💰','Jualan '+monthName(M),rm(sv),s.length+' order')}${si('🧾','Belanja',rm(ev),e.length+' rekod')}${si('📈','Untung bersih',rm(sv-ev),'jualan tolak belanja')}${si('⏳','Menunggu semakan',pend.length,'order baru')}</div>
  <section><h2 class="dt">Pintasan</h2><div class="fm">
    <button class="fc" data-p="kal"><span>📅</span>Kalendar</button><button class="fc" data-p="prod"><span>🗂️</span>Produk</button><button class="fc" data-p="cust"><span>👥</span>Pelanggan</button><button class="fc" data-p="lap"><span>📊</span>Laporan</button></div></section>
  <div class="card"><div class="row"><h2>Order terkini</h2><button class="ghost sm" data-p="order">Semua order →</button></div>${O.length?O.slice(0,5).map(oLine).join(''):'<p class="empty">Belum ada order.</p>'}</div>
  <div class="promo"><div class="pb y"><h3>Kira untung produk</h3><p>Letak kos cetakan dan kertas untuk tahu untung setiap worksheet.</p><button class="btn dark" data-p="kira">Buka Kira Kos</button></div>
    <div class="pb p"><h3>Kedai pelanggan</h3><p>Semak rupa kedai seperti yang pelanggan nampak.</p><a class="btn wht" href="index.html" target="_blank" rel="noopener">Lihat kedai</a></div></div>`},

order(){return `<div class="card form"><input id="oQ" type="search" placeholder="Cari nama, no tel atau kod order" aria-label="Cari order" value="${esc(oQ)}">
  <div class="chips" id="oChips">${['Semua','Baru','Dibayar','Dihantar','Batal'].map(s=>`<button data-f="${s}" class="${s===oFil?'on':''}">${s}</button>`).join('')}</div></div><div class="al" id="oList"></div>`},

kal(){
  const[y,mo]=M.split('-').map(Number),days=new Date(y,mo,0).getDate(),off=(new Date(y,mo-1,1).getDay()+6)%7,cnt={},td=ymd(new Date());
  O.forEach(o=>{if(ym(o.created_at)===M){const d=+ymd(o.created_at).slice(8);cnt[d]=(cnt[d]||0)+1}});
  return `<div class="card"><div class="cal">${['Isn','Sel','Rab','Kha','Jum','Sab','Ahd'].map(d=>`<div class="dh">${d}</div>`).join('')}${'<span class="x"></span>'.repeat(off)}
  ${Array.from({length:days},(_,i)=>i+1).map(d=>`<button data-d="${d}" class="${calSel===d?'on':''} ${M+'-'+pad(d)===td?'td':''}">${d}${cnt[d]?`<i>${cnt[d]}</i>`:''}</button>`).join('')}</div></div>
  <div class="card"><h2 id="kTit">Pilih tarikh</h2><div id="kList"><p class="empty">Tekan satu tarikh untuk lihat order hari itu.</p></div></div>`},

jual(){
  const s=sales(M),items=s.flatMap(o=>o.items||[]),q=f=>sum(items.filter(i=>i.f===f),i=>i.q);
  return `<div class="stats"><div class="st s1"><small>Jumlah jualan</small><b class="num">${rm(sum(s,o=>o.total))}</b><span>${monthName(M)}</span></div>
  <div class="st s2"><small>Bilangan order</small><b>${s.length}</b><span>dibayar atau dihantar</span></div>
  <div class="st s3"><small>Item PDF</small><b>${q('pdf')}</b><span>unit</span></div>
  <div class="st s4"><small>Item hardcopy</small><b>${q('hard')}</b><span>unit</span></div></div>
  <div class="card"><h2>Senarai jualan</h2>${s.length?s.map(oLine).join(''):'<p class="empty">Belum ada jualan dalam bulan ini. Order dikira sebagai jualan bila statusnya Dibayar atau Dihantar.</p>'}</div>`},

bel(){
  const e=exps(M),today=ymd(new Date()),d0=today.slice(0,7)===M?today:M+'-01';
  return `<div class="two"><form class="card form" id="ef"><h2>Tambah belanja</h2>
  <label class="lb">Tarikh<input type="date" id="eD" value="${d0}" required></label>
  <label class="lb">Butiran<input id="eT" maxlength="80" required placeholder="Cth: kertas A4, tinta printer"></label>
  <label class="lb">Kategori<select id="eC">${CATS.map(c=>`<option>${c}</option>`).join('')}</select></label>
  <label class="lb">Jumlah (RM)<input id="eA" type="number" min="0" step="0.01" inputmode="decimal" required></label>
  <button>Simpan belanja</button><p class="msg" id="eM" aria-live="polite"></p></form>
  <div class="card"><div class="row"><h2>Belanja ${monthName(M)}</h2><b class="num">${rm(sum(e,x=>x.amount))}</b></div>
  ${e.length?e.map(x=>`<div class="li" data-id="${esc(x.id)}"><div><b>${esc(x.title)}</b><small>${esc(x.date)} · ${esc(x.cat||'')}</small></div><span class="row"><b class="num">${rm(x.amount)}</b><button class="ghost sm" data-edel>Padam</button></span></div>`).join(''):'<p class="empty">Belum ada belanja dalam bulan ini.</p>'}</div></div>`},

kira(){
  if(!P.length)return '<p class="empty">Tambah produk dahulu di menu Produk.</p>';
  return `<div class="card"><h2>Kira kos &amp; untung</h2><p class="ds" style="margin-bottom:6px">Letak kos seunit (cetakan, kertas, jilid, bungkusan) untuk setiap variasi. Untung hardcopy belum termasuk caj pos kerana pelanggan yang bayar.</p>
  ${P.map((p,pi)=>`<div data-pi="${pi}"><h3 style="margin:16px 0 4px;font-size:20px">${esc(p.name)}</h3>${(p.vars||[]).map((v,vi)=>`<div class="kk" data-vi="${vi}"><div><b>${esc(v.n)}</b></div>
   ${['pdf','hard'].map(f=>num(v[f])!=null?`<label class="lb">Kos ${FMT[f]} (RM)<input type="number" min="0" step="0.01" inputmode="decimal" data-k="${f}" value="${esc(v['c'+f]??'')}"><div class="m" data-m="${f}">${kmargin(v,f)}</div></label>`:'<div></div>').join('')}</div>`).join('')}
   <button class="ghost sm" data-ksave style="margin-top:10px">Simpan kos ${esc(p.name)}</button></div>`).join('')}<p class="msg" id="kMsg" aria-live="polite"></p></div>`},

prod(){return `<div class="two"><form class="card form" id="pf"><h2 id="pfT">Tambah produk baru</h2>
  <label class="lb">Nama produk<input id="pName" maxlength="80" required></label>
  <label class="lb">Pautan bahan Google Drive (pilihan)<input id="pDrive" type="url" inputmode="url" maxlength="500" placeholder="https://drive.google.com/drive/folders/..."><small class="ds">Dihantar bersama PDF kepada customer selepas bayaran disahkan. Tak dipaparkan di kedai.</small></label>
  <label class="lb">Kategori<select id="pKat">${KAT.map(k=>`<option value="${k[0]}">${esc(k[1])}</option>`).join('')}</select></label>
  <label class="lb">Keterangan ringkas<textarea id="pDesc" rows="2" maxlength="300"></textarea></label>
  <div class="row" style="justify-content:flex-start"><div class="thumb" id="pImgV"></div><label class="lb">Gambar produk<input type="file" id="pImg" accept="image/*"></label></div>
  <label class="lb">Caj pos untuk hardcopy (RM)<input id="pPos" type="number" min="0" step="0.01" inputmode="decimal" placeholder="8.00"></label>
  <div><b>Variasi &amp; harga</b><p class="ds">Kosongkan harga jika format itu tiada untuk variasi tersebut.</p></div>
  <div class="al" id="vars"></div><button type="button" class="ghost" id="addVar">+ Tambah variasi</button>
  <label class="row" style="justify-content:flex-start;font-weight:700"><input type="checkbox" id="pOn" style="width:22px;height:22px" checked> Papar di kedai</label>
  <div class="row"><button type="submit" id="pSave">Simpan produk</button><button type="button" class="ghost" id="pNew">Kosongkan borang</button></div><p class="msg" id="pMsg" aria-live="polite"></p></form>
  <div class="card"><h2>Senarai produk</h2><div class="al" id="aList"></div></div></div>`},

cust(){return `<div class="card form"><input id="cQ" type="search" placeholder="Cari nama atau no telefon" aria-label="Cari pelanggan" value="${esc(cQ)}"></div><div class="card" id="cList"></div>`},

lap(){
  const ms=[];for(let i=5;i>=0;i--){const[y,mo]=M.split('-').map(Number),d=new Date(y,mo-1-i,1);ms.push(ym(d))}
  const sv=ms.map(m=>sum(sales(m),o=>o.total)),ev=ms.map(m=>sum(exps(m),x=>x.amount)),mx=Math.max(1,...sv,...ev);
  const items={};sales(M).forEach(o=>(o.items||[]).forEach(i=>items[i.name]=(items[i.name]||0)+(+i.q||0)));
  const it=Object.entries(items).sort((a,b)=>b[1]-a[1]),imx=it.length?it[0][1]:0,s=sum(sales(M),o=>o.total),e=sum(exps(M),x=>x.amount);
  return `<div class="stats"><div class="st s1"><small>Jualan ${monthName(M)}</small><b class="num">${rm(s)}</b><span>${sales(M).length} order</span></div>
  <div class="st s2"><small>Belanja</small><b class="num">${rm(e)}</b><span>${exps(M).length} rekod</span></div>
  <div class="st s3"><small>Untung bersih</small><b class="num">${rm(s-e)}</b><span>${s?Math.round((s-e)/s*100)+'% daripada jualan':'belum ada jualan'}</span></div>
  <div class="st s4"><small>Semua order</small><b>${O.filter(o=>ym(o.created_at)===M).length}</b><span>termasuk belum bayar</span></div></div>
  <div class="card"><h2>Jualan 6 bulan</h2><div class="bars">${ms.map((m,i)=>bar(monthName(m).slice(0,3)+' '+m.slice(2,4),sv[i],mx)).join('')}</div></div>
  <div class="card"><h2>Belanja 6 bulan</h2><div class="bars">${ms.map((m,i)=>bar(monthName(m).slice(0,3)+' '+m.slice(2,4),ev[i],mx,'y')).join('')}</div></div>
  <div class="card"><h2>Terlaris bulan ini</h2><div class="bars">${it.length?it.map(([n,q])=>bar(n,q,imx,'q')).join(''):'<p class="empty">Belum ada jualan dalam bulan ini.</p>'}</div></div>`},


bak(){const n=(a,l)=>`<span>${a.length} ${l}</span>`;return `<div class="card form" style="max-width:620px"><h2>Backup data (CSV)</h2>
  <p class="ds" style="margin:0">Muat turun semua data kedai sebagai fail CSV. Boleh dibuka dalam Excel atau Google Sheets. Simpan di tempat selamat, contohnya sebulan sekali.</p>
  <button type="button" data-csv="all">⬇ Muat turun semua (1 fail CSV)</button>
  <h3 style="margin:10px 0 0;font-size:16px">Atau satu-satu</h3>
  <div class="chips"><button type="button" data-csv="order">Order (${O.length})</button><button type="button" data-csv="prod">Produk (${P.length})</button><button type="button" data-csv="bel">Belanja (${E.length})</button><button type="button" data-csv="cust">Pelanggan (${custList('').length})</button></div></div>
<div class="card form" style="max-width:620px"><h2>Backup penuh &amp; pulihkan</h2>
  <p class="ds" style="margin:0">Fail backup penuh (.json) boleh dipulihkan semula ke sistem jika data hilang atau terpadam. CSV di atas untuk dibaca dalam Excel sahaja.</p>
  <button type="button" id="bakJson">⬇ Muat turun backup penuh (.json)</button>
  <h3 style="margin:10px 0 0;font-size:16px">Pulihkan dari backup</h3>
  <label class="lb">Pilih fail backup (.json)<input type="file" id="rsFile"></label>
  <div id="rsInfo" class="rsi" hidden></div>
  <button type="button" class="yb" id="rsBtn" hidden>♻ Pulihkan data ini</button>
  <p class="msg" id="rsMsg" aria-live="polite"></p>
  <p class="ds" style="margin:0;font-size:13px">Nota: data dalam fail akan dimasukkan semula atau menggantikan rekod yang sama. Data sedia ada yang tiada dalam fail <b>tidak dipadam</b>. Gambar, fail PDF dan resit tidak termasuk dalam backup (ia kekal dalam storan).</p></div>`},

tet(){return `<form class="card form" id="sf" style="max-width:620px"><h2>Bayaran &amp; WhatsApp</h2>
  <div class="row" style="justify-content:flex-start"><div class="thumb" id="sQrV" style="aspect-ratio:1"></div><label class="lb">Gambar QR bayaran (DuitNow)<input type="file" id="sQr" accept="image/*"></label></div>
  <label class="lb">Nama akaun penerima (ikut nama pada QR)<input id="sAcct" maxlength="80" value="${esc(S.acct||'')}"></label>
  <label class="lb">No WhatsApp kedai (format 60123456789)<input id="sWa" inputmode="numeric" maxlength="15" value="${esc(S.wa||'')}"></label>
  <label class="lb">Maklumat bayaran tambahan<textarea id="sBank" rows="3" maxlength="300">${esc(S.bank||'')}</textarea></label>
  <label class="lb">Nota untuk pelanggan<textarea id="sNote" rows="2" maxlength="300" placeholder="Cth: PDF dihantar selepas bayaran disahkan.">${esc(S.note||'')}</textarea></label>
  <button>Simpan tetapan</button><p class="msg" id="sMsg" aria-live="polite"></p></form>
  <div class="card form" style="max-width:620px"><h2>PIN peranti 🔒</h2><p class="ds" style="margin:0">PIN hanya berfungsi di peranti ini. Sistem akan terkunci sendiri selepas 5 minit tidak dibuka.</p><button type="button" class="ghost" id="bPin">Tukar PIN</button></div>`}
};
function kmargin(v,f){const pr=num(v[f]),c=num(v['c'+f]);if(c==null)return 'Harga '+rm(pr);const u=pr-c;return `Untung ${rm(u)} seunit (${pr?Math.round(u/pr*100):0}%)`}

/* ---------- kerja selepas paparan ---------- */
/* ---------- backup CSV ---------- */
const csvCell=v=>{v=v==null?'':String(v);if(/^[=+\-@\t\r]/.test(v)&&!/^-?\d+(\.\d+)?$/.test(v))v="'"+v;return /[",\n\r]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
const csvRows=r=>r.map(x=>x.map(csvCell).join(',')).join('\r\n');
const itemTxt=o=>(o.items||[]).map(i=>`${i.name} / ${i.vn||''} / ${FMT[i.f]||''} x${+i.q||0}`).join(' | ');
const CSV={
  order:{n:'Order',r:()=>[['Kod','Tarikh','Nama','Telefon','Emel','Alamat','Item','Caj pos (RM)','Jumlah (RM)','Status','No tracking','Resit']].concat(O.map(o=>[o.code,ymd(o.created_at),o.nama,o.tel,o.email||'',o.alamat||'',itemTxt(o),o.pos||0,o.total,o.status,o.tracking||'',o.proof?'Ada':'Tiada']))},
  prod:{n:'Produk',r:()=>[['Produk','Penerangan','Aktif','Caj pos (RM)','Variasi','Harga PDF (RM)','Harga hardcopy (RM)','Kos PDF (RM)','Kos hardcopy (RM)']].concat(P.flatMap(p=>(p.vars&&p.vars.length?p.vars:[{}]).map(v=>[p.name,p.desc||'',p.on?'Ya':'Tidak',p.pos||0,v.n||'',v.pdf??'',v.hard??'',v.cpdf??'',v.chard??'']))) },
  bel:{n:'Belanja',r:()=>[['Tarikh','Butiran','Kategori','Jumlah (RM)']].concat(E.map(e=>[e.date,e.title,e.cat||'',e.amount]))},
  cust:{n:'Pelanggan',r:()=>[['Nama','Telefon','Emel','Bilangan order','Jumlah dibayar (RM)','Order terakhir']].concat(custList('').map(c=>[c.nama,c.tel,c.email,c.n,c.sum,ymd(c.last)]))}
};
let RS=null;
async function dlJson(){try{const b=await api.backupAll();const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(b,null,1)],{type:'application/json'}));
  a.download='worksheet-studio-backup-penuh-'+ymd(new Date())+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast('Backup penuh dimuat turun ✓')}catch(x){toast('Backup gagal. Cuba lagi.')}}
function rsCount(b){const t=b.tables||{},n=k=>Array.isArray(t[k])?t[k].length:0;return b.mode==='demo'?{p:n('P'),o:n('O'),e:n('E')}:{p:n('products'),o:n('orders'),e:n('expenses')}}
function dlCsv(k){
  const keys=k==='all'?['order','prod','bel','cust']:[k];
  const txt=keys.map(x=>(k==='all'?'## '+CSV[x].n.toUpperCase()+'\r\n':'')+csvRows(CSV[x].r())).join('\r\n\r\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+txt],{type:'text/csv;charset=utf-8'}));
  a.download='worksheet-studio-'+(k==='all'?'backup':CSV[k].n.toLowerCase())+'-'+ymd(new Date())+'.csv';
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
  toast('Fail CSV dimuat turun ✓');
}

const HOOK={
order(){drawOrders()},
kal(){drawDay()},
prod(){drawForm();drawAdminList()},
cust(){drawCust()},
tet(){$('sQrV').innerHTML=blob(S.qr)?`<img src="${esc(blob(S.qr))}" alt="">`:''}
};
function render(){$('pg').innerHTML=PAGES[page]();if(HOOK[page])HOOK[page]()}
function go(p){
  page=p;$('pTitle').textContent=TITLE[p];
  document.querySelectorAll('.mi').forEach(b=>b.classList.toggle('on',b.dataset.p===p));
  closeMenu();render();window.scrollTo(0,0);
}
function setMonth(m){if(!/^\d{4}-\d{2}$/.test(m))return;M=m;calSel=null;$('mTxt').textContent=monthName(m);$('mSel').value=m;render()}
function openMenu(){$('side').classList.add('open');$('scrim').hidden=false}
function closeMenu(){$('side').classList.remove('open');$('scrim').hidden=true}
$('burger').onclick=openMenu;$('scrim').onclick=closeMenu;
$('mSel').onchange=e=>setMonth(e.target.value);

/* ---------- order ---------- */
function oCard(o){return `<div class="card od" data-id="${esc(o.id)}">
  <div class="row"><b>${esc(o.code)}</b><span class="ds">${new Date(o.created_at).toLocaleString('ms-MY',{dateStyle:'medium',timeStyle:'short'})}</span></div>
  <div><b>${esc(o.nama)}</b> · <a href="${esc(waLink(o.tel))}" target="_blank" rel="noopener">${esc(o.tel)}</a>${o.email?`<div class="ds">${esc(o.email)}</div>`:''}${o.alamat?`<div class="ds">${esc(o.alamat)}</div>`:''}</div>
  <ul>${(o.items||[]).map(i=>`<li>${esc(i.name)} / ${esc(i.vn)} / ${esc(FMT[i.f]||'')} x${+i.q}${i.file?` <button type="button" class="ghost sm" data-file="${esc(i.file)}">Buka PDF</button>`:''}</li>`).join('')}</ul>
  ${o.proof?`<div><span class="tag ok">Ada resit bayaran</span> ${o.proof!=='demo'?`<button type="button" class="ghost sm" data-file="${esc(o.proof)}" data-bucket="bukti">Buka resit</button>`:''}</div>`:''}
  ${(o.items||[]).some(i=>i.f==='hard')?`<div class="trk"><label class="lb">No tracking pos<input data-trk maxlength="60" placeholder="Cth: J&amp;T 630123456789" value="${esc(o.tracking||'')}"></label><button type="button" class="sm" data-trks>Simpan tracking</button></div>`:''}
  <div class="row" style="justify-content:flex-start;flex-wrap:wrap"><a class="btn sm wa" href="${esc(waMsg(o))}" target="_blank" rel="noopener">💬 WhatsApp pelanggan</a>${o.alamat?`<button type="button" class="sm yb" data-cpy>📋 Salin nama, tel &amp; alamat</button>`:''}</div>
  ${(o.items||[]).some(i=>i.f==='pdf')?`<div class="spdf"><b>📩 Hantar PDF kepada pelanggan</b><small>Pautan muat turun sah selama 7 hari.</small><div class="row" style="justify-content:flex-start"><button type="button" class="sm" data-spdf="wa">💬 Hantar melalui WhatsApp</button>${o.email?`<button type="button" class="sm ghost" data-spdf="mail">✉️ Hantar melalui e-mel</button>`:''}</div></div>`:''}
  <div class="row"><b class="num">Jumlah ${rm(o.total)}</b><span class="row"><select data-st aria-label="Status order" style="width:auto">${['Baru','Dibayar','Dihantar','Batal'].map(s=>`<option${s===o.status?' selected':''}>${s}</option>`).join('')}</select><button class="ghost sm" data-del>Padam</button></span></div></div>`}
function toast(m){let t=document.getElementById('toast');if(!t){t=document.createElement('div');t.id='toast';t.setAttribute('role','status');document.body.append(t)}t.textContent=m;t.classList.add('on');clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove('on'),2600)}
function waMsg(o){
  const hai=`Hai ${o.nama}, order ${o.code} (Worksheet Studio).`,pdf=(o.items||[]).some(i=>i.f==='pdf'),hard=(o.items||[]).some(i=>i.f==='hard');
  const m={Baru:`${hai}\nKami dah terima order anda. Jumlah ${rm(o.total)}. Sila buat bayaran dan muat naik resit ya.`,
    Dibayar:`${hai}\nBayaran anda telah disahkan. Terima kasih!${hard?' Hardcopy akan dipos secepat mungkin.':''}${pdf?' Fail PDF akan dihantar sebentar lagi.':''}`,
    Dihantar:`${hai}\nOrder anda telah dihantar.${hard&&o.tracking?`\nNo tracking: ${o.tracking}`:''}${pdf?(o.email?`\nFail PDF dihantar ke ${o.email}.`:'\nFail PDF dilampirkan di sini.'):''}\nTerima kasih kerana membeli!`,
    Batal:`${hai}\nOrder anda telah dibatalkan. Hubungi kami jika ada sebarang pertanyaan.`};
  return waLink(o.tel)+'?text='+encodeURIComponent(m[o.status]||hai);
}
async function pdfLinks(o){
  const l=(o.items||[]).filter(i=>i.f==='pdf');
  return Promise.all(l.map(async i=>{let u='';
    if(DEMO)u='https://contoh.link/'+encodeURIComponent(i.name)+'.pdf';
    else if(i.file){const {data}=await window.WS.sb.storage.from('pdf').createSignedUrl(i.file,7*24*3600,{download:true});u=data?data.signedUrl:''}
    const pr=P.find(p=>p.id===i.pid)||P.find(p=>p.name===i.name),d=i.drive||(pr&&pr.drive)||'';
    return {n:`${i.name} (${i.vn})`,u,d}}));
}
function pdfMsg(o,l){const u=l.some(x=>x.u);return `Hai ${o.nama}, terima kasih atas pembelian anda (order ${o.code}, Worksheet Studio).\n\nBerikut pautan bahan anda:\n\n${l.map((x,k)=>`${k+1}. ${x.n}`+(x.u?`\n📄 PDF: ${x.u}`:'')+(x.d?`\n📚 Folder bahan: ${x.d}`:'')).join('\n\n')}\n\n${u?'Pautan PDF sah selama 7 hari. ':''}Sila muat turun dan simpan fail anda.\nTerima kasih!`}
function drawOrders(){
  const q=oQ.toLowerCase(),l=O.filter(o=>(oFil==='Semua'||o.status===oFil)&&(!q||[o.code,o.nama,o.tel].join(' ').toLowerCase().includes(q)));
  $('oList').innerHTML=l.length?l.map(oCard).join(''):'<p class="empty">Tiada order yang sepadan.</p>';
}
function drawDay(){
  if(!calSel)return;const d=M+'-'+pad(calSel),l=O.filter(o=>ymd(o.created_at)===d);
  $('kTit').textContent=fmtD(d+'T12:00:00');$('kList').innerHTML=l.length?l.map(oLine).join(''):'<p class="empty">Tiada order pada hari ini.</p>';
}
function custList(q){
  const m={};O.filter(o=>o.status!=='Batal').forEach(o=>{const k=normTel(o.tel),c=m[k]||(m[k]={nama:o.nama,tel:o.tel,email:'',n:0,sum:0,last:o.created_at});c.n++;if(paid(o))c.sum+=+o.total||0;if(o.created_at>=c.last){c.last=o.created_at;c.nama=o.nama}if(o.email)c.email=o.email});
  q=(q||'').toLowerCase();return Object.values(m).filter(c=>!q||(c.nama+' '+c.tel).toLowerCase().includes(q)).sort((a,b)=>b.last.localeCompare(a.last))
}
function drawCust(){
  const l=custList(cQ);
  $('cList').innerHTML=l.length?l.map(c=>`<div class="li"><div><b>${esc(c.nama)}</b><small><a href="${esc(waLink(c.tel))}" target="_blank" rel="noopener">${esc(c.tel)}</a>${c.email?' · '+esc(c.email):''}</small><small>${c.n} order · terakhir ${fmtD(c.last)}</small></div><b class="num">${rm(c.sum)}</b></div>`).join(''):'<p class="empty">Belum ada pelanggan.</p>';
}

/* ---------- produk ---------- */
const blank=()=>({name:'',desc:'',img:'',pos:'',on:true,kat:'lain',drive:'',vars:[{n:'Standard',pdf:'',hard:'',file:'',fn:''}]});
function drawForm(){
  if(!ed)ed=blank();
  $('pfT').textContent=ed.id?'Edit produk':'Tambah produk baru';
  $('pName').value=ed.name;$('pKat').value=katOf(ed);$('pDrive').value=ed.drive||'';$('pDesc').value=ed.desc;$('pPos').value=ed.pos??'';$('pOn').checked=ed.on!==false;
  $('pImgV').innerHTML=blob(ed.img)?`<img src="${esc(blob(ed.img))}" alt="">`:'';
  $('vars').innerHTML=ed.vars.map((v,i)=>`<div class="vr" data-i="${i}">
    <label class="lb">Nama variasi<input data-k="n" value="${esc(v.n)}" maxlength="60" placeholder="Tahun 1"></label>
    <label class="lb">Harga PDF<input data-k="pdf" type="number" min="0" step="0.01" inputmode="decimal" value="${esc(v.pdf??'')}"></label>
    <label class="lb">Harga hardcopy<input data-k="hard" type="number" min="0" step="0.01" inputmode="decimal" value="${esc(v.hard??'')}"></label>
    <button type="button" class="ghost sm" data-rm aria-label="Buang variasi"${ed.vars.length<2?' disabled':''}>Buang</button>
    <div class="pf"><span>Fail PDF: ${v.file?`<button type="button" class="ghost sm" data-file="${esc(v.file)}">${esc(v.fn||'lihat fail')}</button>`:'belum ada'}</span><input type="file" accept="application/pdf" data-pdf style="width:auto;flex:1"></div></div>`).join('');
}
function drawAdminList(){
  $('aList').innerHTML=P.length?P.map(p=>`<div class="ai" data-id="${esc(p.id)}"><div class="thumb">${blob(p.img)?`<img src="${esc(blob(p.img))}" alt="">`:''}</div>
    <div class="grow"><b>${esc(p.name)}</b><div class="ds">${esc((KAT.find(k=>k[0]===katOf(p))||[])[1]||'')} · ${(p.vars||[]).length} variasi${p.drive?' · Drive ✓':''} · pos ${rm(p.pos)}${p.on===false?' · <span class="tag">Disorok</span>':''}</div></div>
    <button class="ghost sm" data-ed>Edit</button><button class="ghost sm" data-del>Padam</button></div>`).join(''):'<p class="empty">Belum ada produk. Isi borang untuk tambah yang pertama.</p>';
}
async function up(f,m,kind){const el=$(m);if(!f)return null;el.textContent='Sedang muat naik '+f.name+'…';
  try{const id=await api.upload(f,kind);el.textContent='Dah dimuat naik ✓';return{id}}catch(e){el.textContent='Gagal muat naik. Gambar maksimum 5 MB, PDF 20 MB.';return null}}
async function refresh(){const d=await api.load();P=d.P;S=d.S;O=d.O;E=d.E||[];render()}

/* ---------- acara (satu pendengar untuk semua halaman) ---------- */
document.addEventListener('click',async e=>{
  const g=e.target.closest('[data-p]');if(g){go(g.dataset.p);return}
  const f=e.target.closest('[data-file]');
  if(f){if(DEMO){f.textContent='Mod demo: fail tak disimpan';return}
    const w=window.open('','_blank'),{data}=await window.WS.sb.storage.from(f.dataset.bucket||'pdf').createSignedUrl(f.dataset.file,300);
    if(data&&w)w.location=data.signedUrl;else if(w)w.close();return}
  const c=e.target.closest('#oChips button');if(c){oFil=c.dataset.f;document.querySelectorAll('#oChips button').forEach(b=>b.classList.toggle('on',b===c));drawOrders();return}
  const d=e.target.closest('.cal button');if(d){calSel=+d.dataset.d;document.querySelectorAll('.cal button').forEach(b=>b.classList.toggle('on',b===d));drawDay();return}
  const cv=e.target.closest('[data-csv]');if(cv){dlCsv(cv.dataset.csv);return}
  if(e.target.id==='bakJson'){e.target.disabled=true;await dlJson();e.target.disabled=false;return}
  if(e.target.id==='rsBtn'&&RS){if(!sure(e.target))return;const m=$('rsMsg'),b=e.target;b.disabled=true;m.classList.remove('ok');m.textContent='Memulihkan… jangan tutup halaman.';
    try{await api.restoreAll(RS);await refresh();toast('Data dipulihkan ✓')}catch(x){b.disabled=false;m.textContent=(x&&x.message&&x.message.length<140?x.message:'Gagal memulihkan.')+' Tiada data dipadam.';return}
    RS=null;return}
  const od=e.target.closest('.od');
  if(od&&e.target.matches('[data-trks]')){const v=od.querySelector('[data-trk]').value.trim(),o=O.find(x=>x.id===od.dataset.id);e.target.disabled=true;
    try{await api.setTracking(od.dataset.id,v,v&&o&&o.status!=='Batal'?'Dihantar':o.status);toast(v?'Tracking disimpan, status ditukar ke Dihantar ✓':'Tracking dikosongkan')}catch(x){toast('Tak dapat simpan. Cuba lagi.')}await refresh();return}
  if(od&&e.target.closest('[data-cpy]')){const o=O.find(x=>x.id===od.dataset.id);const t=[o.nama,o.tel,o.alamat].filter(Boolean).join('\n');
    try{await navigator.clipboard.writeText(t)}catch(x){const ta=document.createElement('textarea');ta.value=t;ta.setAttribute('readonly','');ta.style.position='fixed';ta.style.opacity='0';document.body.append(ta);ta.select();try{document.execCommand('copy')}catch(y){}ta.remove()}
    toast('Disalin ✓ Tampal dalam borang courier');return}
  const sp=e.target.closest('[data-spdf]');
  if(od&&sp){const o=O.find(x=>x.id===od.dataset.id),wa=sp.dataset.spdf==='wa',w=wa?window.open('','_blank'):null;sp.disabled=true;
    try{const l=await pdfLinks(o);if(l.some(x=>!x.u&&!x.d)){if(w)w.close();toast('Ada produk belum ada fail PDF atau pautan Drive. Semak di Produk.');sp.disabled=false;return}
      const m=pdfMsg(o,l);
      if(wa){w.location=waLink(o.tel)+'?text='+encodeURIComponent(m)}
      else location.href='mailto:'+encodeURIComponent(o.email)+'?subject='+encodeURIComponent('Fail PDF anda · order '+o.code)+'&body='+encodeURIComponent(m);
      toast('Mesej siap ditaip. Tekan Hantar ✓')}catch(x){if(w)w.close();toast('Tak dapat jana pautan. Cuba lagi.')}
    sp.disabled=false;return}
  if(od&&e.target.matches('[data-del]')&&sure(e.target)){try{await api.delOrder(od.dataset.id)}catch(x){}await refresh();return}
  if(e.target.matches('[data-edel]')&&sure(e.target)){try{await api.delExpense(e.target.closest('.li').dataset.id)}catch(x){}await refresh();return}
  const ai=e.target.closest('.ai'),p=ai&&P.find(x=>x.id===ai.dataset.id);
  if(p&&e.target.matches('[data-ed]')){ed=JSON.parse(JSON.stringify(p));ed.vars=ed.vars.map(v=>({...v,pdf:v.pdf??'',hard:v.hard??''}));drawForm();$('pf').scrollIntoView({behavior:'smooth'});return}
  if(p&&e.target.matches('[data-del]')&&sure(e.target)){try{await api.delProduct(p.id);await refresh()}catch(x){$('pMsg').textContent='Tak dapat padam.'}return}
  if(e.target.matches('[data-rm]')){ed.vars.splice(+e.target.closest('.vr').dataset.i,1);drawForm();return}
  if(e.target.id==='addVar'){ed.vars.push({n:'',pdf:'',hard:'',file:'',fn:''});drawForm();return}
  if(e.target.id==='pNew'){ed=blank();drawForm();$('pMsg').textContent='';return}
  if(e.target.matches('[data-ksave]')){const pi=+e.target.closest('[data-pi]').dataset.pi,x=P[pi];
    try{await api.saveProduct({id:x.id,name:x.name,kat:katOf(x),drive:x.drive,desc:x.desc,img:x.img||'',pos:x.pos,on:x.on,vars:x.vars});$('kMsg').textContent='Kos '+x.name+' disimpan ✓'}catch(z){$('kMsg').textContent='Tak dapat simpan. Cuba lagi.'}}
});
document.addEventListener('input',e=>{
  const t=e.target;
  if(t.id==='oQ'){oQ=t.value.trim();drawOrders()}
  else if(t.id==='cQ'){cQ=t.value.trim();drawCust()}
  else if(t.closest('#vars')&&t.dataset.k){ed.vars[+t.closest('.vr').dataset.i][t.dataset.k]=t.value}
  else if(t.closest('.kk')&&t.dataset.k){const pi=+t.closest('[data-pi]').dataset.pi,vi=+t.closest('.kk').dataset.vi,v=P[pi].vars[vi],f=t.dataset.k;
    v['c'+f]=t.value===''?null:+t.value;t.parentElement.querySelector('.m').textContent=kmargin(v,f)}
});
document.addEventListener('change',async e=>{
  if(e.target.id==='rsFile'){const f=e.target.files[0],m=$('rsMsg');RS=null;$('rsBtn').hidden=true;$('rsInfo').hidden=true;m.classList.remove('ok');m.textContent='';if(!f)return;
    try{if(f.size>20*1024*1024)throw new Error('Fail terlalu besar.');const b=JSON.parse(await f.text());if(!b||b.app!=='worksheet-studio'||!b.tables)throw new Error('Fail ini bukan backup Worksheet Studio.');
      const c=rsCount(b);RS=b;$('rsInfo').innerHTML=`<b>Backup bertarikh ${esc(new Date(b.at).toLocaleString('ms-MY',{dateStyle:'medium',timeStyle:'short'}))}</b><span>${c.p} produk · ${c.o} order · ${c.e} belanja</span>`;$('rsInfo').hidden=false;$('rsBtn').hidden=false}
    catch(x){m.textContent=x&&x.message&&!/JSON/.test(x.message)?x.message:'Fail tidak dapat dibaca. Pastikan ia fail backup .json.'}return}
  const t=e.target;
  if(t.matches('[data-st]')){try{await api.setStatus(t.closest('.od').dataset.id,t.value)}catch(x){}await refresh()}
  else if(t.id==='pImg'){const r=await up(t.files[0],'pMsg','gambar');if(r){ed.img=r.id;drawForm()}t.value=''}
  else if(t.matches('[data-pdf]')){const f=t.files[0],v=ed.vars[+t.closest('.vr').dataset.i],r=await up(f,'pMsg','pdf');if(r){v.file=r.id;v.fn=f.name;drawForm()}}
  else if(t.id==='sQr'){const r=await up(t.files[0],'sMsg','gambar');if(r){qrNew=r.id;$('sQrV').innerHTML=`<img src="${esc(blob(r.id))}" alt="">`}}
});
document.addEventListener('submit',async e=>{
  const f=e.target.id;if(!['pf','ef','sf'].includes(f))return;e.preventDefault();
  if(f==='pf'){
    ed.name=$('pName').value.trim();ed.kat=$('pKat').value;ed.drive=$('pDrive').value.trim();ed.desc=$('pDesc').value.trim();ed.pos=$('pPos').value;ed.on=$('pOn').checked;
    const vars=ed.vars.filter(v=>v.n.trim()||num(v.pdf)!=null||num(v.hard)!=null).map(v=>({n:v.n.trim()||'Standard',pdf:num(v.pdf),hard:num(v.hard),cpdf:v.cpdf??null,chard:v.chard??null,file:v.file||'',fn:v.fn||''}));
    if(ed.drive&&!/^https:\/\/\S+$/.test(ed.drive)){$('pMsg').textContent='Pautan Google Drive mesti bermula dengan https://';return}
    if(!vars.some(v=>v.pdf!=null||v.hard!=null)){$('pMsg').textContent='Tambah sekurang-kurangnya satu variasi dengan harga.';return}
    $('pSave').disabled=true;
    try{await api.saveProduct({id:ed.id,name:ed.name,kat:ed.kat,drive:ed.drive,desc:ed.desc,img:ed.img||'',pos:num(ed.pos)||0,on:ed.on,vars});ed=blank();await refresh();$('pMsg').textContent='Produk disimpan ✓'}catch(x){$('pMsg').textContent='Tak dapat simpan. Cuba lagi.';$('pSave').disabled=false}
  }
  if(f==='ef'){
    try{await api.saveExpense({date:$('eD').value,title:$('eT').value.trim(),cat:$('eC').value,amount:+$('eA').value||0});await refresh();$('eM').textContent='Belanja disimpan ✓'}catch(x){$('eM').textContent='Tak dapat simpan. Cuba lagi.'}
  }
  if(f==='sf'){
    try{await api.saveSettings({acct:$('sAcct').value.trim(),wa:$('sWa').value.replace(/\D/g,''),qr:qrNew||S.qr||'',bank:$('sBank').value.trim(),note:$('sNote').value.trim()});qrNew=null;await refresh();$('sMsg').textContent='Tetapan disimpan ✓'}catch(x){$('sMsg').textContent='Tak dapat simpan. Cuba lagi.'}
  }
});


/* ---------- log masuk & kunci ---------- */
$('menu').innerHTML=MENU.map(([g,items])=>`<div class="gl">${g}</div>`+items.map(([id,l,c])=>`<button class="mi" data-p="${id}"><span class="ti ${c}">${SV(IC[id])}</span>${l}</button>`).join('')).join('');
let who='';
async function enter(email){
  who=email;$('uEmail').textContent=email;$('login').hidden=true;$('lock').hidden=true;$('app').hidden=false;
  await refresh().catch(()=>{});setMonth(M);go('dash');
}
const MAILRE=/^\S+@\S+\.\S+$/;
let loginEmail='';
const gate=id=>['login','denied','lock'].forEach(g=>$(g).hidden=g!==id);
function showCode(email,info){loginEmail=email;$('cInfo').textContent=info;$('cInfo').hidden=!info;$('lf').hidden=true;$('cf').hidden=false;$('cMsg').textContent='';$('lKod').value='';$('lKod').focus()}
$('lf').addEventListener('submit',async e=>{e.preventDefault();const email=$('lEmel').value.trim(),m=$('lMsg');
  if(DEMO){await afterLogin(email||'demo@contoh.my');return}
  m.classList.remove('ok');
  if(!MAILRE.test(email)){m.textContent='Sila isi emel yang betul.';return}
  $('lBtn').disabled=true;m.textContent='Menghantar…';
  try{await auth.send(email)}catch(x){$('lBtn').disabled=false;m.textContent=x&&x.status===429?'Terlalu banyak cubaan. Tunggu sebentar dan cuba lagi.':'Emel gagal dihantar. Semak internet dan cuba lagi sebentar.';return}
  $('lBtn').disabled=false;m.textContent='';showCode(email,'📩 Kod dihantar ke '+email+'. Semak Inbox atau Spam, kemudian taip kod di bawah.')});
$('haveCode').onclick=()=>{const email=$('lEmel').value.trim();if(!MAILRE.test(email)){$('lMsg').textContent='Isi emel dulu.';return}$('lMsg').textContent='';showCode(email,'')};
$('backEmail').onclick=()=>{$('cf').hidden=true;$('lf').hidden=false;$('lMsg').textContent=''};
$('cf').addEventListener('submit',async e=>{e.preventDefault();const t=$('lKod').value.replace(/\D/g,''),m=$('cMsg');
  if(t.length<6){m.textContent='Kod mesti sekurang-kurangnya 6 nombor.';return}
  $('cBtn').disabled=true;m.textContent='Menyemak kod…';
  try{await auth.verify(loginEmail,t)}catch(x){$('cBtn').disabled=false;m.textContent=x&&x.status===429?'Terlalu banyak cubaan. Tunggu sebentar dan cuba lagi.':'Kod salah atau dah tamat.';return}
  $('cBtn').disabled=false;m.textContent='Berjaya! Sedang masuk…';
  if(!(await auth.owner())){gate('denied');return}
  await afterLogin(loginEmail)});
const logout=async()=>{try{localStorage.removeItem(PIN_KEY);localStorage.removeItem(FAIL_KEY)}catch(e){}await auth.out();location.reload()};
$('bOut').onclick=logout;$('bOut2').onclick=logout;

/* ---------- PIN peranti (4 digit, macam app bank) ----------
   PIN hanya membuka kunci di peranti yang SUDAH log masuk. Ia bukan kata laluan akaun.
   Disimpan sebagai hash PBKDF2. Kunci sendiri selepas 5 minit. 5 kali salah = log keluar. */
const PIN_KEY='ws-pin3',FAIL_KEY='ws-pin-fail',LOCK_AFTER=5*60*1000,MAX_FAIL=5;
const st={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v);return true}catch(e){return false}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))),unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function pinHash(pin,salt){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pin),'PBKDF2',false,['deriveBits']);return b64(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt,iterations:210000},k,256))}
const pinRec=()=>{try{return JSON.parse(st.get(PIN_KEY)||'null')}catch(e){return null}};
const weakPin=p=>/^(\d)\1{3}$/.test(p)||'0123456789'.includes(p)||'9876543210'.includes(p);
let pinMode='unlock',pinBuf='',pinFirst='',pinBusy=false,unlocked=false,hiddenAt=0;
const dots=()=>document.querySelectorAll('#dots i').forEach((d,i)=>d.classList.toggle('on',i<pinBuf.length));
const pinMsg=(t,bad)=>{const m=$('pinMsg');m.textContent=t||'';m.className='pin-msg'+(bad?' bad':'')};
const shake=()=>{const d=$('dots');d.classList.remove('shake');void d.offsetWidth;d.classList.add('shake')};
function openPin(mode){pinMode=mode;pinBuf='';pinFirst='';dots();pinMsg('');
  if(mode==='unlock'){$('pinTitle').textContent='Hai bos! 👋';$('pinSub').textContent='Masukkan PIN untuk buka';$('pinHint').textContent=''}
  else{$('pinTitle').textContent=mode==='change'?'Tukar PIN 🔒':'Set PIN 🔒';$('pinSub').textContent='Pilih PIN 4 digit';$('pinHint').textContent='Lepas ni, buka sistem cuma perlu PIN ni.'}
  $('pinForgot').hidden=mode!=='unlock';unlocked=false;gate('lock')}
async function afterLogin(email){who=email;if(DEMO||!window.crypto||!crypto.subtle){if(DEMO&&!pinRec()){openPin('set');return}if(DEMO){openPin('unlock');return}await enter(email);return}openPin(pinRec()?'unlock':'set')}
async function enterApp(){unlocked=true;st.del(FAIL_KEY);$('lock').hidden=true;await enter(who)}
async function pinDone(){if(pinBusy)return;pinBusy=true;
  try{
    if(pinMode==='unlock'){const r=pinRec();
      if(r&&await pinHash(pinBuf,unb64(r.s))===r.h){pinMsg('');await enterApp();return}
      const n=(+st.get(FAIL_KEY)||0)+1;st.set(FAIL_KEY,String(n));pinBuf='';dots();shake();
      if(n>=MAX_FAIL){await forget('PIN salah 5 kali. Untuk keselamatan, sila log masuk semula guna emel.');return}
      pinMsg(`PIN salah. Tinggal ${MAX_FAIL-n} cubaan.`,true)}
    else if(!pinFirst){if(weakPin(pinBuf)){pinBuf='';dots();shake();pinMsg('PIN terlalu mudah diteka. Cuba nombor lain.',true);return}
      pinFirst=pinBuf;pinBuf='';dots();$('pinSub').textContent='Masukkan sekali lagi untuk sahkan';pinMsg('')}
    else if(pinBuf!==pinFirst){pinFirst='';pinBuf='';dots();shake();$('pinSub').textContent='Pilih PIN 4 digit';pinMsg('PIN tak sama. Cuba sekali lagi.',true)}
    else{const salt=crypto.getRandomValues(new Uint8Array(16));
      if(!st.set(PIN_KEY,JSON.stringify({v:1,s:b64(salt),h:await pinHash(pinBuf,salt)}))){pinMsg('Peranti ini tak benarkan simpan PIN. Sistem dibuka tanpa PIN.',true);setTimeout(enterApp,1200);return}
      if(window.toast)toast(pinMode==='change'?'PIN ditukar ✨':'PIN disimpan ✨');await enterApp()}
  }finally{pinBusy=false}}
function pinKey(k){if(pinBusy)return;if(k==='back')pinBuf=pinBuf.slice(0,-1);else if(k==='clear')pinBuf='';else if(/^\d$/.test(k)&&pinBuf.length<4)pinBuf+=k;dots();if(pinBuf.length===4)setTimeout(pinDone,120)}
$('keypad').addEventListener('click',e=>{const b=e.target.closest('.key');if(b)pinKey(b.dataset.k)});
document.addEventListener('keydown',e=>{if($('lock').hidden)return;if(/^\d$/.test(e.key))pinKey(e.key);else if(e.key==='Backspace')pinKey('back')});
async function forget(msg){st.del(PIN_KEY);st.del(FAIL_KEY);unlocked=false;await auth.out();gate('login');$('cf').hidden=true;$('lf').hidden=false;$('lMsg').textContent=msg||''}
$('pinForgot').onclick=()=>{if(confirm('Log keluar dan log masuk semula guna emel? PIN di peranti ini akan dipadam.'))forget('')};
document.addEventListener('click',e=>{if(e.target.closest('#bLock')){closeMenu();if(pinRec())openPin('unlock')}else if(e.target.closest('#bPin')){openPin('change')}});
document.addEventListener('visibilitychange',()=>{if(document.hidden){hiddenAt=Date.now();return}if(unlocked&&hiddenAt&&Date.now()-hiddenAt>LOCK_AFTER&&pinRec())openPin('unlock')});

(async()=>{
  try{await window.WS.init()}catch(e){}
  gate('login');
  if(DEMO){$('lDemo').hidden=false;$('lBtn').textContent='Masuk (demo)';$('haveCode').hidden=true;return}
  const hq=new URLSearchParams(location.hash.slice(1)+'&'+location.search.slice(1));
  if(hq.get('error')||hq.get('error_code')){$('lMsg').textContent='Pautan log masuk dah tamat atau sudah digunakan. Masukkan emel dan minta kod baru.'}
  try{const s=await auth.session();if(s){if(await auth.owner())await afterLogin(s.email);else gate('denied')}}catch(e){}
  if(location.hash||location.search)history.replaceState(null,'',location.pathname);
})();
}
