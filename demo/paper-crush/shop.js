'use strict';
{
const {$,esc,rm,num,blob,api,DEMO,KAT,katOf}=window.WS;
const FMT={pdf:'PDF',hard:'Dipos'};
let P=[],S={},cart=[],fil='all',kat='all',q='',PAY=null,payFrom=null;
try{cart=JSON.parse(localStorage.getItem('kc-cart')||'[]')}catch(e){}
const keep=()=>{try{localStorage.setItem('kc-cart',JSON.stringify(cart))}catch(e){}};

/* ---------- bahasa BM / ENG ---------- */
const TX={
bm:{ann:'✨ Pos ke seluruh Malaysia · Bayar guna DuitNow QR ✨',tHow:'Cara beli',tCat:'Kedai',tTrack:'Semak pesanan',heroT:'Stationery comel buat hati crush!',heroP:'Buku nota, pen dan barang comel untuk meja yang lebih gembira.',heroBtn:'Beli sekarang',
p1:'PDF boleh cetak sendiri',p2:'Hardcopy dipos ke rumah',p3:'Bayar guna DuitNow QR',p4:'Semak status pesanan',byFmt:'Beli ikut format',fAll:'Semua',fAllL:'Semua worksheet',fPdfL:'Cetak sendiri',fHardS:'Buku',fHardL:'Hardcopy dipos',
collT:'Paling laris',search:'Cari barang comel…',from:'Dari',b1t:'Cetak sendiri di rumah',b1d:'Beli PDF, terima selepas bayaran disahkan, cetak seberapa kali yang perlu.',b1b:'Lihat PDF',b2t:'Hardcopy ke rumah',b2d:'Dicetak dan dipos ke alamat anda. Caj pos dipaparkan di troli.',b2b:'Lihat hardcopy',
howT:'Cara beli',s1t:'Pilih barang',s1d:'Pilih barang comel kegemaran anda dan tambah ke troli.',s2t:'Bayar melalui QR',s2d:'Isi nama, no telefon dan alamat pos. Kemudian imbas DuitNow QR dan muat naik resit.',s3t:'Terima di rumah',s3d:'Kami bungkus dengan comel dan poskan ke alamat anda. No tracking boleh disemak di sini.',
faqT:'Soalan lazim',q1:'Berapa lama barang sampai?',a1:'Biasanya 2 hingga 5 hari bekerja selepas bayaran disahkan.',q2:'Boleh beli banyak barang dalam satu pesanan?',a2:'Boleh. Tambah semua ke troli. Caj pos dikira sekali sahaja untuk satu pesanan.',q3:'Berapa caj pos?',a3:'Caj pos dipaparkan di troli sebelum anda bayar.',
trackT:'Semak pesanan',trackD:'Masukkan kod order dan no telefon yang anda guna semasa membuat pesanan.',fCode:'Kod order',fPhone:'No telefon',trackBtn:'Semak',notFound:'Order tak dijumpai. Semak kod dan no telefon.',trackErr:'Tak dapat semak sekarang. Cuba lagi sebentar.',
stBaru:'Baru diterima',stDibayar:'Bayaran disahkan',stDihantar:'Sudah dihantar',stBatal:'Dibatalkan',
cartT:'Troli & bayaran',posL:'Caj pos',totL:'Jumlah',fName:'Nama penuh',fPhoneW:'No telefon (WhatsApp)',fEmail:'Emel (pilihan)',fAddr:'Alamat pos',
foot:'Stationery comel yang buat hati crush.',fShop:'Kedai',fHelp:'Bantuan',fOwner:'Pemilik kedai',
add:'Tambah ke troli',pick:'Pilih varian',opts:'varian',fmtL:'Penghantaran',priceL:'Harga',added:'Dah masuk troli ✓',fPdf:'PDF',fHard:'Dipos ke rumah',pdfNote:'📩 Akses melalui WhatsApp atau e-mel selepas bayaran',vari:'Varian',noPrice:'Harga belum ditetapkan',noProd:'Produk baru akan muncul di sini tak lama lagi.',noMatch:'Tiada barang yang sepadan.',loadErr:'Katalog tak dapat dimuatkan sekarang. Cuba muat semula.',loading:'Sedang memuatkan katalog…',
cartEmpty:'Troli masih kosong. Pilih barang comel dari kedai.',cartW:'Troli',pay:'Bayar',less:'Kurang',more:'Tambah',
send:'Hantar order',sendP:'Hantar order & resit',cPayT:'Bayar guna DuitNow QR',cPayAmt:'Jumlah perlu dibayar',cProofL:'Resit bayaran (gambar atau PDF, maks 4 MB)',cProofH:'Belum bayar? Boleh hantar order dahulu dan muat naik resit kemudian.',proofLater:'Order disimpan, tapi resit gagal dimuat naik. Sila muat naik semula di bawah.',needNP:'Isi nama & no telefon dahulu',needNPA:'Isi nama, no telefon & alamat dahulu',needEm:'Isi emel yang sah untuk terima PDF',saving:'Sedang simpan order…',failOrder:'Order tak dapat disimpan. Cuba lagi sebentar.',
qrNone:'QR bayaran belum dimuat naik',payT:'Bayaran DuitNow QR',pstBaru:'Menunggu semakan bayaran',payNote:'Selepas bayar, muat naik resit supaya kami boleh semak dengan cepat. Simpan kod pesanan untuk menyemak status.',proofT:'Muat naik resit bayaran',proofHint:'Gambar atau PDF, sehingga 4 MB.',proofBtn:'Muat naik resit',proofOk:'Resit dah dihantar ✓',proofBig:'Fail terlalu besar (maksimum 4 MB).',proofErr:'Gagal muat naik. Cuba lagi.',help:'Bantuan WhatsApp',check:'Semak pesanan',refL:'Pesanan'},
en:{fmtL:'Delivery',ann:'✨ Shipping across Malaysia · Pay with DuitNow QR ✨',tHow:'How to buy',tCat:'Shop',tTrack:'Track order',heroT:'Cute stationery to crush on!',heroP:'Notebooks, pens and cute little things for a happier desk.',heroBtn:'Shop now',
p1:'Print PDFs yourself',p2:'Hardcopy posted home',p3:'Pay with DuitNow QR',p4:'Track your order',byFmt:'Shop by format',fAll:'All',fAllL:'All worksheets',fPdfL:'Print it yourself',fHardS:'Book',fHardL:'Hardcopy posted',
collT:'Best sellers',search:'Search cute things…',from:'From',b1t:'Print at home',b1d:'Buy a PDF, receive it once payment is confirmed, print as often as you need.',b1b:'See PDFs',b2t:'Hardcopy to your door',b2d:'Printed and posted to your address. Postage is shown in your cart.',b2b:'See hardcopies',
howT:'How to buy',s1t:'Pick your items',s1d:'Choose your favourite cute items and add them to your cart.',s2t:'Pay with QR',s2d:'Enter your name, phone and postal address. Then scan the DuitNow QR and upload your receipt.',s3t:'Delivered to you',s3d:'We pack it cutely and post it to your address. Track it here anytime.',
faqT:'FAQ',q1:'How long does delivery take?',a1:'Usually 2 to 5 working days after payment is confirmed.',q2:'Can I buy many items in one order?',a2:'Yes. Add them all to your cart. Postage is charged once per order.',q3:'How much is postage?',a3:'Postage is shown in your cart before you pay.',
trackT:'Track order',trackD:'Enter the order code and the phone number you used when ordering.',fCode:'Order code',fPhone:'Phone number',trackBtn:'Check',notFound:'Order not found. Check the code and phone number.',trackErr:'Cannot check right now. Please try again shortly.',
stBaru:'Received',stDibayar:'Payment confirmed',stDihantar:'Sent',stBatal:'Cancelled',
cartT:'Cart & payment',posL:'Postage',totL:'Total',fName:'Full name',fPhoneW:'Phone number (WhatsApp)',fEmail:'Email (optional)',fAddr:'Postal address',
foot:'Cute stationery to crush on.',fShop:'Shop',fHelp:'Help',fOwner:'Shop owner',
add:'Add to cart',added:'Added ✓',fPdf:'PDF (softcopy)',fHard:'Posted to you',vari:'Variation',noPrice:'Price not set yet',noProd:'New products will appear here soon.',noMatch:'No matching items.',loadErr:'Cannot load the catalogue right now. Please reload.',loading:'Loading catalogue…',
cartEmpty:'Your cart is empty. Pick something cute from the shop.',cartW:'Cart',pay:'Pay',less:'Less',more:'More',
send:'Place order',sendP:'Place order & send receipt',cPayT:'Pay with DuitNow QR',cPayAmt:'Amount to pay',cProofL:'Payment receipt (image or PDF, max 4 MB)',cProofH:'Not paid yet? You can place the order now and upload the receipt later.',proofLater:'Order saved, but the receipt upload failed. Please upload it again below.',needNP:'Enter your name and phone number first',needNPA:'Enter your name, phone number and address first',needEm:'Enter a valid email to receive the PDF',saving:'Saving your order…',failOrder:'Could not save your order. Please try again shortly.',
qrNone:'Payment QR not uploaded yet',payT:'DuitNow QR payment',pstBaru:'Waiting for payment check',payNote:'After paying, upload your receipt so we can check quickly. Keep your order code to track the status.',proofT:'Upload your payment receipt',proofHint:'Image or PDF, up to 4 MB.',proofBtn:'Upload receipt',proofOk:'Receipt sent ✓',proofBig:'File too large (maximum 4 MB).',proofErr:'Upload failed. Please try again.',help:'WhatsApp help',check:'Track order',refL:'Order'}};
let L='bm';
const t=k=>(TX[L][k]??TX.bm[k]??k);
function lang(l,redraw){
  L=l;
  document.documentElement.lang=l==='en'?'en':'ms';
  document.querySelectorAll('[data-i]').forEach(e=>e.textContent=t(e.dataset.i));
  document.querySelectorAll('[data-ph]').forEach(e=>e.placeholder=t(e.dataset.ph));
  if(redraw){drawShop();drawCart();if(!$('pay').hidden)drawPay()}
}

/* ---------- katalog ---------- */
const has=(p,f)=>(p.vars||[]).some(v=>num(v[f])!=null);
const minPrice=p=>{const a=(p.vars||[]).flatMap(v=>[num(v.pdf),num(v.hard)]).filter(x=>x!=null);return a.length?Math.min(...a):null};
function drawShop(){
  const g=$('grid'),all=P.filter(p=>p.on!==false);
  if(!all.length){g.innerHTML=`<p class="empty">${esc(t('noProd'))}</p>`;return}
  const list=all.filter(p=>(fil==='all'||has(p,fil))&&(kat==='all'||katOf(p)===kat)&&(!q||(p.name+' '+(p.desc||'')).toLowerCase().includes(q)));
  if(!list.length){g.innerHTML=`<p class="empty">${esc(t('noMatch'))}</p>`;return}
  g.innerHTML=list.map(p=>{const vs=p.vars||[],pf=has(p,'pdf'),hd=has(p,'hard');return `<article class="card" data-id="${esc(p.id)}">
    <div class="wbar" aria-hidden="true"><span class="wpill"></span><span class="wo"></span><b>${esc((KAT.find(k=>k[0]===katOf(p))||[])[1]||'')}</b><span class="wd"><i></i><i></i><i></i></span></div>
    <button type="button" class="ph pick" aria-label="${esc(t('pick'))}: ${esc(p.name)}">${blob(p.img)?`<img src="${esc(blob(p.img))}" alt="" loading="lazy">`:esc((p.name||'W').slice(0,1))}${pf||hd?`<span class="fbadge">${pf&&hd?'PDF + Hardcopy':pf?'📄 PDF':'📦 Hardcopy'}</span>`:''}</button>
    <div class="cb"><h3>${esc(p.name)}</h3>
    <p class="meta">${vs.length} ${esc(t('opts'))}</p>
    <div class="pr num">${esc(priceRange(p))}</div><button type="button" class="pick">${esc(t('pick'))}</button></div></article>`}).join('');
}
/* ---------- tetingkap pilih variasi & format ---------- */
const priceRange=p=>{const a=(p.vars||[]).flatMap(v=>[num(v.pdf),num(v.hard)]).filter(x=>x!=null);if(!a.length)return t('noPrice');const lo=Math.min(...a),hi=Math.max(...a);return lo===hi?rm(lo):rm(lo)+' – '+rm(hi)};
let PK=null;
function openPick(id){const p=P.find(x=>x.id===id);if(!p)return;
  const vs=p.vars||[],vi=Math.max(0,vs.findIndex(v=>fil==='all'?minPrice({vars:[v]})!=null:num(v[fil])!=null));
  PK={p,vi,f:null,from:document.activeElement};
  $('pkT').textContent=p.name;$('pkD').textContent=p.desc||'';$('pkD').hidden=!p.desc;
  $('pkImg').innerHTML=blob(p.img)?`<img src="${esc(blob(p.img))}" alt="">`:esc((p.name||'W').slice(0,1));
  drawPick();$('pk').hidden=false;document.body.style.overflow='hidden';$('pkX').focus();
}
function drawPick(){const p=PK.p,vs=p.vars||[];
  $('pkV').innerHTML=vs.length>1?`<b class="shl">${esc(t('vari'))}</b><div class="vcs">${vs.map((v,i)=>`<button type="button" class="vc${i===PK.vi?' on':''}" data-vi="${i}" aria-pressed="${i===PK.vi}">${esc(v.n)}</button>`).join('')}</div>`:'';
  const v=vs[PK.vi]||{},o=[];if(num(v.pdf)!=null)o.push(['pdf',t('fPdf'),v.pdf]);if(num(v.hard)!=null)o.push(['hard',t('fHard'),v.hard]);
  if(!o.some(x=>x[0]===PK.f))PK.f=((o.find(x=>x[0]===fil)||o[0])||[])[0]||null;
  $('pkF').innerHTML=o.map(x=>`<label class="chip"><input type="radio" name="pkf" value="${x[0]}"${x[0]===PK.f?' checked':''}><span>${esc(x[1])}<b>${rm(x[2])}</b></span></label>`).join('')||`<p class="ds">${esc(t('noPrice'))}</p>`;
  const pr=o.find(x=>x[0]===PK.f);$('pkN').hidden=PK.f!=='pdf';$('pkP').textContent=pr?rm(pr[2]):'–';$('pkAdd').disabled=!pr;$('pkAdd').textContent=t('add');
}
function closePick(){$('pk').hidden=true;document.body.style.overflow='';const f=PK&&PK.from;PK=null;if(f&&f.focus)try{f.focus()}catch(e){}}
$('grid').addEventListener('click',e=>{const b=e.target.closest('.pick');if(b)openPick(b.closest('.card').dataset.id)});
$('pk').addEventListener('click',e=>{if(e.target.closest('[data-close]')){closePick();return}
  const v=e.target.closest('.vc');if(v){PK.vi=+v.dataset.vi;drawPick()}});
$('pkF').addEventListener('change',e=>{PK.f=e.target.value;drawPick()});
$('pkAdd').onclick=()=>{if(!PK||!PK.f)return;const k=PK.p.id+'|'+PK.vi+'|'+PK.f,ex=cart.find(i=>i.k===k);
  ex?ex.q++:cart.push({k,pid:PK.p.id,vi:PK.vi,f:PK.f,q:1});keep();drawCart();
  $('pkAdd').textContent=t('added');$('pkAdd').disabled=true;setTimeout(closePick,700)};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('pk').hidden)closePick()});
function drawChips(){$('fm').innerHTML=[['all','Semua']].concat(KAT).map(k=>`<button class="fc${k[0]===kat?' on':''}" data-k="${k[0]}">${esc(k[1])}</button>`).join('')+(fil!=='all'?`<button class="fc on" data-f="all" aria-label="Buang tapisan">${fil==='pdf'?'PDF':'Hardcopy'} ✕</button>`:'')}
function setFil(f){fil=f;drawChips();drawShop()}
function setKat(k){kat=k;drawChips();drawShop()}
$('fm').addEventListener('click',e=>{const b=e.target.closest('.fc');if(!b)return;if(b.dataset.f)setFil(b.dataset.f);else setKat(b.dataset.k)});
drawChips();
document.addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(b){go('cat');setFil(b.dataset.go);setTimeout(()=>$('koleksi').scrollIntoView({behavior:'smooth'}),30)}
  const n=e.target.closest('[data-nav]');if(n)go(n.dataset.nav)});
document.addEventListener('click',e=>{const c=e.target.closest('[data-kat]');if(c){go('cat');setKat(c.dataset.kat);setTimeout(()=>$('koleksi').scrollIntoView({behavior:'smooth'}),30)}});
$('q').addEventListener('input',e=>{q=e.target.value.trim().toLowerCase();drawShop()});

/* ---------- troli ---------- */
function lines(){
  return cart.map(i=>{const p=P.find(x=>x.id===i.pid),v=p&&(p.vars||[])[i.vi],pr=v&&num(v[i.f]);
    return pr==null?null:{...i,name:p.name,vn:v.n,price:pr,file:i.f==='pdf'?v.file||'':'',pos:i.f==='hard'?num(p.pos)||0:0}}).filter(Boolean);
}
function sums(){const l=lines(),pos=l.reduce((m,i)=>Math.max(m,i.pos),0);return{L:l,pos,hard:l.some(i=>i.f==='hard'),pdf:l.some(i=>i.f==='pdf'),total:l.reduce((a,i)=>a+i.price*i.q,pos)}}
function drawCart(){
  const s=sums(),n=s.L.reduce((a,i)=>a+i.q,0);
  if(P.length&&s.L.length!==cart.length){cart=cart.filter(i=>s.L.some(l=>l.k===i.k));keep()}
  $('cart').innerHTML=s.L.length?s.L.map(i=>`<div class="it" data-k="${esc(i.k)}"><span><b>${esc(i.name)}</b><small>${esc(i.vn)} · ${FMT[i.f]} · ${rm(i.price)}</small></span>
    <b class="num">${rm(i.price*i.q)}</b><div class="qty"><button type="button" data-d="-1" aria-label="${esc(t('less'))}">−</button><span class="num">${i.q}</span><button type="button" data-d="1" aria-label="${esc(t('more'))}">+</button></div></div>`).join(''):`<p class="empty">${esc(t('cartEmpty'))}</p>`;
  $('posRow').hidden=!s.hard;$('pos').textContent=rm(s.pos);$('total').textContent=rm(s.total);
  $('cQr').innerHTML=blob(S.qr)?`<img src="${esc(blob(S.qr))}" alt="QR DuitNow Paper Crush">`:esc(t('qrNone'));
  $('cAcct').textContent=S.acct||'';$('cAcct').hidden=!S.acct;$('cAmt').textContent=rm(s.total);
  const bk=[S.bank,S.note].filter(Boolean).join('\n');$('cBank').innerHTML=esc(bk).replace(/\n/g,'<br>');$('cBank').hidden=!bk;
  $('co').hidden=$('bar').hidden=!s.L.length;$('cAlL').hidden=!s.hard;
  $('cBadge').textContent=n;$('nCart').setAttribute('aria-label',t('cartW')+' ('+n+')');
  $('barA').textContent=`${t('cartW')} (${n}) · ${rm(s.total)} · ${t('pay')}`;
  wa();
}
$('cart').addEventListener('click',e=>{const b=e.target.closest('[data-d]');if(!b)return;
  const it=cart.find(i=>i.k===b.closest('.it').dataset.k);it.q+=+b.dataset.d;if(it.q<1)cart.splice(cart.indexOf(it),1);keep();drawCart()});
const tel=()=>$('cTel').value.replace(/\D/g,'');
const emOk=()=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test($('cEm').value.trim());
function wa(){
  const b=$('send'),s=sums(),base=$('cNama').value.trim()&&tel().length>=9&&(!s.hard||$('cAl').value.trim()),em=!s.pdf||emOk();
  const f=$('cFile').files[0],big=f&&f.size>4*1024*1024;
  $('cPdfN').hidden=!s.pdf;b.disabled=!(base&&em)||big;b.textContent=!base?(s.hard?t('needNPA'):t('needNP')):!em?t('needEm'):big?t('proofBig'):f?t('sendP'):t('send');
}
['cNama','cTel','cAl','cEm'].forEach(i=>$(i).addEventListener('input',wa));$('cFile').addEventListener('change',wa);
$('co').addEventListener('submit',e=>e.preventDefault());
$('send').addEventListener('click',async()=>{
  const s=sums(),info={nama:$('cNama').value.trim(),tel:tel(),email:$('cEm').value.trim(),alamat:s.hard?$('cAl').value.trim():''};
  $('send').disabled=true;$('cMsg').textContent=t('saving');
  let r;
  try{r=await api.order(info,s)}catch(e){$('cMsg').textContent=t('failOrder');wa();return}
  const m=['Order '+r.code,'Nama: '+info.nama,'Tel: '+info.tel];if(info.email)m.push('Emel: '+info.email);if(info.alamat)m.push('Alamat: '+info.alamat.replace(/\s*\n\s*/g,', '));
  m.push('',...s.L.map(i=>`- ${i.name} / ${i.vn} / ${FMT[i.f]} x${i.q} = ${rm(i.price*i.q)}`));
  if(s.hard)m.push('Pos: '+rm(r.pos));m.push('Jumlah: '+rm(r.total),'','Saya perlukan bantuan untuk pesanan ini.');
  PAY={code:r.code,tel:info.tel,total:r.total,pos:s.hard?r.pos:0,status:'Baru',msg:m.join('\n'),
    lines:s.L.map(i=>({n:`${i.name} (${i.vn}) · ${FMT[i.f]} x${i.q}`,p:i.price*i.q}))};
  const pf=$('cFile').files[0];let pr=0;
  if(pf){try{await api.proof(r.code,info.tel,pf);pr=1}catch(e){pr=-1}}
  $('cMsg').textContent='';$('cFile').value='';cart=[];keep();drawCart();openPay();
  if(pr===1){$('pUpM').textContent=t('proofOk');PAY.proof=1}else if(pr===-1){$('pUpM').textContent=t('proofLater')}
});

/* ---------- skrin bayaran ---------- */
document.addEventListener('click',async e=>{const b=e.target.closest('#pCopy');if(!b||!PAY)return;
  try{await navigator.clipboard.writeText(PAY.code)}catch(x){const r=document.createRange();r.selectNodeContents($('pRef'));const s=getSelection();s.removeAllRanges();s.addRange(r);try{document.execCommand('copy')}catch(y){}}
  b.textContent='✓ Disalin!';setTimeout(()=>b.textContent='📋 Salin kod',2000)});
function drawPay(){
  if(!PAY)return;
  $('qr').innerHTML=blob(S.qr)?`<img src="${esc(blob(S.qr))}" alt="QR DuitNow Paper Crush">`:esc(t('qrNone'));
  $('pAcct').textContent=S.acct||'';$('pAcct').hidden=!S.acct;
  $('pRef').textContent=PAY.code;$('pAmt').textContent=rm(PAY.total);
  $('pSt').textContent=PAY.status==='Baru'?t('pstBaru'):t('st'+PAY.status);
  $('pSum').innerHTML=PAY.lines.map(l=>`<div><span>${esc(l.n)}</span><span>${rm(l.p)}</span></div>`).join('')+(PAY.pos?`<div><span>${esc(t('posL'))}</span><span>${rm(PAY.pos)}</span></div>`:'');
  $('pNote').innerHTML=esc(t('payNote'))+(S.bank?'<br>'+esc(S.bank).replace(/\n/g,'<br>'):'')+(S.note?'<br>'+esc(S.note).replace(/\n/g,'<br>'):'');
  const w=String(S.wa||'').replace(/\D/g,'');$('wa').hidden=!w;$('wa').href='https://wa.me/'+w+'?text='+encodeURIComponent(PAY.msg);
}
function openPay(){
  payFrom=document.activeElement;$('pFile').value='';$('pUp').disabled=true;$('pUpM').textContent='';
  document.querySelectorAll('#pay [data-i]').forEach(e=>e.textContent=t(e.dataset.i));
  drawPay();$('pay').hidden=false;document.body.style.overflow='hidden';$('payX').focus();
}
function closePay(){$('pay').hidden=true;document.body.style.overflow='';if(payFrom&&payFrom.focus)try{payFrom.focus()}catch(e){}}
$('payX').onclick=closePay;
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('pay').hidden)closePay()});
$('pCheck').onclick=()=>{const c=PAY&&PAY.code,tl=PAY&&PAY.tel;closePay();go('track');if(c){$('tCode').value=c;$('tTel').value=tl}};
$('pFile').onchange=()=>{const f=$('pFile').files[0];$('pUpM').textContent='';$('pUp').disabled=!f;if(f&&f.size>4*1024*1024){$('pUpM').textContent=t('proofBig');$('pUp').disabled=true}};
$('pUp').onclick=async()=>{const f=$('pFile').files[0];if(!f||!PAY)return;$('pUp').disabled=true;
  try{await api.proof(PAY.code,PAY.tel,f);$('pUpM').textContent=t('proofOk');$('pFile').value=''}catch(e){$('pUpM').textContent=t('proofErr');$('pUp').disabled=false}};

/* ---------- navigasi ---------- */
const VIEWS=['vShop','vTrack','vCart'];
function show(v,mark){
  cur=v;VIEWS.forEach(i=>$(i).hidden=i!==v);
  document.querySelectorAll('#mtabs button').forEach(b=>b.classList.toggle('on',b.dataset.v===mark));
  $('nCart').classList.toggle('on',v==='vCart');
  $('bar').style.display=(v==='vShop'||v==='vTrack')?'':'none';
}
let cur='vShop';
function go(k){
  if(k==='track'){show('vTrack','track');window.scrollTo(0,0);return}
  show('vShop',k==='how'?'how':'cat');
  if(k==='how')$('how').scrollIntoView({behavior:'smooth',block:'start'});else if(k==='cat')window.scrollTo({top:0,behavior:'smooth'});
}
$('mtabs').addEventListener('click',e=>{const b=e.target.closest('button');if(b)go(b.dataset.v)});
$('brand').onclick=()=>{kat='all';setFil('all');go('cat')};
$('nCart').onclick=()=>{show('vCart','');window.scrollTo(0,0)};
$('barA').addEventListener('click',e=>{e.preventDefault();$('nCart').click()});

/* ---------- semak pesanan ---------- */
$('tf').addEventListener('submit',async e=>{
  e.preventDefault();const code=$('tCode').value.trim().toUpperCase(),tl=$('tTel').value.replace(/\D/g,''),box=$('tRes');
  $('tBtn').disabled=true;let r=null,err=false;
  try{r=await api.track(code,tl)}catch(x){err=true}
  $('tBtn').disabled=false;box.hidden=false;
  if(err)box.innerHTML=`<b>${esc(t('trackErr'))}</b>`;
  else if(!r)box.innerHTML=`<b>${esc(t('notFound'))}</b>`;
  else box.innerHTML=`<b>${esc(r.code)}</b><span>${esc(t('st'+r.status))}</span><span class="num">${esc(t('totL'))}: ${rm(r.total)}</span>${r.tracking?`<span>No tracking: <b>${esc(r.tracking)}</b></span>`:''}`;
});

/* ---------- mula ---------- */
function drawFoot(){}
/* Mod demo sahaja: pautan client diganti dengan WhatsApp Aleeyaa Studio. */
if(DEMO){
  document.querySelectorAll('a[href^="https://t.me/"]').forEach(a=>a.remove());
  document.querySelectorAll('a[href^="https://wa.me/message/"]').forEach(a=>{
    a.href='https://wa.me/60139307238?text='+encodeURIComponent('Hai Aleeyaa Studio! Saya dah cuba demo kedai, nak tanya pasal pakej Full.');
    (a.querySelector('span')||a).textContent='WhatsApp Aleeyaa Studio';
  });
}
async function boot(){
  await window.WS.init();
  const d=await api.load();P=d.P;S=d.S;drawShop();drawCart();drawFoot();
}
lang(L,false);$('grid').innerHTML=`<p class="empty">${esc(t('loading'))}</p>`;drawCart();
boot().catch(()=>{$('grid').innerHTML=`<p class="empty">${esc(t('loadErr'))}</p>`});
}
