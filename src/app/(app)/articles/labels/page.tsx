import {cookies} from 'next/headers';
import {redirect,notFound} from 'next/navigation';
import {sessionUserId} from '@/lib/session';
import {prisma} from '@/lib/prisma';
import LabelsClient from './LabelsClient';
export default async function LabelsPage({searchParams}:{searchParams:Promise<{item?:string}>}){
 const id=await sessionUserId();
 if(!id)redirect('/login');
 const user=await prisma.user.findFirst({where:{id,isActive:true},select:{role:true,storeId:true,store:{select:{name:true,logoUrl:true}}}});
 if(!user||!['admin','manager'].includes(user.role))notFound();
 const articles=await prisma.article.findMany({where:{storeId:user.storeId,isActive:true},select:{id:true,reference:true,barcode:true,name:true,salePriceHt:true,vatRate:true},orderBy:{name:'asc'}});
 const {item}=await searchParams;
 if(item&&!articles.some(a=>a.id===item))notFound();
 const lang=(await cookies()).get('lang')?.value==='ar'?'ar':'fr';
 return <LabelsClient articles={articles} store={user.store} lang={lang} item={item}/>;
}
