// Local desktop only. No arbitrary print HTML, remote USB bridge, shell or raw device commands.
const {app,ipcMain,BrowserWindow}=require('electron');
const fs=require('node:fs');
const path=require('node:path');
const {randomUUID,createHash}=require('node:crypto');
const defaults={receiptPrinter:'',labelPrinter:'',autoReceipt:false};
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=v=>Number(v||0).toFixed(2)+' MAD';
function file(origin){return path.join(app.getPath('userData'),'peripherals-'+createHash('sha256').update(origin).digest('hex').slice(0,24)+'.json');}
function read(origin){try{const c=JSON.parse(fs.readFileSync(file(origin),'utf8'));return {receiptPrinter:typeof c.receiptPrinter==='string'?c.receiptPrinter:'',labelPrinter:typeof c.labelPrinter==='string'?c.labelPrinter:'',autoReceipt:c.autoReceipt===true};}catch{return {...defaults};}}
function registerPeripherals(getWindow,origin){
 const printed=new Set(),pending=new Set();
 let printing=false;
 async function authorize(event,route,admin=false){
  const wc=getWindow()?.webContents;
  if(!wc||event.sender!==wc||event.senderFrame!==wc.mainFrame)throw Error('FORBIDDEN');
  const currentOrigin=typeof origin==='function'?origin():origin;
  const url=new URL(event.senderFrame.url);
  if(!currentOrigin||url.origin!==currentOrigin||url.pathname!==route)throw Error('FORBIDDEN');
  const cookies=await wc.session.cookies.get({url:currentOrigin,name:'gm_session'});
  const token=cookies.find(c=>/^[a-f0-9]{64}$/.test(c.value))?.value;
  if(!token)throw Error('FORBIDDEN');
  const request=async endpoint=>{
   const response=await wc.session.fetch(currentOrigin+endpoint,{headers:{cookie:'gm_session='+token},credentials:'include',redirect:'error',signal:AbortSignal.timeout(10000)});
   if(!response.ok)throw Error('FORBIDDEN');return response.json();
  };
  const user=await request('/api/peripherals/access');
  if(admin?user.role!=='admin':!['admin','manager','cashier'].includes(user.role))throw Error('FORBIDDEN');
  return {wc,user,request,currentOrigin};
 }
 async function printers(wc){return (await wc.getPrintersAsync()).map(p=>({name:p.name,displayName:p.displayName||p.name}));}
 async function printTicket(wc,device,html){
  if(printing||!device)throw Error('PRINTER');
  printing=true;
  let win;
  try{
   if(!(await printers(wc)).some(p=>p.name===device))throw Error('PRINTER');
   win=new BrowserWindow({show:false,webPreferences:{sandbox:true,nodeIntegration:false,contextIsolation:true}});
   win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
   win.webContents.on('will-navigate',e=>e.preventDefault());
   await win.loadURL('data:text/html;charset=utf-8,'+encodeURIComponent('<!doctype html><html><meta charset="utf-8"><style>@page{margin:2mm}body{font:12px Arial,sans-serif;color:#000;width:72mm;margin:0}h2,p{margin:4px 0}table{width:100%;font-size:11px}td:last-child{text-align:right}</style>'+html+'</html>'));
   await new Promise((resolve,reject)=>win.webContents.print({silent:true,deviceName:device,printBackground:false},(ok,reason)=>ok?resolve():reject(Error(reason||'PRINT_FAILED'))));
  }finally{printing=false;if(win&&!win.isDestroyed())win.destroy();}
 }
 ipcMain.handle('peripherals:read',async event=>{const {wc,currentOrigin}=await authorize(event,'/settings/peripherals',true);return {config:read(currentOrigin),printers:await printers(wc)};});
 ipcMain.handle('peripherals:save',async(event,c)=>{
  try{const {wc,currentOrigin}=await authorize(event,'/settings/peripherals',true);const available=new Set((await printers(wc)).map(p=>p.name));if(!c||typeof c.receiptPrinter!=='string'||typeof c.labelPrinter!=='string'||typeof c.autoReceipt!=='boolean'||[c.receiptPrinter,c.labelPrinter].some(n=>n&&!available.has(n))||(c.autoReceipt&&!c.receiptPrinter))return {ok:false};const target=file(currentOrigin),tmp=target+'.'+randomUUID()+'.tmp';fs.writeFileSync(tmp,JSON.stringify({receiptPrinter:c.receiptPrinter,labelPrinter:c.labelPrinter,autoReceipt:c.autoReceipt}),{mode:0o600});fs.renameSync(tmp,target);return {ok:true};}catch{return {ok:false};}
 });
 ipcMain.handle('peripherals:test',async event=>{try{const {wc,user,currentOrigin}=await authorize(event,'/settings/peripherals',true);await printTicket(wc,read(currentOrigin).receiptPrinter,'<h2>'+esc(user.store.name)+'</h2><p>TEST IMPRIMANTE — اختبار الطابعة</p><p>Aucune vente / لا توجد عملية بيع</p>');return {ok:true,printed:true};}catch{return {ok:false};}});
 ipcMain.handle('peripherals:receipt',async(event,id)=>{
  try{const {wc,user,request,currentOrigin}=await authorize(event,'/pos');const c=read(currentOrigin);if(!c.autoReceipt)return {ok:true,printed:false};if(typeof id!=='string'||!/^[a-zA-Z0-9_-]{1,100}$/.test(id)||printed.has(id)||pending.has(id))return {ok:false};pending.add(id);try{
   const sales=await request('/api/sales?id='+encodeURIComponent(id));const sale=Array.isArray(sales)?sales.find(s=>s.id===id):null;if(!sale||sale.userId!==user.id||!Number.isFinite(Date.parse(sale.saleDate))||Math.abs(Date.now()-Date.parse(sale.saleDate))>120000||!Array.isArray(sale.items))throw Error('SALE');
   const rows=sale.items.map(i=>'<tr><td>'+esc(i.article?.name)+' × '+esc(i.quantity)+'</td><td>'+esc(money(i.lineTotalTtc))+'</td></tr>').join('');
   const fx=sale.paymentFx?'<p>'+esc(sale.paymentFx.foreignAmount)+' '+esc(sale.paymentFx.currency)+' | 1 = '+esc(sale.paymentFx.rate)+' MAD</p>':'';
   await printTicket(wc,c.receiptPrinter,'<h2>'+esc(user.store.name)+'</h2><p>'+esc(user.store.address)+'</p><p>'+esc(user.store.phone)+'</p><p>Ticket '+esc(sale.invoiceNo)+' — '+esc(sale.saleDate)+'</p><hr><table>'+rows+'</table><hr><p><b>Total TTC : '+esc(money(sale.totalTtc))+'</b></p><p>Payé : '+esc(money(sale.paidAmount))+' | Dû : '+esc(money(sale.dueAmount))+'</p>'+fx);
   printed.add(id);if(printed.size>1000)printed.delete(printed.values().next().value);return {ok:true,printed:true};
  }finally{pending.delete(id);}}catch{return {ok:false};}
 });
}
module.exports={registerPeripherals};
