'use client';
import {useEffect,useState} from 'react';
import {useRouter} from 'next/navigation';

const empty={name:'',address:'',phone:'',logoUrl:''};
const isImageData=(value:string)=>value.startsWith('data:image/');
export default function SettingsClient({lang}:{lang:'fr'|'ar'}){
 const tr=(fr:string,ar:string)=>lang==='ar'?ar:fr;
 const router=useRouter();
 const [form,setForm]=useState(empty);
 const [loading,setLoading]=useState(true);
 const [saving,setSaving]=useState(false);
 const [processing,setProcessing]=useState(false);
 const [saved,setSaved]=useState(false);
 const [error,setError]=useState('');
 const [broken,setBroken]=useState(false);
 const [fileName,setFileName]=useState('');
 const [mode,setMode]=useState<'file'|'url'>('file');
 const [loaded,setLoaded]=useState(false);
 useEffect(()=>{
  let cancelled=false;
  fetch('/api/settings',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error();return r.json();}).then(d=>{
   if(cancelled)return;
   setForm({name:d.name||'',address:d.address||'',phone:d.phone||'',logoUrl:d.logoUrl||''});
   setMode(d.logoUrl&&!isImageData(d.logoUrl)?'url':'file');
   setLoaded(true);
  }).catch(()=>{if(!cancelled)setError(lang==='ar'?'تعذر تحميل الإعدادات.':'Impossible de charger les paramètres.');}).finally(()=>{if(!cancelled)setLoading(false);});
  return()=>{cancelled=true;};
 },[lang]);
 useEffect(()=>{setBroken(false);},[form.logoUrl]);
 function update(key:keyof typeof empty,value:string){setForm(f=>({...f,[key]:value}));setSaved(false);}
 async function importLogo(file:File){
  setSaved(false);setError('');
  if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>10*1024*1024||file.size===0){
   setError(tr('Choisissez une image PNG, JPEG ou WebP de 10 Mo maximum.','اختر صورة PNG أو JPEG أو WebP بحجم 10 ميغابايت كحد أقصى.'));return;
  }
  setProcessing(true);
  const url=URL.createObjectURL(file);
  try{
   const image=new Image();
   await new Promise<void>((resolve,reject)=>{image.onload=()=>resolve();image.onerror=()=>reject(Error());image.src=url;});
   if(!image.naturalWidth||!image.naturalHeight)throw Error();
   const scale=Math.min(1,512/Math.max(image.naturalWidth,image.naturalHeight));
   const canvas=document.createElement('canvas');
   canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
   const ctx=canvas.getContext('2d');if(!ctx)throw Error();
   ctx.drawImage(image,0,0,canvas.width,canvas.height);
   const data=canvas.toDataURL('image/png');
   if(!data.startsWith('data:image/png;base64,')||data.length>1500000)throw Error();
   update('logoUrl',data);setFileName(file.name);setMode('file');setBroken(false);
  }catch{setError(tr('Image illisible ou trop volumineuse. Essayez un autre fichier.','الصورة غير قابلة للقراءة أو كبيرة جدا. جرب ملفا آخر.'));}
  finally{URL.revokeObjectURL(url);setProcessing(false);}
 }
 async function submit(e:React.FormEvent){
  e.preventDefault();
  if(!loaded||saving||processing)return;
  setError('');setSaved(false);setSaving(true);
  try{
   const r=await fetch('/api/settings',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(form)});
   if(!r.ok)throw Error();
   setSaved(true);router.refresh();
  }catch{setError(tr('Enregistrement impossible. Vérifiez le logo et vos droits.','تعذر الحفظ. تحقق من الشعار والصلاحيات.'));}
  finally{setSaving(false);}
 }
 const disabled=!loaded||saving||processing;
 return <div className="min-w-0 p-2 sm:p-4 max-w-2xl mx-auto">
  <h1 className="text-2xl font-bold mb-6">{tr('Paramètres du Magasin','إعدادات المتجر')}</h1>
  {loading&&<p role="status">{tr('Chargement…','جار التحميل…')}</p>}
  {error&&<p role="alert" className="mb-3 p-3 rounded bg-red-50 text-red-800">{error}</p>}
  <form onSubmit={submit} className="bg-white p-4 sm:p-6 rounded-xl border space-y-4">
   <fieldset disabled={disabled} className="space-y-4 min-w-0">
    <label className="block text-sm font-medium">{tr('Nom du magasin','اسم المتجر')}<input required value={form.name} onChange={e=>update('name',e.target.value)} className="block mt-1 w-full border rounded px-3 py-2"/></label>
    <label className="block text-sm font-medium">{tr('Adresse','العنوان')}<input value={form.address} onChange={e=>update('address',e.target.value)} className="block mt-1 w-full border rounded px-3 py-2"/></label>
    <label className="block text-sm font-medium">{tr('Téléphone','الهاتف')}<input value={form.phone} onChange={e=>update('phone',e.target.value)} className="block mt-1 w-full border rounded px-3 py-2"/></label>
    <section className="border rounded-xl p-4 space-y-3">
     <h2 className="font-bold">{tr('Logo du magasin','شعار المتجر')}</h2>
     <div className="flex flex-wrap items-center gap-2">
      <button type="button" aria-pressed={mode==='file'} onClick={()=>setMode('file')} className={`px-3 py-2 rounded border ${mode==='file'?'bg-blue-700 text-white':'text-blue-800'}`}>{tr('Importer une image','استيراد صورة')}</button>
      <button type="button" aria-pressed={mode==='url'} onClick={()=>setMode('url')} className={`px-3 py-2 rounded border ${mode==='url'?'bg-blue-700 text-white':'text-blue-800'}`}>{tr('Utiliser une URL','استخدام رابط')}</button>
     </div>
     {mode==='file'?<div className="space-y-2">
      <label className="block text-sm font-medium">{tr('Choisir le fichier du logo','اختيار ملف الشعار')}
       <input type="file" accept="image/png,image/jpeg,image/webp" className="block mt-2 max-w-full text-sm border rounded p-2" onChange={e=>{const file=e.currentTarget.files?.[0];e.currentTarget.value='';if(file)void importLogo(file);}}/>
      </label>
      <p className="text-xs text-gray-600">{tr('PNG, JPEG, WebP — 10 Mo maximum. Redimensionnement automatique à 512 px.','PNG أو JPEG أو WebP — حتى 10 ميغابايت. تغيير الحجم تلقائيا إلى 512 بكسل.')}</p>
      {fileName&&<p className="text-sm break-all">{fileName}</p>}
     </div>:<label className="block text-sm">{tr('Adresse de l’image','رابط الصورة')}<input value={isImageData(form.logoUrl)?'':form.logoUrl} onChange={e=>{setFileName('');update('logoUrl',e.target.value);}} placeholder="https://exemple.com/logo.png" dir="ltr" className="block mt-1 w-full border rounded px-3 py-2"/></label>}
     <div className="flex flex-wrap gap-3 items-center">
      <div className="w-28 h-28 bg-white border rounded-lg flex items-center justify-center overflow-hidden">
       {form.logoUrl&&!broken?<img src={form.logoUrl} alt={tr('Aperçu du logo','معاينة الشعار')} className="w-full h-full object-contain" onError={()=>setBroken(true)}/>:<span className="text-xs text-gray-600 text-center p-2">{broken?tr('Image indisponible','الصورة غير متاحة'):tr('Aucun logo','بدون شعار')}</span>}
      </div>
      {form.logoUrl&&<button type="button" className="border border-red-300 text-red-800 rounded px-3 py-2" onClick={()=>{update('logoUrl','');setFileName('');}}>{tr('Supprimer le logo','حذف الشعار')}</button>}
     </div>
    </section>
   </fieldset>
   {processing&&<p role="status">{tr('Préparation de l’image…','جار تجهيز الصورة…')}</p>}
   {saved&&<p role="status" className="text-green-800 font-medium">{tr('Paramètres enregistrés !','تم حفظ الإعدادات!')}</p>}
   <button disabled={disabled} className="bg-blue-700 text-white px-6 py-2 rounded-lg font-medium disabled:opacity-50">{saving?tr('Enregistrement…','جار الحفظ…'):tr('Enregistrer','حفظ')}</button>
  </form>
 </div>;
}
