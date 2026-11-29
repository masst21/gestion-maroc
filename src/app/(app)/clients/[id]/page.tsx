import {cookies} from 'next/headers';
import {notFound,redirect} from 'next/navigation';
import {prisma} from '@/lib/prisma';
import PrintStatement from '@/components/PrintStatement';
export const dynamic='force-dynamic';

export default async function ClientDetail({params,searchParams}:{params:{id:string};searchParams:{from?:string;to?:string}}) {
  const session=cookies().get('gm_session')?.value;
  if(!session) redirect('/login');
  const user=await prisma.user.findFirst({where:{id:session,isActive:true}});
  if(!user||!['admin','manager','cashier','accountant'].includes(user.role)) redirect('/login');
  const lang=cookies().get('lang')?.value==='ar'?'ar':'fr';
  const tr=(fr:string,ar:string)=>lang==='ar'?ar:fr;
  const client=await prisma.client.findFirst({where:{id:params.id,storeId:user.storeId}});
  if(!client) notFound();
  const sales=await prisma.sale.findMany({where:{storeId:user.storeId,clientId:client.id},select:{id:true,invoiceNo:true,saleDate:true,totalTtc:true,paidAmount:true,dueAmount:true},orderBy:{saleDate:'desc'}});
  const locale=lang==='ar'?'ar-MA':'fr-MA';
  const money=(n:number)=>new Intl.NumberFormat(locale,{style:'currency',currency:'MAD'}).format(n);
  const day=(d:Date)=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Africa/Casablanca',year:'numeric',month:'2-digit',day:'2-digit'}).format(d);
  const valid=(v:unknown):v is string=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v);
  const from=valid(searchParams.from)?searchParams.from:'';
  const to=valid(searchParams.to)?searchParams.to:'';
  const invalid=!!(from&&to&&from>to);
  const rows=invalid?[]:sales.filter(s=>(!from||day(s.saleDate)>=from)&&(!to||day(s.saleDate)<=to));
  const totals=rows.reduce((a,s)=>({total:a.total+s.totalTtc,paid:a.paid+s.paidAmount,due:a.due+s.dueAmount}),{total:0,paid:0,due:0});
  return <div className="min-w-0 max-w-6xl mx-auto space-y-4">
    <div className="flex flex-wrap justify-between items-center gap-2"><h1 className="text-2xl font-bold">{tr('Fiche client','ملف العميل')} — {client.name}</h1><PrintStatement lang={lang}/></div>
    <section className="bg-white border rounded-xl p-4 space-y-2">
      <p>{tr('Téléphone','الهاتف')}: {client.phone||'—'}</p><p>{tr('Email','البريد الإلكتروني')}: {client.email||'—'}</p><p>ICE: {client.ice||'—'}</p>
      <p>{tr('Solde dû enregistré','الرصيد المستحق المسجل')}: <strong className="text-red-700" dir="ltr">{money(client.balance)}</strong></p>
      <p>{tr('Plafond de crédit','سقف الائتمان')}: <strong dir="ltr">{money(client.creditLimit)}</strong></p>
    </section>
    <h2 className="font-bold text-xl">{tr('Journal des ventes','سجل المبيعات')}</h2>
    <form className="flex flex-wrap gap-3 items-end print:hidden" method="get">
      <label>{tr('Du','من')}<input className="block border rounded p-2" type="date" name="from" defaultValue={from}/></label>
      <label>{tr('Au','إلى')}<input className="block border rounded p-2" type="date" name="to" defaultValue={to}/></label>
      <button className="bg-blue-700 text-white rounded p-2">{tr('Filtrer','تصفية')}</button>
      <a className="underline" href={`/clients/${encodeURIComponent(client.id)}`}>{tr('Toutes les dates','كل التواريخ')}</a>
    </form>
    {invalid&&<p role="alert" className="text-red-700">{tr('Période invalide','فترة غير صالحة')}</p>}
    <p className="text-sm">{tr('Période','الفترة')}: {from||'—'} / {to||'—'}</p>
    <div className="store-table-scroll overflow-x-auto bg-white border rounded-xl" role="region" aria-label={tr('Journal des ventes','سجل المبيعات')} tabIndex={0}>
      <table className="store-data-table w-full min-w-[640px] text-sm"><thead><tr>{[tr('Facture','الفاتورة'),tr('Date','التاريخ'),tr('Total TTC','المجموع'),tr('Payé','المدفوع'),tr('Reste dû','المتبقي')].map(h=><th key={h} scope="col" className="p-3 text-start">{h}</th>)}</tr></thead>
      <tbody>{rows.map(s=><tr key={s.id}><td className="p-3">{s.invoiceNo}</td><td className="p-3">{day(s.saleDate)}</td><td className="p-3" dir="ltr">{money(s.totalTtc)}</td><td className="p-3 text-green-800 font-semibold" dir="ltr">{money(s.paidAmount)}</td><td className={`p-3 font-semibold ${s.dueAmount>0?'text-red-700':'text-green-800'}`} dir="ltr">{money(s.dueAmount)}</td></tr>)}{rows.length===0&&<tr><td className="p-4 text-center" colSpan={5}>{tr('Aucune vente pour cette période','لا مبيعات في هذه الفترة')}</td></tr>}</tbody>
      <tfoot><tr className="font-bold"><th scope="row" colSpan={2} className="p-3">{tr('Totaux','المجاميع')}</th><td className="p-3" dir="ltr">{money(totals.total)}</td><td className="p-3 text-green-800" dir="ltr">{money(totals.paid)}</td><td className="p-3 text-red-700" dir="ltr">{money(totals.due)}</td></tr></tfoot></table>
    </div>
    <p className="text-sm text-gray-700">{tr('Les montants reflètent les ventes enregistrées, non un relevé de paiements indépendant. Les avoirs et bonus ne sont pas disponibles dans ce modèle de données.','تعكس المبالغ المبيعات المسجلة وليس كشف مدفوعات مستقلا. الأرصدة الدائنة والمكافآت غير متوفرة في نموذج البيانات الحالي.')}</p>
  </div>;
}
