import { Routes, Route, useLocation, Navigate } from 'react-router-dom';
import React, { useState, useEffect } from 'react';
import { computeCanonicalUrl, setCanonicalTag } from './utils/canonical';
import Header from './components/Header';
import Footer from './components/Footer';
import FloatingCartBar from './components/FloatingCartBar';
import CartDrawer from './components/CartDrawer';
import ImageLightboxModal from './components/ImageLightboxModal';
import Home from './pages/Home';
import Shop from './pages/Shop';
import Product from './pages/Product';
import Cart from './pages/Cart';
import Login from './pages/Login';
import Checkout from './pages/Checkout';
import Payment from './pages/Payment';
import Dashboard from './pages/Dashboard';
import About from './pages/About';
import Contact from './pages/Contact';
import Category from './pages/Category';
import Brands from './pages/Brands';
import Deals from './pages/Deals';
import Wishlist from './pages/Wishlist';
import TrackOrder from './pages/TrackOrder';
import OrderSuccess from './pages/OrderSuccess';
import Invoice from './pages/Invoice';
import Terms from './pages/Terms';
import Privacy from './pages/Privacy';
import Shipping from './pages/Shipping';
import ReturnPolicy from './pages/ReturnPolicy';
import Blogs from './pages/Blogs';
import BlogDetails from './pages/BlogDetails';

const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    setTimeout(() => {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    }, 10);
  }, [pathname]);
  return null;
};

// Delivery Portal Pages
import DeliveryLogin from './pages/delivery/Login';
import DeliveryDashboard from './pages/delivery/Dashboard';
import DeliveryOrderDetails from './pages/delivery/OrderDetails';

// Blog Admin Portal Pages
import BlogAdminLogin from './pages/blog-admin/Login';
import BlogAdminDashboard from './pages/blog-admin/Dashboard';

function App() {

  const [isPreloading, setIsPreloading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsPreloading(false);
    }, 1500);
    return () => clearTimeout(timer);
  }, []);



  const location = useLocation();
  const isHideHeaderFooter = location.pathname.startsWith('/delivery') || location.pathname.startsWith('/blogs/admin');

  // Persistent referral attribution from URL params
  useEffect(() => {
    try {
      const urlParams = new URLSearchParams(window.location.search || location.search);
      let refParam = urlParams.get('ref') || urlParams.get('referral');
      if (!refParam && window.location.hash.includes('?')) {
        const hashParams = new URLSearchParams(window.location.hash.split('?')[1]);
        refParam = hashParams.get('ref') || hashParams.get('referral');
      }
      if (refParam && refParam.trim()) {
        const cleanCode = refParam.trim().toUpperCase();
        localStorage.setItem('yogisfarm_referral_code', cleanCode);
      }
    } catch (e) {
      console.warn('Failed to persist referral code from URL:', e);
    }
  }, [location.search, location.hash]);

  // Automatic Canonical URL & Google Analytics tracking on route navigation
  useEffect(() => {
    // Automatically set canonical tag for any route/page
    const canonicalUrl = computeCanonicalUrl(location.pathname);
    setCanonicalTag(canonicalUrl);

    if (typeof window.gtag === 'function') {
      window.gtag('config', 'G-RYKZJ1778Q', {
        page_path: location.pathname + location.search
      });
    }
  }, [location.pathname, location.search]);

  return (
    <>
      {isPreloading && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', backgroundColor: '#fff', zIndex: 99999999, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          <img src="/assets/imgs/theme/loader.gif" alt="Loading YogisFarms..." style={{ width: '150px' }} />
        </div>
      )}

      {!isHideHeaderFooter && <Header />}
      <ScrollToTop />
      <main className="main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/shop/:categorySlug" element={<Shop />} />
          <Route path="/product/:slug" element={<Product />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/login" element={<Login />} />
          <Route path="/login/" element={<Login />} />
          <Route path="/refer-and-earn" element={<Navigate to="/dashboard?tab=refer" replace />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/payment" element={<Payment />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/about-us" element={<About />} />
          <Route path="/contact-us" element={<Contact />} />
          <Route path="/category" element={<Category />} />
          <Route path="/brands" element={<Brands />} />
          <Route path="/deals" element={<Deals />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/shipping" element={<Shipping />} />
          <Route path="/return-policy" element={<ReturnPolicy />} />
          <Route path="/blogs" element={<Blogs />} />
          <Route path="/blogs/:id" element={<BlogDetails />} />
          <Route path="/blog/:id" element={<BlogDetails />} />
          <Route path="/blog" element={<Navigate to="/blogs" replace />} />

          {/* Blog Admin Portal Routes */}
          <Route path="/blogs/admin" element={<Navigate to="/blogs/admin/login" replace />} />
          <Route path="/blogs/admin/login" element={<BlogAdminLogin />} />
          <Route path="/blogs/admin/dashboard" element={<BlogAdminDashboard />} />

          <Route path="/wishlist" element={<Wishlist />} />
          <Route path="/track-order" element={<TrackOrder />} />
          <Route path="/order-success/:orderNumber" element={<OrderSuccess />} />
          <Route path="/invoice/:orderNumber" element={<Invoice />} />
          <Route path="/invoice" element={<Invoice />} />
          
          {/* Delivery Portal Routes */}
          <Route path="/delivery" element={<Navigate to="/delivery/login" />} />
          <Route path="/delivery/login" element={<DeliveryLogin />} />
          <Route path="/delivery/dashboard" element={<DeliveryDashboard />} />
          <Route path="/delivery/order/:id" element={<DeliveryOrderDetails />} />
        </Routes>
      </main>
      {!isHideHeaderFooter && <Footer />}
      {!isHideHeaderFooter && <FloatingCartBar />}
      {!isHideHeaderFooter && <CartDrawer />}
      <ImageLightboxModal />
    </>
  );
}

export default App;
