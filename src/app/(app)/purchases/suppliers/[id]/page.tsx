import {cookies} from 'next/headers';
import {notFound,redirect} from 'next/navigation';
import {prisma} from '@/lib/prisma';
import PrintStatement from '@/components/PrintStatement';
export const dynamic='force-dynamic';
export default async function SupplierDetail({params}:{params:{id:string}}){
  const session=cookies().get('gm_session')?.value;
  if(!session) redirect('/login');
  const user=await prisma.user.findFirst({where:{id:session,isActive:true}});
  if(!user||!['admin','manager'].includes(user.role)) redirect('/login');
  const lang=cookies().get('lang')?.value==='ar'?'ar':'fr';
  const tr=(fr:string,ar:string)=>lang==='ar'?ar:fr;
  const supplier=await prisma.supplier.findFirst({where:{id:params.id,storeId:user.storeId}});
  if(!supplier) notFound();
  const purchases=await prisma.purchase.findMany({where:{supplierId:supplier.id,storeId:user.storeId},include:{items:{include:{article:{select:{name:true,storeId:true}}}}},orderBy:{createdAt:'desc'}});
  const locale=lang==='ar'?'ar-MA':'fr-MA';
  const money=(n:number)=>new Intl.NumberFormat(locale,{style:'currency',currency:'MAD'}).format(n);
  return <div className="min-w-0 max-w-6xl mx-auto space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-2"><h1 className="text-2xl font-bold">{tr('Fiche fournisseur','ملف المورد')} — {supplier.name}</h1><PrintStatement lang={lang}/></div>
    <a href="/purchases" className="text-blue-800 underline print:hidden">{tr('Retour aux achats','العودة للمشتريات')}</a>
    <section className="bg-white border rounded-xl p-4"><p>{tr('Téléphone','الهاتف')}: {supplier.phone||'—'}</p><p>ICE: {supplier.ice||'—'}</p><p>{tr('Total des achats enregistrés','إجمالي المشتريات المسجلة')}: <strong dir="ltr">{money(purchases.reduce((s,p)=>s+p.totalAmount,0))}</strong></p></section>
    <div className="store-table-scroll bg-white border rounded-xl overflow-x-auto" tabIndex={0} role="region" aria-label={tr('Historique des fournitures','سجل التوريدات')}>
      <table className="store-data-table w-full min-w-[640px] text-sm"><thead><tr>{[tr('Date','التاريخ'),tr('Article','المنتج'),tr('Quantité','الكمية'),tr('Coût unitaire','تكلفة الوحدة'),tr('Total ligne','إجمالي السطر')].map(h=><th key={h} scope="col" className="p-3 text-start">{h}</th>)}</tr></thead>
      <tbody>{purchases.flatMap(p=>p.items.map(i=><tr key={i.id}><td className="p-3">{p.createdAt.toLocaleDateString(locale,{timeZone:'Africa/Casablanca'})}</td><td className="p-3">{i.article.storeId===user.storeId?i.article.name:'—'}</td><td className="p-3">{i.quantity}</td><td className="p-3" dir="ltr">{money(i.unitCost)}</td><td className="p-3" dir="ltr">{money(i.quantity*i.unitCost)}</td></tr>))}{purchases.length===0&&<tr><td colSpan={5} className="p-4 text-center">{tr('Aucun achat enregistré','لا مشتريات مسجلة')}</td></tr>}</tbody></table>
    </div>
    <p className="text-sm">{tr('Les achats ne disposent pas encore de données de règlement ou d’échéance. Aucun solde fournisseur fictif n’est calculé.','لا تتوفر بيانات الدفع أو الاستحقاق للمشتريات حاليا. لا يتم حساب رصيد مورد افتراضي.')}</p>
  </div>;
}
