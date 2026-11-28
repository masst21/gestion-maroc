import {NextResponse} from 'next/server';
import {Prisma} from '@prisma/client';
import {prisma} from '@/lib/prisma';
import {sessionUserId} from '@/lib/session';
export const dynamic='force-dynamic';
const roles={articles:['admin','manager'],clients:['admin','manager','cashier'],suppliers:['admin','manager','accountant'],sales:['admin','manager','cashier','accountant'],quotes:['admin','manager','cashier']};
const json=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{'Cache-Control':'private, no-store'}});
export async function POST(req:Request){
 try{
 const id=await sessionUserId();
 const user=id?await prisma.user.findFirst({where:{id,isActive:true},select:{storeId:true,role:true}}):null;
 if(!user)return json({error:'FORBIDDEN'},403);
 const b=await req.json().catch(()=>null);
 if(typeof b?.q!=='string'||b.q.length>100||b.q.trim().length<2||typeof b.category!=='string'||(b.category!=='all'&&!Object.prototype.hasOwnProperty.call(roles,b.category)))return json({error:'INVALID'},400);
 const q: string=b.q.trim(), storeId=user.storeId;
 const contains={contains:q.replace(/[\\%_]/g,c=>'\\'+c),mode:Prisma.QueryMode.insensitive};
 const allowed=(k:keyof typeof roles)=>roles[k].includes(user.role)&&(b.category==='all'||b.category===k);
 const [articles,clients,suppliers,sales,quotes]=await Promise.all([
 allowed('articles')?prisma.article.findMany({where:{storeId,isActive:true,OR:[{name:contains},{nameAr:contains},{reference:contains},{barcode:contains}]},select:{id:true,name:true,nameAr:true,reference:true},orderBy:[{name:'asc'},{id:'asc'}],take:15}):[],
 allowed('clients')?prisma.client.findMany({where:{storeId,isActive:true,OR:[{name:contains},{phone:contains},...(['admin','manager'].includes(user.role)?[{cin:{equals:q.toUpperCase()}}]:[])]},select:{id:true,name:true},orderBy:[{name:'asc'},{id:'asc'}],take:15}):[],
 allowed('suppliers')?prisma.supplier.findMany({where:{storeId,OR:[{name:contains},{phone:contains},{ice:contains}]},select:{id:true,name:true},orderBy:[{name:'asc'},{id:'asc'}],take:15}):[],
 allowed('sales')?prisma.sale.findMany({where:{storeId,invoiceNo:contains},select:{id:true,invoiceNo:true},orderBy:[{saleDate:'desc'},{id:'asc'}],take:15}):[],
 allowed('quotes')?prisma.quote.findMany({where:{storeId,quoteNo:contains},select:{id:true,quoteNo:true},orderBy:[{date:'desc'},{id:'asc'}],take:15}):[]
 ]);
 return json({results:[
 ...articles.map(a=>({category:'articles',id:a.id,label:a.name,labelAr:a.nameAr,detail:a.reference,href:'/articles?item='+encodeURIComponent(a.id)})),
 ...clients.map(a=>({category:'clients',id:a.id,label:a.name,href:'/clients/'+encodeURIComponent(a.id)})),
 ...suppliers.map(a=>({category:'suppliers',id:a.id,label:a.name,href:'/suppliers?item='+encodeURIComponent(a.id)})),
 ...sales.map(a=>({category:'sales',id:a.id,label:a.invoiceNo,href:'/sales?item='+encodeURIComponent(a.id)})),
 ...quotes.map(a=>({category:'quotes',id:a.id,label:a.quoteNo,href:'/quotes?item='+encodeURIComponent(a.id)}))
 ]});
 }catch{return json({error:'UNAVAILABLE'},503);}
}
