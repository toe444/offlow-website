import React from 'react';

/** Official OFFLOW logo (original file, no redraw). */
export default function Logo({ className = '', style, alt = 'OFFLOW 공식 로고' }) {
  return (
    <span className={`logo-crop ${className}`} style={style}>
      <img src="/OFFLOW_Logo.png.png" alt={alt} draggable="false" />
    </span>
  );
}
