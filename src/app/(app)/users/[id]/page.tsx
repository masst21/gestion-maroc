import {cookies} from 'next/headers';
import {notFound,redirect} from 'next/navigation';
import {sessionUserId} from '@/lib/session';
import {prisma} from '@/lib/prisma';
import {storeNavigation} from '@/lib/storeNavigation';
export const dynamic='force-dynamic';
export default async function UserDetail(props:{params:Promise<{id:string}>}){
 const {id}=await props.params;
 const sid=await sessionUserId();
 if(!sid)redirect('/login');
 const admin=await prisma.user.findFirst({where:{id:sid,isActive:true,role:'admin'},select:{storeId:true}});
 if(!admin)notFound();
 const target=await prisma.user.findFirst({where:{id,storeId:admin.storeId},select:{fullName:true,email:true,role:true,isActive:true}});
 if(!target)notFound();
 const lang=(await cookies()).get('lang')?.value==='ar'?'ar':'fr';
 const tr=(fr:string,ar:string)=>lang==='ar'?ar:fr;
 const roles:Record<string,string>={admin:tr('Administrateur','مسؤول'),manager:tr('Gérant','مدير'),cashier:tr('Caissier / vendeur','أمين الصندوق / بائع'),accountant:tr('Comptable','محاسب'),user:tr('Utilisateur','مستخدم')};
 return <section className="min-w-0 max-w-3xl space-y-4">
  <a href="/users" className="text-blue-800 font-semibold underline underline-offset-2">{tr('Retour aux utilisateurs','العودة إلى المستخدمين')}</a>
  <h1 className="text-2xl font-bold">{tr('Fiche utilisateur','ملف المستخدم')} — {target.fullName}</h1>
  <div className="bg-white rounded-xl border p-4 space-y-2"><p>Email: {target.email}</p><p>{tr('Rôle','الدور')}: {roles[target.role]||target.role}</p><p>{tr('État','الحالة')}: {target.isActive?tr('Actif','نشط'):tr('Inactif','غير نشط')}</p></div>
  <h2 className="font-bold text-xl">{tr('Accès au menu selon le rôle','الوصول إلى القائمة حسب الدور')}</h2>
  <p className="text-sm">{tr('Les autorisations ci-dessous correspondent au menu du rôle. Les opérations et données restent soumises aux contrôles du serveur.','تعكس الصلاحيات أدناه قائمة الدور. تبقى العمليات والبيانات خاضعة للتحقق من الخادم.')}</p>
  <div className="store-table-scroll bg-white rounded-xl border overflow-auto"><table className="store-data-table w-full text-sm"><thead><tr><th scope="col" className="p-3">{tr('Module','الوحدة')}</th><th scope="col" className="p-3">{tr('Accès','الوصول')}</th></tr></thead><tbody>{storeNavigation(lang).map(m=>{const allowed=target.isActive&&m.roles.includes(target.role);return <tr key={m.href}><td className="p-3">{m.icon} {m.label}</td><td className={`p-3 font-semibold ${allowed?'text-green-800':'text-red-700'}`}>{allowed?tr('Autorisé','مسموح'):tr('Non autorisé','غير مسموح')}</td></tr>})}</tbody></table></div>
 </section>;
}
