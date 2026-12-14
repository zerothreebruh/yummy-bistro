import { useState, useEffect } from 'react';
import { api } from '../api';

export function Home() {
  const [featured, setFeatured] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.getMenu()
      .then((data) => {
        const items = data.items || [];
        const photographed = items.filter(i => i.available && i.image);
        const source = photographed.length >= 3 ? photographed : items.filter(i => i.available);
        const sorted = source.slice().sort((a, b) => a.price - b.price);
        const picks = [];
        [0, Math.floor(sorted.length / 2), sorted.length - 1].forEach(idx => {
          const c = sorted[idx];
          if (c && picks.indexOf(c) === -1) picks.push(c);
        });
        source.forEach(i => { if (picks.length >= 3) return; if (picks.indexOf(i) === -1) picks.push(i); });
        setFeatured(picks.slice(0, 3));
        setLoading(false);
      })
      .catch((err) => { setError(err.message); setLoading(false); });
  }, []);

  const lang = localStorage.getItem('yummyLang') === 'en' ? 'en' : 'sq';
  const t = (k) => {
    const d = I18N[lang];
    return d && d[k] ? d[k] : k;
  };

  const formatLeke = (num) => {
    try { return num.toLocaleString('sq-AL') + ' L'; } catch { return num.toLocaleString('en-US') + ' L'; }
  };

  if (loading) return (
    <section className="py-16 sm:py-24 border-b editorial-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center justify-center gap-8 mb-10">
          <h2 className="font-serif text-headline-m sm:text-headline-l font-bold text-bordeaux">{t('home_menu_title')}</h2>
          <p className="measure text-body-m text-charcoal-muted leading-relaxed">{t('home_menu_sub')}</p>
        </div>
        <div id="home-menu" className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div className="col-span-full text-center py-16 px-4 text-body-m text-charcoal-muted">{t('home_menu_empty')}</div>
        </div>
      </div>
    </section>
  );

  if (error) return (
    <section className="py-16 sm:py-24 border-b editorial-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center justify-center gap-8 mb-10">
          <h2 className="font-serif text-headline-m sm:text-headline-l font-bold text-bordeaux">{t('home_menu_title')}</h2>
          <p className="measure text-body-m text-charcoal-muted leading-relaxed">{t('home_menu_error')}</p>
        </div>
      </div>
    </section>
  );

  return (
    <section id="today" className="py-16 sm:py-24 border-b editorial-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-8 mb-10">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <span className="kicker">{t('home_menu_title')}</span>
              <hr className="rule--bordeaux hidden sm:block" />
            </div>
            <h2 className="font-serif text-headline-m sm:text-headline-l font-bold text-bordeaux leading-tight">{t('home_menu_title')}</h2>
            <p className="measure text-body-m text-charcoal-muted leading-relaxed">{t('home_menu_sub')}</p>
          </div>
          <a href="/menu" className="inline-flex items-center gap-2 text-body-m font-bold text-bordeaux hover:underline underline-offset-4 active:scale-[0.97]">
            {t('home_menu_all')} →
          </a>
        </div>
        <div id="home-menu" className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          {featured.map((item) => (
            <a key={item.id} href="/menu" className="group block bg-cream-card border editorial-border rounded-r-card overflow-hidden transition-colors hover:border-bordeaux/50">
              {item.image ? (
                <img src={item.image} alt="" loading="lazy" className="w-full h-40 object-cover photo-brand" onError={(e) => { e.target.hidden = true; }} />
              ) : (
                <div className="w-full h-40 bg-cream-dark flex items-center justify-center">
                  <span className="h-14 w-14 rounded-full border border-bordeaux/15 flex items-center justify-center font-serif text-headline-s font-bold text-bordeaux/40">
                    {(lang === 'sq' ? item.name_sq : item.name_en).charAt(0)}
                  </span>
                </div>
              )}
              <div className="p-5">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="font-serif text-title-l font-bold text-charcoal">{lang === 'sq' ? item.name_sq : item.name_en}</h3>
                  <span className="font-extrabold text-title-m text-bordeaux tabular-price whitespace-nowrap">{formatLeke(item.price)}</span>
                </div>
                <p className="text-label-m text-charcoal-muted mt-2 leading-relaxed">{lang === 'sq' ? item.desc_sq : item.desc_en}</p>
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

const I18N = {
  sq: {
    home_menu_title: 'Nga menuja', home_menu_sub: 'Tri pjata nga menuja e ditës. Çmimet janë ato që paguhen.', home_menu_all: 'Shiko menunë', home_menu_empty: 'Menuja po ngarkohet…', home_menu_error: 'Menuja nuk u ngarkua. Rifreskoni faqen.',
  },
  en: {
    home_menu_title: 'From the menu', home_menu_sub: 'Three dishes from the menu. These are the prices you pay.', home_menu_all: 'See the menu', home_menu_empty: 'Loading the menu…', home_menu_error: 'The menu could not be loaded. Reload the page.',
  },
};