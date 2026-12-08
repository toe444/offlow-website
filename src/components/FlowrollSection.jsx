import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, ArrowUpRight, Film } from 'lucide-react';
import { FLOWROLL_FEATURES, FLOWROLL_REVIEWS } from '../data/content';
import './FlowrollSection.css';

export default function FlowrollSection({ onOpenProduct }) {
  const sectionRef = useRef(null);
  const [inView, setInView] = useState(false);
  const [activeFeatureId, setActiveFeatureId] = useState(null);
  const [reviewIdx, setReviewIdx] = useState(0);
  const [autoSlide, setAutoSlide] = useState(true);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setInView(true);
      },
      { threshold: 0.16 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!autoSlide) return;
    const timer = setInterval(() => {
      setReviewIdx((prev) => (prev + 1) % FLOWROLL_REVIEWS.length);
    }, 4800);
    return () => clearInterval(timer);
  }, [autoSlide]);

  const leftFeatures = FLOWROLL_FEATURES.filter((f) => f.side === 'left');
  const rightFeatures = FLOWROLL_FEATURES.filter((f) => f.side === 'right');
  const activeFeature = FLOWROLL_FEATURES.find((f) => f.id === activeFeatureId) || null;

  const handleFeatureToggle = (id) => {
    setActiveFeatureId((prev) => (prev === id ? null : id));
  };

  const renderFeatureItem = (feat) => {
    const isActive = activeFeatureId === feat.id;
    return (
      <div
        key={feat.id}
        className={`flowroll-feature ${isActive ? 'is-active' : ''}`}
        onMouseEnter={() => setActiveFeatureId(feat.id)}
        onMouseLeave={() => setActiveFeatureId(null)}
        onClick={() => handleFeatureToggle(feat.id)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleFeatureToggle(feat.id);
          }
        }}
        aria-expanded={isActive}
      >
        <div className="flowroll-feature__head">
          <span className="flowroll-feature__num">{feat.number}</span>
          <div>
            <h3 className="flowroll-feature__title">{feat.title}</h3>
            <p className="flowroll-feature__sub">{feat.subtitle}</p>
          </div>
        </div>

        <div className="flowroll-feature__body">
          <p className="flowroll-feature__desc">{feat.description}</p>
          <div className="flowroll-feature__video-slot">
            <Film size={14} strokeWidth={1.6} />
            <span>{feat.videoLabel} (추후 영상 연결 영역)</span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <section
      id="flowroll"
      ref={sectionRef}
      data-nav-theme="light"
      className={`flowroll-section ${inView ? 'is-visible' : ''}`}
    >
      <div className="flowroll-section__container">
        {/* Top Intro */}
        <header className="flowroll-header reveal-up is-visible">
          <p className="flowroll-header__eyebrow">OFFLOW 스마트 수면 컬렉션 01</p>
          <h2 className="flowroll-header__title">FLOWROLL</h2>
          <p className="flowroll-header__lead">하루의 끝을 감싸는 편안함.</p>
          <p className="flowroll-header__sub">
            디지털 자극은 줄이고, 몸과 마음은 편안하게.
            <br />
            당신의 밤을 위한 새로운 수면 루틴을 만나보세요.
          </p>
        </header>

        {/* Center Showcase (KENSHO Reference 4 inspired) */}
        <div className="flowroll-stage">
          <div className="flowroll-features-col flowroll-features-col--left">
            {leftFeatures.map(renderFeatureItem)}
          </div>

          <div className="flowroll-center">
            <div className="flowroll-bg-type" aria-hidden="true">
              FLOWROLL
            </div>

            {/* Circular Radial Tick Ring SVG */}
            <svg
              className={`flowroll-ring ${activeFeature ? 'is-focused' : ''}`}
              viewBox="0 0 420 420"
              aria-hidden="true"
            >
              <circle
                cx="210"
                cy="210"
                r="176"
                fill="none"
                stroke="rgba(68, 40, 31, 0.14)"
                strokeWidth="1"
              />
              {Array.from({ length: 72 }).map((_, i) => {
                const angle = (i * 5 * Math.PI) / 180;
                const r1 = 186;
                const r2 = i % 6 === 0 ? 198 : 193;
                return (
                  <line
                    key={i}
                    x1={210 + Math.cos(angle) * r1}
                    y1={210 + Math.sin(angle) * r1}
                    x2={210 + Math.cos(angle) * r2}
                    y2={210 + Math.sin(angle) * r2}
                    stroke={i % 6 === 0 ? 'rgba(220, 88, 56, 0.45)' : 'rgba(68, 40, 31, 0.2)'}
                    strokeWidth={i % 6 === 0 ? '1.3' : '0.9'}
                  />
                );
              })}
            </svg>

            <button
              type="button"
              className="flowroll-product-btn"
              onClick={() => onOpenProduct('flowroll')}
              aria-label="FLOWROLL 상품 구매 페이지로 이동"
            >
              <img
                src="/FLOWROLL.png"
                alt="FLOWROLL 스마트 수면 베개"
                className={`flowroll-product-img ${inView ? 'is-settled' : ''}`}
              />

              {activeFeature && (
                <span
                  className="flowroll-hotspot"
                  style={{
                    left: `${activeFeature.hotspot.x}%`,
                    top: `${activeFeature.hotspot.y}%`,
                  }}
                >
                  <span className="flowroll-hotspot__pulse" />
                  <span className="flowroll-hotspot__label">{activeFeature.title}</span>
                </span>
              )}
            </button>
          </div>

          <div className="flowroll-features-col flowroll-features-col--right">
            {rightFeatures.map(renderFeatureItem)}
          </div>
        </div>

        {/* Bottom Reviews Slider + CTA */}
        <div className="flowroll-bottom">
          <div className="flowroll-reviews">
            <div className="flowroll-reviews__viewport">
              <div
                className="flowroll-reviews__track"
                style={{ transform: `translateX(-${reviewIdx * 100}%)` }}
              >
                {FLOWROLL_REVIEWS.map((rev) => (
                  <article key={rev.id} className="flowroll-review-card">
                    <div className="flowroll-review-card__top">
                      <span className="flowroll-review-card__stars" aria-label="별점 5점">
                        {rev.rating}
                      </span>
                      <span className="flowroll-review-card__author">{rev.author}</span>
                    </div>
                    <h4 className="flowroll-review-card__quote">{rev.quote}</h4>
                    <p className="flowroll-review-card__body">{rev.body}</p>
                  </article>
                ))}
              </div>
            </div>

            <div className="flowroll-reviews__controls">
              <div className="flowroll-reviews__dots">
                {FLOWROLL_REVIEWS.map((rev, idx) => (
                  <button
                    key={rev.id}
                    type="button"
                    className={`flowroll-reviews__dot ${idx === reviewIdx ? 'is-active' : ''}`}
                    onClick={() => setReviewIdx(idx)}
                    aria-label={`${idx + 1}번째 리뷰 보기`}
                  />
                ))}
              </div>

              <div className="flowroll-reviews__arrows">
                <button
                  type="button"
                  className="flowroll-reviews__nav-btn"
                  onClick={() => setAutoSlide((v) => !v)}
                  aria-label={autoSlide ? '리뷰 자동 슬라이드 일시정지' : '리뷰 자동 슬라이드 재생'}
                >
                  {autoSlide ? <Pause size={13} /> : <Play size={13} />}
                </button>
                <button
                  type="button"
                  className="flowroll-reviews__nav-btn"
                  onClick={() =>
                    setReviewIdx((prev) => (prev - 1 + FLOWROLL_REVIEWS.length) % FLOWROLL_REVIEWS.length)
                  }
                  aria-label="이전 리뷰"
                >
                  <ChevronLeft size={15} />
                </button>
                <button
                  type="button"
                  className="flowroll-reviews__nav-btn"
                  onClick={() => setReviewIdx((prev) => (prev + 1) % FLOWROLL_REVIEWS.length)}
                  aria-label="다음 리뷰"
                >
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>

            <p className="flowroll-reviews__disclaimer">
              제품 콘셉트를 기반으로 작성된 가상 사용자 리뷰입니다.
            </p>
          </div>

          <button
            type="button"
            className="flowroll-detail-cta"
            onClick={() => onOpenProduct('flowroll')}
          >
            <span>FLOWROLL 자세히 보기</span>
            <ArrowUpRight size={16} strokeWidth={1.8} />
          </button>
        </div>
      </div>
    </section>
  );
}
