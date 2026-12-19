export function Visit() {
  const lang = localStorage.getItem('yummyLang') === 'en' ? 'en' : 'sq';
  const sq = lang === 'sq';

  return (
    <section className="py-16 sm:py-24 border-b editorial-border">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
          <div>
            <p className="text-label-m font-bold tracking-[0.14em] text-olive">
              {sq ? 'VIZITO' : 'VISIT'}
            </p>
            <h1 className="mt-3 font-serif text-display-s sm:text-display-m font-bold text-bordeaux leading-[1.05]">
              {sq ? 'Rruga Muhamet Gjallosha, përballë Inxhinierisë.' : 'Rruga Muhamet Gjallosha, opposite the Faculty of Engineering.'}
            </h1>
            <p className="mt-5 text-body-l text-charcoal-muted leading-relaxed">
              {sq
                ? 'Dy ambiente në zemër të Tiranës: salla business-casual dhe veranda.'
                : 'Two rooms in the heart of Tirana: a business-casual dining room and a terrace.'}
            </p>
            <dl className="mt-8 space-y-5">
              <div>
                <dt className="text-label-m font-bold text-olive">{sq ? 'Adresa' : 'Address'}</dt>
                <dd className="mt-1 text-body-m text-charcoal">Rruga Muhamet Gjallosha, përballë Inxhinierisë, Tiranë</dd>
              </div>
              <div>
                <dt className="text-label-m font-bold text-olive">{sq ? 'Orari' : 'Hours'}</dt>
                <dd className="mt-1 text-body-m text-charcoal">08:00 - 22:30 · {sq ? 'çdo ditë' : 'every day'}</dd>
              </div>
              <div>
                <dt className="text-label-m font-bold text-olive">{sq ? 'Kontakt' : 'Contact'}</dt>
                <dd className="mt-1 text-body-m text-charcoal">
                  <a className="font-bold text-bordeaux" href="tel:+355684888093">+355 68 488 8093</a>
                </dd>
              </div>
            </dl>
          </div>
          <div className="min-h-[380px] rounded-r-hero border-2 editorial-border overflow-hidden card-shadow bg-cream-card">
            <iframe
              title={sq ? 'Harta e Yummy Bistro' : 'Yummy Bistro map'}
              src="https://www.google.com/maps?q=Rruga%20Muhamet%20Gjallosha%20Tirana&output=embed"
              className="h-full min-h-[380px] w-full border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
