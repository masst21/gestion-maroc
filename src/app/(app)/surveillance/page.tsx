import {cookies} from 'next/headers';
import {notFound,redirect} from 'next/navigation';
import {enabled,viewer,visibleCameras} from '@/lib/surveillance';
import {sessionUserId} from '@/lib/session';
import {prisma} from '@/lib/prisma';
import SurveillanceClient from './SurveillanceClient';
export const dynamic='force-dynamic';
export default async function Page(){
 const id=await sessionUserId();
 if(!id)redirect('/login');
 const user=await prisma.user.findFirst({where:{id,isActive:true,role:{in:['admin','manager']}},select:{id:true}});
 if(!user)notFound();
 const lang=(await cookies()).get('lang')?.value==='ar'?'ar':'fr';
 const tr=(fr:string,ar:string)=>lang==='ar'?ar:fr;
 if(!enabled())return <section className="bg-white rounded-xl border p-4 sm:p-6 space-y-3">
   <h1 className="text-2xl font-bold">📹 {tr('Vidéosurveillance','المراقبة بالفيديو')}</h1>
   <p className="font-semibold text-amber-900 bg-amber-50 border border-amber-200 rounded p-3">{tr('Flux vidéo local indisponible sur cette instance.','بث الفيديو المحلي غير متاح على هذه النسخة.')}</p>
   <p>{tr('Ouvrez Mon Magasin sur le serveur local configuré pour la vidéosurveillance. Les flux des caméras ne sont pas diffusés directement par Vercel.','افتح متجري على الخادم المحلي المعد للمراقبة بالفيديو. لا يتم بث الكاميرات مباشرة عبر Vercel.')}</p>
   <p className="text-sm text-gray-700">{tr('L’administrateur doit activer le module et configurer la passerelle vidéo locale. Aucune caméra n’est connectée automatiquement.','يجب على المسؤول تفعيل الوحدة وإعداد بوابة الفيديو المحلية. لا يتم ربط أي كاميرا تلقائيا.')}</p>
 </section>;
 const activeViewer=await viewer();
 if(!activeViewer)notFound();
 let cameras:{id:string;name:string}[]=[];
 try{cameras=await visibleCameras(activeViewer);}catch{}
 return <SurveillanceClient cameras={cameras} lang={lang}/>;
}
