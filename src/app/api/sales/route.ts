import { sessionUserId } from '@/lib/session';
import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { checkedRate } from '@/lib/referenceRates';
const fail=(error:string,status=400)=>NextResponse.json({error},{status});
const readers=['admin','manager','cashier','accountant'],writers=['admin','manager','cashier'];
const D=Prisma.Decimal;
const cents=(v:Prisma.Decimal)=>v.toDecimalPlaces(2,Prisma.Decimal.ROUND_HALF_UP);
const finite=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=1e12;
async function currentUser(){const id=await sessionUserId();return id?prisma.user.findFirst({where:{id,isActive:true},select:{id:true,storeId:true,role:true}}):null;}
export async function GET(req:Request){
 const user=await currentUser();
 if(!user||!readers.includes(user.role))return fail('FORBIDDEN',403);
 const itemId=new URL(req.url).searchParams.get('id');
 const sales=await prisma.sale.findMany({where:{storeId:user.storeId,...(itemId?{id:itemId}:{})},include:{client:{select:{id:true,name:true,phone:true,email:true,ice:true,creditLimit:true,balance:true}},items:{include:{article:true}}},orderBy:{saleDate:'desc'},take:50});
 // The additive FX table can be absent during a rolling upgrade; existing MAD sales remain accessible.
 let fx:Awaited<ReturnType<typeof prisma.salePaymentFx.findMany>>=[];
 if(sales.length){try{fx=await prisma.salePaymentFx.findMany({where:{saleId:{in:sales.map(s=>s.id)}}});}catch(e){if(!(e instanceof Prisma.PrismaClientKnownRequestError&&e.code==='P2021'))throw e;}}
 const map=new Map(fx.map(v=>[v.saleId,v]));
 return NextResponse.json(sales.map(s=>({...s,paymentFx:map.get(s.id)||null})),{headers:{'Cache-Control':'no-store'}});
}
export async function POST(req:Request){
 try{
  const user=await currentUser();if(!user||!writers.includes(user.role))return fail('FORBIDDEN',403);
  const b=await req.json().catch(()=>null);
  if(!b||!Array.isArray(b.items)||b.items.length<1||b.items.length>500||!['cash','card','bank'].includes(b.paymentMethod))return fail('INVALID_SALE');
  if(b.clientId!==null&&b.clientId!==undefined&&(typeof b.clientId!=='string'||!b.clientId||b.clientId.length>100))return fail('INVALID_CLIENT');
  const quantities=new Map<string,number>();
  for(const i of b.items){if(!i||typeof i.articleId!=='string'||!i.articleId||i.articleId.length>100||!finite(i.quantity)||i.quantity<=0||i.quantity>1e9)return fail('INVALID_QUANTITY');const q=(quantities.get(i.articleId)||0)+i.quantity;if(q>1e9)return fail('INVALID_QUANTITY');quantities.set(i.articleId,q);}
  if(!finite(b.totalTtc)||b.totalTtc<0)return fail('INVALID_TOTAL');
  const currency=b.currency??'MAD';
  if(typeof currency!=='string'||! /^[A-Z]{3}$/.test(currency))return fail('INVALID_CURRENCY');
  let fx:null|{rate:Prisma.Decimal;date:Date}=null;
  let foreign:Prisma.Decimal|null=null;
  if(currency!=='MAD'){
   if(typeof b.foreignAmount!=='string'||! /^\d{1,10}(\.\d{1,4})?$/.test(b.foreignAmount))return fail('INVALID_AMOUNT');
   foreign=new D(b.foreignAmount);if(foreign.lte(0))return fail('INVALID_AMOUNT');
   fx=await checkedRate(currency,b.expectedRate,b.expectedDate);
  }
  if(!fx&&b.paidAmount!==undefined&&b.paidAmount!==null&&(!finite(b.paidAmount)||b.paidAmount<0))return fail('INVALID_AMOUNT');
  const sale=await prisma.$transaction(async tx=>{
   const ids=[...quantities.keys()].sort();
   const articles=await tx.article.findMany({where:{id:{in:ids},storeId:user.storeId,isActive:true},select:{id:true,salePriceHt:true,vatRate:true,stockQty:true}});
   if(articles.length!==ids.length)throw Error('INVALID_ARTICLE');
   if(b.clientId&&!await tx.client.findFirst({where:{id:b.clientId,storeId:user.storeId,isActive:true},select:{id:true}}))throw Error('INVALID_CLIENT');
   const lines=articles.map(a=>{
    const quantity=quantities.get(a.id)!;
    if(!finite(a.salePriceHt)||a.salePriceHt<0||!finite(a.vatRate)||a.vatRate<0||a.vatRate>100||a.stockQty<quantity)throw Error('INVALID_STOCK_OR_PRICE');
    const ht=new D(a.salePriceHt).mul(quantity),vat=ht.mul(a.vatRate).div(100);
    return {articleId:a.id,quantity,unitPriceHt:a.salePriceHt,vatRate:a.vatRate,ht,vat};
   });
   const rawHt=lines.reduce((s,l)=>s.plus(l.ht),new D(0)),rawVat=lines.reduce((s,l)=>s.plus(l.vat),new D(0));
   const total=cents(rawHt.plus(rawVat)),ht=cents(rawHt),vat=total.minus(ht);
   if(total.gt(1e12)||!total.eq(cents(new D(b.totalTtc))))throw Error('PRICE_CHANGED');
   const tendered=fx&&foreign?cents(foreign.mul(fx.rate)):cents(new D(b.paidAmount??total));
   if(tendered.lt(0)||tendered.gt(1e12))throw Error('INVALID_AMOUNT');
   if(fx&&b.paymentMethod!=='cash'&&tendered.gt(total))throw Error('OVERPAYMENT');
   const paid=D.min(total,tendered),due=total.minus(paid);
   if(due.gt(0)&&!b.clientId)throw Error('CLIENT_REQUIRED');
   // Sequence remains globally unique; the transaction prevents simultaneous stock overselling.
   const count=await tx.sale.count();
   const year=new Date().getFullYear();
   let n=count+1,invoiceNo='';
   do{invoiceNo='V-'+year+'-'+String(n++).padStart(4,'0');}while(await tx.sale.findUnique({where:{invoiceNo},select:{id:true}}));
   for(const l of lines){
    const updated=await tx.article.updateMany({where:{id:l.articleId,storeId:user.storeId,isActive:true,stockQty:{gte:l.quantity}},data:{stockQty:{decrement:l.quantity}}});
    if(updated.count!==1)throw Error('INVALID_STOCK_OR_PRICE');
   }
   const result=await tx.sale.create({data:{storeId:user.storeId,invoiceNo,subtotalHt:ht.toNumber(),vatTotal:vat.toNumber(),totalTtc:total.toNumber(),clientId:b.clientId||null,paidAmount:paid.toNumber(),dueAmount:due.toNumber(),paymentStatus:due.eq(0)?'paid':paid.eq(0)?'credit':'partial',paymentMethod:b.paymentMethod,saleType:b.clientId?'credit':'cash',userId:user.id,items:{create:lines.map(l=>({articleId:l.articleId,quantity:l.quantity,unitPriceHt:l.unitPriceHt,vatRate:l.vatRate,lineTotalHt:l.ht.toNumber(),lineTotalTtc:l.ht.plus(l.vat).toNumber()}))}}});
   if(fx&&foreign)await tx.salePaymentFx.create({data:{saleId:result.id,currency,foreignAmount:foreign,rate:fx.rate,rateDate:fx.date,tenderedMad:tendered}});
   if(b.clientId&&due.gt(0))await tx.client.updateMany({where:{id:b.clientId,storeId:user.storeId},data:{balance:{increment:due.toNumber()}}});
   return {sale:result,changeMad:D.max(0,tendered.minus(total)).toNumber()};
  },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
  return NextResponse.json({ok:true,...sale},{status:201});
 }catch(e){
  if(e instanceof Prisma.PrismaClientKnownRequestError){if(e.code==='P2021')return fail('FX_NOT_READY',503);if(['P2002','P2034'].includes(e.code))return fail('CONFLICT',409);}
  const code=e instanceof Error?e.message:'';
  if(['INVALID_ARTICLE','INVALID_CLIENT','INVALID_STOCK_OR_PRICE','PRICE_CHANGED','INVALID_AMOUNT','CLIENT_REQUIRED','INVALID_CURRENCY','OVERPAYMENT','RATE_CHANGED','RATE_UNAVAILABLE'].includes(code))return fail(code,['RATE_UNAVAILABLE'].includes(code)?503:['PRICE_CHANGED','RATE_CHANGED','INVALID_STOCK_OR_PRICE'].includes(code)?409:400);
  return fail('SALE_UNAVAILABLE',500);
 }
}
