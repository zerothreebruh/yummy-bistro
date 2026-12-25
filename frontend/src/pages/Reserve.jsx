import { useState } from 'react';
import { api } from '../api';

export function Reserve() {
  const [date, setDate] = useState('');
  const [guests, setGuests] = useState('2');
  const [seating, setSeating] = useState('indoor');
  const [time, setTime] = useState('13:30');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const lang = localStorage.getItem('yummyLang') === 'en' ? 'en' : 'sq';
  const t = (k) => {
    const d = I18N[lang];
    return d && d[k] ? d[k] : k;
  };

  const TIME_SLOTS = [
    { time: '08:30', period: 'Mëngjes' },
    { time: '10:00', period: 'Mëngjes' },
    { time: '12:30', period: 'Drekë' },
    { time: '13:30', period: 'Drekë' },
    { time: '19:30', period: 'Darkë' },
    { time: '21:00', period: 'Darkë' },
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await api.createReservation({
        date,
        time,
        guests: parseInt(guests, 10),
        seating: seating === 'indoor' ? 'Salla' : 'Verandë',
        name,
        phone,
        notes,
      });
      setSuccess(true);
    } catch (err) {
      setError(err.message || 'Shumë kërkesa — provoni pas një minute.');
    } finally {
      setSubmitting(false);
    }
  };

  if (success) return (
    <section className="py-16 sm:py-24 border-b editorial-border">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto">
          <div className="w-16 h-16 rounded-full bg-olive text-cream flex items-center justify-center mx-auto mb-6">
            <svg className="w-8 h-8" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="font-serif text-headline-m sm:text-headline-l font-bold text-bordeaux">{t('res_title')}</h2>
          <p className="text-body-m sm:text-body-l text-charcoal-muted mt-4">{t('res_confirmed')}</p>
          <button onClick={() => setSuccess(false)} className="mt-6 inline-flex items-center gap-2 text-body-m font-bold text-bordeaux hover:underline underline-offset-4">
            {t('res_book_another')} →
          </button>
        </div>
      </div>
    </section>
  );
  return (
    <section id="reservation" className="py-16 sm:py-24 border-b editorial-border">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h1 className="font-serif text-headline-m sm:text-headline-l font-bold text-bordeaux">{t('res_title')}</h1>
          <p className="text-body-m sm:text-body-l text-charcoal-muted mt-3">{t('res_subtitle')}</p>
        </div>
        {error && (
          <div className="mb-6 p-4 bg-bordeaux/10 border border-bordeaux/20 rounded-r-btn text-bordeaux text-label-m">
            {error}
          </div>
        )}
        <form onSubmit={handleSubmit} className="bg-cream-card border-2 editorial-border rounded-r-hero p-6 sm:p-10 card-shadow space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div>
              <label htmlFor="res-date" className="block text-label-m font-bold text-charcoal mb-2">{t('res_label_date')}</label>
              <input id="res-date" type="date" required autoComplete="off" value={date} onChange={(e) => setDate(e.target.value)} className="w-full px-4 py-3 rounded-r-btn bg-cream border editorial-border text-body-m font-semibold text-charcoal focus:outline-none focus:border-bordeaux" />
            </div>
            <div>
              <label htmlFor="res-guests" className="block text-label-m font-bold text-charcoal mb-2">{t('res_label_guests')}</label>
              <select id="res-guests" className="w-full px-4 py-3 rounded-r-btn bg-cream border editorial-border text-body-m font-semibold text-charcoal focus:outline-none focus:border-bordeaux" value={guests} onChange={(e) => setGuests(e.target.value)}>
                <option value="1">{t('guest_1')}</option>
                <option value="2">{t('guest_2')}</option>
                <option value="3">{t('guest_3')}</option>
                <option value="4">{t('guest_4')}</option>
                <option value="5">{t('guest_5')}</option>
                <option value="6">{t('guest_6')}</option>
                <option value="8+">{t('guest_8')}</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <span id="label-seating" className="block text-label-m font-bold text-charcoal mb-2">{t('res_label_seating')}</span>
              <div role="group" aria-labelledby="label-seating" className="grid grid-cols-2 gap-2.5">
                <button type="button" onClick={() => setSeating('indoor')} className={`py-3 px-3 rounded-r-btn border-2 ${seating === 'indoor' ? 'border-bordeaux bg-bordeaux text-cream' : 'border editorial-border bg-cream text-charcoal hover:border-bordeadow'}`}>{t('res_seat_indoor')}</button>
                <button type="button" onClick={() => setSeating('terrace')} className={`py-3 px-3 rounded-r-btn border-2 ${seating === 'terrace' ? 'border-bordeaux bg-bordeaux text-cream' : 'border editorial-border bg-cream text-charcoal hover:border-bordeadow'}`}>{t('res_seat_terrace')}</button>
              </div>
            </div>
          </div>
          <div>
            <span id="label-time" className="block text-label-m font-bold text-charcoal mb-2.5">{t('res_label_time')}</span>
            <div role="group" aria-labelledby="label-time" className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {TIME_SLOTS.map((slot) => (
                <button key={slot.time} type="button" onClick={() => setTime(slot.time)} className={`py-3 rounded-r-btn border editorial-border text-body-m font-semibold text-charcoal ${time === slot.time ? 'bg-bordeaux text-cream border-bordeadow' : 'bg-cream text-charcoal border editorial-border hover:border-bordeadow'}`}>
                  {slot.time}
                </button>
              ))}
            </div>
            <input type="hidden" id="res-time" value={time} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-2 border-t editorial-border">
            <div>
              <label htmlFor="res-name" className="block text-label-m font-bold text-charcoal mb-2">{t('res_label_name')}</label>
              <input id="res-name" type="text" maxLength="100" required autoComplete="name" placeholder="p.sh. Arben Hoxha" value={name} onChange={(e) => setName(e.target.value)} className="w-full px-4 py-3 rounded-r-btn bg-cream border editorial-border text-body-m text-charcoal focus:outline-none focus:border-bordeaux" />
            </div>
            <div>
              <label htmlFor="res-phone" className="block text-label-m font-bold text-charcoal mb-2">{t('res_label_phone')}</label>
              <input id="res-phone" type="tel" maxLength="25" required autoComplete="tel" placeholder="+355 68 4888093" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-4 py-3 rounded-r-btn bg-cream border editorial-border text-body-m text-charcoal focus:outline-none focus:border-bordeaux" />
            </div>
            <div>
              <label htmlFor="res-notes" className="block text-label-m font-bold text-charcoal mb-2">{t('res_label_notes')}</label>
              <input id="res-notes" type="text" maxLength="500" placeholder="Tavolinë e qetë, alergji, etj." value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full px-4 py-3 rounded-r-btn bg-cream border editorial-border text-body-m text-charcoal focus:outline-none focus:border-bordeaux" />
            </div>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2 border-t editorial-border">
            <div>
              <p className="text-label-m text-charcoal-muted">{t('res_note_footer')}</p>
              <p className="text-label-m text-charcoal-muted mt-1">
                <a href={`https://wa.me/355684888093?text=${encodeURIComponent(t('wa_text'))}`} target="_blank" rel="noopener" className="font-bold text-bordeaux underline underline-offset-2">{t('res_whatsapp')}</a>
              </p>
            </div>
            <button type="submit" disabled={submitting} className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-bordeaux hover:bg-bordeadow-dark text-cream px-8 py-4 rounded-r-btn text-body-m sm:text-body-l font-bold transition-colors shadow-lg shadow-bordeadow/20 ${submitting ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer active:scale-[0.97]'}`}>
              {submitting ? 'Duke dërguar…' : t('res_submit')}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}

const I18N = {
  sq: {
    res_title: 'Rezervo Tavolinën Tënde', res_subtitle: 'Zgjidh datën, orarin, numrin e personave dhe ambientin. Kërkesën e konfirmojmë me telefon.', res_label_date: 'Data', res_label_guests: 'Persona', res_label_seating: 'Preferenca e Ambientit', res_label_time: 'Orari', res_label_name: 'Emri & Mbiemri', res_label_phone: 'Numri i Telefonit', res_label_notes: 'Shënime (Opsionale)', res_seat_indoor: 'Salla Business-Casual', res_seat_terrace: 'Verandë (Jashtë)', res_note_footer: 'Pa pagesë paraprake · ju konfirmojmë me telefon.', res_whatsapp: 'ose shkruani në WhatsApp', res_submit: 'Dërgo kërkesën', res_confirmed: 'Rezervimi juaj është konfirmuar!', res_book_another: 'Rezervo një tjetër', wa_text: 'Përshëndetje! Dëshiroj të rezervoj një tavolinë.', guest_1: '1 Person', guest_2: '2 Persona', guest_3: '3 Persona', guest_4: '4 Persona', guest_5: '5 Persona', guest_6: '6 Persona', guest_8: '8+ Persona (Grup / Biznes)',
  },
  en: {
    res_title: 'Reserve Your Table', res_subtitle: 'Pick a date, time, party size and seating. We confirm your request by phone.', res_label_date: 'Date', res_label_guests: 'Guests', res_label_seating: 'Seating Preference', res_label_time: 'Time', res_label_name: 'Full Name', res_label_phone: 'Phone Number', res_label_notes: 'Special Notes (Optional)', res_seat_indoor: 'Business-Casual Dining Room', res_seat_terrace: 'Outdoor Terrace', res_note_footer: 'No prepayment · we confirm by phone.', res_whatsapp: 'or message us on WhatsApp', res_submit: 'Send request', res_confirmed: 'Your reservation is confirmed!', res_book_another: 'Book another table', wa_text: 'Hello! I would like to book a table.', guest_1: '1 guest', guest_2: '2 guests', guest_3: '3 guests', guest_4: '4 guests', guest_5: '5 guests', guest_6: '6 guests', guest_8: '8+ guests (Group / Event)',
  },
};
