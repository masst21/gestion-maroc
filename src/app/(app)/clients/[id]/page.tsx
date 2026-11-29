import {cookies} from 'next/headers';
import {notFound,redirect} from 'next/navigation';
import {sessionUserId} from '@/lib/session';
import {prisma} from '@/lib/prisma';
import {formatMad} from '@/lib/utils';
import ClientsClient from '../ClientsClient';
export const dynamic='force-dynamic';
export default async function ClientDetailsPage(props:{params: Promise<{id:string}>}) {
 const params=await props.params;
 const id=await sessionUserId();
 if(!id)redirect('/login');
 const user=await prisma.user.findFirst({where:{id,isActive:true}});
 if(!user||!['admin','manager','cashier','accountant'].includes(user.role))notFound();
 const lang=(await cookies()).get('lang')?.value==='ar'?'ar':'fr';
 const tr=(fr:string,ar:string)=>lang==='ar'?ar:fr;
 if(user.role!=='accountant')return <ClientsClient lang={lang} clientId={params.id}/>;
 const client=await prisma.client.findFirst({where:{id:params.id,storeId:user.storeId},select:{id:true,name:true,balance:true,creditLimit:true}});
 if(!client)notFound();
 const sales=await prisma.sale.findMany({where:{storeId:user.storeId,clientId:client.id},select:{id:true,invoiceNo:true,saleDate:true,totalTtc:true,paidAmount:true,dueAmount:true},orderBy:{saleDate:'desc'}});
 return <section className="min-w-0 space-y-4">
  <a href="/aged-balance" className="text-blue-800 font-semibold underline underline-offset-2">{tr('Retour à la balance âgée','العودة إلى أعمار الديون')}</a>
  <h1 className="text-2xl font-bold">{tr('Relevé client — lecture seule','كشف العميل — قراءة فقط')} — {client.name}</h1>
  <p>{tr('Solde enregistré','الرصيد المسجل')}: <strong className="text-red-700" dir="ltr">{formatMad(client.balance)}</strong></p>
  <div className="store-table-scroll overflow-auto bg-white border rounded-xl" tabIndex={0}><table className="store-data-table w-full min-w-[620px] text-sm"><thead><tr>{[tr('Facture','الفاتورة'),tr('Date','التاريخ'),tr('Total','المجموع'),tr('Payé','المدفوع'),tr('Reste dû','المتبقي')].map(h=><th key={h} scope="col" className="p-3">{h}</th>)}</tr></thead><tbody>{sales.map(s=><tr key={s.id}><td className="p-3"><a className="text-blue-800 font-semibold underline underline-offset-2" href={'/sales?item='+encodeURIComponent(s.id)}>{s.invoiceNo}</a></td><td className="p-3">{s.saleDate.toLocaleDateString(lang==='ar'?'ar-MA':'fr-MA',{timeZone:'Africa/Casablanca'})}</td><td className="p-3" dir="ltr">{formatMad(s.totalTtc)}</td><td className="p-3 text-green-800" dir="ltr">{formatMad(s.paidAmount)}</td><td className="p-3 text-red-700" dir="ltr">{formatMad(s.dueAmount)}</td></tr>)}</tbody></table></div>
 </section>;
}
