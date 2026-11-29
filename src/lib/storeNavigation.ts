import { dictionaries, Language } from '@/lib/dictionaries';
export function storeNavigation(lang:Language){
  const t=dictionaries[lang];
  const allNavItems = [
    { href: '/dashboard', label: t.dashboard, icon: '📊', roles: ['admin', 'manager', 'accountant'] },
    { href: '/pos', label: t.pos, icon: '🛒', roles: ['admin', 'manager', 'cashier'] },
    { href: '/sales', label: t.sales, icon: '🧾', roles: ['admin', 'manager', 'cashier', 'accountant'] },
    { href: '/articles', label: t.articles, icon: '📦', roles: ['admin', 'manager'] },
    { href: '/purchases', label: t.purchases, icon: '🚚', roles: ['admin', 'manager'] },
    { href: '/suppliers', label: lang === 'ar' ? 'الموردون' : 'Fournisseurs', icon: '🏢', roles: ['admin', 'manager', 'accountant'] },
    { href: '/quotes', label: t.quotes, icon: '📝', roles: ['admin', 'manager', 'cashier'] },
    { href: '/expenses', label: t.expenses, icon: '💸', roles: ['admin', 'manager', 'accountant'] },
    { href: '/clients', label: t.clients, icon: '👥', roles: ['admin', 'manager', 'cashier'] },
    { href: '/cash', label: t.cashPage, icon: '💰', roles: ['admin', 'manager', 'cashier'] },
    { href: '/accounting', label: t.accounting, icon: '📚', roles: ['admin', 'accountant'] },
    { href: '/aged-balance', label: lang === 'ar' ? 'أعمار الديون' : 'Balance âgée', icon: '📅', roles: ['admin', 'manager', 'accountant'] },
    { href: '/zakat', label: t.zakat, icon: '🕌', roles: ['admin', 'accountant'] },
    { href: '/users', label: t.users, icon: '🔐', roles: ['admin'] },
    { href: '/settings', label: t.settings, icon: '⚙️', roles: ['admin'] },
    { href: '/settings/currencies', label: t.currencies, icon: '💱', roles: ['admin'] },
    { href: '/help', label: t.help, icon: '❓', roles: ['admin', 'manager', 'cashier', 'accountant'] },
  ];

  allNavItems.push({href:'/settings/peripherals',label:lang==='ar'?'أجهزة نقطة البيع':'Périphériques de caisse',icon:'🖨️',roles:['admin']});
  allNavItems.push({href:'/surveillance',label:lang==='ar'?'المراقبة بالفيديو':'Vidéosurveillance',icon:'📹',roles:['admin','manager']});
  return allNavItems;
}
