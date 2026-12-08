import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import './HeroSection.css';

export default function HeroSection({ onExploreClick }) {
  const sectionRef = useRef(null);
  const videoRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [fadeProgress, setFadeProgress] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      if (!sectionRef.current) return;
      const rect = sectionRef.current.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      // Start fading out after scrolling past 15% of hero
      const raw = Math.max(0, Math.min(1, (-rect.top - vh * 0.1) / (vh * 0.85)));
      setFadeProgress(raw);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const togglePlay = () => {
    if (!videoRef.current) return;
    if (videoRef.current.paused) {
      videoRef.current.play();
      setIsPlaying(true);
    } else {
      videoRef.current.pause();
      setIsPlaying(false);
    }
  };

  const toggleMute = () => {
    if (!videoRef.current) return;
    videoRef.current.muted = !videoRef.current.muted;
    setIsMuted(videoRef.current.muted);
  };

  return (
    <section id="hero" ref={sectionRef} className="hero-section" data-nav-theme="dark">
      <div
        className="hero-section__sticky"
        style={{
          opacity: 1 - fadeProgress * 0.92,
          transform: `scale(${1 + fadeProgress * 0.04})`,
        }}
      >
        <video
          ref={videoRef}
          className="hero-section__video"
          src="/video.mp4"
          autoPlay
          loop
          muted={isMuted}
          playsInline
        />

        <div className="hero-section__scrim" aria-hidden="true" />

        <div className="hero-section__content">
          <div className="hero-section__copy">
            <h1 className="hero-section__slogan">Less Screen, More Dream.</h1>
            <p className="hero-section__sub">화면은 줄이고, 편안한 꿈은 더하고.</p>
            <p className="hero-section__desc">
              오늘의 연결을 잠시 끊고, 나만의 편안한 밤을 만나보세요.
            </p>
            <button
              type="button"
              className="hero-section__cta"
              onClick={onExploreClick}
            >
              <span>새로운 휴식 만나보기</span>
              <ArrowDown size={15} strokeWidth={1.8} />
            </button>
          </div>

          <div className="hero-section__controls">
            <button
              type="button"
              className="hero-section__ctrl-btn"
              onClick={togglePlay}
              aria-label={isPlaying ? '브랜드 영상 일시정지' : '브랜드 영상 재생'}
            >
              {isPlaying ? <Pause size={15} /> : <Play size={15} />}
              <span>{isPlaying ? '일시정지' : '재생'}</span>
            </button>
            <button
              type="button"
              className="hero-section__ctrl-btn"
              onClick={toggleMute}
              aria-label={isMuted ? '소리 켜기' : '음소거'}
            >
              {isMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
            </button>
          </div>
        </div>

        <button
          type="button"
          className="hero-section__scroll-hint"
          onClick={onExploreClick}
          aria-label="아래로 스크롤하여 FLOWROLL 보기"
        >
          <span className="hero-section__scroll-mouse">
            <span className="hero-section__scroll-dot" />
          </span>
          <span className="hero-section__scroll-text">SCROLL</span>
        </button>
      </div>
    </section>
  );
}
