'use client';
import {useEffect,useState} from 'react';
import {localPeripherals,type LocalConfig,type LocalPrinter} from '@/lib/localPeripherals';
const empty:LocalConfig={receiptPrinter:'',labelPrinter:'',autoReceipt:false};
export default function PeripheralsClient({lang}:{lang:'fr'|'ar'}){
 const tr=(fr:string,ar:string)=>lang==='ar'?ar:fr;
 const [native,setNative]=useState(false),[ready,setReady]=useState(false),[busy,setBusy]=useState(false);
 const [config,setConfig]=useState(empty),[printers,setPrinters]=useState<LocalPrinter[]>([]);
 const [notice,setNotice]=useState(''),[scan,setScan]=useState(''),[read,setRead]=useState('');
 async function load(){const bridge=localPeripherals();setNative(!!bridge);if(!bridge){setReady(true);return;}setBusy(true);try{const data=await bridge.read();setConfig(data.config);setPrinters(data.printers);setReady(true);}catch{setNotice(tr('Impossible de lire les périphériques locaux.','تعذرت قراءة الأجهزة المحلية.'));}finally{setBusy(false);}}
 useEffect(()=>{void load();},[]);
 async function action(test=false){const bridge=localPeripherals();if(!bridge)return;setBusy(true);setNotice('');try{const r=test?await bridge.test():await bridge.save(config);setNotice(r.ok?(test?tr('Test envoyé à l’imprimante. Vérifiez le papier.','أرسل الاختبار إلى الطابعة. تحقق من الورق.'):tr('Configuration locale enregistrée.','تم حفظ الإعدادات المحلية.')):tr('Commande impossible. Vérifiez la configuration et le pilote.','تعذر تنفيذ الأمر. تحقق من الإعدادات وبرنامج التشغيل.'));}catch{setNotice(tr('Commande impossible.','تعذر تنفيذ الأمر.'));}finally{setBusy(false);}}
 return <div className="max-w-4xl mx-auto space-y-4 min-w-0">
  <h1 className="text-2xl font-bold">{tr('Périphériques de caisse','أجهزة نقطة البيع')}</h1>
  <p className="bg-white rounded-xl border p-4">{!ready?tr('Vérification…','جار التحقق…'):native?tr('Application Windows locale détectée. Les réglages sont propres à ce poste.','تم اكتشاف التطبيق المحلي. الإعدادات خاصة بهذا الجهاز.'):tr('Mode navigateur : impression manuelle et scanner clavier. Le pilotage USB direct nécessite le client Windows local compatible.','وضع المتصفح: طباعة يدوية وماسح لوحة مفاتيح. التحكم المباشر عبر USB يتطلب التطبيق المحلي المتوافق.')}</p>
  <section className="bg-white border rounded-xl p-4 space-y-3">
   <h2 className="font-bold">{tr('Scanner USB / Bluetooth','ماسح USB / Bluetooth')}</h2>
   <p>{tr('Configurez le scanner en mode clavier (HID), avec suffixe Entrée. Cliquez dans le champ puis scannez un article.','اضبط الماسح في وضع لوحة المفاتيح HID مع Enter. اضغط الحقل ثم امسح منتجا.')}</p>
   <form onSubmit={e=>{e.preventDefault();if(scan.trim()){setRead(scan.trim());setScan('');}}}><input value={scan} onChange={e=>setScan(e.target.value)} maxLength={200} className="border rounded p-3 w-full" placeholder={tr('Scanner ici…','امسح هنا…')}/><button className="bg-blue-700 text-white rounded p-2 mt-2">{tr('Tester la lecture','اختبار القراءة')}</button></form>
   {read&&<p role="status" className="bg-green-50 text-green-800 p-3 break-all">{tr('Code reçu :','الرمز المقروء:')} {read}</p>}
   <p className="text-sm">{tr('Ce test ne crée aucune vente et ne modifie pas le stock.','هذا الاختبار لا ينشئ بيعا ولا يعدل المخزون.')}</p>
  </section>
  <section className="bg-white border rounded-xl p-4 space-y-3">
   <h2 className="font-bold">{tr('Imprimantes locales','الطابعات المحلية')}</h2>
   <p>{tr('Installez les pilotes du fabricant dans Windows. Choisissez une imprimante de tickets 80 mm et, si disponible, une imprimante d’étiquettes.','ثبت برامج تشغيل الشركة المصنعة في ويندوز. اختر طابعة إيصالات 80 مم وطابعة ملصقات إن وجدت.')}</p>
   {native&&ready&&<><div className="grid sm:grid-cols-2 gap-3">{([['receiptPrinter',tr('Imprimante tickets','طابعة الإيصالات')],['labelPrinter',tr('Imprimante étiquettes','طابعة الملصقات')]] as const).map(([key,label])=><label key={key}>{label}<select disabled={busy} value={config[key]} onChange={e=>setConfig(c=>({...c,[key]:e.target.value, ...(key==='receiptPrinter'&&!e.target.value?{autoReceipt:false}:{})}))} className="block w-full border p-2 rounded mt-1"><option value="">{tr('Non configurée','غير معدة')}</option>{printers.map(p=><option key={p.name} value={p.name}>{p.displayName||p.name}</option>)}</select></label>)}</div>
   <label className="flex gap-2 items-center"><input type="checkbox" disabled={busy||!config.receiptPrinter} checked={config.autoReceipt} onChange={e=>setConfig(c=>({...c,autoReceipt:e.target.checked}))}/>{tr('Imprimer automatiquement après une vente validée','طباعة تلقائية بعد تأكيد البيع')}</label>
   <div className="flex flex-wrap gap-2"><button disabled={busy} onClick={()=>void action()} className="bg-blue-700 text-white px-4 py-2 rounded">{tr('Enregistrer','حفظ')}</button><button disabled={busy} onClick={()=>void load()} className="border px-4 py-2 rounded">{tr('Actualiser les imprimantes','تحديث الطابعات')}</button><button disabled={busy||!config.receiptPrinter} onClick={()=>void action(true)} className="bg-green-600 text-white px-4 py-2 rounded">{tr('Tester le ticket enregistré','اختبار طباعة الإيصال المحفوظ')}</button></div></>}
   <p className="text-sm">{tr('Les étiquettes restent imprimées depuis le catalogue avec la boîte de dialogue système ; sélectionnez le périphérique approprié.','تطبع الملصقات من الكتالوج باستخدام نافذة النظام؛ اختر الطابعة المناسبة.')}</p>
   {notice&&<p role="status" className="bg-blue-50 border p-2 rounded">{notice}</p>}
  </section>
  <section className="bg-white border rounded-xl p-4 space-y-2"><h2 className="font-bold">{tr('Tiroir-caisse','درج النقود')}</h2><p>{tr('Si le tiroir est relié à l’imprimante compatible, configurez son ouverture dans le pilote du fabricant après vérification du câblage. L’application n’envoie pas de commande brute au tiroir. Attention : le pilote peut ouvrir le tiroir à chaque impression, y compris un test.','إذا كان الدرج متصلا بطابعة متوافقة، اضبط الفتح في برنامج تشغيل الشركة المصنعة بعد التحقق من التوصيل. لا يرسل التطبيق أوامر مباشرة للدرج. قد يفتح برنامج التشغيل الدرج عند كل طباعة بما فيها الاختبار.')}</p><p className="text-sm text-amber-900">{tr('Ouverture sélective sur encaissement espèces, afficheur client et TPE : non intégrés.','فتح انتقائي عند الدفع نقدا وشاشة العميل وجهاز الدفع البنكي: غير مدمجة.')}</p></section>
 </div>;
}
