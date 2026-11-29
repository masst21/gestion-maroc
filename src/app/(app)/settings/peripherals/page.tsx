import {cookies} from 'next/headers';
import {redirect,notFound} from 'next/navigation';
import {sessionUserId} from '@/lib/session';
import {prisma} from '@/lib/prisma';
import PeripheralsClient from './PeripheralsClient';
export default async function PeripheralsPage(){
 const id=await sessionUserId();if(!id)redirect('/login');
 const user=await prisma.user.findFirst({where:{id,isActive:true,role:'admin'},select:{id:true}});
 if(!user)notFound();
 return <PeripheralsClient lang={(await cookies()).get('lang')?.value==='ar'?'ar':'fr'}/>;
}
