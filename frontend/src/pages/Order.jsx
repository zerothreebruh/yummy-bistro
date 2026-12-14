export function Order() {
  const lang = localStorage.getItem('yummyLang') === 'en' ? 'en' : 'sq';
  const t = (k) => {
    const d = I18N[lang];
    return d && d[k] ? d[k] : k;
  };

  return (
    <section className="py-16 sm:py-24 border-b editorial-border">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h1 className="font-serif text-display-s sm:text-display-m font-bold text-bordeaux leading-[1.05]">{t('order_title')}</h1>
          <p className="measure mt-5 text-body-l text-charcoal-muted leading-relaxed">{t('order_intro')}</p>
          <p className="mt-3 inline-flex items-center gap-2 text-label-m font-semibold text-charcoal">
            <span className="inline-block h-2 w-2 rounded-full bg-bordeaux"></span>
            <span>{t('state_open')}</span>
          </p>
        </div>

        <ol className="mt-12 grid grid-cols-1 sm:grid-cols-3 gap-5 list-none p-0">
          <li className="p-6 rounded-r-card bg-cream-card border editorial-border">
            <span className="text-label-s font-bold tracking-[0.14em] text-olive">01</span>
            <h2 className="font-serif text-title-l font-bold text-bordeaux mt-2">{t('order_step1_t')}</h2>
            <p className="text-body-m text-charcoal-muted mt-2 leading-relaxed">{t('order_step1_d')}</p>
          </li>
          <li className="p-6 rounded-r-card bg-cream-card border editorial-border">
            <span className="text-label-s font-bold tracking-[0.14em] text-olive">02</span>
            <h2 className="font-serif text-title-l font-bold text-bordeaux mt-2">{t('order_step2_t')}</h2>
            <p className="text-body-m text-charcoal-muted mt-2 leading-relaxed">{t('order_step2_d')}</p>
          </li>
          <li className="p-6 rounded-r-card bg-cream-card border editorial-border">
            <span className="text-label-s font-bold tracking-[0.14em] text-olive">03</span>
            <h2 className="font-serif text-title-l font-bold text-bordeaux mt-2">{t('order_step3_t')}</h2>
            <p className="text-body-m text-charcoal-muted mt-2 leading-relaxed">{t('order_step3_d')}</p>
          </li>
        </ol>

        <div className="mt-10 flex flex-col sm:flex-row gap-3">
          <a href="/menu" className="inline-flex items-center justify-center gap-2 bg-bordeaux hover:bg-bordeaux-dark text-cream px-7 py-3.5 rounded-r-btn text-body-m font-bold transition-colors shadow-lg shadow-bordeaux/20">
            {t('order_cta_menu')}
          </a>
          <a href="tel:+355684888093" className="inline-flex items-center justify-center gap-2 border-2 editorial-border text-bordeaux hover:bg-cream-dark px-7 py-3.5 rounded-r-btn text-body-m font-bold transition-colors">
            +355 68 488 8093
          </a>
          <a href="/order/status" className="inline-flex items-center justify-center gap-2 border-2 border-bordeaux/30 text-bordeaux hover:bg-cream-dark px-7 py-3.5 rounded-r-btn text-body-m font-bold transition-colors">
            {t('order_cta_track')}
          </a>
        </div>
        <p className="mt-5 text-label-m text-charcoal-muted">{t('order_note')}</p>
      </div>
    </section>
  );
}

const I18N = {
  sq: {
    order_title: 'Merr pjatat me vete, gati në 15–20 minuta.', order_intro: 'Zgjidh pjatat nga menuja, shtoji në shportë dhe dërgo porosinë. E përgatisim pas porosisë dhe e mban gati për marrje në Rruga Muhamet Gjallosha.', state_open: 'Hapur tani · deri 22:30.', order_step1_t: 'Zgjidh pjatat', order_step1_d: '107 pjata, çmimet siç paguhen. Shto çdo pjatë në shportë.', order_step2_t: 'Dërgo porosinë', order_step2_d: 'Emri dhe numri i telefonit. Nuk paguan asgjë paraprakisht.', order_step3_t: 'Merre në lokal', order_step3_d: 'Përgatitet në 15–20 minuta. Të telefonojmë kur të jetë gati.', order_cta_menu: 'Shiko menunë', order_cta_track: 'Ndiq një porosi', order_note: 'Porositë pranohen 08:00–22:30. Dërgesa organizohet me telefon.',
  },
  en: {
    order_title: 'Take your dishes to go, ready in 15–20 minutes.', order_intro: 'Pick dishes from the menu, add them to your tray and send the order. We cook it after you order and keep it ready for pickup on Rruga Muhamet Gjallosha.', state_open: 'Open now · until 22:30.', order_step1_t: 'Pick your dishes', order_step1_d: '107 dishes, priced as you pay. Add any dish to your tray.', order_step2_t: 'Send the order', order_step2_d: 'Your name and phone number. Nothing is paid in advance.', order_step3_t: 'Pick up at the restaurant', order_step3_d: 'Ready in 15–20 minutes. We will call you when it is ready.', order_cta_menu: 'See the menu', order_cta_track: 'Track an order', order_note: 'Orders are accepted 08:00–22:30. Delivery is arranged by phone.',
  },
};