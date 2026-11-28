const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'mon-magasin-hls-'));
try{
 const result=JSON.parse(execFileSync(process.platform==='win32'?'npm.cmd':'npm',['pack','--ignore-scripts','--json','hls.js@1.6.13'],{cwd:tmp,encoding:'utf8',shell:process.platform==='win32'}));
 execFileSync('tar',['-xf',path.join(tmp,result[0].filename),'-C',tmp]);
 const dest=path.resolve(__dirname,'../public/video');fs.mkdirSync(dest,{recursive:true});
 fs.copyFileSync(path.join(tmp,'package/dist/hls.min.js'),path.join(dest,'hls.min.js'));
 fs.copyFileSync(path.join(tmp,'package/LICENSE'),path.join(dest,'hls.LICENSE'));
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
