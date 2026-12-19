import { useEffect, useState } from 'react';
import { CartProvider } from './context/CartContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { OrderDrawer } from './components/OrderDrawer';
import { Menu } from './pages/Menu';
import { About } from './pages/About';
import { Reserve } from './pages/Reserve';
import { Order } from './pages/Order';
import { OrderStatus } from './pages/OrderStatus';
import { Visit } from './pages/Visit';

function Router() {
  const [path, setPath] = useState(window.location.pathname || '/');
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    const handlePopState = () => setPath(window.location.pathname || '/');
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = (nextPath) => {
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setPath(nextPath);
    setDrawerOpen(false);
  };

  return (
    <CartProvider>
      <Navbar activePath={path} setActivePath={navigate} openOrderDrawer={() => setDrawerOpen(true)} />
      <main id="main" className="flex-grow min-h-screen">
        {path === '/' && <About />}
        {path === '/about' && <About />}
        {path === '/menu' && <Menu />}
        {path === '/reserve' && <Reserve />}
        {path === '/order' && <Order />}
        {path === '/order/status' && <OrderStatus />}
        {path === '/visit' && <Visit />}
        {!['/', '/about', '/menu', '/reserve', '/order', '/order/status', '/visit'].includes(path) &&
          <div className="text-center py-20 text-charcoal-muted">Page not found</div>}
      </main>
      <Footer setActivePath={navigate} />
      <OrderDrawer isOpen={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </CartProvider>
  );
}

export default Router;