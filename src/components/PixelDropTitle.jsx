import React, { useEffect, useRef, useState } from 'react';
import './PixelDropTitle.css';

export default function PixelDropTitle({
  text,
  className = '',
  accentColor = '#dc5838',
}) {
  const wrapRef = useRef(null);
  const textRef = useRef(null);
  const canvasRef = useRef(null);
  const [phase, setPhase] = useState('idle'); // 'idle' | 'animating' | 'done'

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setPhase('done');
      return;
    }

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setPhase((prev) => (prev === 'idle' ? 'animating' : prev));
          io.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (phase !== 'animating') return;
    const textEl = textRef.current;
    const canvas = canvasRef.current;
    if (!textEl || !canvas) return;

    let raf = 0;
    let cancelled = false;

    const startAnim = async () => {
      try {
        await document.fonts.ready;
      } catch {
        // continue with available fonts
      }
      if (cancelled) return;

      const rect = textEl.getBoundingClientRect();
      const w = Math.max(10, Math.ceil(rect.width));
      const h = Math.max(10, Math.ceil(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      const cs = getComputedStyle(textEl);
      const fontSize = parseFloat(cs.fontSize) || 64;
      const fontWeight = cs.fontWeight || '500';
      const fontFamily = cs.fontFamily || 'sans-serif';
      const textColor = cs.color || '#44281f';
      const letterSpacing = parseFloat(cs.letterSpacing) || 0;

      // Extra vertical headroom so pixels drop cleanly from above
      const padTop = Math.ceil(fontSize * 0.9);
      const totalH = h + padTop;

      canvas.width = w * dpr;
      canvas.height = totalH * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${totalH}px`;
      canvas.style.top = `${-padTop}px`;

      // Draw reference text offscreen to sample pixel blocks
      const off = document.createElement('canvas');
      off.width = w;
      off.height = h;
      const octx = off.getContext('2d');
      octx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
      octx.fillStyle = '#ffffff';
      octx.textBaseline = 'alphabetic';

      // Draw glyph by glyph when letterSpacing is non-zero
      let cursorX = 0;
      const baselineY = h * 0.82;
      for (const ch of text) {
        octx.fillText(ch, cursorX, baselineY);
        cursorX += octx.measureText(ch).width + letterSpacing;
      }

      const imgData = octx.getImageData(0, 0, w, h).data;
      const block = Math.max(3, Math.round(fontSize / 16));
      const particles = [];

      for (let y = 0; y < h; y += block) {
        for (let x = 0; x < w; x += block) {
          const sx = Math.min(w - 1, x + Math.floor(block * 0.5));
          const sy = Math.min(h - 1, y + Math.floor(block * 0.5));
          const alpha = imgData[(sy * w + sx) * 4 + 3];
          if (alpha > 85) {
            const xProgress = x / Math.max(1, w);
            const rowFromBottom = 1 - y / Math.max(1, h);
            const delay = xProgress * 380 + rowFromBottom * 180 + Math.random() * 260;
            const duration = 260 + Math.random() * 190;
            const dropDist = 42 + Math.random() * (padTop - 28);
            const isAccentFlash = Math.random() < 0.24;
            particles.push({
              x,
              targetY: y + padTop,
              dropDist,
              delay,
              duration,
              isAccentFlash,
            });
          }
        }
      }

      if (particles.length === 0) {
        setPhase('done');
        return;
      }

      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const startTime = performance.now();
      const maxEnd = Math.max(...particles.map((p) => p.delay + p.duration));

      const frame = (now) => {
        if (cancelled) return;
        const elapsed = now - startTime;
        ctx.clearRect(0, 0, w, totalH);

        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          const local = elapsed - p.delay;
          if (local <= 0) continue;

          const t = Math.min(1, local / p.duration);
          // Ease-in gravity with crisp tactile landing
          const ease = t < 0.85 ? Math.pow(t / 0.85, 1.8) : 1 - Math.sin(((t - 0.85) / 0.15) * Math.PI) * 0.04;
          const curY = p.targetY - p.dropDist * (1 - ease);
          const alpha = Math.min(1, t * 2.4);

          ctx.globalAlpha = alpha;
          ctx.fillStyle = p.isAccentFlash && t < 0.88 ? accentColor : textColor;
          ctx.fillRect(p.x, Math.round(curY), block - 0.5, block - 0.5);
        }
        ctx.globalAlpha = 1;

        if (elapsed < maxEnd + 80) {
          raf = requestAnimationFrame(frame);
        } else {
          setPhase('done');
        }
      };

      raf = requestAnimationFrame(frame);
    };

    startAnim();

    return () => {
      cancelled = true;
      if (raf) cancelAnimationFrame(raf);
    };
  }, [phase, text, accentColor]);

  return (
    <span ref={wrapRef} className={`pixel-drop-title ${phase}`}>
      <h2
        ref={textRef}
        className={`${className} pixel-drop-title__text ${
          phase === 'done' ? 'is-visible' : ''
        }`}
      >
        {text}
      </h2>
      {phase === 'animating' && (
        <canvas
          ref={canvasRef}
          className="pixel-drop-title__canvas"
          aria-hidden="true"
        />
      )}
    </span>
  );
}
