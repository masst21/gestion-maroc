import {cookies} from 'next/headers';
import {notFound} from 'next/navigation';
import {viewer,visibleCameras} from '@/lib/surveillance';
import SurveillanceClient from './SurveillanceClient';
export const dynamic='force-dynamic';
export default async function Page(){
 const user=await viewer();if(!user)notFound();
 const lang=(await cookies()).get('lang')?.value==='ar'?'ar':'fr';
 let cameras:{id:string;name:string}[]=[];
 try{cameras=await visibleCameras(user);}catch{}
 return <SurveillanceClient cameras={cameras} lang={lang}/>;
}
