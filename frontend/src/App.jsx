import { useState } from 'react';
import { CartProvider, useCart } from './context/CartContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { OrderDrawer } from './components/OrderDrawer';
import { Home } from './pages/Home';
import { Menu } from './pages/Menu';
import { About } from './pages/About';
import { Reserve } from './pages/Reserve';
import { Order } from './pages/Order';
import { OrderStatus } from './pages/OrderStatus';

function Router() {
  const [path, setPath] = useState(window.location.pathname || '/');
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <CartProvider>
      <Navbar activePath={path} setActivePath={setPath} />
      <main id="main" className="flex-grow min-h-screen">
        {path === '/' && <Home />}
        {path === '/menu' && <Menu />}
        {path === '/about' && <About />}
        {path === '/reserve' && <Reserve />}
        {path === '/order' && <Order />}
        {path === '/order/status' && <OrderStatus />}
        {!path || path === '/' ? null : <div className="text-center py-20 text-charcoal-muted">Page not found</div>}
      </main>
      <Footer setActivePath={setPath} />
      <OrderDrawer isOpen={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </CartProvider>
  );
}

export default Router;