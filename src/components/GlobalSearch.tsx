'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
type Result={category:string;id:string;label:string;labelAr?:string|null;detail?:string;href:string};
export default function GlobalSearch({lang,role}:{lang:'fr'|'ar';role:string}){
 const tr=(fr:string,ar:string)=>lang==='ar'?ar:fr;
 const categories=[{id:'all',label:tr('Tout','الكل'),roles:['admin','manager','cashier','accountant']},{id:'articles',label:tr('Articles','المنتجات'),roles:['admin','manager']},{id:'clients',label:tr('Clients','العملاء'),roles:['admin','manager','cashier']},{id:'suppliers',label:tr('Fournisseurs','الموردون'),roles:['admin','manager','accountant']},{id:'sales',label:tr('Factures','الفواتير'),roles:['admin','manager','cashier','accountant']},{id:'quotes',label:tr('Devis','عروض الأسعار'),roles:['admin','manager','cashier']}].filter(c=>c.roles.includes(role));
 const [q,setQ]=useState(''),[category,setCategory]=useState('all'),[results,setResults]=useState<Result[]>([]),[state,setState]=useState<'idle'|'loading'|'done'|'error'>('idle');
 useEffect(()=>{
 if(q.trim().length<2)return;
 const controller=new AbortController();
 const timer=setTimeout(async()=>{
 try{
 const r=await fetch('/api/search',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({q,category}),signal:controller.signal,cache:'no-store'});
 if(!r.ok)throw Error('search');
 const data=await r.json();
 if(!controller.signal.aborted){setResults(data.results);setState('done');}
 }catch{if(!controller.signal.aborted)setState('error');}
 },300);
 return()=>{clearTimeout(timer);controller.abort();};
 },[q,category]);
 function change(value:string,cat:string){setQ(value);setCategory(cat);setResults([]);setState(value.trim().length>=2?'loading':'idle');}
 if(!categories.length)return null;
 return <section className="bg-white border rounded-xl p-4 space-y-3" aria-label={tr('Recherche globale','البحث الشامل')} dir={lang==='ar'?'rtl':'ltr'}>
 <h2 className="font-semibold">{tr('Recherche globale','البحث الشامل')}</h2>
 <div className="flex gap-2"><input type="search" maxLength={100} autoComplete="off" aria-label={tr('Rechercher dans Mon Magasin','البحث في متجري')} placeholder={tr('Nom, référence, code-barres, téléphone, facture…','الاسم، المرجع، الباركود، الهاتف، الفاتورة…')} className="border rounded-lg p-3 min-w-0 flex-1" value={q} onChange={e=>change(e.target.value,category)}/>{q&&<button type="button" className="border rounded-lg px-3" onClick={()=>change('',category)}>{tr('Effacer','مسح')}</button>}</div>
 <div className="flex flex-wrap gap-2">{categories.map(c=><button key={c.id} type="button" aria-pressed={category===c.id} onClick={()=>{if(category!==c.id)change(q,c.id);}} className={'rounded-full border px-3 py-2 text-sm '+(category===c.id?'bg-blue-700 text-white':'bg-white')}>{c.label}</button>)}</div>
 <div aria-live="polite" className="text-sm text-gray-600">{state==='idle'?tr('Saisissez au moins deux caractères.','أدخل حرفين على الأقل.'):state==='loading'?tr('Recherche…','جاري البحث…'):state==='error'?tr('Recherche indisponible. Réessayez.','البحث غير متاح. حاول مجدداً.'):results.length?tr('Résultats (15 maximum par catégorie)','النتائج (15 كحد أقصى لكل فئة)'):tr('Aucun résultat','لا توجد نتائج')}</div>
 {state==='done'&&categories.filter(c=>c.id!=='all').map(c=>{const group=results.filter(r=>r.category===c.id);return group.length>0&&<div key={c.id}><h3 className="font-medium text-sm text-gray-600">{c.label}</h3><ul>{group.map(r=><li key={r.id}><Link className="block border-b p-2 text-blue-800 hover:underline break-words" href={r.href}>{lang==='ar'&&r.labelAr?r.labelAr:r.label}{r.detail&&<span className="text-gray-500 text-xs mx-2">{r.detail}</span>}</Link></li>)}</ul></div>;})}
 </section>;
}
