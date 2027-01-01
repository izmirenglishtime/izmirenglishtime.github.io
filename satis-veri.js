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
      tarih:sutun(K,['kayittarihi','egitimtarihi','satistarihi','tarih']),ogr:sutun(K,['ogrenciadi','adisoyadi','ogrenci','adsoyad']),egitim:sutun(K,['egitimadi','egitim','program']),odeme:sutun(K,['odemetipi','odemesekli','odemeturu']),indirim:sutun(K,['indirim'])};
    return{sutunlar:C,satirlar:rows.map(r=>({kisi:norm(r[C.kisi])||'Belirsiz',sube:subeBul(r[C.sube]),subeHam:norm(r[C.sube]),ref:norm(r[C.ref])||'Belirtilmemiş',
      ciro:sayi(r[C.ciro]),tah:sayi(r[C.tah]),kur:sayi(r[C.kur]),tarih:tarih(r[C.tarih]),ogr:norm(r[C.ogr]),egitim:norm(r[C.egitim]),odeme:norm(r[C.odeme]),indirim:sayi(r[C.indirim])}))};
  }
  function crmHazirla(rows){
    const K=rows.length?Object.keys(rows[0]):[];
    const C={kisi:sutun(K,['kaydeden']),sube:sutun(K,['sube']),ref:sutun(K,['referans']),tarih:sutun(K,['kayittarihi','tarih'])};
    return rows.map(r=>({kisi:norm(r[C.kisi]),sube:subeBul(r[C.sube]),ref:norm(r[C.ref])||'Belirtilmemiş',tarih:tarih(r[C.tarih])}));
  }
  /* ---- aylık satış listesi: SmartWork “Toplamlar listesi” o ayın tarih aralığıyla alınıp ay etiketiyle saklanır ----
     satis_ay/{YYYY-MM} = {v: JSON [[kisi,sube,ref,ciro,tah,kur,tarih,indirim,ogr]], fname, ts, yukleyen, satir}
     Dosyadaki her satır o ayın satışıdır; “Kayıt Tarihi” öğrencinin ilk kayıt tarihi olduğundan ay ayrımında kullanılmaz. */
  const ayAc=d=>{const x=d.data();return{...x,ay:d.id,satirlar:JSON.parse(x.v||'[]').map(a=>({kisi:a[0],sube:a[1],ref:a[2],ciro:a[3],tah:a[4],kur:a[5],tarih:a[6],indirim:a[7]||0,ogr:a[8]||''}))}};
  function aylikDinle(cb){return db.collection('satis_ay').onSnapshot(s=>{const A={};s.docs.forEach(d=>A[d.id]=ayAc(d));cb(A)},()=>cb({}))}
  function ayinSatirlari(ay,AYLIK,CIRO){
    if(AYLIK&&AYLIK[ay])return{kaynak:'aylik',satirlar:AYLIK[ay].satirlar,bilgi:AYLIK[ay]};
    return{kaynak:'ozet',satirlar:(CIRO||[]).filter(r=>r.tarih&&r.tarih.startsWith(ay)),bilgi:null};
  }
  const uzatmaMi=(ref,ad)=>sadeK(ref).includes(sadeK(ad||'KUR UZATMA'));
  function yukleDialog(yukleyenAd){
    const inp=document.createElement('input');inp.type='file';inp.accept='.xlsx,.xls';
    inp.onchange=async()=>{const f=inp.files[0];if(!f)return;
      try{
        if(!window.XLSX)throw new Error('Excel okuyucu yüklenemedi. Sayfayı yenileyip tekrar dene.');
        const wb=XLSX.read(await f.arrayBuffer(),{cellDates:true}),rows=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{defval:'',raw:true});
        const H=ciroHazirla(rows),S=H.satirlar.filter(r=>r.subeHam&&(r.ciro||r.kur));
        if(!H.sutunlar.kisi||!H.sutunlar.ciro)throw new Error('“Son Eğitim Ekleyen” ve “Eğitim Ciro” sütunları bulunamadı. SmartWork “Toplamlar listesi” dosyasını seç.');
        const sayac={};S.forEach(r=>{if(r.tarih){const m=r.tarih.slice(0,7);sayac[m]=(sayac[m]||0)+1}});
        const oneri=Object.entries(sayac).sort((a,b)=>b[1]-a[1]||b[0].localeCompare(a[0]))[0]?.[0]||bugun().slice(0,7);
        const O={};S.forEach(r=>{const o=O[r.sube]=O[r.sube]||{n:0,kur:0,ciro:0,uz:0,uzKur:0};o.n++;o.kur+=r.kur;o.ciro+=r.ciro;if(uzatmaMi(r.ref)){o.uz++;o.uzKur+=r.kur}});
        const aylar=Object.keys(sayac).length;
        const d=document.createElement('dialog');d.style.width='min(640px,calc(100vw - 24px))';
        d.innerHTML=`<h2>Aylık satış listesi</h2><p class="meta" style="margin:0 0 10px">${esc(f.name)} · ${S.length} satır</p>
          <label class="alan">Bu dosya hangi ayın satışları?<small>SmartWork’te “Toplamlar listesi”ni yalnızca o ayın tarih aralığıyla (ör. 01.12–31.12) alıp yükle. Dosyadaki her satır seçilen ayın satışı sayılır.</small><input type="month" id="syAy" value="${oneri}"></label>
          ${aylar>3?`<p class="uyari" style="margin-top:10px">Dosyada ${aylar} farklı aydan kayıt tarihi var (${Object.keys(sayac).sort()[0]} – ${Object.keys(sayac).sort().pop()}). Dönemin tamamını kapsayan bir liste olabilir. Doğru sonuç için listeyi tek ayın tarih aralığıyla al.</p>`:''}
          <div class="tablo" style="margin-top:10px"><table><thead><tr><th>Şube</th><th class="say">Satır</th><th class="say">Kur</th><th class="say">Kur uzatma</th><th class="say">Ciro</th></tr></thead><tbody>
          ${Object.entries(O).sort((a,b)=>b[1].ciro-a[1].ciro).map(([s,o])=>`<tr><td>${esc(s)}</td><td class="say">${o.n}</td><td class="say">${o.kur}</td><td class="say">${o.uz} kişi · ${o.uzKur} kur</td><td class="say">${new Intl.NumberFormat('tr-TR').format(Math.round(o.ciro))} ₺</td></tr>`).join('')}</tbody></table></div>
          <p class="hata" id="syHata"></p><div class="son"><button class="btn ikincil" value="0">Vazgeç</button><button class="btn" value="1">Kaydet</button></div>`;
        document.body.append(d);
        d.onclick=async e=>{if(e.target.value==='0'){d.close();d.remove()}if(e.target.value!=='1')return;const ay=d.querySelector('#syAy').value;if(!/^\d{4}-\d\d$/.test(ay))return d.querySelector('#syHata').textContent='Ay seç.';
          const v=JSON.stringify(S.map(r=>[r.kisi,r.sube,r.ref,r.ciro,r.tah,r.kur,r.tarih,r.indirim||0,r.ogr]));
          if(v.length>900000)return d.querySelector('#syHata').textContent='Dosya tek ay için çok büyük. Listeyi tek ayın tarih aralığıyla al.';
          try{await db.doc('satis_ay/'+ay).set({v,fname:f.name,ts:Date.now(),yukleyen:yukleyenAd||'',satir:S.length});d.close();d.remove();bildir(`${ay} satış listesi kaydedildi`)}catch(er){d.querySelector('#syHata').textContent=hataYaz(er)}};
        d.oncancel=()=>d.remove();d.showModal();
      }catch(er){bildir(er.message||hataYaz(er))}};
    inp.click();
  }
  return{tur,ciroHazirla,crmHazirla,sadeK,norm,sayi,tarih,subeBul,aylikDinle,ayinSatirlari,uzatmaMi,yukleDialog};
})();
