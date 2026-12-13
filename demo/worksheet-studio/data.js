'use strict';
/* Lapisan data dikongsi oleh kedai (index.html) dan admin (admin.html).
   Tanpa config.js diisi = mod demo (data dalam pelayar). Dengan Supabase = data sebenar. */
(()=>{
const CFG=window.WS_CONFIG||{},DEMO=!(CFG.url&&CFG.key);
let sb=null;
const $=i=>document.getElementById(i);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rm=n=>'RM'+(+n||0).toFixed(2);
const num=v=>v===''||v==null||isNaN(+v)?null:+v;
const normTel=d=>String(d).replace(/\D/g,'').replace(/^60/,'0');
const blob=v=>!v?'':DEMO?(/^data:image\//.test(v)?v:''):sb.storage.from('gambar').getPublicUrl(v).data.publicUrl;
const ok=r=>{if(r.error)throw r.error;return r.data};
const ext=f=>'.'+(f.name.split('.').pop()||'bin').toLowerCase().replace(/[^a-z0-9]/g,'');

/* ----- mod demo ----- */
let MEM=null;
const seed=()=>({P:[{id:'c1',name:'Latihan ABC (contoh)',desc:'Produk contoh untuk cubaan.',img:'',pos:8,on:true,vars:[{n:'Standard',pdf:5,hard:12,file:'',fn:''}]},
  {id:'c2',name:'Latihan Nombor (contoh)',desc:'Ada dua variasi.',img:'',pos:8,on:true,vars:[{n:'Prasekolah',pdf:6,hard:14,file:'',fn:''},{n:'Tahun 1',pdf:8,hard:null,file:'',fn:''}]}],S:{},O:[],E:[]});
const mem={
  get(){try{const d=JSON.parse(localStorage.getItem('ws-demo'));if(d){d.E=d.E||[];return d}}catch(e){}if(!MEM)MEM=seed();return MEM},
  put(d){MEM=d;try{localStorage.setItem('ws-demo',JSON.stringify(d))}catch(e){}},
  edit(fn){const d=this.get();fn(d);this.put(d)}
};
const chkBak=(b,mode)=>{if(!b||b.app!=='worksheet-studio'||b.v!==1||!b.tables)throw new Error('Fail ini bukan backup Worksheet Studio.');
  if(b.mode!==mode)throw new Error(mode==='live'?'Ini backup dari mod demo. Tak boleh dipulihkan ke kedai sebenar.':'Ini backup kedai sebenar. Tak boleh dipulihkan dalam mod demo.')};
const KAT=[['pra','Prasekolah'],['sk','SK'],['men','Menengah'],['game','Game Education'],['lain','Lain-lain']];
const katOf=p=>KAT.some(k=>k[0]===(p&&p.kat))?p.kat:'lain';
const row=p=>({id:p.id,name:p.name,desc:p.description,img:p.img,pos:+p.pos,on:p.active,vars:p.vars,kat:katOf(p)});
let isOwner=false;

const api=DEMO?{
  load:async()=>mem.get(),
  order:async(i,s)=>{const code='SB-DEMO'+String(Date.now()).slice(-4);
    mem.edit(d=>d.O.unshift({id:code,code,nama:i.nama,tel:i.tel,email:i.email||'',alamat:i.alamat||'',items:s.L.map(x=>({name:x.name,vn:x.vn,f:x.f,q:x.q,file:x.file})),pos:s.pos,total:s.total,status:'Baru',created_at:new Date().toISOString()}));
    return{code,pos:s.pos,total:s.total}},
  track:async(code,tl)=>mem.get().O.find(o=>o.code===code&&normTel(o.tel)===normTel(tl))||null,
  proof:async(code,tl,f)=>{if(f.size>4*1024*1024)throw 0;mem.edit(d=>{const o=d.O.find(x=>x.code===code);if(o)o.proof='demo'})},
  upload:async(f,kind)=>kind==='pdf'?'demo':new Promise((res,rej)=>{if(f.size>1e6)return rej();const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(f)}),
  saveProduct:async p=>mem.edit(d=>{const i=d.P.findIndex(x=>x.id===p.id);i<0?d.P.unshift({...p,id:'p'+Date.now()}):d.P[i]=p}),
  delProduct:async id=>mem.edit(d=>d.P=d.P.filter(x=>x.id!==id)),
  setStatus:async(id,s)=>mem.edit(d=>d.O.find(x=>x.id===id).status=s),
  setTracking:async(id,t,s)=>mem.edit(d=>{const o=d.O.find(x=>x.id===id);o.tracking=t;o.status=s}),
  delOrder:async id=>mem.edit(d=>d.O=d.O.filter(x=>x.id!==id)),
  saveSettings:async s=>mem.edit(d=>d.S=s),
  saveExpense:async e=>mem.edit(d=>d.E.unshift({...e,id:'e'+Date.now()})),
  delExpense:async id=>mem.edit(d=>d.E=d.E.filter(x=>x.id!==id)),
  backupAll:async()=>{const d=mem.get();return{app:'worksheet-studio',v:1,mode:'demo',at:new Date().toISOString(),tables:{P:d.P,S:d.S,O:d.O,E:d.E}}},
  restoreAll:async b=>{chkBak(b,'demo');const t=b.tables;mem.edit(d=>{
    const mg=(cur,inc)=>{const m=new Map(cur.map(x=>[x.id,x]));(inc||[]).forEach(x=>{if(x&&x.id!=null)m.set(x.id,x)});return[...m.values()]};
    d.P=mg(d.P,t.P);d.O=mg(d.O,t.O).sort((x,y)=>String(y.created_at).localeCompare(String(x.created_at)));d.E=mg(d.E,t.E);if(t.S&&typeof t.S==='object')d.S={...d.S,...t.S}})}
}:{
  load:async()=>{
    const d={P:ok(await sb.from('products').select('*').order('created_at',{ascending:false})).map(row),S:ok(await sb.from('settings').select('*').maybeSingle())||{},O:[],E:[]};
    if(isOwner){try{const pv=new Map(ok(await sb.from('product_priv').select('*')).map(x=>[x.product_id,x]));
        d.P=d.P.map(p=>{const x=pv.get(p.id);return x?{...p,drive:x.drive||'',vars:(p.vars||[]).map((v,i)=>({...v,...((x.vars||[])[i]||{})}))}:p})}catch(e){}
      d.O=ok(await sb.from('orders').select('*').order('created_at',{ascending:false}).limit(1000));
      try{d.E=ok(await sb.from('expenses').select('*').order('date',{ascending:false}).limit(1000))}catch(e){d.E=[]}}
    return d},
  order:async(i,s)=>{const r=ok(await sb.rpc('place_order',{p_nama:i.nama,p_tel:i.tel,p_alamat:i.alamat||'',p_items:s.L.map(x=>({pid:x.pid,vi:x.vi,f:x.f,q:x.q}))}));
    if(i.email){try{await sb.rpc('set_order_email',{p_code:r.code,p_tel:i.tel,p_email:i.email})}catch(e){}}return r},
  track:async(code,tl)=>{const d=ok(await sb.rpc('check_order',{p_code:code,p_tel:tl}));return Array.isArray(d)?d[0]||null:d||null},
  proof:async(code,tl,f)=>{const path=code+'/'+crypto.randomUUID()+ext(f);ok(await sb.storage.from('bukti').upload(path,f,{contentType:f.type}));ok(await sb.rpc('attach_proof',{p_code:code,p_tel:tl,p_path:path}))},
  upload:async(f,kind)=>{const path=crypto.randomUUID()+ext(f);ok(await sb.storage.from(kind).upload(path,f,{contentType:f.type}));return path},
  saveProduct:async p=>{const r={name:p.name,description:p.desc,img:p.img,pos:p.pos,active:p.on,vars:p.vars,kat:katOf(p)};
    const id=p.id?(ok(await sb.from('products').update(r).eq('id',p.id)),p.id):ok(await sb.from('products').insert(r).select('id').single()).id;
    if(p.drive!==undefined){const x=await sb.from('product_priv').upsert({product_id:id,drive:p.drive||''},{onConflict:'product_id'});if(x.error&&p.drive)throw x.error}},
  delProduct:async id=>ok(await sb.from('products').delete().eq('id',id)),
  setStatus:async(id,status)=>ok(await sb.from('orders').update({status}).eq('id',id)),
  setTracking:async(id,tracking,status)=>ok(await sb.from('orders').update({tracking,status}).eq('id',id)),
  delOrder:async id=>ok(await sb.from('orders').delete().eq('id',id)),
  saveSettings:async s=>ok(await sb.from('settings').update(s).eq('id',1)),
  saveExpense:async e=>ok(await sb.from('expenses').insert({date:e.date,title:e.title,cat:e.cat,amount:e.amount})),
  delExpense:async id=>ok(await sb.from('expenses').delete().eq('id',id)),
  backupAll:async()=>{const all=async t=>{let out=[];for(let i=0;;i+=1000){const r=ok(await sb.from(t).select('*').order('created_at',{ascending:true}).range(i,i+999));out=out.concat(r);if(r.length<1000)break}return out};
    return{app:'worksheet-studio',v:1,mode:'live',at:new Date().toISOString(),tables:{products:await all('products'),settings:ok(await sb.from('settings').select('*').eq('id',1)),orders:await all('orders'),expenses:await all('expenses'),product_priv:await sb.from('product_priv').select('*').then(r=>r.error?[]:r.data)}}},
  restoreAll:async b=>{chkBak(b,'live');const t=b.tables;
    const pick=(rows,cols)=>(Array.isArray(rows)?rows:[]).filter(r=>r&&typeof r==='object'&&r.id).map(r=>Object.fromEntries(cols.filter(c=>r[c]!==undefined).map(c=>[c,r[c]])));
    const up=async(tb,rows)=>{for(let i=0;i<rows.length;i+=200)ok(await sb.from(tb).upsert(rows.slice(i,i+200),{onConflict:'id'}))};
    await up('products',pick(t.products,['id','name','description','img','pos','active','vars','kat','created_at']));
    const pp=(Array.isArray(t.product_priv)?t.product_priv:[]).filter(r=>r&&r.product_id).map(r=>({product_id:r.product_id,drive:String(r.drive||''),vars:Array.isArray(r.vars)?r.vars:[]}));
    for(let i=0;i<pp.length;i+=200)ok(await sb.from('product_priv').upsert(pp.slice(i,i+200),{onConflict:'product_id'}));
    await up('expenses',pick(t.expenses,['id','date','title','cat','amount','created_at']));
    await up('orders',pick(t.orders,['id','code','nama','tel','email','alamat','items','pos','total','status','proof','tracking','created_at']));
    const st=(Array.isArray(t.settings)?t.settings[0]:t.settings)||null;
    if(st){const r=pick([{...st,id:1}],['wa','qr','acct','bank','note'])[0];if(r&&Object.keys(r).length)ok(await sb.from('settings').update(r).eq('id',1))}}
};

/* ----- log masuk pemilik ----- */
const auth={
  session:async()=>{if(DEMO)return{email:'demo@contoh.my'};const{data}=await sb.auth.getSession();return data.session?{email:data.session.user.email}:null},
  send:async email=>{const{error}=await sb.auth.signInWithOtp({email,options:{shouldCreateUser:false,emailRedirectTo:location.origin+location.pathname}});if(error&&!(error.status>=400&&error.status<500))throw error},
  verify:async(email,token)=>{ok(await sb.auth.verifyOtp({email,token,type:'email'}))},
  out:async()=>{if(!DEMO)await sb.auth.signOut()},
  owner:async()=>{if(DEMO)return isOwner=true;const{data}=await sb.auth.getSession();return isOwner=!!data.session&&(await sb.rpc('is_owner')).data===true}
};
async function init(){
  if(DEMO)return;
  if(!window.supabase)await new Promise((res,rej)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js';s.integrity='sha384-GFr3yTh5lJznCbZfpTtXnwboFsxqtTQoeTZCRHhE0579KrRmlCzen5AA8ohaB5ug';s.crossOrigin='anonymous';s.referrerPolicy='no-referrer';s.onload=res;s.onerror=rej;document.head.appendChild(s)});
  sb=window.supabase.createClient(CFG.url,CFG.key);
}
window.WS={$,esc,rm,num,normTel,blob,api,auth,init,DEMO,KAT,katOf,get sb(){return sb}};
})();
