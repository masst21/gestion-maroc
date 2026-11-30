'use strict';
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const dir=process.argv[2],c=require('../../config.cjs').config(path.join(dir,'server.env')),m=JSON.parse(fs.readFileSync(path.join(dir,'installation.json'),'utf8'));
const env={...process.env};for(const k of Object.keys(env))if(k.startsWith('PG'))delete env[k];Object.assign(env,c.pg);
const name=new Date().toISOString().replace(/[:.]/g,'-')+'-monmagasin.dump',target=path.join(m.backup,name),tmp=target+'.partial';
const run=(name,args)=>spawnSync(path.join(m.pgHome,'bin',name+'.exe'),args,{env,stdio:'ignore',timeout:1800000});
try{const r=run('pg_dump',['-Fc','-w','-f',tmp]);if(r.status!==0||!fs.statSync(tmp).size)throw Error('backup');if(run('pg_restore',['-l',tmp]).status!==0)throw Error('verify');fs.renameSync(tmp,target);console.log('Sauvegarde valide : '+name);}catch{try{fs.unlinkSync(tmp);}catch{};process.exitCode=1;}
