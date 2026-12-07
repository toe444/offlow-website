import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import {
  BRAND_COLORS,
  LIFESTYLE_SCENES,
  PHILOSOPHY_BLOCKS,
} from '../data/content';
import './BrandSection.css';

const STORY_LINES = [
  '쉬어야 할 순간에도 우리는 화면 속 세상과 계속 연결되어 있습니다.',
  '끝없이 이어지는 영상과 메시지, 잠들기 직전까지 놓지 못하는 스마트폰.',
  '하루의 끝은 휴식이 아닌 또 다른 자극으로 채워집니다.',
  'OFFLOW는 이러한 밤의 습관에서 시작되었습니다.',
  '디지털 자극에서 잠시 벗어나고, 하루 동안 쌓인 몸의 긴장을 내려놓으며, 온전히 나에게 집중하는 시간.',
  '우리는 기술과 감각적인 디자인을 통해 하루의 끝을 자연스러운 휴식으로 전환합니다.',
];

function PhilosophyIcon({ type }) {
  if (type === 'disconnect') {
    return (
      <svg className="philo-icon" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.4">
        <circle cx="24" cy="24" r="16" strokeDasharray="72 28" />
        <line x1="24" y1="6" x2="24" y2="18" />
      </svg>
    );
  }
  if (type === 'unwind') {
    return (
      <svg className="philo-icon" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.4">
        <path d="M6 18 C 14 10, 22 26, 30 18 C 36 12, 40 18, 42 20" />
        <path d="M6 28 C 14 20, 22 36, 30 28 C 36 22, 40 28, 42 30" />
      </svg>
    );
  }
  return (
    <svg className="philo-icon" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.4">
      <circle cx="24" cy="26" r="10" />
      <path d="M8 36 H40" />
      <path d="M24 8 V12 M12 14 L15 17 M36 14 L33 17" />
    </svg>
  );
}

export default function BrandSection() {
  const storyRef = useRef(null);
  const stripRef = useRef(null);
  const [storyVisible, setStoryVisible] = useState(false);
  const [parallaxY, setParallaxY] = useState(0);
  const [stripPaused, setStripPaused] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const dragState = useRef({ startX: 0, scrollLeft: 0 });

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

  // Subtle parallax on story visual
  useEffect(() => {
    const onScroll = () => {
      if (!storyRef.current) return;
      const rect = storyRef.current.getBoundingClientRect();
      const offset = Math.max(-40, Math.min(40, rect.top * -0.06));
      setParallaxY(offset);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Auto horizontal drift for lifestyle strip
  useEffect(() => {
    if (stripPaused || isDragging) return;
    const el = stripRef.current;
    if (!el) return;
    let raf = 0;
    const tick = () => {
      el.scrollLeft += 0.55;
      if (el.scrollLeft >= el.scrollWidth - el.clientWidth - 2) {
        el.scrollLeft = 0;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [stripPaused, isDragging]);

  const onStripMouseDown = (e) => {
    if (!stripRef.current) return;
    setIsDragging(true);
    dragState.current = {
      startX: e.pageX - stripRef.current.offsetLeft,
      scrollLeft: stripRef.current.scrollLeft,
    };
  };

  const onStripMouseMove = (e) => {
    if (!isDragging || !stripRef.current) return;
    e.preventDefault();
    const x = e.pageX - stripRef.current.offsetLeft;
    const walk = (x - dragState.current.startX) * 1.4;
    stripRef.current.scrollLeft = dragState.current.scrollLeft - walk;
  };

  const stopDragging = () => setIsDragging(false);

  return (
    <section id="brand" className="brand-section">
      {/* 04-1. Brand Story */}
      <div ref={storyRef} className="brand-block brand-story">
        <div className="brand-container brand-story__grid">
          <div className="brand-story__copy">
            <p className="brand-eyebrow">04-1 · BRAND STORY</p>
            <h2 className="brand-story__title">
              더 많은 연결보다,
              <br />
              더 깊은 휴식.
            </h2>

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
              <p
                className={`brand-story__closing ${storyVisible ? 'is-visible' : ''}`}
                style={{ transitionDelay: `${STORY_LINES.length * 110}ms` }}
              >
                내일을 위해 오늘 밤을 가볍게.
              </p>
            </div>
          </div>

          <div
            className="brand-story__visual"
            style={{ transform: `translateY(${parallaxY}px)` }}
          >
            <div className="brand-story__frame">
              <img
                src="/FLOWROLL.png"
                alt="따뜻한 분위기의 FLOWROLL"
                className="brand-story__img"
              />
              <span className="brand-story__caption">
                Warm bedroom mood · 추후 라이프스타일 사진 교체 가능 영역
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 04-2. Brand Philosophy (Ref 5 CASA MOMO Philosophy) */}
      <div className="brand-block brand-philosophy">
        <div className="brand-container">
          <p className="brand-eyebrow">04-2 · BRAND PHILOSOPHY</p>
          <h2 className="brand-title">우리가 생각하는 휴식</h2>
          <p className="brand-subtitle">
            휴식은 잠드는 순간부터 시작되는 것이 아니라, 잠들기 전 환경을 바꾸는 순간부터 시작됩니다.
          </p>

          <div className="philo-grid">
            {PHILOSOPHY_BLOCKS.map((block) => (
              <article
                key={block.number}
                className="philo-card"
                style={{
                  backgroundColor: block.bg,
                  color: block.text,
                }}
              >
                <div className="philo-card__top">
                  <PhilosophyIcon type={block.iconType} />
                  <span className="philo-card__num">{block.number}</span>
                </div>

                <div className="philo-card__bottom">
                  <h3 className="philo-card__title">
                    {block.number} — {block.title}
                  </h3>
                  <p className="philo-card__sub">{block.subtitle}</p>
                  <p className="philo-card__desc">{block.description}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>

      {/* 04-3. Brand Lifestyle (Ref 2 KENSHO Strip) */}
      <div className="brand-block brand-lifestyle">
        <div className="brand-container">
          <div className="lifestyle-head">
            <div>
              <p className="brand-eyebrow">04-3 · BRAND LIFESTYLE</p>
              <h2 className="brand-title">디지털 웰니스, 나에게 돌아오는 시간.</h2>
              <p className="brand-subtitle">
                OFFLOW가 제안하는 디지털 웰니스는 기술을 완전히 멀리하는 것이 아닙니다.
                <br />
                필요한 순간에는 연결되고, 쉬어야 할 순간에는 자연스럽게 연결을 내려놓는 균형 있는 라이프스타일입니다.
              </p>
            </div>
            <button
              type="button"
              className="lifestyle-pause-btn"
              onClick={() => setStripPaused((p) => !p)}
            >
              {stripPaused ? <Play size={14} /> : <Pause size={14} />}
              <span>{stripPaused ? '스트립 재생' : '스트립 일시정지'}</span>
            </button>
          </div>
        </div>

        <div className="lifestyle-stage">
          <div className="lifestyle-bg-product" aria-hidden="true">
            <img src="/FLOWROLL.png" alt="" />
          </div>

          <div
            ref={stripRef}
            className={`lifestyle-strip ${isDragging ? 'is-dragging' : ''}`}
            onMouseDown={onStripMouseDown}
            onMouseMove={onStripMouseMove}
            onMouseUp={stopDragging}
            onMouseLeave={stopDragging}
          >
            {[...LIFESTYLE_SCENES, ...LIFESTYLE_SCENES].map((scene, idx) => (
              <figure key={`${scene.id}-${idx}`} className="lifestyle-card">
                <div
                  className="lifestyle-card__media"
                  style={{
                    backgroundColor: scene.tone,
                    color: scene.accent,
                  }}
                >
                  {scene.image ? (
                    <img src={scene.image} alt={scene.sceneLabel} />
                  ) : (
                    <span className="lifestyle-card__placeholder">
                      {scene.sceneLabel}
                    </span>
                  )}
                </div>
                <figcaption className="lifestyle-card__caption">
                  {scene.caption}
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </div>

      {/* 04-4. Design Identity */}
      <div className="brand-block brand-identity">
        <div className="brand-container">
          <p className="brand-eyebrow">04-4 · DESIGN IDENTITY</p>
          <h2 className="brand-title">
            기능이 형태를 만들고, 형태가 편안함을 전달합니다.
          </h2>
          <p className="brand-subtitle">
            OFFLOW는 기술적인 기능을 일상 속에 자연스럽게 녹여냅니다.
            <br />
            부드러운 곡선과 촉각적인 소재, 따뜻한 레트로 컬러를 통해 스마트 제품에서도 아날로그적인 편안함을 느낄 수 있도록 디자인합니다.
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
              <h3 className="identity-item__title">
                Tactile Minimalism — 택타일 미니멀리즘
              </h3>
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

      {/* 04-5. Brand Colors (Ref 5 Color Blocks) */}
      <div className="brand-block brand-colors">
        <div className="brand-container">
          <p className="brand-eyebrow">04-5 · BRAND COLOR</p>
          <h2 className="brand-title">휴식의 온도를 담은 색.</h2>
          <p className="brand-subtitle">
            자연의 안정감과 오래된 아날로그 오브제에서 느껴지는 따뜻함을 OFFLOW만의 컬러로 표현했습니다.
          </p>

          <div className="color-blocks">
            {BRAND_COLORS.map((col) => (
              <div
                key={col.name}
                className="color-block"
                style={{
                  backgroundColor: col.hex,
                  color: col.textColor,
                }}
              >
                <div className="color-block__top">
                  <span className="color-block__name">{col.name}</span>
                  <span className="color-block__hex">{col.hex}</span>
                </div>
                <div className="color-block__bottom">
                  <p className="color-block__korean">{col.korean}</p>
                  <p className="color-block__meaning">{col.meaning}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 04-6. Brand Logo */}
      <div className="brand-block brand-logo-section">
        <div className="brand-container brand-logo-grid">
          <div className="brand-logo-copy">
            <p className="brand-eyebrow">04-6 · BRAND LOGO</p>
            <h2 className="brand-title">OFF + FLOW</h2>
            <p className="brand-logo-lead">연결을 끊고, 자연스러운 휴식으로.</p>
            <p className="brand-subtitle">
              유기적으로 이어지는 로고의 곡선은 긴장이 풀리고 자연스럽게 휴식으로 전환되는 흐름을 표현합니다.
              <br />
              로고를 감싸는 둥근 직사각형은 불빛이 꺼진 방과 외부의 자극으로부터 벗어난 편안한 공간을 상징합니다.
            </p>
          </div>

          <div className="brand-logo-showcase">
            <span className="offlow-logo-wrap brand-logo-showcase__box">
              <img
                src="/OFFLOW_Logo.png.png"
                alt="OFFLOW 공식 브랜드 로고"
                className="offlow-logo-img"
              />
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
