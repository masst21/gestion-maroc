'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),https=require('node:https');
const dir=process.argv[2],c=JSON.parse(fs.readFileSync(path.join(dir,'proxy.json'),'utf8'));
const hosts=new Set(c.hosts.map(x=>x.toLowerCase())),hop=new Set(['connection','keep-alive','proxy-authenticate','proxy-authorization','te','trailer','transfer-encoding','upgrade']);
function strip(headers){return Object.fromEntries(Object.entries(headers).filter(([k])=>!hop.has(k)&&!k.startsWith('x-forwarded-')&&k!=='forwarded'));}
const server=https.createServer({pfx:fs.readFileSync(path.join(dir,'server.pfx')),passphrase:c.password,minVersion:'TLSv1.2'},(req,res)=>{
 let host;try{host=new URL('https://'+req.headers.host).hostname.toLowerCase();}catch{}
 if(!hosts.has(host)||!req.url.startsWith('/')||req.url.startsWith('//')){res.writeHead(400);return res.end();}
 const headers={...strip(req.headers),'x-forwarded-proto':'https','x-forwarded-host':req.headers.host,'x-forwarded-for':req.socket.remoteAddress};
 const upstream=http.request({hostname:'127.0.0.1',port:c.appPort,path:req.url,method:req.method,headers,timeout:120000},r=>{res.writeHead(r.statusCode,strip(r.headers));r.pipe(res);});
 upstream.on('timeout',()=>upstream.destroy());upstream.on('error',()=>{if(!res.headersSent)res.writeHead(502);res.end();});req.on('aborted',()=>upstream.destroy());req.pipe(upstream);
});server.on('upgrade',(_r,s)=>s.destroy());server.listen(c.port,'0.0.0.0');
