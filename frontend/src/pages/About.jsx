export function About() {
  const lang = localStorage.getItem('yummyLang') === 'en' ? 'en' : 'sq';
  const t = (k) => {
    const d = I18N[lang];
    return d && d[k] ? d[k] : k;
  };

  return (
    <section className="py-16 sm:py-28 relative border-b overflow-hidden">
      <video
        autoPlay
        muted
        loop
        playsInline
        className="absolute inset-0 w-full h-full object-cover z-0"
        poster="/video-bg.webm"
      >
        <source src="/video-bg.webm" type="video/webm" />
        <source src="/video-bg.mp4" type="video/mp4" />
      </video>
      <div className="absolute inset-0 bg-warm-cream/75 backdrop-blur-md z-0" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-6 space-y-6">
            <div className="flex items-center gap-3 mb-2">
              <span className="kicker">{t('about_kicker')}</span>
              <hr className="rule--bordeaux sm:block" />
            </div>
            <h2 className="font-serif text-headline-m sm:text-headline-l font-bold text-bordeaux leading-tight">{t('about_title')}</h2>
            <div className="pull-quote mt-6 measure text-body-l text-charcoal-muted leading-relaxed">{t('about_p1')}</div>
            <p className="measure text-body-m sm:text-body-l text-charcoal-muted leading-relaxed mt-6">{t('about_p2')}</p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <a href="/reserve" className="inline-flex items-center gap-2 text-body-m font-bold text-bordeaux hover:underline underline-offset-4 active:scale-[0.97]">{t('about_more')} →</a>
              <a href="https://share.gemini.google/dENeKhrMTkwC" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-body-m font-bold text-olive hover:underline underline-offset-4 active:scale-[0.97]">{t('about_video')} →</a>
            </div>
          </div>
          <div className="lg:col-span-6">
            <div className="mt-6 paper p-6 sm:p-8 rounded-r-panel border-b-2 border-terracotta">
              <h3 className="text-body-s font-semibold text-charcoal-muted mb-4 kicker">{t('hours_kicker')}</h3>
              <ul className="divide-y divide-[rgba(107,39,55,0.14)] text-body-m">
                <li className="flex items-center justify-between py-3">
                  <span className="text-charcoal">{t('amen_wifi')}</span>
                  <span className="text-charcoal-muted">{t('amen_wifi_note')}</span>
                </li>
                <li className="flex items-center justify-between py-3">
                  <span className="text-charcoal">{t('tag_terrace')}</span>
                  <span className="text-charcoal-muted">{t('amen_terrace_note')}</span>
                </li>
                <li className="flex items-center justify-between py-3">
                  <span className="text-charcoal">Takeaway</span>
                  <span className="text-charcoal-muted">{t('amen_takeaway_note')}</span>
                </li>
              </ul>
              <p className="mt-4 text-body-s text-charcoal-muted">{t('hours_note_short')}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

const I18N = {
  sq: {
    about_kicker: 'Rreth Yummy Bistro', about_title: 'Aty ku kuzhina evropiane takon rehatinë e përditshme në Tiranë.', about_p1: 'Yummy Bistro u krijua për të sjellë një hapësirë moderne business-casual në Rruga Muhamet Gjallosha, përballë Inxhinierisë. Çdo recetë përgatitet në çast me përbërës të freskët ditorë.', about_p2: 'Ideale për një mëngjes të qetë, një drekë efikase biznesi me kolegët apo një darkë të ngrohtë me koktejle klasike.', about_more: 'Lexo më shumë →', about_video: 'Shiko videon', hours_kicker: 'Shërbimet', hours_note_short: 'Hapur çdo ditë 08:00 – 22:30', amen_wifi: 'Wi-Fi falas', amen_wifi_note: 'për takime pune', tag_terrace: 'Verandë e Jashtme', amen_terrace_note: '8 tavolina', amen_takeaway_note: 'gati për 15–20 min',
  },
  en: {
    about_kicker: 'About Yummy Bistro', about_title: 'Where refined European cooking meets everyday comfort in Tirana.', about_p1: 'Yummy Bistro was created to bring a modern business-casual dining space on Rruga Muhamet Gjallosha, opposite the Faculty of Engineering. Every dish is made to order from fresh daily ingredients.', about_p2: 'Ideal for a relaxed morning coffee, an efficient working lunch with colleagues, or an evening dinner with classic cocktails.', about_more: 'Read more →', about_video: 'Watch video', hours_kicker: 'Services', hours_note_short: 'Open daily 08:00 – 22:30', amen_wifi: 'Free Wi-Fi', amen_wifi_note: 'for work meetings', tag_terrace: 'Outdoor Terrace', amen_terrace_note: '8 tables', amen_takeaway_note: 'ready in 15–20 min',
  },
};