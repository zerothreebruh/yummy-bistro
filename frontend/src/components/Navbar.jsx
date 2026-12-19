import { useState } from 'react';
import { useCart } from '../context/CartContext';

export function Navbar({ activePath, setActivePath, openOrderDrawer }) {
  const [lang, setLang] = useState(localStorage.getItem('yummyLang') === 'en' ? 'en' : 'sq');
  const [mobileOpen, setMobileOpen] = useState(false);
  const { totalQty } = useCart();

  const t = (key) => {
    const dict = I18N[lang];
    return dict && dict[key] ? dict[key] : key;
  };

  const toggleLang = () => {
    const next = lang === 'sq' ? 'en' : 'sq';
    setLang(next);
    localStorage.setItem('yummyLang', next);
    document.documentElement.lang = next;
  };

  const routes = [
    { path: '/menu', label: t('nav_menu'), key: 'nav_menu' },
    { path: '/about', label: t('nav_about'), key: 'nav_about' },
    { path: '/reserve', label: t('nav_reserve'), key: 'nav_reserve' },
    { path: '/visit', label: t('nav_visit'), key: 'nav_visit' },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 bg-cream/95 backdrop-blur-md border-b editorial-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
          <a href="/" className="flex items-center gap-3 group rounded-r-btn focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-bordeaux" onClick={() => { setActivePath('/'); setMobileOpen(false); }}>
            <div className="w-14 h-14 rounded-r-card bg-bordeaux border-2 border-gold flex items-center justify-center shadow-sm">
              <span className="font-serif text-headline-s font-bold text-cream tracking-tighter">YB</span>
            </div>
            <div className="hidden sm:flex flex-col">
              <span className="font-serif text-headline-s font-bold text-bordeaux tracking-wide leading-none">YUMMY</span>
              <span className="text-label-m font-bold tracking-[0.14em] text-olive mt-1">BISTRO</span>
            </div>
          </a>
          <nav className="hidden lg:flex items-center gap-8 text-body-m font-semibold text-charcoal">
            {routes.map((r) => (
              <a key={r.path} href={r.path} className={`hover:text-bordeaux transition-colors ${activePath === r.path ? 'text-bordeaux font-bold' : ''}`} onClick={() => { setActivePath(r.path); setMobileOpen(false); }}>
                {r.label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="inline-flex items-center bg-cream-dark p-1 rounded-full border editorial-border" role="group">
              <button id="lang-sq" type="button" onClick={() => lang === 'sq' ? null : toggleLang()} aria-pressed={lang === 'sq'} className={`min-h-11 px-3 py-1 rounded-full text-label-m font-bold transition-colors ${lang === 'sq' ? 'bg-bordeaux text-cream shadow-sm' : 'text-charcoal-muted hover:text-charcoal'} cursor-pointer`}>SQ</button>
              <button id="lang-en" type="button" onClick={() => lang === 'en' ? null : toggleLang()} aria-pressed={lang === 'en'} className={`min-h-11 px-3 py-1 rounded-full text-label-m font-bold transition-colors ${lang === 'en' ? 'bg-bordeaux text-cream shadow-sm' : 'text-charcoal-muted hover:text-charcoal'} cursor-pointer`}>EN</button>
            </div>
            <button type="button" className="relative inline-flex items-center gap-2 bg-olive hover:bg-olive-dark text-cream px-3.5 sm:px-4 py-2.5 rounded-full text-label-m sm:text-body-m font-semibold transition-colors shadow-sm cursor-pointer" onClick={openOrderDrawer}>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" /></svg>
              <span className="hidden sm:inline whitespace-nowrap">{t('nav_tray')}</span>
              <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-bordeaux text-cream text-label-s font-bold tabular-price">
                {totalQty}
              </span>
              {/* Terracotta accent badge for new orders */}
              {totalQty > 0 && <span className="absolute -top-0.5 -right-0.5 rounded-full bg-terracotta text-xs text-cream font-bold border-2 border-cream">+{totalQty}</span>}
            </button>
            <button id="mobile-menu-btn" type="button" onClick={() => setMobileOpen(!mobileOpen)} aria-controls="mobile-nav" aria-expanded={mobileOpen} aria-label="Open menu" className="lg:hidden min-h-11 min-w-11 p-2.5 rounded-r-btn border editorial-border text-bordeaux hover:bg-cream-dark cursor-pointer">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" /></svg>
            </button>
          </div>
        </div>
        <div id="mobile-nav" className={`border-t editorial-border bg-cream px-4 py-4 space-y-3 ${mobileOpen ? '' : 'hidden'}`}>
          {routes.map((r) => (
              <a key={r.path} href={r.path} className="flex items-center gap-3 py-2.5 text-body-l font-medium text-charcoal hover:text-bordeaux transition-colors" onClick={() => { setActivePath(r.path); setMobileOpen(false); }}>
                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" /></svg>
                <span>{r.label}</span>
              </a>
            ))}
          <a href="tel:+355684888093" className="flex items-center gap-3 py-2.5 text-body-l font-medium text-bordeaux hover:text-olive transition-colors">
              <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M3 5a2 2 0 012-2h3a2 2 0 012 2v3m2-5h3a2 2 0 012 2v3m2-5h3a2 2 0 012 2v3m-2-5h-3a2 2 0 01-2-2v-3m-2-5h-3a2 2 0 01-2-2v-3m2-5h3a2 2 0 012-2v-3m2 7h3a2 2 0 012 2v3m2-7h-3a2 2 0 01-2-2v-3m-6-7a2 2 0 01-2-2h-3a2 2 0 01-2-2v3m-2 7h-3a2 2 0 01-2-2v3m2 7h3a2 2 0 012 2v3m2-7h3a2 2 0 012 2v3" /></svg>
              +355 68 488 8093
            </a>
        </div>
      </header>
    </>
  );
}

const I18N = {
  sq: {
  },
  en: {
  },
};
