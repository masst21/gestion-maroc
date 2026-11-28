'use client';
import {useEffect,useRef,useState} from 'react';
import Script from 'next/script';
type Camera={id:string;name:string};
type HlsInstance={loadSource:(url:string)=>void;attachMedia:(video:HTMLVideoElement)=>void;on:(event:string,cb:(e:unknown,d:{fatal?:boolean})=>void)=>void;destroy:()=>void};
type HlsClass={new(config?:Record<string,unknown>):HlsInstance;isSupported:()=>boolean;Events:{ERROR:string}};
function Player({camera,ready,ar}:{camera:Camera;ready:boolean;ar:boolean}){
 const ref=useRef<HTMLVideoElement>(null),[error,setError]=useState(false),[attempt,setAttempt]=useState(0);
 useEffect(()=>{
  const video=ref.current;if(!video)return;
  setError(false);
  const src='/api/surveillance/'+encodeURIComponent(camera.id)+'/index.m3u8';
  let hls:HlsInstance|undefined,timer:ReturnType<typeof setTimeout>|undefined,active=true;
  const failed=()=>{if(!active)return;setError(true);if(!timer)timer=setTimeout(()=>{if(active)setAttempt(n=>n+1);},10000);};
  video.addEventListener('error',failed);
  if(video.canPlayType('application/vnd.apple.mpegurl'))video.src=src;
  else if(ready){
   const Hls=(window as unknown as {Hls?:HlsClass}).Hls;
   if(Hls?.isSupported()){hls=new Hls({enableWorker:false,maxBufferLength:8,backBufferLength:0});hls.on(Hls.Events.ERROR,(_e,d)=>{if(d.fatal)failed();});hls.loadSource(src);hls.attachMedia(video);}
   else failed();
  }
  return ()=>{active=false;clearTimeout(timer);hls?.destroy();video.removeEventListener('error',failed);video.pause();video.removeAttribute('src');video.load();};
 },[camera.id,ready,attempt]);
 return <section className="overflow-hidden rounded-lg bg-slate-900 text-white"><h2 className="p-3 font-semibold">{camera.name}</h2><video ref={ref} muted autoPlay controls playsInline preload="none" className="aspect-video w-full bg-black" aria-label={camera.name}/>{error&&<p role="status" className="p-3 text-sm">{ar?'البث غير متاح. أوقف البث وأعد المحاولة.':'Flux indisponible. Arrêtez puis relancez la lecture.'} <button type="button" className="ml-2 rounded border px-2 py-1" onClick={()=>setAttempt(n=>n+1)}>{ar?'إعادة المحاولة':'Réessayer'}</button></p>}</section>;
}
export default function SurveillanceClient({cameras,lang}:{cameras:Camera[];lang:'fr'|'ar'}){
 const ar=lang==='ar',tr=(fr:string,a:string)=>ar?a:fr;
 const [selected,setSelected]=useState<string[]>([]),[ready,setReady]=useState(false);
 return <div className="space-y-4" dir={ar?'rtl':'ltr'}>
 <Script src="/video/hls.min.js" strategy="afterInteractive" onReady={()=>setReady(true)} onError={()=>setReady(true)}/>
 <h1 className="text-2xl font-bold">{tr('Vidéosurveillance','المراقبة بالفيديو')}</h1>
 <p className="text-sm text-gray-600">{tr('Flux en direct différé de quelques secondes, sans audio. Sélectionnez jusqu’à quatre caméras autorisées.','بث مباشر بتأخير بضع ثوانٍ دون صوت. اختر حتى أربع كاميرات مصرح بها.')}</p>
 {!cameras.length&&<p className="rounded border bg-white p-4">{tr('Aucune caméra configurée pour votre magasin. Contactez l’administrateur du serveur.','لا توجد كاميرات مهيأة لمتجرك. اتصل بمسؤول الخادم.')}</p>}
 <div className="flex flex-wrap gap-2">{cameras.map(c=><button key={c.id} type="button" aria-pressed={selected.includes(c.id)} disabled={selected.length>=4&&!selected.includes(c.id)} onClick={()=>setSelected(old=>old.includes(c.id)?old.filter(x=>x!==c.id):old.length<4?[...old,c.id]:old)} className={'rounded border px-3 py-2 '+(selected.includes(c.id)?'bg-blue-800 text-white':'bg-white')}>{c.name}</button>)}{selected.length>0&&<button type="button" onClick={()=>setSelected([])} className="rounded border px-3 py-2">{tr('Tout arrêter','إيقاف الكل')}</button>}</div>
 <div className={'grid gap-3 '+(selected.length>1?'sm:grid-cols-2':'grid-cols-1')}>{cameras.filter(c=>selected.includes(c.id)).map(camera=><Player key={camera.id} camera={camera} ready={ready} ar={ar}/>)}</div></div>;
}
