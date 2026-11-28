import assert from 'node:assert/strict';
import {readFile,writeFile,utimes} from 'node:fs/promises';
import path from 'node:path';
const base='http://127.0.0.1:3100';
async function login(email){
 const r=await fetch(base+'/api/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email,password:'Synthetic-test-password-123!'})});
 assert.equal(r.status,200);const token=r.headers.get('set-cookie')?.match(/gm_session=([a-f0-9]{64})/)?.[1];assert.ok(token);return token;
}
const admin=await login('catalog-test@example.invalid'),other=await login('catalog-other@example.invalid');
const get=(file,token,id='test-camera')=>fetch(base+'/api/surveillance/'+id+'/'+file,{headers:token?{cookie:'gm_session='+token}:{}});
assert.equal((await get('index.m3u8')).status,403);
assert.equal((await get('index.m3u8',other)).status,404);
assert.equal((await get('index.m3u8',admin,'unknown')).status,404);
let r=await get('index.m3u8',admin);assert.equal(r.status,200);assert.match(r.headers.get('cache-control'),/no-store/);
const text=await r.text(),seg=text.split(/\r?\n/).find(x=>/^seg-\d+\.ts$/.test(x));assert.ok(seg);
r=await get(seg,admin);assert.equal(r.status,200);assert.equal(r.headers.get('content-type'),'video/mp2t');assert.ok((await r.arrayBuffer()).byteLength>0);
assert.equal((await get(seg,other)).status,404);
assert.equal((await get('cameras.private.json',admin)).status,404);
const p=path.join(process.env.VIDEO_ROOT,'test-camera','index.m3u8');
const original=await readFile(p);
await writeFile(p,'#EXTM3U\n#EXTINF:2,\nhttps://example.invalid/private.ts\n');assert.equal((await get('index.m3u8',admin)).status,404);
await writeFile(p,original);const old=new Date(Date.now()-60000);await utimes(p,old,old);assert.equal((await get('index.m3u8',admin)).status,404);
console.log('Synthetic HLS authorization, tenant isolation, external URI rejection, stale media and no-store passed');
