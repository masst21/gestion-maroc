// Run only as a dedicated operator account on a private camera network.
const fs=require('node:fs');
const path=require('node:path');
const {spawn}=require('node:child_process');
const configFile=process.argv[2];
const children=new Set(),timers=new Set();let stopping=false;
function stop(){stopping=true;for(const timer of timers)clearTimeout(timer);for(const child of children)child.kill();}
process.on('SIGINT',stop);process.on('SIGTERM',stop);
try{
 if(!configFile||!path.isAbsolute(configFile)||fs.statSync(configFile).size>65536)throw Error('Configuration privée requise.');
 const c=JSON.parse(fs.readFileSync(configFile,'utf8'));
 if(!c||typeof c.root!=='string'||!path.isAbsolute(c.root)||!Array.isArray(c.cameras)||!c.cameras.length||c.cameras.length>16)throw Error('Configuration invalide.');
 const root=fs.realpathSync(c.root),ids=new Set();
 const inputs=c.cameras.map(camera=>{
  if(!camera||typeof camera.id!=='string'||!/^[a-z0-9][a-z0-9_-]{0,39}$/.test(camera.id)||ids.has(camera.id)||typeof camera.rtsp!=='string'||camera.rtsp.length>2048)throw Error('Caméra invalide.');
  if(typeof camera.name!=='string'||!camera.name.trim()||camera.name.length>120||typeof camera.storeId!=='string'||!camera.storeId.trim()||camera.storeId.length>100||!Array.isArray(camera.roles)||!camera.roles.length||camera.roles.some(r=>r!=='admin'&&r!=='manager'))throw Error('Autorisations invalides.');
  ids.add(camera.id);
  const url=new URL(camera.rtsp);
  if(url.protocol!=='rtsp:'||!url.hostname||url.hash)throw Error('Seuls les flux RTSP explicitement configurés sont autorisés.');
  const folder=path.join(root,camera.id);
  if(fs.existsSync(folder)){if(fs.realpathSync(folder)!==folder||fs.readdirSync(folder).length)throw Error('Dossier de flux non vide. Arrêtez la passerelle puis préparez un nouveau dossier privé.');}

  return {id:camera.id,folder,rtsp:camera.rtsp};
 });
 if(process.argv[3]==='--check'){console.log('Configuration valide : '+inputs.length+' caméra(s). Aucun accès réseau.');return;}
 if(process.argv.length!==3)throw Error('Arguments invalides.');
 for(const camera of inputs)if(!fs.existsSync(camera.folder))fs.mkdirSync(camera.folder,{mode:0o750});
 for(const camera of inputs){
  const args=['-hide_banner','-nostdin','-loglevel','error','-rtsp_transport','tcp','-rw_timeout','15000000','-i',camera.rtsp,'-map','0:v:0','-an','-sn','-dn','-vf','scale=960:-2,fps=15','-c:v','libx264','-preset','veryfast','-tune','zerolatency','-pix_fmt','yuv420p','-g','30','-keyint_min','30','-sc_threshold','0','-b:v','700k','-maxrate','1000k','-bufsize','1400k','-f','hls','-hls_time','2','-hls_list_size','5','-hls_delete_threshold','2','-hls_start_number_source','epoch_us','-hls_flags','delete_segments+temp_file+independent_segments+omit_endlist','-hls_segment_filename','seg-%09d.ts','index.m3u8'];
  let delay=2000;
  function clean(){
   if(fs.realpathSync(camera.folder)!==camera.folder)throw Error('Dossier modifié');
   const files=fs.readdirSync(camera.folder);
   for(const name of files){
    if(!/^(?:index\.m3u8|seg-\d{9,16}\.ts)(?:\.tmp)?$/.test(name)||!fs.lstatSync(path.join(camera.folder,name)).isFile())throw Error('Fichier inattendu');
   }
   for(const name of files)fs.unlinkSync(path.join(camera.folder,name));
  }
  function launch(){
   if(stopping)return;
   try{clean();}catch{console.error(camera.id+': dossier non sûr, relais suspendu.');return;}
   const since=Date.now();
   const child=spawn('ffmpeg',args,{cwd:camera.folder,stdio:'ignore',windowsHide:true});
   children.add(child);
   child.on('error',()=>console.error(camera.id+': relais indisponible.'));
   child.once('close',()=>{
    children.delete(child);
    try{clean();}catch{console.error(camera.id+': nettoyage refusé, relais suspendu.');return;}
    if(stopping)return;
    if(Date.now()-since>=60000)delay=2000;
    const wait=delay;delay=Math.min(delay*2,60000);
    console.error(camera.id+': reconnexion dans '+wait/1000+' s');
    const timer=setTimeout(()=>{timers.delete(timer);launch();},wait);timers.add(timer);
   });
  }
  launch();
 }
 console.log('Relais privé démarré. Aucun flux n’est exposé directement.');
}catch(e){stop();console.error('Configuration refusée ou dossier indisponible. Aucun identifiant affiché.');process.exitCode=1;}
