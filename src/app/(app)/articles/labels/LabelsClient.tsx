'use client';
import {useState} from 'react';
import Link from 'next/link';
import {QRCodeSVG} from 'qrcode.react';
import {code128B,printableArticleCode} from '@/lib/articleCodes';
type Article={id:string;reference:string;barcode:string|null;name:string;salePriceHt:number;vatRate:number};
type Paper='a4'|'100'|'58';
const settings={a4:{width:95,height:48,perPage:10,cols:2,page:'A4',margin:'5mm',usable:88},'100':{width:100,height:50,perPage:1,cols:1,page:'100mm 50mm',margin:'0',usable:93},'58':{width:58,height:40,perPage:1,cols:1,page:'58mm 40mm',margin:'0',usable:51}} as const;
const maxLabels=200;
export default function LabelsClient({articles,store,lang,item}:{articles:Article[];store:{name:string;logoUrl:string|null};lang:'fr'|'ar';item?:string}){
 const tr=(fr:string,ar:string)=>lang==='ar'?ar:fr;
 const [selected,setSelected]=useState<Record<string,number>>(item?{[item]:1}:{});
 const [query,setQuery]=useState('');
 const [kind,setKind]=useState<'qr'|'barcode'>('barcode');
 const [paper,setPaper]=useState<Paper>('a4');
 const [showPrice,setShowPrice]=useState(true);
 const [showLogo,setShowLogo]=useState(true);
 const [logoFailed,setLogoFailed]=useState(false);
 const format=settings[paper];
 const found=articles.filter(a=>[a.name,a.reference,a.barcode].some(v=>v?.toLowerCase().includes(query.trim().toLowerCase())));
 const count=Object.values(selected).reduce((s,n)=>s+n,0);
 const rows=articles.filter(a=>selected[a.id]>0).map(a=>{
  const code=printableArticleCode(a,articles,kind==='barcode');
  const symbol=kind==='barcode'&&code?code128B(code):null;
  // Allow at least 0.25 mm per module (including quiet zones).
  const valid=!!code&&(kind==='qr'||!!symbol&&symbol.width*0.25<=format.usable);
  return {a,code,symbol,valid};
 });
 const invalid=rows.filter(r=>!r.valid);
 const labels=rows.flatMap(r=>Array.from({length:Math.min(selected[r.a.id],maxLabels)},(_,i)=>({...r,key:r.a.id+'-'+i}))).slice(0,maxLabels);
 const pages=Array.from({length:Math.ceil(labels.length/format.perPage)},(_,i)=>labels.slice(i*format.perPage,(i+1)*format.perPage));
 function copies(id:string,n:number){setSelected(prev=>{const next={...prev};if(!Number.isFinite(n)||n<=0)delete next[id];else next[id]=Math.min(maxLabels,Math.floor(n));return next;});}
 const price=(a:Article)=>new Intl.NumberFormat(lang==='ar'?'ar-MA':'fr-MA',{minimumFractionDigits:2,maximumFractionDigits:2}).format(a.salePriceHt*(1+a.vatRate/100))+' MAD';
 function print(){if(count>0&&count<=maxLabels&&!invalid.length)window.print();}
 return <div className="label-print-root min-w-0 max-w-6xl mx-auto space-y-4">
  <style>{`@page { size: ${format.page}; margin: ${format.margin}; }
    @media print {
      html,body { background:white!important; margin:0!important; padding:0!important; }
      .store-shell,.store-main,.store-content,.label-print-root { margin:0!important; padding:0!important; max-width:none!important; min-height:0!important; background:white!important; }
      .label-print-controls {display:none!important;}
      .label-sheet {margin:0!important;padding:0!important;box-shadow:none!important;border:0!important;gap:${paper==='a4'?'2mm':'0'}!important;break-after:page;page-break-after:always;}
      .label-sheet:last-child {break-after:auto;page-break-after:auto;}
      .article-label {break-inside:avoid;page-break-inside:avoid;border:0!important;}
    }`}</style>
  <section className="label-print-controls bg-white rounded-xl border p-3 sm:p-5 space-y-4">
   <Link href="/articles" className="text-blue-800 underline">{tr('Retour au catalogue','العودة إلى الكتالوج')}</Link>
   <h1 className="text-2xl font-bold">{tr('🏷️ Étiquettes articles','🏷️ ملصقات المنتجات')}</h1>
   <p className="text-sm">{tr('Sélectionnez les articles, le nombre de copies et le format. Les codes sont générés à partir des identifiants existants, sans modifier les articles.','اختر المنتجات وعدد النسخ والحجم. تُنشأ الرموز من المعرفات الموجودة دون تعديل المنتجات.')}</p>
   <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
    <label className="text-sm">{tr('Type de code','نوع الرمز')}<select value={kind} onChange={e=>setKind(e.target.value==='qr'?'qr':'barcode')} className="block w-full border rounded p-2 mt-1"><option value="barcode">Code 128</option><option value="qr">QR code</option></select></label>
    <label className="text-sm">{tr('Papier','الورق')}<select value={paper} onChange={e=>setPaper(e.target.value as Paper)} className="block w-full border rounded p-2 mt-1"><option value="a4">{tr('A4 — 10 étiquettes 95 × 48 mm','A4 — 10 ملصقات 95 × 48 مم')}</option><option value="100">{tr('Thermique 100 × 50 mm','حراري 100 × 50 مم')}</option><option value="58">{tr('Thermique 58 × 40 mm','حراري 58 × 40 مم')}</option></select></label>
   </div>
   <div className="flex flex-wrap gap-4 text-sm"><label><input type="checkbox" checked={showPrice} onChange={e=>setShowPrice(e.target.checked)}/> {tr('Prix TTC','السعر شامل الضريبة')}</label><label><input type="checkbox" checked={showLogo} onChange={e=>setShowLogo(e.target.checked)}/> {tr('Logo','الشعار')}</label></div>
   <input type="search" aria-label={tr('Rechercher un article','البحث عن منتج')} placeholder={tr('Nom, référence ou code-barres','الاسم أو المرجع أو الباركود')} value={query} onChange={e=>setQuery(e.target.value)} className="w-full border rounded p-2"/>
   <div className="flex flex-wrap items-center gap-2"><button type="button" className="bg-blue-700 text-white rounded p-2 text-sm" onClick={()=>setSelected(prev=>({...prev,...Object.fromEntries(found.slice(0,maxLabels).map(a=>[a.id,prev[a.id]||1]))}))}>{tr('Sélectionner les résultats','تحديد النتائج')}</button><button type="button" className="border rounded p-2 text-sm" onClick={()=>setSelected({})}>{tr('Tout désélectionner','إلغاء تحديد الكل')}</button></div>
   <div className="max-h-72 overflow-auto border rounded">
    {found.map(a=><div key={a.id} className="flex gap-2 items-center p-2 border-b last:border-0"><label className="flex gap-2 items-center flex-1 min-w-0"><input type="checkbox" checked={!!selected[a.id]} onChange={e=>copies(a.id,e.target.checked?1:0)}/><span className="min-w-0 break-words">{a.name} <span className="text-xs text-gray-600">({a.reference})</span></span></label><input aria-label={tr('Nombre de copies : ','عدد النسخ: ')+a.name} type="number" min="0" max={maxLabels} value={selected[a.id]||0} onChange={e=>copies(a.id,Number(e.target.value))} className="w-20 border rounded p-1 text-center"/></div>)}
   </div>
   <p className="font-semibold">{count} {tr('étiquette(s) sélectionnée(s)','ملصق محدد')}</p>
   {count>maxLabels&&<p role="alert" className="text-red-800">{tr('Limite : 200 étiquettes par impression.','الحد الأقصى 200 ملصق لكل طباعة.')}</p>}
   {!!invalid.length&&<p role="alert" className="text-red-800">{tr('Code trop long, ambigu ou non compatible avec le papier choisi. Essayez QR ou un papier plus large :','الرمز طويل أو ملتبس أو غير مناسب للورق. جرب QR أو ورقا أعرض:')} {invalid.map(r=>r.a.reference).join(', ')}</p>}
   <button type="button" onClick={print} disabled={!count||count>maxLabels||!!invalid.length} className="bg-green-600 text-white rounded-lg px-5 py-3 font-bold disabled:opacity-50">{tr('🖨️ Imprimer les étiquettes','🖨️ طباعة الملصقات')}</button>
   <p className="text-xs text-gray-600">{tr('Dans la boîte d’impression : choisissez le papier correspondant, échelle 100 %, sans en-têtes ni pieds de page. Sur iPhone, utilisez une imprimante compatible AirPrint. Testez une première étiquette à la caisse.','في نافذة الطباعة اختر الورق المناسب ومقياس 100% دون رأس أو تذييل. على آيفون استخدم طابعة تدعم AirPrint. اختبر أول ملصق في نقطة البيع.')}</p>
  </section>
  {count>0&&count<=maxLabels&&!invalid.length&&<section className="space-y-2"><h2 className="label-print-controls font-bold">{tr('Aperçu avant impression','معاينة قبل الطباعة')}</h2><div className="overflow-auto print:overflow-visible">
   {pages.map((sheet,i)=><div className="label-sheet grid bg-white border shadow-sm mb-3" key={i} style={{gridTemplateColumns:`repeat(${format.cols}, ${format.width}mm)`,gap:paper==='a4'?'2mm':'0',width:'max-content'}}>
    {sheet.map(r=><div key={r.key} className="article-label bg-white text-black border border-gray-300 flex flex-col items-center justify-center overflow-hidden" style={{width:format.width+'mm',height:format.height+'mm',padding:'2mm',boxSizing:'border-box'}}>
     <div className="flex items-center justify-center gap-1 w-full shrink-0" style={{fontSize:'9pt',lineHeight:1.15}}>{showLogo&&store.logoUrl&&!logoFailed&&<img src={store.logoUrl} onError={()=>setLogoFailed(true)} alt="" style={{width:'7mm',height:'7mm',objectFit:'contain'}}/>}<strong className="truncate">{store.name}</strong></div>
     <div className="w-full text-center font-semibold truncate" style={{fontSize:'9pt',lineHeight:1.1}}>{r.a.name}</div>
     {kind==='qr'?<QRCodeSVG value={r.code!} level="M" marginSize={4} style={{width:paper==='58'?'20mm':'24mm',height:paper==='58'?'20mm':'24mm',flexShrink:0}}/>:r.symbol&&<svg role="img" aria-label={r.code!} viewBox={`0 0 ${r.symbol.width} 48`} preserveAspectRatio="none" shapeRendering="crispEdges" style={{width:Math.min(format.usable,r.symbol.width*0.32)+'mm',height:paper==='58'?'12mm':'19mm',flexShrink:0}}><rect width={r.symbol.width} height="48" fill="white"/>{r.symbol.bars.map(bar=><rect key={bar.x} x={bar.x} y="0" width={bar.width} height="48" fill="black"/>)}</svg>}
     <div dir="ltr" className="w-full text-center truncate" style={{fontSize:'8pt',lineHeight:1.1}}>{r.a.reference}{r.code!==r.a.reference?' · '+r.code:''}</div>
     {showPrice&&<strong dir="ltr" style={{fontSize:'12pt',lineHeight:1.15}}>{price(r.a)}</strong>}
    </div>)}
   </div>)}
  </div></section>}
 </div>;
}
