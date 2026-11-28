import 'server-only';
import {readFile,realpath,stat} from 'node:fs/promises';
import path from 'node:path';
import {sessionUserId} from '@/lib/session';
import {prisma} from '@/lib/prisma';

type Camera={id:string;name:string;storeId:string;roles:string[]};
type Config={root:string;cameras:Camera[]};
const cameraId=/^[a-z0-9][a-z0-9_-]{0,39}$/;
export const segmentName=/^seg-\d{9,16}\.ts$/;
export function enabled(){return process.env.VERCEL!=='1'&&process.env.MON_MAGASIN_VIDEO_ENABLED==='true'&&!!process.env.MON_MAGASIN_VIDEO_CONFIG;}
async function configuration():Promise<Config>{
 const file=process.env.MON_MAGASIN_VIDEO_CONFIG||'';
 if(!enabled()||!path.isAbsolute(file))throw Error('disabled');
 const info=await stat(file);
 if(!info.isFile()||info.size>65536)throw Error('config');
 const c=JSON.parse(await readFile(file,'utf8'));
 if(!c||typeof c.root!=='string'||!path.isAbsolute(c.root)||!Array.isArray(c.cameras)||c.cameras.length>16)throw Error('config');
 const ids=new Set<string>();
 for(const item of c.cameras){
  if(!item||typeof item.id!=='string'||!cameraId.test(item.id)||ids.has(item.id)||typeof item.name!=='string'||!item.name.trim()||item.name.length>120||typeof item.storeId!=='string'||!item.storeId||item.storeId.length>100||!Array.isArray(item.roles)||!item.roles.length||item.roles.some((r:unknown)=>r!=='admin'&&r!=='manager'))throw Error('config');
  ids.add(item.id);
 }
 return {root:c.root,cameras:c.cameras};
}
export async function viewer(){
 if(!enabled())return null;
 const id=await sessionUserId();
 if(!id)return null;
 return prisma.user.findFirst({where:{id,isActive:true,role:{in:['admin','manager']}},select:{id:true,storeId:true,role:true}});
}
export async function visibleCameras(user:{storeId:string;role:string}){
 const config=await configuration();
 return config.cameras.filter(c=>c.storeId===user.storeId&&c.roles.includes(user.role)).map(c=>({id:c.id,name:c.name}));
}
export async function media(user:{storeId:string;role:string},id:string,file:string){
 if(!cameraId.test(id)||!(file==='index.m3u8'||segmentName.test(file)))return null;
 const config=await configuration(),camera=config.cameras.find(c=>c.id===id&&c.storeId===user.storeId&&c.roles.includes(user.role));
 if(!camera)return null;
 const root=await realpath(config.root);
 const folder=path.join(root,id);
 if(await realpath(folder)!==folder)return null;
 const target=path.join(folder,file);
 if(await realpath(target)!==target)return null;
 const info=await stat(target);
 if(!info.isFile()||Date.now()-info.mtimeMs>30000||info.size>(file==='index.m3u8'?32768:8*1024*1024))return null;
 const data=await readFile(target);
 if(file==='index.m3u8'){
  // Only playlists created by the local relay: no external URI, key, map or redirect.
  const lines=data.toString('utf8').split(/\r?\n/);
  if(lines[0]!=='#EXTM3U'||!lines.some(x=>segmentName.test(x))||lines.some(x=>x&&!segmentName.test(x)&&!/^#(?:EXTM3U|EXT-X-VERSION:\d+|EXT-X-TARGETDURATION:\d+|EXT-X-MEDIA-SEQUENCE:\d+|EXT-X-DISCONTINUITY|EXT-X-INDEPENDENT-SEGMENTS|EXTINF:\d+(?:\.\d+)?,)$/.test(x)))return null;
 }
 return {data,type:file==='index.m3u8'?'application/vnd.apple.mpegurl':'video/mp2t'};
}
