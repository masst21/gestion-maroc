import {cookies} from 'next/headers';
import {redirect} from 'next/navigation';
import {sessionUserId} from '@/lib/session';
import {prisma} from '@/lib/prisma';
import {storeNavigation} from '@/lib/storeNavigation';
import HelpTutorials from './HelpTutorials';
export default async function HelpPage(){
 const id=await sessionUserId();
 if(!id)redirect('/login');
 const user=await prisma.user.findFirst({where:{id,isActive:true},select:{role:true}});
 if(!user)redirect('/login');
 const lang=(await cookies()).get('lang')?.value==='ar'?'ar':'fr';
 const links=storeNavigation(lang).filter(item=>item.roles.includes(user.role)).map(({href,label})=>({href,label}));
 return <HelpTutorials lang={lang} links={links}/>;
}
