import { useState } from 'react';
import { api } from '../api';

export function OrderStatus() {
  const [orderId, setOrderId] = useState('');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [order, setOrder] = useState(null);
  const [error, setError] = useState(null);

  const lang = localStorage.getItem('yummyLang') === 'en' ? 'en' : 'sq';
  const t = (k) => {
    const d = I18N[lang];
    return d && d[k] ? d[k] : k;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setOrder(null);
    setSubmitting(true);
    try {
      const data = await api.getOrderStatus(parseInt(orderId, 10), phone);
      setOrder(data.order);
    } catch (err) {
      setError(err.message || t('order_not_found'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="py-16 sm:py-24 border-b editorial-border">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="font-serif text-headline-m sm:text-headline-l font-bold text-bordeaux">{t('track_title')}</h2>
          <p className="text-body-m sm:text-body-l text-charcoal-muted mt-2">{t('track_intro')}</p>
        </div>

        {error && (
          <div className="mt-6 p-4 bg-bordeaux/10 border border-bordeaux/20 rounded-r-btn text-bordeaux text-label-m">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 bg-cream-card border editorial-border rounded-r-card p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="track-id" className="block text-label-m font-bold text-charcoal mb-2">{t('track_id_label')}</label>
              <input id="track-id" type="text" required value={orderId} onChange={(e) => setOrderId(e.target.value)} className="w-full px-4 py-3 rounded-r-btn bg-cream border editorial-border text-body-m text-charcoal focus:outline-none focus:border-bordeaux" />
            </div>
            <div>
              <label htmlFor="track-phone" className="block text-label-m font-bold text-charcoal mb-2">{t('track_phone_label')}</label>
              <input id="track-phone" type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-4 py-3 rounded-r-btn bg-cream border editorial-border text-body-m text-charcoal focus:outline-none focus:border-bordeaux" />
            </div>
          </div>
          <button type="submit" disabled={submitting} className="mt-4 w-full py-3.5 rounded-r-btn bg-bordeaux hover:bg-bordeaux-dark text-cream font-bold text-body-m transition-colors shadow-md cursor-pointer disabled:opacity-40">
            {submitting ? 'Duke kërkuar…' : t('track_submit')}
          </button>
          <button type="button" onClick={() => { setOrder(null); setError(null); }} className="mt-3 w-full py-2.5 rounded-r-btn border editorial-border text-charcoal font-semibold transition-colors hover:bg-cream-dark cursor-pointer">
            {t('track_refresh')}
          </button>
        </form>

        {order && (
          <div className="mt-8 bg-cream-card border editorial-border rounded-r-card p-6">
            <h3 className="font-serif text-title-l font-bold text-bordeaux mb-4">{t('order_details')} #{order.id}</h3>
            <div className="space-y-3 text-body-m">
              <div className="flex justify-between"><span>{t('order_status')}:</span> <span className="font-bold text-olive">{order.status}</span></div>
              <div className="flex justify-between"><span>{t('order_total')}:</span> <span className="font-serif text-headline-s text-bordeaux">{order.total} L</span></div>
              <div className="flex justify-between"><span>{t('order_type')}:</span> <span>{order.orderType}</span></div>
              <div className="flex justify-between"><span>{t('order_created')}:</span> <span>{order.createdAt}</span></div>
            </div>
            <div className="mt-4 border-t editorial-border pt-4">
              <h4 className="text-label-m font-bold text-charcoal mb-3">{t('order_items')}</h4>
              <ul className="space-y-2">
                {order.items.map((item, idx) => (
                  <li key={idx} className="flex justify-between text-body-m text-charcoal">
                    <span>{item.name}</span>
                    <span className="font-semibold">{item.qty}×</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

const I18N = {
  sq: {
    track_title: 'Ku është porosia ime?', track_intro: 'Shkruaj numrin e porosisë dhe telefonin që dhatë. Të dyja duhen — nuk shfaqim porosi pa to.', track_id_label: 'Numri i porosisë', track_phone_label: 'Numri i telefonit', track_submit: 'Ndiq porosinë', track_refresh: 'Rifresko', order_not_found: 'Porosia nuk u gjet. Kontrolloni numrin dhe telefonin.', order_details: 'Detajet e porosisë', order_status: 'Statusi', order_total: 'Totali', order_type: 'Lloji', order_created: 'Kreu në', order_items: 'Pjatët',
  },
  en: {
    track_title: 'Where is my order?', track_intro: 'Enter the order number and the phone number you gave. Both are needed — we do not show orders without them.', track_id_label: 'Order number', track_phone_label: 'Phone number', track_submit: 'Track order', track_refresh: 'Refresh', order_not_found: 'Order not found. Check the number and phone.', order_details: 'Order details', order_status: 'Status', order_total: 'Total', order_type: 'Type', order_created: 'Created at', order_items: 'Items',
  },
};