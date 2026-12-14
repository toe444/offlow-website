import React, { useEffect, useRef, useState } from 'react';
import { BRAND_COLORS, LIFESTYLE_SCENES } from '../data/content';
import Logo from './Logo';
import './BrandSection.css';

const STORY_LINES = [
  'OFFLOW는 현대인의 디지털 사용 습관과 수면 환경에 대한 관심에서 시작된 브랜드입니다.',
  '기술적인 기능을 갖추면서도 일상에 자연스럽게 어우러지는 제품을 만들기 위해 형태와 색상, 소재, 사용 방식까지 함께 고민합니다.',
  '디지털 사용 제한과 수면 환경 조절을 하나의 경험으로 연결하며 기술이 일상 속 휴식에 자연스럽게 스며드는 방식을 제안합니다.',
];

export default function BrandSection() {
  const storyRef = useRef(null);
  const visualRef = useRef(null);
  const storyFrameRef = useRef(null);
  const stripRef = useRef(null);
  const [storyVisible, setStoryVisible] = useState(false);
  const [stripInView, setStripInView] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const stripMotionRef = useRef({
    pos: 0,
    vel: 0,
    dragging: false,
    startX: 0,
    lastX: 0,
    startPos: 0,
    moved: 0,
  });

  useEffect(() => {
    const el = storyRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setStoryVisible(true);
      },
      { threshold: 0.2 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Only auto-scroll the lifestyle strip when it is actually in the viewport
  useEffect(() => {
    const el = stripRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => setStripInView(entry.isIntersecting),
      { threshold: 0.05 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Scroll-linked square frame radius morph: large top-rounded arch -> crisp 0px square at section center
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      if (!storyRef.current) return;
      const rect = storyRef.current.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      if (rect.bottom < 0 || rect.top > vh * 1.2) return;

      if (visualRef.current) {
        const y = Math.max(-40, Math.min(40, rect.top * -0.05));
        visualRef.current.style.transform = `translateY(${y}px)`;
      }
      if (storyFrameRef.current) {
        // 0 when entering from bottom, 1 when section reaches top/center of viewport
        const progress = Math.max(0, Math.min(1, (vh * 0.85 - rect.top) / (vh * 0.85)));
        const maxRadius = Math.min(220, storyFrameRef.current.clientWidth * 0.45);
        const r = Math.round(maxRadius * (1 - progress));
        storyFrameRef.current.style.borderRadius = `${r}px ${r}px 0px 0px`;
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  // Continuous seamless infinite flow with smooth inertia (never stops on click)
  useEffect(() => {
    const el = stripRef.current;
    if (!el || !stripInView) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const st = stripMotionRef.current;
    st.pos = el.scrollLeft;

    let raf = 0;
    const tick = () => {
      const half = el.scrollWidth / 2;
      if (half > 0) {
        if (!st.dragging) {
          // Smooth inertia decay + continuous forward flow
          st.vel *= 0.93;
          if (Math.abs(st.vel) < 0.02) st.vel = 0;
          st.pos += 0.72 + st.vel;
        }
        if (st.pos >= half) st.pos -= half;
        if (st.pos < 0) st.pos += half;
        el.scrollLeft = st.pos;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [stripInView]);

  const onStripPointerDown = (e) => {
    const el = stripRef.current;
    if (!el) return;
    const st = stripMotionRef.current;
    st.dragging = true;
    st.startX = e.clientX;
    st.lastX = e.clientX;
    st.startPos = st.pos;
    st.moved = 0;
    st.vel = 0;
    setIsDragging(true);
    el.setPointerCapture?.(e.pointerId);
  };

  const onStripPointerMove = (e) => {
    const el = stripRef.current;
    const st = stripMotionRef.current;
    if (!st.dragging || !el) return;
    const dxTotal = e.clientX - st.startX;
    const dxStep = e.clientX - st.lastX;
    st.lastX = e.clientX;
    st.moved = Math.max(st.moved, Math.abs(dxTotal));

    const half = el.scrollWidth / 2;
    let nextPos = st.startPos - dxTotal * 1.15;
    if (half > 0) {
      nextPos = ((nextPos % half) + half) % half;
    }
    st.pos = nextPos;
    st.vel = -dxStep * 0.65;
    el.scrollLeft = st.pos;
  };

  const stopDragging = (e) => {
    const el = stripRef.current;
    const st = stripMotionRef.current;
    if (!st.dragging) return;
    st.dragging = false;
    setIsDragging(false);
    if (el && e?.pointerId !== undefined && el.hasPointerCapture?.(e.pointerId)) {
      el.releasePointerCapture(e.pointerId);
    }
    // Gentle smooth glide forward when clicked without dragging
    if (st.moved < 6) {
      st.vel += 9.5;
    }
  };

  return (
    <section id="brand" className="brand-section" data-nav-theme="light">
      {/* Brand Story */}
      <div ref={storyRef} className="brand-block brand-story">
        <div className="brand-grid">
          <div className="brand-story__copy">
            <p className="eyebrow brand-eyebrow">BRAND STORY</p>
            <h2 className="brand-story__title">디지털 시대의 아날로그 휴식</h2>

            <div className="brand-story__lines">
              {STORY_LINES.map((line, i) => (
                <p
                  key={i}
                  className={`brand-story__line ${storyVisible ? 'is-visible' : ''}`}
                  style={{ transitionDelay: `${i * 110}ms` }}
                >
                  {line}
                </p>
              ))}
            </div>
          </div>

          <div ref={visualRef} className="brand-story__visual">
            <div ref={storyFrameRef} className="brand-story__frame">
              <img src="/FLOWROLL.png" alt="따뜻한 분위기의 FLOWROLL" className="brand-story__img" />
              <span className="brand-story__caption">
                Warm bedroom mood · 추후 라이프스타일 사진 교체 가능 영역
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Brand Lifestyle (horizontal film strip) */}
      <div className="brand-block brand-lifestyle">
        <div className="brand-lifestyle__head">
          <p className="eyebrow brand-eyebrow">BRAND LIFESTYLE</p>
          <h2 className="brand-title">디지털 웰니스, 일상 속 건강한 균형</h2>
          <p className="brand-lead">
            OFFLOW는 기술을 멀리하기보다 건강하게 사용하는 방식에 주목합니다.
            <br />
            스마트폰 사용을 자연스럽게 줄이고 충분한 휴식을 취할 수 있도록, 기술과 디자인을 통해 균형 잡힌 일상을 제안합니다.
          </p>
        </div>

        <div className="lifestyle-stage">
          <div
            ref={stripRef}
            className={`lifestyle-strip ${isDragging ? 'is-dragging' : ''}`}
            aria-label="라이프스타일 이미지 스트립 (드래그 또는 클릭으로 부드럽게 탐색)"
            onPointerDown={onStripPointerDown}
            onPointerMove={onStripPointerMove}
            onPointerUp={stopDragging}
            onPointerCancel={stopDragging}
          >
            {[...LIFESTYLE_SCENES, ...LIFESTYLE_SCENES].map((scene, idx) => (
              <figure key={`${scene.id}-${idx}`} className="lifestyle-card">
                <div
                  className="lifestyle-card__media"
                  style={{ backgroundColor: scene.tone, color: scene.accent }}
                >
                  {scene.image ? (
                    <img src={scene.image} alt={scene.sceneLabel} draggable="false" />
                  ) : (
                    <span className="lifestyle-card__placeholder">{scene.sceneLabel}</span>
                  )}
                </div>
              </figure>
            ))}
          </div>
        </div>
      </div>

      {/* Design Identity */}
      <div className="brand-block brand-identity">
        <div className="brand-wide">
          <p className="eyebrow brand-eyebrow">DESIGN IDENTITY</p>
          <h2 className="brand-statement">익숙한 감각으로 만나는 새로운 기술</h2>
          <p className="brand-lead">
            OFFLOW는 스마트 제품에서도 따뜻하고 친숙한 감각을 느낄 수 있도록 디자인합니다.
            <br />
            몸에 닿는 부드러운 곡선과 포근한 소재, 손끝으로 느껴지는 버튼과 다이얼의 조작감, 익숙한 레트로 색상을 통해 기술과 아날로그 감성이 자연스럽게 어우러지는 디자인을 추구합니다.
          </p>

          <div className="identity-grid">
            <article className="identity-item">
              <div className="identity-item__media">
                <img
                  src="/FLOWROLL.png"
                  alt="FLOWROLL의 원통형 실루엣과 오목한 중심부"
                  className="identity-crop-cozy"
                />
              </div>
              <h3 className="identity-item__title">Cozy — 포근함</h3>
              <p className="identity-item__desc">
                몸을 감싸는 부드러운 곡선과 안정적인 볼륨을 통해 편안함을 전달합니다.
              </p>
            </article>

            <article className="identity-item">
              <div className="identity-item__media">
                <img
                  src="/OFFLOCK UI.png"
                  alt="리모컨의 버튼 및 다이얼 클로즈업"
                  className="identity-crop-tactile"
                />
              </div>
              <h3 className="identity-item__title">Tactile Minimalism — 택타일 미니멀리즘</h3>
              <p className="identity-item__desc">
                간결한 형태 속에서 소재의 질감과 손끝으로 느껴지는 조작 경험을 중요하게 생각합니다.
              </p>
            </article>

            <article className="identity-item">
              <div className="identity-item__media">
                <img
                  src="/FLOWROLL.png"
                  alt="오렌지 스트라이프 패턴과 레트로 감성"
                  className="identity-crop-retro"
                />
              </div>
              <h3 className="identity-item__title">Retro — 레트로</h3>
              <p className="identity-item__desc">
                익숙하고 따뜻한 색감, 아날로그적인 조작 방식으로 기술에 친근함을 더합니다.
              </p>
            </article>
          </div>
        </div>
      </div>

      {/* Brand Color: four full-width blocks */}
      <div className="brand-block brand-colors">
        <div className="brand-wide">
          <p className="eyebrow brand-eyebrow">COLOR SYSTEM</p>
          <h2 className="brand-display">BRAND COLOR</h2>
          <p className="brand-lead">
            자연의 안정감과 오래된 아날로그 오브제에서 느껴지는 따뜻함을 OFFLOW만의 컬러로 표현했습니다.
          </p>
        </div>

        <div className="color-blocks">
          {BRAND_COLORS.map((col) => (
            <div
              key={col.name}
              className="color-block"
              tabIndex={0}
              style={{ backgroundColor: col.hex, color: col.textColor }}
            >
              <div className="color-block__top">
                <span className="color-block__name">{col.name}</span>
                <span className="color-block__hex">{col.hex}</span>
              </div>
              <p className="color-block__meaning">{col.meaning}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Brand Logo */}
      <div className="brand-block brand-logo-section">
        <div className="brand-grid brand-grid--logo">
          <div className="brand-logo-copy">
            <p className="eyebrow brand-eyebrow">BRAND LOGO</p>
            <h2 className="brand-display brand-display--sm">OFF + FLOW</h2>
            <p className="brand-logo-lead">연결을 끊고, 자연스러운 휴식으로.</p>
            <p className="brand-lead">
              유기적으로 이어지는 로고의 곡선은 긴장이 풀리고 자연스럽게 휴식으로 전환되는 흐름을 표현합니다.
              <br />
              로고를 감싸는 둥근 직사각형은 불빛이 꺼진 방과 외부의 자극으로부터 벗어난 편안한 공간을 상징합니다.
            </p>
          </div>

          <div className="brand-logo-showcase">
            <Logo className="brand-logo-showcase__logo" alt="OFFLOW 공식 브랜드 로고" />
          </div>
        </div>
      </div>
    </section>
  );
}
