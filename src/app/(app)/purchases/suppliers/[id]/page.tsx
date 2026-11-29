import {cookies} from 'next/headers';
import {notFound,redirect} from 'next/navigation';
import {sessionUserId} from '@/lib/session';
import {prisma} from '@/lib/prisma';
import {formatMad} from '@/lib/utils';
export const dynamic='force-dynamic';
export default async function SupplierStock(props:{params:Promise<{id:string}>}){
 const {id}=await props.params;
 const session=await sessionUserId();
 if(!session)redirect('/login');
 const user=await prisma.user.findFirst({where:{id:session,isActive:true}});
 if(!user||!['admin','manager'].includes(user.role))notFound();
 const lang=(await cookies()).get('lang')?.value==='ar'?'ar':'fr';
 const tr=(fr:string,ar:string)=>lang==='ar'?ar:fr;
 const supplier=await prisma.supplier.findFirst({where:{id,storeId:user.storeId},select:{id:true,name:true,phone:true,ice:true}});
 if(!supplier)notFound();
 const purchases=await prisma.purchase.findMany({where:{storeId:user.storeId,supplierId:id},select:{id:true,createdAt:true,totalAmount:true,items:{select:{id:true,quantity:true,unitCost:true,article:{select:{name:true,storeId:true}}}}},orderBy:{createdAt:'desc'}});
 return <section className="min-w-0 space-y-4">
  <div className="flex flex-wrap gap-4"><a className="text-blue-800 font-semibold underline underline-offset-2" href="/purchases">{tr('Retour au stock','العودة إلى المخزون')}</a><a className="text-blue-800 font-semibold underline underline-offset-2" href={'/suppliers?item='+encodeURIComponent(id)}>{tr('Fiche et comptabilité fournisseur','ملف وحساب المورد')}</a></div>
  <h1 className="text-2xl font-bold">{tr('Fournitures de','توريدات')} — {supplier.name}</h1>
  <div className="bg-white border rounded-xl p-4 space-y-2"><p>{tr('Téléphone','الهاتف')}: {supplier.phone||'—'}</p><p>ICE: {supplier.ice||'—'}</p><p>{tr('Total des achats enregistrés','إجمالي المشتريات المسجلة')}: <strong dir="ltr">{formatMad(purchases.reduce((s,p)=>s+p.totalAmount,0))}</strong></p></div>
  <div className="store-table-scroll bg-white border rounded-xl overflow-auto" tabIndex={0}><table className="store-data-table w-full min-w-[620px] text-sm"><thead><tr>{[tr('Date','التاريخ'),tr('Article','المنتج'),tr('Quantité','الكمية'),tr('Coût unitaire','تكلفة الوحدة'),tr('Total','المجموع')].map(h=><th key={h} scope="col" className="p-3">{h}</th>)}</tr></thead><tbody>{purchases.flatMap(p=>p.items.map(i=><tr key={i.id}><td className="p-3">{p.createdAt.toLocaleDateString(lang==='ar'?'ar-MA':'fr-MA',{timeZone:'Africa/Casablanca'})}</td><td className="p-3">{i.article.storeId===user.storeId?i.article.name:'—'}</td><td className="p-3">{i.quantity}</td><td className="p-3" dir="ltr">{formatMad(i.unitCost)}</td><td className="p-3" dir="ltr">{formatMad(i.quantity*i.unitCost)}</td></tr>))}{!purchases.length&&<tr><td colSpan={5} className="p-4 text-center">{tr('Aucun achat enregistré','لا مشتريات مسجلة')}</td></tr>}</tbody></table></div>
 </section>;
}
