import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, EllipsisVertical, ShoppingBag } from 'lucide-react';
import Logo from './Logo';
import './Header.css';

const SCROLL_COLLAPSE_Y = 120;

const MENU = [
  { key: 'flowroll', label: 'FLOWROLL', type: 'section' },
  { key: 'offlock', label: 'OFFLOCK', type: 'section' },
  { key: 'brand', label: '브랜드 소개', type: 'section' },
  { key: 'shop', label: '구매하기', type: 'shop' },
];

export default function Header({
  currentView,
  cartCount,
  onNavigateSection,
  onOpenShop,
  onOpenCart,
  onBackMain,
}) {
  const navRef = useRef(null);
  const itemsRef = useRef(null);
  const toggleRef = useRef(null);
  const suppressHover = useRef(false);

  const [scrolled, setScrolled] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [theme, setTheme] = useState('dark'); // colour of the area behind the header
  const [widths, setWidths] = useState({ full: 0, mini: 48 });

  // viewport flag
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 768px)');
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  // measure natural width so the box can animate smoothly (right edge anchored)
  useLayoutEffect(() => {
    const measure = () => {
      if (!itemsRef.current || !toggleRef.current) return;
      setWidths({
        full: itemsRef.current.offsetWidth + toggleRef.current.offsetWidth,
        mini: toggleRef.current.offsetWidth,
      });
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (itemsRef.current) ro.observe(itemsRef.current);
    document.fonts?.ready.then(measure);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [cartCount, isMobile]);

  // scroll state + theme under the header
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      setScrolled(window.scrollY > SCROLL_COLLAPSE_Y);

      const probeY = 40;
      const zones = document.querySelectorAll('[data-nav-theme]');
      let next = null;
      zones.forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.top <= probeY && r.bottom > probeY) next = el.getAttribute('data-nav-theme');
      });
      if (next) setTheme(next);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    // re-evaluate once view content has mounted
    const t = setTimeout(update, 150);
    return () => {
      clearTimeout(t);
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [currentView]);

  // returning to the very top expands automatically
  useEffect(() => {
    if (!scrolled) {
      setHovered(false);
      suppressHover.current = false;
    }
  }, [scrolled]);

  const isOpen = isMobile ? mobileOpen : !scrolled || hovered || focused;

  const closeAfterSelect = useCallback(() => {
    suppressHover.current = true;
    setHovered(false);
    setFocused(false);
    setMobileOpen(false);
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  }, []);

  const handleItem = (item) => {
    if (item.type === 'shop') onOpenShop('flowroll');
    else onNavigateSection(item.key);
    closeAfterSelect();
  };

  const handleEnter = () => {
    if (isMobile || suppressHover.current) return;
    setHovered(true);
  };

  const handleLeave = () => {
    suppressHover.current = false;
    setHovered(false);
  };

  const navStyle =
    !isMobile && widths.full
      ? { width: `${isOpen ? widths.full : widths.mini}px` }
      : undefined;

  return (
    <header className="site-header" data-theme={theme} data-view={currentView}>
      {currentView === 'shop' ? (
        <button type="button" className="site-header__back" onClick={onBackMain}>
          <ArrowLeft size={18} strokeWidth={1.8} />
          <span>메인으로 돌아가기</span>
        </button>
      ) : (
        <button
          type="button"
          className={`site-header__logo ${scrolled ? 'is-hidden' : ''}`}
          onClick={() => onNavigateSection('hero')}
          aria-label="OFFLOW 메인 화면으로 이동"
          aria-hidden={scrolled}
          tabIndex={scrolled ? -1 : 0}
        >
          <Logo alt="OFFLOW" />
        </button>
      )}

      <nav
        ref={navRef}
        className={`site-menu ${isOpen ? 'is-open' : 'is-collapsed'} ${
          scrolled ? 'is-scrolled' : ''
        }`}
        style={navStyle}
        aria-label="주 메뉴"
        onMouseEnter={handleEnter}
        onMouseLeave={handleLeave}
        onFocus={() => !isMobile && setFocused(true)}
        onBlur={(e) => {
          if (!navRef.current?.contains(e.relatedTarget)) setFocused(false);
        }}
      >
        <div ref={itemsRef} className="site-menu__items" aria-hidden={!isOpen}>
          {MENU.map((item, i) => (
            <button
              key={item.key}
              type="button"
              className={`site-menu__link ${
                item.type === 'shop' && currentView === 'shop' ? 'is-active' : ''
              }`}
              style={{ '--i': i }}
              tabIndex={isOpen ? 0 : -1}
              onClick={() => handleItem(item)}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            className="site-menu__cart"
            style={{ '--i': MENU.length }}
            tabIndex={isOpen ? 0 : -1}
            aria-label={`장바구니 열기 (${cartCount}개)`}
            onClick={() => {
              onOpenCart();
              closeAfterSelect();
            }}
          >
            <ShoppingBag size={18} strokeWidth={1.7} />
            {cartCount > 0 && <span className="site-menu__badge">{cartCount}</span>}
          </button>
        </div>

        <button
          ref={toggleRef}
          type="button"
          className="site-menu__toggle"
          aria-label={isOpen ? '메뉴 닫기' : '메뉴 열기'}
          aria-expanded={isOpen}
          onClick={() => {
            if (isMobile) setMobileOpen((v) => !v);
            else {
              suppressHover.current = false;
              setHovered(true);
            }
          }}
        >
          <EllipsisVertical size={22} strokeWidth={2} />
          {!isOpen && cartCount > 0 && <span className="site-menu__dot" />}
        </button>
      </nav>
    </header>
  );
}
