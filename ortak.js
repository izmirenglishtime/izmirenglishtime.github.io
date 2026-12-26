/* Modüllerin ortak altyapısı: Firebase oturumu, yetki kontrolü ve küçük yardımcılar. */
const SUBELER=['Alsancak','Karşıyaka','Buca','Gaziemir'];
const ADMIN='admin@izmirenglishtime.github.io';
const MODUL=location.pathname.split('/').pop().replace(/\.html$/,'');
if(window.top===window.self)location.replace('../#'+MODUL);
firebase.initializeApp(CFG);
const auth=firebase.auth(),db=firebase.firestore(),ZAMAN=()=>firebase.firestore.FieldValue.serverTimestamp();
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sade=s=>String(s||'').toLocaleLowerCase('tr-TR').replace(/[ıİ]/g,'i').replace(/ş/g,'s').replace(/ğ/g,'g').replace(/ü/g,'u').replace(/ö/g,'o').replace(/ç/g,'c');
const TL=n=>new Intl.NumberFormat('tr-TR',{maximumFractionDigits:0}).format(Math.round(n||0))+' ₺';
const tarihYaz=s=>{const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(s||'');return m?`${m[3]}.${m[2]}.${m[1]}`:(s||'')};
const bugun=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
function bildir(m){let b=$('#bildirim');if(!b){b=document.createElement('div');b.id='bildirim';b.setAttribute('role','status');document.body.append(b)}b.textContent=m;b.hidden=false;clearTimeout(bildir.t);bildir.t=setTimeout(()=>b.hidden=true,3200)}
function hataYaz(e){return e&&e.code==='permission-denied'?'Bu işlem için yetkin yok. Firestore kurallarının güncel olduğunu kontrol et.':(e&&e.message)||String(e)}
function onayla(metin,dugme='Tamam',tehlike){return new Promise(r=>{const d=document.createElement('dialog');d.innerHTML=`<p>${metin}</p><div class="son"><button class="btn ikincil" value="0">Vazgeç</button><button class="btn${tehlike?' sil':''}" value="1">${dugme}</button></div>`;document.body.append(d);d.onclick=e=>{if(e.target.value!=null&&e.target.tagName==='BUTTON'){d.close();d.remove();r(e.target.value==='1')}};d.oncancel=()=>{d.remove();r(false)};d.showModal()})}
const Panel={hazir:new Promise((tamam,red)=>{
  auth.onAuthStateChanged(async u=>{
    if(!u){document.body.innerHTML='<main><p class="bos">Oturum kapalı. Panelden giriş yap.</p></main>';return}
    if(u.email===ADMIN)return tamam({admin:true,ad:'Yönetici',eposta:u.email,subeler:SUBELER});
    try{
      const d=await db.doc('panel_kullanicilar/'+u.email).get(),v=d.exists&&d.data();
      if(!v||!v.aktif||!(v.moduller||[]).includes(MODUL))throw new Error('Bu bölüm için yetkin yok.');
      tamam({...v,admin:false,eposta:u.email});
    }catch(e){document.body.innerHTML=`<main><p class="bos">${esc(hataYaz(e))}</p></main>`;red(e)}
  });
})};
