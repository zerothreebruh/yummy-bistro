import { useState } from 'react';
import { useCart } from '../context/CartContext';

export function OrderDrawer({ isOpen, onClose }) {
  const [orderType, setOrderType] = useState('takeaway');
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const { cart, updateCart, clearCart, totalQty } = useCart();

  const itemCount = Object.values(cart).reduce((sum, qty) => sum + qty, 0);

  const isOpenNow = () => {
    const now = new Date();
    const mins = now.getHours() * 60 + now.getMinutes();
    return mins >= 480 && mins < 1350;
  };

  const formatLeke = (num) => {
    try { return num.toLocaleString('sq-AL') + ' L'; } catch { return num.toLocaleString('en-US') + ' L'; }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isOpenNow()) {
      setError('Mbyllur tani — porositë pranohen 08:00–22:30.');
      return;
    }
    if (itemCount === 0) {
      setError('Shporta juaj është bosh.');
      return;
    }
    if (!customerName || !phone) {
      setError('Emri dhe telefoni janë të detyrueshëm.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const items = Object.entries(cart).map(([id, qty]) => ({ id, qty }));
      await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          phone,
          address: orderType === 'delivery' ? address : '',
          orderType,
          items,
        }),
      });
      clearCart();
      onClose();
    } catch (err) {
      setError(err.message || 'Gabim gjatë dërgimit të porosisë.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <>
      <div id="order-drawer-backdrop" className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 transition-opacity duration-200 ease-out" onClick={onClose} />
      <aside id="order-drawer" role="dialog" aria-label="Order Tray" className="fixed top-0 right-0 h-full max-w-md bg-white z-50 shadow-2xl border-l-2 border-bordeaux transform transition-transform duration-300 ease-out w-72 max-w-sm overflow-y-auto border-r rounded-r-lg">
        <div className="p-6 border-b editorial-border flex items-center justify-between bg-cream-card">
          <div>
            <span className="text-label-s font-bold text-olive block">POROSIA JUAJ</span>
            <h2 className="font-serif text-headline-s font-bold text-bordeaux">Porosia Ime</h2>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-r-btn border editorial-border text-charcoal hover:bg-cream-dark cursor-pointer transition-all">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {itemCount === 0 ? (
            <div className="text-center py-10">
              <p className="text-body-m text-charcoal-muted">Shporta juaj është bosh.</p>
              <p className="text-sm text-charcoal-muted mt-1">Shtoni pjata nga menu për të përgatitur porosinë.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {Object.entries(cart).map(([itemId, qty]) => (
                <div key={itemId} className="flex items-center justify-between gap-4 bg-cream-card p-3 rounded-r-card border editorial-border hover:bg-cream-card/80 transition-colors">
                  <div className="flex-1">
                    <p className="text-body-m font-semibold text-charcoal line-clamp line-clamp-line-clamp-1 max-w-32">Dish #{itemId.slice(-6)}</p>
                    <p className="text-label-s text-charcoal-muted">Qty: {qty}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => updateCart(itemId, -1)} className="w-6 h-6 rounded-s-btn hover:bg-white/15 font-bold text-body-m cursor-pointer transition-colors">&minus;</button>
                    <span className="text-label-m font-extrabold tabular-price min-w-[16px] text-center">{qty}</span>
                    <button type="button" onClick={() => updateCart(itemId, 1)} className="w-6 h-6 rounded-s-btn hover:bg-white/15 font-bold text-body-m cursor-pointer transition-colors">&plus;</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="p-6 border-t editorial-border bg-cream-card space-y-4">
          <div className="flex items-center justify-between text-body-m text-charcoal-muted"><span>Koha e përafërt e përgatitjes:</span><span className="font-bold text-olive">15 – 20 min</span></div>
          <div className="flex items-center justify-between text-title-m font-extrabold text-charcoal pt-2 border-t editorial-border"><span>Totali:</span><span className="font-serif text-headline-s text-bordeaux tabular-price">Laskim në kassë</span></div>
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-2 mb-2">
              <button type="button" onClick={() => setOrderType('takeaway')} className={`min-h-11 py-2.5 rounded-r-btn border-2 font-bold text-label-m transition-colors ${orderType === 'takeaway' ? 'bg-olive border-olive text-cream' : 'bg-cream text-charcoal border editorial-border hover:border-olive'}`}>Marrje në Lokal</button>
              <button type="button" onClick={() => setOrderType('delivery')} className={`min-h-11 py-2.5 rounded-r-btn border font-bold text-label-m transition-colors ${orderType === 'delivery' ? 'bg-bordeaux border-bordeaux text-cream' : 'bg-cream text-charcoal border editorial-border hover:border-olive'}`}>Dërgesë</button>
            </div>
            <input id="tray-customer-name" type="text" maxLength="100" autoComplete="name" aria-label="Emri juaj" placeholder="Emri juaj..." value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="w-full px-4 py-2.5 rounded-r-btn bg-cream border editorial-border text-body-m text-charcoal focus:outline-none focus:border-bordeaux" />
            <input id="tray-phone" type="tel" maxLength="25" autoComplete="tel" aria-label="Numri i telefonit" placeholder="Numri i telefonit..." value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-4 py-2.5 rounded-r-btn bg-cream border editorial-border text-body-m text-charcoal focus:outline-none focus:border-bordeaux" />
            {orderType === 'delivery' && (
              <input id="tray-address" type="text" maxLength="200" aria-label="Adresa për dërgesë" placeholder="Adresa për dërgesë..." value={address} onChange={(e) => setAddress(e.target.value)} className="w-full px-4 py-2.5 rounded-r-btn bg-cream border editorial-border text-body-m text-charcoal focus:outline-none focus:border-bordeaux" />
            )}
            {error && <p className="text-label-m font-semibold text-bordeaux bg-bordeaux/10 border editorial-border rounded-r-btn px-3 py-2 mb-2">{error}</p>}
            {!isOpenNow() && <p className="text-label-m font-semibold text-bordeaux bg-bordeaux/10 border editorial-border rounded-r-btn px-3 py-2 mb-2">Mbyllur tani — porositë pranohen 08:00–22:30. Do të hapim në 08:00.</p>}
            <button id="submit-tray-btn" type="button" onClick={handleSubmit} disabled={submitting || itemCount === 0 || !isOpenNow() || !customerName || !phone} className={`w-full py-3.5 rounded-r-btn font-bold text-body-m transition-colors shadow-md cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed mt-2 ${submitting || itemCount === 0 || !isOpenNow() || !customerName || !phone ? 'bg-bordeaux disabled:opacity-40 text-cream' : 'bg-bordeaux hover:bg-bordeaux-dark text-cream'}`}>{submitting ? 'Duke dërguar…' : 'Dërgo Porosinë'}</button>
          </div>
        </div>
      </aside>
    </>
  );
}