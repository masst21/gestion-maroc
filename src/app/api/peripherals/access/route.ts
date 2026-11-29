import {NextResponse} from 'next/server';
import {sessionUserId} from '@/lib/session';
import {prisma} from '@/lib/prisma';
export const dynamic='force-dynamic';
export async function GET(){
 const id=await sessionUserId();
 const user=id?await prisma.user.findFirst({where:{id,isActive:true},select:{id:true,role:true,store:{select:{name:true,address:true,phone:true}}}}):null;
 if(!user||!['admin','manager','cashier'].includes(user.role))return NextResponse.json({error:'FORBIDDEN'},{status:403});
 return NextResponse.json(user,{headers:{'Cache-Control':'no-store'}});
}
