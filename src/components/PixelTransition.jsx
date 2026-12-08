import React, { useEffect, useMemo, useRef } from 'react';
import './PixelTransition.css';

/**
 * Scroll-scrubbed pixel dissolve between two sections.
 * Grid/probability approach follows codrops "atelier-north" pixelTransition():
 * a grid of cells, each row has a rising probability of flipping to the next
 * colour, and cells flip in random order as the band travels up the viewport.
 *
 *  from -> colour of the section above  (cells start here)
 *  to   -> colour of the section below  (cells flip to this)
 */
const ROW_PROBABILITY = [0.1, 0.2, 0.5, 0.7, 1, 1];

function mulberry32(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export default function PixelTransition({
  from = '#faedd8',
  to = '#216a50',
  accent = '#dc5838',
  topTheme = 'light',
  bottomTheme = 'dark',
  seed = 7,
  cols = 24,
}) {
  const wrapRef = useRef(null);
  const cellRefs = useRef([]);
  const rows = ROW_PROBABILITY.length;

  const cells = useMemo(() => {
    const rand = mulberry32(seed);
    const list = [];
    const accentPool = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const flips = rand() < ROW_PROBABILITY[r];
        const cell = { flips, order: rand() * 0.82, accent: false };
        list.push(cell);
        if (flips && r < rows - 2) accentPool.push(cell);
      }
    }
    // a handful of brand-orange pixels, picked deterministically
    for (let i = 0; i < 5 && accentPool.length; i++) {
      const idx = Math.floor(rand() * accentPool.length);
      accentPool[idx].accent = true;
      accentPool.splice(idx, 1);
    }
    return list;
  }, [cols, rows, seed]);

  useEffect(() => {
    let raf = 0;
    const paint = () => {
      raf = 0;
      const wrap = wrapRef.current;
      if (!wrap) return;
      const rect = wrap.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      if (rect.bottom < 0 || rect.top > vh) return;
      // 0 when the band enters at the bottom, 1 when its top reaches 15% of viewport
      const p = Math.min(1, Math.max(0, (vh - rect.top) / (vh * 0.85)));
      const nodes = cellRefs.current;
      for (let i = 0; i < cells.length; i++) {
        const cell = cells[i];
        const el = nodes[i];
        if (!el) continue;
        const on = cell.flips && p >= cell.order;
        const color = on ? (cell.accent ? accent : to) : from;
        if (el._c !== color) {
          el.style.backgroundColor = color;
          el._c = color;
        }
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(paint);
    };
    paint();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [cells, from, to, accent]);

  return (
    <div
      ref={wrapRef}
      className="pixel-transition"
      aria-hidden="true"
      style={{
        '--cols': cols,
        '--rows': rows,
        backgroundColor: from,
      }}
    >
      {/* header colour probes: upper half sits on `from`, lower half on `to` */}
      <span className="pixel-transition__probe" data-nav-theme={topTheme} style={{ top: 0, height: '50%' }} />
      <span className="pixel-transition__probe" data-nav-theme={bottomTheme} style={{ top: '50%', height: '50%' }} />
      {cells.map((_, i) => (
        <span
          key={i}
          className="pixel-transition__cell"
          ref={(el) => {
            cellRefs.current[i] = el;
          }}
        />
      ))}
    </div>
  );
}
