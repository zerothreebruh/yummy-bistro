import { useState, useEffect, useCallback } from 'react';
import { api } from '../api';
import { useCart } from '../context/CartContext';

export function Menu() {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([{ id: 'all', sq: 'Të Gjitha', en: 'All' }]);
  const [activeCategory, setActiveCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [quickFilter, setQuickFilter] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.getMenu()
      .then((data) => {
        setItems(data.items || []);
        setCategories([{ id: 'all', sq: 'Të Gjitha', en: 'All' }].concat(data.categories || []));
        setLoading(false);
      })
      .catch((err) => { setError(err.message); setLoading(false); });
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const lang = localStorage.getItem('yummyLang') === 'en' ? 'en' : 'sq';
  const t = (k) => {
    const d = I18N[lang];
    return d && d[k] ? d[k] : k;
  };
  const { updateCart } = useCart();

  const addToCart = (itemId) => {
    updateCart(itemId, 1);
  };

  const formatLeke = (num) => {
    try { return num.toLocaleString('sq-AL') + ' L'; } catch { return num.toLocaleString('en-US') + ' L'; }
  };

  const catObj = categories.find(c => c.id === activeCategory);
  const catLabel = catObj ? (lang === 'sq' ? catObj.sq : catObj.en) : '';

  const filtered = items.filter((item) => {
    if (activeCategory !== 'all' && item.cat !== activeCategory) return false;
    if (quickFilter === 'popular' && !item.popular) return false;
    if (quickFilter === 'veg' && !item.veg) return false;
    if (debouncedSearch) {
      const haystack = `${item.name_sq} ${item.name_en} ${item.desc_sq} ${item.desc_en}`.toLowerCase();
      if (!haystack.includes(debouncedSearch.toLowerCase())) return false;
    }
    return true;
  });

  if (loading) return (
    <section className="py-12 sm:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center py-16">{t('menu_empty_desc')}</div>
      </div>
    </section>
  );

  if (error) return (
    <section className="py-12 sm:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center py-16 text-charcoal">{t('menu_empty_title')}</div>
      </div>
    </section>
  );

  return (
    <section className="py-12 sm:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <h1 className="font-serif text-display-s sm:text-display-m font-bold text-bordeaux">{t('menu_title')}</h1>
            <p className="text-body-m sm:text-body-l text-charcoal-muted mt-2 max-w-2xl">{t('menu_subtitle')}</p>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
            <div className="relative flex-1 sm:w-64">
              <svg className="w-4 h-4 text-charcoal-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11A6 6 0 115 11a6 6 0 0112 0z" />
              </svg>
              <input id="menu-search" type="search" placeholder={t('search_placeholder')} aria-label="Kërko pjatën" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value.trim())} className="w-full pl-10 pr-4 py-2.5 rounded-r-btn bg-cream-card border editorial-border text-body-m text-charcoal placeholder:text-charcoal-muted focus:outline-none focus:border-bordeaux" />
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setQuickFilter(quickFilter === 'popular' ? null : 'popular')} aria-pressed={quickFilter === 'popular'} className={`px-3.5 py-2.5 rounded-r-btn border editorial-border bg-cream-card text-label-m font-bold text-charcoal hover:border-bordeaux transition-colors cursor-pointer inline-flex items-center gap-2 ${quickFilter === 'popular' ? 'bg-bordeaux text-cream' : ''}`}>
                ★ {t('filter_popular')}
              </button>
              <button type="button" onClick={() => setQuickFilter(quickFilter === 'veg' ? null : 'veg')} aria-pressed={quickFilter === 'veg'} className={`px-3.5 py-2.5 rounded-r-btn border editorial-border bg-cream-card text-label-m font-bold text-charcoal hover:border-olive transition-colors cursor-pointer inline-flex items-center gap-2 ${quickFilter === 'veg' ? 'bg-olive text-cream' : ''}`}>
                🌿 {t('filter_veg')}
              </button>
            </div>
          </div>
        </div>
        <div id="category-tabs" role="group" aria-label="Kategoritë e menusë" className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-4 mb-8 border-b editorial-border">
          {categories.map((cat) => {
            const isActive = activeCategory === cat.id;
            const label = lang === 'sq' ? cat.sq : cat.en;
            return (
              <button key={cat.id} type="button" onClick={() => setActiveCategory(cat.id)} aria-pressed={isActive} className={`px-4 py-2.5 rounded-full text-label-m sm:text-body-m font-bold whitespace-nowrap transition-colors cursor-pointer ${isActive ? 'bg-bordeaux text-cream shadow-md shadow-bordeaux/20' : 'bg-cream-card text-charcoal border editorial-border hover:border-bordeaux'}`}>
                {label}
              </button>
            );
          })}
        </div>
        <div id="menu-grid" className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 ${filtered.length > 0 ? '' : 'hidden'}`}>
          {filtered.map((item) => (
            <article key={item.id} className={`dish-card bg-cream-card border editorial-border rounded-r-card flex flex-col justify-between card-shadow transition-colors overflow-hidden cursor-pointer ${item.available ? 'hover:border-bordeaux/50' : 'opacity-70'}`}>
              <div>
                <div className="dish-media relative h-48 w-full bg-cream-dark overflow-hidden">
                  {item.image ? (
                    <img src={item.image} alt={lang === 'sq' ? item.name_sq : item.name_en} className="absolute inset-0 h-full w-full object-cover photo-brand" loading="lazy" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center" style={{ background: '#EDE5D5' }}>
                      <span className="flex h-20 w-20 items-center justify-center rounded-full border" style={{ borderColor: 'rgba(107,39,55,0.18)' }}>
                        <span className="font-serif text-display-s font-bold" style={{ color: 'rgba(107,39,55,0.42)' }}>
                          {(lang === 'sq' ? item.name_sq : item.name_en).charAt(0)}
                        </span>
                      </span>
                    </div>
                  )}
                  {activeCategory === 'all' && (
                    <div className="absolute top-3 left-3 flex gap-2">
                      <span className="text-label-s font-bold text-cream bg-charcoal/80 backdrop-blur-sm px-2.5 py-1 rounded-full">{catLabel}</span>
                    </div>
                  )}
                  <div className="absolute top-3 right-3 flex flex-col gap-1.5 items-end">
                    {item.popular && <span className="text-label-s font-bold text-cream bg-terracotta/90 px-2 py-0.5 rounded-full shadow-sm inline-flex items-center gap-1">★ <span className="align-middle ml-1">Top</span></span>}
                    {item.veg && <span className="text-label-s font-bold text-charcoal bg-terracotta/90 text-cream px-2 py-0.5 rounded-full shadow-sm inline-flex items-center gap-1">🌿 <span className="align-middle ml-1">Veg</span></span>}
                  </div>
                </div>
                <div className="p-5">
                  <div className="flex items-baseline justify-between gap-3">
                    <h2 className="font-serif text-title-l font-bold text-charcoal leading-snug">{lang === 'sq' ? item.name_sq : item.name_en}</h2>
                    <span className="font-extrabold text-title-m text-bordeaux whitespace-nowrap tabular-price">{formatLeke(item.price)}</span>
                  </div>
                  <p className="text-body-m text-charcoal-muted leading-relaxed mt-2">{lang === 'sq' ? item.desc_sq : item.desc_en}</p>
                </div>
              </div>
              <div className="px-5 pb-5 pt-0 flex items-center justify-end">
                {!item.available ? (
                  <span className="text-label-s font-extrabold text-bordeaux">{t('sold_out')}</span>
                ) : (
                  <button type="button" onClick={() => addToCart(item.id)} className="px-4 py-2 rounded-r-btn bg-bordeaux hover:bg-bordeaux-dark text-cream text-label-m font-bold transition-colors cursor-pointer shadow-sm">
                    {t('dish_add')}
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
        {filtered.length === 0 && (
          <div id="menu-empty" className="hidden text-center py-16 bg-cream-card rounded-r-hero border editorial-border">
            <p className="font-serif text-headline-s font-bold text-bordeaux mb-2">{t('menu_empty_title')}</p>
            <p className="text-body-m text-charcoal-muted mb-4">{t('menu_empty_desc')}</p>
            <button type="button" onClick={() => { setActiveCategory('all'); setSearchQuery(''); setQuickFilter(null); }} className="px-5 py-2.5 rounded-r-btn bg-bordeaux text-cream text-label-m font-bold cursor-pointer">{t('menu_empty_btn')}</button>
          </div>
        )}
      </div>
    </section>
  );
}

const I18N = {
  sq: {
    menu_title: 'Shijet e Yummy Bistro', menu_subtitle: '107 pjata, çmimet ashtu siç paguhen. Gatuajmë pas porosisë.', search_placeholder: 'Kërko pjatën...', filter_popular: 'Më të Kërkuarat', filter_veg: 'Vegjetariane', menu_empty_title: 'Nuk u gjet asnjë pjatë', menu_empty_desc: 'Provoni një fjalë tjetër kërkimi ose pastroni filtrat aktivë.', menu_empty_btn: 'Shfaq të Gjitha', dish_add: 'Shto në porosinë', sold_out: 'Sot jo i disponueshëm',
  },
  en: {
    menu_title: 'Yummy Bistro Flavors', menu_subtitle: '107 dishes, priced as you pay. Cooked to order.', search_placeholder: 'Search', filter_popular: 'Most Popular', filter_veg: 'Vegetarian', menu_empty_title: 'No dishes found', menu_empty_desc: 'Try a different search term or clear active filters.', menu_empty_btn: 'Show All Items', dish_add: 'Add to order', sold_out: 'Unavailable today',
  },
};