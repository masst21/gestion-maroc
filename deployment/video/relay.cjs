// Run only as a dedicated operator account on a private camera network.
const fs=require('node:fs');
const path=require('node:path');
const {spawn}=require('node:child_process');
const configFile=process.argv[2];
const children=[];
function stop(){for(const child of children)child.kill();}
process.on('SIGINT',stop);process.on('SIGTERM',stop);
try{
 if(!configFile||!path.isAbsolute(configFile)||fs.statSync(configFile).size>65536)throw Error('Configuration privée requise.');
 const c=JSON.parse(fs.readFileSync(configFile,'utf8'));
 if(!c||typeof c.root!=='string'||!path.isAbsolute(c.root)||!Array.isArray(c.cameras)||!c.cameras.length||c.cameras.length>16)throw Error('Configuration invalide.');
 const root=fs.realpathSync(c.root),ids=new Set();
 const inputs=c.cameras.map(camera=>{
  if(!camera||typeof camera.id!=='string'||!/^[a-z0-9][a-z0-9_-]{0,39}$/.test(camera.id)||ids.has(camera.id)||typeof camera.rtsp!=='string'||camera.rtsp.length>2048)throw Error('Caméra invalide.');
  ids.add(camera.id);
  const url=new URL(camera.rtsp);
  if(url.protocol!=='rtsp:'||!url.hostname||url.hash)throw Error('Seuls les flux RTSP explicitement configurés sont autorisés.');
  const folder=path.join(root,camera.id);
  if(fs.existsSync(folder)){if(fs.realpathSync(folder)!==folder||fs.readdirSync(folder).length)throw Error('Dossier de flux non vide. Arrêtez la passerelle puis préparez un nouveau dossier privé.');}
  else fs.mkdirSync(folder,{mode:0o750});
  return {id:camera.id,folder,rtsp:camera.rtsp};
 });
 for(const camera of inputs){
  const args=['-hide_banner','-nostdin','-loglevel','error','-rtsp_transport','tcp','-rw_timeout','15000000','-i',camera.rtsp,'-map','0:v:0','-an','-sn','-dn','-vf','scale=960:-2,fps=15','-c:v','libx264','-preset','veryfast','-tune','zerolatency','-pix_fmt','yuv420p','-g','30','-keyint_min','30','-sc_threshold','0','-b:v','700k','-maxrate','1000k','-bufsize','1400k','-f','hls','-hls_time','2','-hls_list_size','5','-hls_delete_threshold','2','-hls_flags','delete_segments+temp_file+independent_segments+omit_endlist','-hls_segment_filename','seg-%09d.ts','index.m3u8'];
  const child=spawn('ffmpeg',args,{cwd:camera.folder,stdio:'ignore',windowsHide:true});
  children.push(child);
  child.on('error',()=>{console.error(camera.id+': relais indisponible.');process.exitCode=1;});
  child.on('exit',code=>{console.error(camera.id+': relais arrêté.');if(code!==0)process.exitCode=1;});
 }
 console.log('Relais privé démarré. Aucun flux n’est exposé directement.');
}catch(e){stop();console.error('Configuration refusée ou dossier indisponible. Aucun identifiant affiché.');process.exitCode=1;}
