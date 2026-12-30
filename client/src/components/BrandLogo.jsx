import React from 'react';

export default function BrandLogo({ size = 40, onDark = false, pulse = false, className = '' }) {
  return (
    <img
      src="/sweety-logo.png"
      alt="Sweety logo"
      width={size}
      height={size}
      className={`brand-logo ${onDark ? 'brand-logo-on-dark' : ''} ${pulse ? 'brand-logo-pulse' : ''} ${className}`.trim()}
      style={{ width: size, height: size }}
      draggable={false}
    />
  );
}
