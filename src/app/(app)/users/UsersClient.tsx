'use client';
import { useEffect, useState } from 'react';

export default function UsersClient({ lang }: { lang: 'fr' | 'ar' }) {
  const tr = (fr: string, ar: string) => lang === 'ar' ? ar : fr;
  const [users, setUsers] = useState<any[]>([]);
  const [form, setForm] = useState({ fullName: '', email: '', password: '', role: 'cashier' });
  const [error, setError] = useState('');

  function load() { fetch('/api/users').then(r => r.json()).then(setUsers); }
  useEffect(() => { load(); }, []);

  async function submit(e: any) {
    e.preventDefault(); setError('');
    const res = await fetch('/api/users', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form)
    });
    if (!res.ok) { const d = await res.json(); setError(d.error); return; }
    setForm({ fullName: '', email: '', password: '', role: 'cashier' });
    load();
  }

  return (
    <div className="min-w-0 p-2 sm:p-4 max-w-4xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold">{tr("Gestion des Utilisateurs", "إدارة المستخدمين")}</h1>

      <form onSubmit={submit} className="bg-white p-4 rounded-xl border flex flex-wrap gap-2">
        <input required placeholder={tr("Nom complet", "الاسم الكامل")} value={form.fullName} onChange={e => setForm({...form, fullName: e.target.value})} className="border p-2 rounded flex-1" />
        <input required type="email" placeholder={tr("Email", "البريد الإلكتروني")} value={form.email} onChange={e => setForm({...form, email: e.target.value})} className="border p-2 rounded flex-1" />
        <input required type="password" placeholder={tr("Mot de passe", "كلمة المرور")} value={form.password} onChange={e => setForm({...form, password: e.target.value})} className="border p-2 rounded flex-1" />
        <select value={form.role} onChange={e => setForm({...form, role: e.target.value})} className="border p-2 rounded">
          <option value="admin">{tr("Administrateur", "مسؤول")}</option>
          <option value="manager">{tr("Gérant", "مدير")}</option>
          <option value="cashier">{tr("Caissier / Vendeur", "أمين الصندوق / بائع")}</option>
          <option value="accountant">{tr("Comptable", "محاسب")}</option>
          <option value="user">{tr("user", "مستخدم")}</option>
        </select>
        <button className="bg-blue-700 text-white px-4 py-2 rounded">{tr("Ajouter", "إضافة")}</button>
      </form>
      {error && <p className="text-red-600 text-sm">{error}</p>}

      <div className="store-table-scroll bg-white rounded-xl border overflow-x-auto" role="region" aria-label={lang === 'ar' ? "قائمة المستخدمين" : "Liste des utilisateurs"} tabIndex={0}>
        <table className="store-data-table w-full min-w-[480px] text-sm">
          <thead className="bg-gray-50 text-start">
            <tr><th scope="col" className="p-3">{tr("Nom", "الاسم")}</th><th scope="col" className="p-3">{tr("Email", "البريد الإلكتروني")}</th><th scope="col" className="p-3">{tr("Rôle", "الدور")}</th></tr>
          </thead>
          <tbody>
            {users.map(u => (
              <tr key={u.id} className="border-t">
                <td className="p-3 font-medium"><a className="text-blue-800 font-semibold underline underline-offset-2" href={'/users/'+encodeURIComponent(u.id)}>{u.fullName}</a></td>
                <td className="p-3">{u.email}</td>
                           <td className="p-3">
                  <span className={`px-2 py-0.5 rounded text-xs ${
                    u.role === 'admin' ? 'bg-purple-100 text-purple-700' : 
                    u.role === 'accountant' ? 'bg-orange-100 text-orange-700' : 
                    u.role === 'manager' ? 'bg-green-100 text-green-700' : 
                    'bg-blue-100 text-blue-700'
                  }`}>
                    {u.role === 'admin' ? tr("Administrateur", "مسؤول") : 
                     u.role === 'accountant' ? tr("Comptable", "محاسب") :
                      u.role === 'user' ? tr("user", "مستخدم") : 
                     u.role === 'manager' ? tr("Gérant", "مدير") : tr("Caissier", "أمين الصندوق")}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}