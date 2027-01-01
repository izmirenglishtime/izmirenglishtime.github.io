/* Özet Rapor’a yüklenen CRM ve Ciro Excel verisini okuyan ortak yardımcılar (prim.html, reklam.html).
   Veri: ozet/cirometa + ozet/ciro_0..n, ozet/crmmeta + ozet/crm_0..n  (her parçada rows:[{sütun:değer}]) */
const SatisVeri=(()=>{
  const sadeK=k=>String(k||'').replace(/[\s\u00a0]/g,'').toLowerCase().replace(/ı/g,'i').replace(/ş/g,'s').replace(/ğ/g,'g').replace(/ü/g,'u').replace(/ö/g,'o').replace(/ç/g,'c').replace(/i̇/g,'i');
  const sutun=(keys,pats)=>{for(const k of keys){const n=sadeK(k);if(pats.some(p=>n===p||n.includes(p)))return k}return null};
  const norm=s=>String(s??'').replace(/\s+/g,' ').trim();
  const sayi=v=>{if(v==null||v==='')return 0;if(typeof v==='number')return v;let s=String(v).replace(/[₺\s]|TL/gi,'');
    if(s.includes(',')&&s.includes('.'))s=s.replace(/\./g,'').replace(',','.');else if(s.includes(','))s=s.replace(',','.');else if(/^\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,'');
    const n=parseFloat(s.replace(/[^\d.-]/g,''));return isFinite(n)?n:0};
  const iki=n=>String(n).padStart(2,'0');
  const tarih=v=>{
    if(v==null||v==='')return null;
    if(v instanceof Date)return isNaN(v)?null:`${v.getFullYear()}-${iki(v.getMonth()+1)}-${iki(v.getDate())}`;
    const s=String(v).trim();if(!s||s==='-')return null;
    let m=s.match(/^(\d{4})-(\d{2})-(\d{2})/);if(m)return `${m[1]}-${m[2]}-${m[3]}`;
    m=s.match(/^(\d{1,2})[\/.](\d{1,2})[\/.](\d{4})(?:[ T]|$)/);if(m)return `${m[3]}-${iki(m[2])}-${iki(m[1])}`;
    m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2})(?:[ T]|$)/);if(m)return `${2000+ +m[3]}-${iki(m[1])}-${iki(m[2])}`;
    m=s.match(/^(\d{4})[\/.](\d{2})[\/.](\d{2})$/);if(m)return `${m[1]}-${m[2]}-${m[3]}`;
    const n=Number(s);if(!isNaN(n)&&n>20000&&n<80000){const d=new Date(Math.round((n-25569)*864e5));return `${d.getUTCFullYear()}-${iki(d.getUTCMonth()+1)}-${iki(d.getUTCDate())}`}
    return null};
  const subeBul=v=>{let s=norm(v);if(s.includes('=>'))s=s.split('=>').pop().trim();const x=sadeK(s);
    return (typeof SUBELER!=='undefined'?SUBELER:[]).find(b=>x.includes(sadeK(b)))||(s||'Belirsiz')};
  async function tur(tip){
    const m=await db.doc(`ozet/${tip}meta`).get();if(!m.exists)return{rows:[],meta:null};
    const M=m.data(),n=+M.chunks||0,D=await Promise.all([...Array(n).keys()].map(i=>db.doc(`ozet/${tip}_${i}`).get()));
    return{rows:D.flatMap(d=>d.exists?(d.data().rows||[]):[]),meta:M};
  }
  /* Ciro satırlarını ortak biçime çevirir */
  function ciroHazirla(rows){
    const K=rows.length?Object.keys(rows[0]):[];
    const C={kisi:sutun(K,['sonegitimekleyen','egitimekleyen','kaydeden','danisman']),sube:sutun(K,['sube']),ref:sutun(K,['referans']),
      ciro:sutun(K,['egitimciro'])||sutun(K,['ciro']),tah:sutun(K,['tahsilat']),kur:sutun(K,['kursayisi','kuradedi'])||sutun(K,['kur']),
      tarih:sutun(K,['kayittarihi','egitimtarihi','satistarihi','tarih']),ogr:sutun(K,['ogrenciadi','adisoyadi','ogrenci','adsoyad']),egitim:sutun(K,['egitimadi','egitim','program']),odeme:sutun(K,['odemetipi','odemesekli','odemeturu'])};
    return{sutunlar:C,satirlar:rows.map(r=>({kisi:norm(r[C.kisi])||'Belirsiz',sube:subeBul(r[C.sube]),subeHam:norm(r[C.sube]),ref:norm(r[C.ref])||'Belirtilmemiş',
      ciro:sayi(r[C.ciro]),tah:sayi(r[C.tah]),kur:sayi(r[C.kur]),tarih:tarih(r[C.tarih]),ogr:norm(r[C.ogr]),egitim:norm(r[C.egitim]),odeme:norm(r[C.odeme])}))};
  }
  function crmHazirla(rows){
    const K=rows.length?Object.keys(rows[0]):[];
    const C={kisi:sutun(K,['kaydeden']),sube:sutun(K,['sube']),ref:sutun(K,['referans']),tarih:sutun(K,['kayittarihi','tarih'])};
    return rows.map(r=>({kisi:norm(r[C.kisi]),sube:subeBul(r[C.sube]),ref:norm(r[C.ref])||'Belirtilmemiş',tarih:tarih(r[C.tarih])}));
  }
  return{tur,ciroHazirla,crmHazirla,sadeK,norm,sayi,tarih,subeBul};
})();
