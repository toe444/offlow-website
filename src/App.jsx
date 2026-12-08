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
import PixelTransition from './components/PixelTransition';
import {
  destroySmoothScroll,
  initSmoothScroll,
  scrollToSection,
} from './utils/smoothScroll';

export default function App() {
  const [currentView, setCurrentView] = useState('main'); // 'main' | 'shop'
  const [shopTab, setShopTab] = useState('flowroll'); // 'flowroll' | 'offlock'
  const [cartOpen, setCartOpen] = useState(false);
  const [modalKey, setModalKey] = useState(null);
  const [cartItems, setCartItems] = useState([]);

  // one smooth-scroll engine for the whole app
  useEffect(() => {
    initSmoothScroll();
    return () => destroySmoothScroll();
  }, []);

  const navigateToSection = (sectionId) => {
    if (currentView !== 'main') {
      setCurrentView('main');
      // wait for the main view to mount, then jump (no animation across views)
      requestAnimationFrame(() =>
        requestAnimationFrame(() => scrollToSection(sectionId, { immediate: true }))
      );
      return;
    }
    scrollToSection(sectionId);
  };

  const openShop = (tab = 'flowroll') => {
    setShopTab(tab);
    setCurrentView('shop');
    requestAnimationFrame(() => scrollToSection('top', { immediate: true }));
  };

  const handleAddToCart = (newItem) => {
    setCartItems((prev) => {
      const existing = prev.find((i) => i.id === newItem.id);
      if (existing) {
        return prev.map((i) =>
          i.id === newItem.id ? { ...i, quantity: i.quantity + newItem.quantity } : i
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
    setCartItems((prev) => prev.map((i) => (i.id === id ? { ...i, quantity: qty } : i)));
  };

  const totalCount = cartItems.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <>
      <Header
        currentView={currentView}
        cartCount={totalCount}
        onNavigateSection={navigateToSection}
        onOpenShop={openShop}
        onOpenCart={() => setCartOpen(true)}
        onBackMain={() => navigateToSection('hero')}
      />

      {currentView === 'main' ? (
        <main>
          <HeroSection onExploreClick={() => navigateToSection('flowroll')} />
          <FlowrollSection onOpenProduct={(tab) => openShop(tab)} />
          <PixelTransition
            from="#faedd8"
            to="#216a50"
            topTheme="light"
            bottomTheme="dark"
            seed={11}
          />
          <OfflockSection onOpenProduct={(tab) => openShop(tab)} />
          <PixelTransition
            from="#216a50"
            to="#faedd8"
            topTheme="dark"
            bottomTheme="light"
            seed={23}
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
        onRemove={(id) => setCartItems((prev) => prev.filter((i) => i.id !== id))}
        onClear={() => setCartItems([])}
      />

      <InfoModal modalKey={modalKey} onClose={() => setModalKey(null)} />
    </>
  );
}
