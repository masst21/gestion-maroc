import {NextResponse} from 'next/server';
import {enabled,viewer,media} from '@/lib/surveillance';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store, max-age=0','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin','Referrer-Policy':'no-referrer'};
const fail=(status:number)=>NextResponse.json({error:'VIDEO_UNAVAILABLE'},{status,headers});
export async function GET(_req:Request, props:{params: Promise<{id:string;file:string}>}) {
 const params = await props.params;
 if(!enabled())return fail(404);
 try{
  const user=await viewer();if(!user)return fail(403);
  const result=await media(user,params.id,params.file);
  if(!result)return fail(404);
  return new NextResponse(new Uint8Array(result.data),{headers:{...headers,'Content-Type':result.type}});
 }catch{return fail(404);}
}
