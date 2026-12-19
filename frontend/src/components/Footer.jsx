import { useState } from 'react';

export function Footer({ setActivePath }) {
  const [lang, setLang] = useState(localStorage.getItem('yummyLang') === 'en' ? 'en' : 'sq');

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

  return (
    <footer id="location" className="bg-warm-charcoal text-cream pt-16 pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-terracotta/20">
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-r-card bg-bordeaux border-2 border-gold flex items-center justify-center">
                <span className="font-serif text-title-l font-bold text-cream tracking-tighter">YB</span>
              </div>
              <div>
                <div className="font-serif text-headline-s font-bold tracking-wide text-cream">YUMMY BISTRO</div>
                <div className="text-label-m text-gold font-semibold">European Cuisine • Tirana</div>
              </div>
            </div>
            <p className="text-body-m text-cream/75 leading-relaxed max-w-md">
              {t('footer_desc')}
            </p>
          </div>
          <div className="lg:col-span-4 space-y-3">
            <h3 className="text-body-s font-bold text-gold">{t('footer_loc_title')}</h3>
            <p className="text-body-m text-cream/85 leading-relaxed whitespace-pre-line">
              Rruga Muhamet Gjallosha, përballë Inxhinierisë<br />
              1001 Tiranë, Shqipëri
            </p>
            <p className="text-body-m text-cream/85 tabular-price">
              Tel / WhatsApp: <a href="tel:+355684888093" className="hover:text-gold">+355 68 488 8093</a>
            </p>
            <p className="text-body-m text-cream/85">
              Email: <a href="mailto:yummybistro@yummybistrotirane.com" className="hover:text-gold">yummybistro@yummybistrotirane.com</a>
            </p>
            <div className="pt-2">
              <a href="https://maps.app.goo.gl/LGUa7cYXhrW43Kvz5" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-label-m font-bold text-gold hover:underline">
                {t('footer_maps_btn')} ↗
              </a>
            </div>
          </div>
          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-body-s font-bold text-gold">{t('footer_hours_title')}</h3>
            <p className="text-body-m text-cream/85 tabular-price">{t('footer_hours_text')}</p>
            <h3 className="mt-6 text-body-s font-bold text-gold">{t('footer_pages_title')}</h3>
            <div className="pt-3 flex flex-col space-y-2 text-body-m text-cream/75">
              <a href="/menu" className="hover:text-gold transition-colors" onClick={() => setActivePath('/menu')}>{t('nav_menu')}</a>
              <a href="/about" className="hover:text-gold transition-colors" onClick={() => setActivePath('/about')}>{t('nav_about')}</a>
              <a href="/reserve" className="hover:text-gold transition-colors" onClick={() => setActivePath('/reserve')}>{t('nav_reserve')}</a>
              <a href="/visit" className="hover:text-gold transition-colors" onClick={() => setActivePath('/visit')}>{t('nav_visit')}</a>
              <a href="/order" className="hover:text-gold transition-colors" onClick={() => setActivePath('/order')}>{t('nav_order')}</a>
            </div>
          </div>
        </div>
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-label-m text-cream/60">
          <p>&copy; 2026 Yummy Bistro Tiranë. <span>{t('footer_rights')}</span></p>
          <div className="flex items-center gap-4">
            <a href="https://www.instagram.com/yummybistrotirane" target="_blank" rel="noopener noreferrer" className="text-cream/75 hover:text-gold transition-colors" aria-label="Instagram">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657a4 4 0 01-5.656 0l-2.03 2.03a4 4 0 01-5.656-5.657l2.06-2.059a4 4 0 015.656 0l1.718 1.717 1.72-1.72a4 4 0 010 5.656z" /><path strokeLinecap="round" strokeLinejoin="round" d="M1 12s4-8 12-8 12 8 12 8-4 8-12 8-12-8-12-8z" /></svg>
            </a>
            <a href="https://www.facebook.com/yummybistrotirane" target="_blank" rel="noopener noreferrer" className="text-cream/75 hover:text-gold transition-colors" aria-label="Facebook">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M18 16h2v-4h-2m0-4h-2v-4m0 8H6v4h2v4h12v-4h-2v4h-4zM6 14a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}

const I18N = {
  sq: {
    footer_desc: 'Kuzhinë evropiane e freskët për mëngjes, drekë biznesi dhe darkë në Tiranë. E përgatitur me kujdes artizanal çdo ditë.',
    footer_loc_title: 'Vendndodhja & Kontakti',
    footer_hours_title: 'Orari Ditor',
    footer_hours_text: 'E Hënë – E Diel: 08:00 – 22:30',
    footer_pages_title: 'Faqet',
    footer_rights: 'Të gjitha të drejtat e rezervuara.',
    footer_maps_btn: 'Hap në Google Maps',
    nav_menu: 'Menu', nav_about: 'Rreth Nesh', nav_reserve: 'Rezervo Tavolinë', nav_visit: 'Vizito', nav_order: 'Si të porosisni',
  },
  en: {
    footer_desc: 'Fresh European cuisine for breakfast, business lunch, and dinner in Tirana. Crafted with care every day.',
    footer_loc_title: 'Location & Contact',
    footer_hours_title: 'Daily Hours',
    footer_hours_text: 'Monday – Sunday: 08:00 – 22:30',
    footer_pages_title: 'Pages',
    footer_rights: 'All rights reserved.',
    footer_maps_btn: 'Open in Google Maps',
    nav_menu: 'Menu', nav_about: 'About', nav_reserve: 'Book a Table', nav_visit: 'Visit', nav_order: 'How to order',
  },
};