const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {spawnSync}=require('node:child_process');
test('offline preflight validates camera and leaves root empty',()=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'video-config-'));
 try{
  const file=path.join(tmp,'private.json'),root=path.join(tmp,'media');fs.mkdirSync(root);
  const camera={id:'entry',name:'Entry',storeId:'test-store',roles:['admin'],rtsp:'rtsp://fake:secret@example.invalid/stream'};
  const check=cameras=>{
   fs.writeFileSync(file,JSON.stringify({root,cameras}));
   const r=spawnSync(process.execPath,[path.resolve('deployment/video/relay.cjs'),file,'--check'],{encoding:'utf8',timeout:5000});
   assert.ok(!(r.stdout+r.stderr).includes('secret'));return r.status;
  };
  assert.equal(check([camera]),0);assert.deepEqual(fs.readdirSync(root),[]);
  assert.equal(check([camera,camera]),1);
  assert.equal(check([{...camera,roles:['cashier']}]),1);
  assert.equal(check([{...camera,rtsp:'file:///etc/passwd'}]),1);
  fs.mkdirSync(path.join(root,'entry'));fs.writeFileSync(path.join(root,'entry','other.txt'),'keep');
  assert.equal(check([camera]),1);assert.equal(fs.readFileSync(path.join(root,'entry','other.txt'),'utf8'),'keep');
 }finally{fs.rmSync(tmp,{recursive:true,force:true});}
});
