'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import LogoutButton from './LogoutButton';
import { dictionaries, Language } from '@/lib/dictionaries';

type NavItem = { href: string; label: string; icon: string };
type NavGroup = {id:string;fr:string;ar:string;icon:string;paths:string[]};
const groups:NavGroup[] = [
  {id:'home',fr:'Accueil',ar:'الرئيسية',icon:'📊',paths:['/dashboard']},
  {id:'cash',fr:'Caisse et ventes',ar:'الصندوق والمبيعات',icon:'🛒',paths:['/pos','/sales','/cash','/quotes']},
  {id:'stock',fr:'Stock et achats',ar:'المخزون والمشتريات',icon:'📦',paths:['/articles','/purchases']},
  {id:'contacts',fr:'Tiers',ar:'العملاء والموردون',icon:'👥',paths:['/clients','/suppliers']},
  {id:'finance',fr:'Finance',ar:'المالية',icon:'💰',paths:['/expenses','/accounting','/aged-balance','/settings/currencies','/zakat']},
  {id:'settings',fr:'Administration',ar:'الإدارة',icon:'⚙️',paths:['/users','/settings','/settings/peripherals','/surveillance']},
  {id:'help',fr:'Aide',ar:'المساعدة',icon:'❓',paths:['/help']},
];
const standalone=new Set(['home','help']);
function activeHref(items:NavItem[],pathname:string){
  return items.filter(i=>pathname===i.href||pathname.startsWith(i.href+'/')).sort((a,b)=>b.href.length-a.href.length)[0]?.href;
}
export default function MobileSidebar({ storeName, userName, navItems, logoUrl, lang = 'fr', version }: {
  storeName: string; userName: string; navItems: NavItem[]; logoUrl?: string | null;
  lang?: Language; version?: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [logoFailed,setLogoFailed]=useState(false);
  useEffect(()=>setLogoFailed(false),[logoUrl]);
  const pathname = usePathname();
  const rtl = lang === 'ar';
  const t = dictionaries[lang];
  const current=activeHref(navItems,pathname);
  const activeGroup=groups.find(g=>g.paths.includes(current||''))?.id;
  const [expanded,setExpanded]=useState<string|null>(activeGroup&&!standalone.has(activeGroup)?activeGroup:null);
  useEffect(()=>{setExpanded(activeGroup&&!standalone.has(activeGroup)?activeGroup:null);},[pathname,activeGroup]);
  const knownPaths=new Set(groups.flatMap(g=>g.paths));
  const extraItems=navItems.filter(i=>!knownPaths.has(i.href));
  const renderLink=(item:NavItem,child=false)=>(
    <Link key={item.href} href={item.href} onClick={()=>setIsOpen(false)}
      aria-current={current===item.href?'page':undefined}
      className={`store-nav-link flex items-center gap-2 px-3 py-2 min-h-11 rounded-lg transition text-sm ${child?'store-nav-child':''}`}>
      <span aria-hidden="true" className="text-base shrink-0">{item.icon}</span>
      <span className="min-w-0 break-words">{item.label}</span>
    </Link>
  );
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setIsOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen]);

  return (
    <>
      <header className="store-mobile-header lg:hidden fixed top-0 inset-x-0 bg-blue-900 text-white flex items-center gap-2 px-3 z-40 shadow-sm">
        <button type="button" aria-label={rtl ? 'فتح القائمة' : 'Ouvrir le menu'} aria-expanded={isOpen}
          aria-controls="store-sidebar" onClick={() => setIsOpen(true)} className="text-2xl text-white min-w-11 min-h-11 p-2">☰</button>
        <span className="font-bold text-white truncate">{storeName}</span>
      </header>
      {isOpen && <button type="button" aria-label={rtl ? 'إغلاق القائمة' : 'Fermer le menu'}
        className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={() => setIsOpen(false)} />}
      <aside id="store-sidebar" className={`fixed top-0 bottom-0 w-64 max-w-[85vw] bg-blue-900 text-white flex flex-col z-50 overflow-hidden transform transition-transform duration-200 ${rtl ? 'right-0' : 'left-0'} ${isOpen ? 'translate-x-0 visible' : rtl ? 'translate-x-full invisible' : '-translate-x-full invisible'} lg:visible lg:translate-x-0`}
        style={{ height: '100dvh', paddingTop: 'env(safe-area-inset-top)', paddingBottom: 'env(safe-area-inset-bottom)' }}>
        <div className="shrink-0 px-3 py-2 border-b border-blue-800 flex justify-between items-center gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {logoUrl&&!logoFailed ? <img src={logoUrl} alt="" onError={()=>setLogoFailed(true)} className="w-10 h-10 rounded object-contain shrink-0 bg-white" /> : <span aria-hidden="true" className="w-10 h-10 rounded flex items-center justify-center shrink-0 bg-blue-800 text-xl">🏪</span>}
            <div className="min-w-0">
              <h1 className="font-bold text-sm truncate">{rtl ? 'متجري' : 'Mon Magasin'}</h1>
              <p className="text-xs text-blue-300 truncate">{storeName}</p>
            </div>
          </div>
          <button type="button" aria-label={rtl ? 'إغلاق القائمة' : 'Fermer le menu'} onClick={() => setIsOpen(false)}
            className="lg:hidden min-w-11 min-h-11 p-2 text-xl text-blue-100">✕</button>
        </div>
        <nav aria-label={rtl ? 'القائمة الرئيسية' : 'Menu principal'} className="store-nav flex-1 min-h-0 overflow-y-auto overscroll-contain p-2 space-y-2" style={{ WebkitOverflowScrolling: 'touch' }}>
          {groups.map(group=>{
            const items=group.paths.map(href=>navItems.find(item=>item.href===href)).filter((item):item is NavItem=>!!item);
            if(!items.length)return null;
            if(standalone.has(group.id))return items.map(item=>renderLink(item));
            const open=expanded===group.id;
            const active=activeGroup===group.id;
            return <div key={group.id} className="store-nav-group">
              <button type="button" aria-expanded={open} aria-controls={'store-group-'+group.id} data-active={active}
                onClick={()=>setExpanded(previous=>previous===group.id?null:group.id)}
                className="store-nav-toggle flex w-full items-center gap-2 px-3 py-2 min-h-11 rounded-lg text-sm text-start">
                <span aria-hidden="true" className="text-base shrink-0">{group.icon}</span>
                <span className="flex-1 min-w-0">{rtl?group.ar:group.fr}</span>
                <span aria-hidden="true" className="shrink-0 text-xs">{open?'▼':rtl?'◀':'▶'}</span>
              </button>
              <div id={'store-group-'+group.id} hidden={!open} className="store-nav-submenu">
                {items.map(item=>renderLink(item,true))}
              </div>
            </div>;
          })}
          {extraItems.map(item=>renderLink(item))}
        </nav>
        <div className="shrink-0 px-3 py-1 text-[11px] text-blue-200 lg:hidden border-t border-blue-800">{rtl ? 'مرر القائمة للمزيد ↕' : 'Faites défiler le menu ↕'}</div>
        <footer className="shrink-0 px-3 py-2 border-t border-blue-800">
          <div className="text-xs text-blue-200 truncate">{userName}</div>
          <LogoutButton label={t.logout} />
          {version && <div className="text-[10px] text-blue-200" dir="ltr">Build {version}</div>}
        </footer>
      </aside>
    </>
  );
}
