import Link from 'next/link';
import type {Language} from '@/lib/dictionaries';
import {storeNavigation} from '@/lib/storeNavigation';

const actions=[
 {href:'/pos',fr:'Nouvelle vente',ar:'بيع جديد',tone:'green'},
 {href:'/sales',fr:'Ventes',ar:'المبيعات',tone:'blue'},
 {href:'/cash',fr:'Caisse',ar:'الصندوق',tone:'teal'},
 {href:'/articles',fr:'Articles',ar:'المنتجات',tone:'indigo'},
 {href:'/purchases',fr:'Achats / Stock',ar:'المشتريات / المخزون',tone:'amber'},
 {href:'/clients',fr:'Clients',ar:'العملاء',tone:'blue'},
 {href:'/suppliers',fr:'Fournisseurs',ar:'الموردون',tone:'teal'},
 {href:'/quotes',fr:'Devis',ar:'عروض الأسعار',tone:'indigo'},
 {href:'/expenses',fr:'Dépenses',ar:'المصروفات',tone:'red'},
 {href:'/accounting',fr:'Comptabilité',ar:'المحاسبة',tone:'blue'},
 {href:'/aged-balance',fr:'Balance âgée',ar:'أعمار الديون',tone:'amber'},
 {href:'/surveillance',fr:'Vidéosurveillance',ar:'المراقبة بالفيديو',tone:'slate'},
] as const;
export default function DashboardQuickActions({lang,role}:{lang:Language;role:string}){
 const allowed=new Map(storeNavigation(lang).filter(item=>item.roles.includes(role)).map(item=>[item.href,item]));
 const visible=actions.filter(item=>allowed.has(item.href));
 if(!visible.length)return null;
 return <section aria-labelledby="dashboard-quick-heading" className="min-w-0 bg-white rounded-xl border p-3 sm:p-4 space-y-3 print:hidden">
   <h2 id="dashboard-quick-heading" className="font-semibold text-gray-900">{lang==='ar'?'وصول سريع':'Accès rapides'}</h2>
   <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6 gap-3 pb-1">
    {visible.map(item=><Link key={item.href} href={item.href} data-tone={item.tone}
      className="dashboard-quick-link flex min-w-0 min-h-[56px] items-center justify-center gap-2 px-2 py-2 rounded-lg text-sm font-semibold text-center">
       <span aria-hidden="true" className="text-lg shrink-0">{allowed.get(item.href)?.icon}</span>
       <span className="min-w-0 break-words">{lang==='ar'?item.ar:item.fr}</span>
     </Link>)}
   </div>
 </section>;
}
