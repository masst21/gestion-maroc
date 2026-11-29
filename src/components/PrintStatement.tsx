'use client';
export default function PrintStatement({lang}:{lang:'fr'|'ar'}) {
  return <button type="button" onClick={()=>window.print()} className="bg-blue-700 text-white rounded-lg px-4 py-2 print:hidden">{lang==='ar'?'طباعة':'Imprimer'}</button>;
}
