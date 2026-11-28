import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
const base='http://127.0.0.1:3310';
for(let i=0;i<90;i++){try{if((await fetch(base+'/login')).ok)break;}catch{};await new Promise(r=>setTimeout(r,2000));}
const password=execFileSync('docker',['exec','monmagasin-video-demo','cat','/run/monmagasin-demo/login.txt'],{encoding:'utf8'}).match(/Mot de passe : (\S+)/)?.[1];assert.ok(password);
const login=await fetch(base+'/api/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:'demo@example.invalid',password})});
assert.equal(login.status,200);const cookie=login.headers.get('set-cookie')?.match(/gm_session=[a-f0-9]{64}/)?.[0];assert.ok(cookie);
const headers={cookie};
const dashboard=await fetch(base+'/dashboard',{headers});assert.equal(dashboard.status,200);assert.match(await dashboard.text(),/Vidéosurveillance/);
const page=await fetch(base+'/surveillance',{headers});assert.equal(page.status,200);assert.match(await page.text(),/Camera de demonstration/);
assert.equal((await fetch(base+'/api/surveillance/demo-camera/index.m3u8')).status,403);
let playlist;for(let i=0;i<30;i++){const r=await fetch(base+'/api/surveillance/demo-camera/index.m3u8',{headers});if(r.ok){playlist=await r.text();break;}await new Promise(r=>setTimeout(r,1000));}
assert.ok(playlist);const segment=playlist.split(/\r?\n/).find(l=>/^seg-\d+\.ts$/.test(l));assert.ok(segment);
const media=await fetch(base+'/api/surveillance/demo-camera/'+segment,{headers});assert.equal(media.status,200);assert.ok((await media.arrayBuffer()).byteLength>0);
assert.equal((await fetch(base+'/video/hls.min.js')).status,200);
console.log('Isolated demo: login, navigation, protected continuous HLS and local player asset passed');
