const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const {setTimeout:sleep}=require('node:timers/promises');
async function until(fn,ms=12000){
 const end=Date.now()+ms;while(Date.now()<end){if(fn())return;await sleep(50);}
 throw Error('Timeout waiting for simulated relay');
}
test('relay retries an interrupted fake FFmpeg and cleans only generated media',{skip:process.platform==='win32',timeout:25000},async()=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'relay-retry-'));let child,closed;
 try{
  const root=path.join(tmp,'media'),bin=path.join(tmp,'bin'),counter=path.join(tmp,'counter'),cfg=path.join(tmp,'private.json');
  fs.mkdirSync(root);fs.mkdirSync(bin);
  fs.writeFileSync(path.join(bin,'ffmpeg'),'#!'+process.execPath+'\n'+[
   "const fs=require('node:fs');",
   "const count=process.env.FAKE_COUNTER;",
   "const first=!fs.existsSync(count);",
   "if(!first&&fs.readdirSync('.').length)process.exit(9);",
   "fs.appendFileSync(count,first?'1':'2');",
   "fs.writeFileSync('seg-000000001.ts','fake');",
   "fs.writeFileSync('index.m3u8','#EXTM3U');",
   "if(first)process.exit(1);",
   "setInterval(()=>{},1000);"
  ].join('\n'),{mode:0o700});
  fs.writeFileSync(cfg,JSON.stringify({root,cameras:[{id:'entry',name:'Entry',storeId:'test-store',roles:['admin'],rtsp:'rtsp://fake:secret@example.invalid/stream'}]}));
  let output='';
  child=spawn(process.execPath,[path.resolve('deployment/video/relay.cjs'),cfg],{env:{...process.env,PATH:bin+path.delimiter+process.env.PATH,FAKE_COUNTER:counter},stdio:['ignore','pipe','pipe']});
  child.stdout.on('data',d=>output+=d);child.stderr.on('data',d=>output+=d);
  closed=once(child,'close');
  await until(()=>fs.existsSync(counter)&&fs.readFileSync(counter,'utf8')==='12');
  await until(()=>fs.existsSync(path.join(root,'entry','index.m3u8')));
  child.kill('SIGTERM');const [code]=await closed;assert.equal(code,0);
  assert.deepEqual(fs.readdirSync(path.join(root,'entry')),[]);
  assert.match(output,/reconnexion/);assert.ok(!output.includes('secret'));
 }finally{
  if(child&&child.exitCode===null&&child.signalCode===null){child.kill('SIGTERM');await closed;}
  fs.rmSync(tmp,{recursive:true,force:true});
 }
});
