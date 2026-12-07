import React from 'react';
import { ShoppingBag } from 'lucide-react';
import './Header.css';

export default function Header({
  currentView,
  isOverHero,
  isOverGreen,
  cartCount,
  onNavigateSection,
  onOpenShop,
  onOpenCart,
}) {
  const themeClass =
    currentView === 'shop'
      ? 'header--light'
      : isOverHero
      ? 'header--hero'
      : isOverGreen
      ? 'header--green'
      : 'header--light';

  return (
    <header className={`site-header ${themeClass}`}>
      <div className="site-header__inner">
        <button
          type="button"
          className="site-header__logo"
          onClick={() => onNavigateSection('hero')}
          aria-label="OFFLOW 홈으로 이동"
        >
          <span className="offlow-logo-wrap site-header__logo-box">
            <img
              src="/OFFLOW_Logo.png.png"
              alt="OFFLOW 공식 로고"
              className="offlow-logo-img"
            />
          </span>
        </button>

        <nav className="site-header__nav" aria-label="주 메뉴">
          <button
            type="button"
            className="site-header__link"
            onClick={() => onNavigateSection('flowroll')}
          >
            FLOWROLL
          </button>
          <span className="site-header__sep" aria-hidden="true">|</span>
          <button
            type="button"
            className="site-header__link"
            onClick={() => onNavigateSection('offlock')}
          >
            OFFLOCK
          </button>
          <span className="site-header__sep" aria-hidden="true">|</span>
          <button
            type="button"
            className="site-header__link"
            onClick={() => onNavigateSection('brand')}
          >
            브랜드 소개
          </button>
          <span className="site-header__sep" aria-hidden="true">|</span>
          <button
            type="button"
            className={`site-header__link ${currentView === 'shop' ? 'is-active' : ''}`}
            onClick={() => onOpenShop('flowroll')}
          >
            구매하기
          </button>
          <span className="site-header__sep" aria-hidden="true">|</span>
          <button
            type="button"
            className="site-header__cart"
            onClick={onOpenCart}
            aria-label={`장바구니 열기 (${cartCount}개)`}
          >
            <ShoppingBag size={18} strokeWidth={1.7} />
            {cartCount > 0 && (
              <span className="site-header__cart-badge">{cartCount}</span>
            )}
          </button>
        </nav>
      </div>
    </header>
  );
}
