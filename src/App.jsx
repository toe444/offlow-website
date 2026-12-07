import React, { useEffect, useState } from 'react';
import Header from './components/Header';
import HeroSection from './components/HeroSection';
import FlowrollSection from './components/FlowrollSection';
import OfflockSection from './components/OfflockSection';
import BrandSection from './components/BrandSection';
import FooterSection from './components/FooterSection';
import ProductPage from './components/ProductPage';
import CartDrawer from './components/CartDrawer';
import InfoModal from './components/InfoModal';

export default function App() {
  const [currentView, setCurrentView] = useState('main'); // 'main' | 'shop'
  const [shopTab, setShopTab] = useState('flowroll'); // 'flowroll' | 'offlock'
  const [cartOpen, setCartOpen] = useState(false);
  const [modalKey, setModalKey] = useState(null);
  const [cartItems, setCartItems] = useState([]);

  const [isOverHero, setIsOverHero] = useState(true);
  const [isOverGreen, setIsOverGreen] = useState(false);

  useEffect(() => {
    if (currentView !== 'main') {
      setIsOverHero(false);
      setIsOverGreen(false);
      return;
    }

    const onScroll = () => {
      const heroEl = document.getElementById('hero');
      const offlockEl = document.getElementById('offlock');
      const headerMid = 40;

      if (heroEl) {
        const r = heroEl.getBoundingClientRect();
        setIsOverHero(r.bottom > headerMid + 40);
      }
      if (offlockEl) {
        const r = offlockEl.getBoundingClientRect();
        setIsOverGreen(r.top <= headerMid && r.bottom >= headerMid);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [currentView]);

  const navigateToSection = (sectionId) => {
    if (currentView !== 'main') {
      setCurrentView('main');
      setTimeout(() => {
        const target = document.getElementById(sectionId);
        if (target) {
          target.scrollIntoView({ behavior: 'smooth' });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }, 60);
      return;
    }

    if (sectionId === 'hero') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const el = document.getElementById(sectionId);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const openShop = (tab = 'flowroll') => {
    setShopTab(tab);
    setCurrentView('shop');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleAddToCart = (newItem) => {
    setCartItems((prev) => {
      const existing = prev.find((i) => i.id === newItem.id);
      if (existing) {
        return prev.map((i) =>
          i.id === newItem.id
            ? { ...i, quantity: i.quantity + newItem.quantity }
            : i
        );
      }
      return [...prev, newItem];
    });
    setCartOpen(true);
  };

  const handleUpdateQty = (id, qty) => {
    if (qty <= 0) {
      setCartItems((prev) => prev.filter((i) => i.id !== id));
      return;
    }
    setCartItems((prev) =>
      prev.map((i) => (i.id === id ? { ...i, quantity: qty } : i))
    );
  };

  const totalCount = cartItems.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <>
      <Header
        currentView={currentView}
        isOverHero={isOverHero}
        isOverGreen={isOverGreen}
        cartCount={totalCount}
        onNavigateSection={navigateToSection}
        onOpenShop={openShop}
        onOpenCart={() => setCartOpen(true)}
      />

      {currentView === 'main' ? (
        <main>
          <HeroSection onExploreClick={() => navigateToSection('flowroll')} />
          <FlowrollSection onOpenProduct={(tab) => openShop(tab)} />
          <div
            style={{
              height: '96px',
              background: 'linear-gradient(180deg, #faedd8 0%, #216a50 100%)',
            }}
            aria-hidden="true"
          />
          <OfflockSection onOpenProduct={(tab) => openShop(tab)} />
          <div
            style={{
              height: '96px',
              background: 'linear-gradient(180deg, #216a50 0%, #faedd8 100%)',
            }}
            aria-hidden="true"
          />
          <BrandSection />
          <FooterSection
            onNavigateSection={navigateToSection}
            onOpenShop={openShop}
            onOpenModal={(key) => setModalKey(key)}
          />
        </main>
      ) : (
        <>
          <ProductPage
            activeTab={shopTab}
            onSwitchTab={setShopTab}
            onBackMain={() => navigateToSection('hero')}
            onAddToCart={handleAddToCart}
            onGoExperience={() => navigateToSection('offlock')}
          />
          <FooterSection
            onNavigateSection={navigateToSection}
            onOpenShop={openShop}
            onOpenModal={(key) => setModalKey(key)}
          />
        </>
      )}

      <CartDrawer
        open={cartOpen}
        items={cartItems}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemove={(id) =>
          setCartItems((prev) => prev.filter((i) => i.id !== id))
        }
        onClear={() => setCartItems([])}
      />

      <InfoModal modalKey={modalKey} onClose={() => setModalKey(null)} />
    </>
  );
}
