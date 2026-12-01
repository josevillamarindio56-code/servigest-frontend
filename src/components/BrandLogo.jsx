import React from 'react';
import logoLight from '../assets/logo-servigest-light.png';
import logoDark from '../assets/logo-servigest-dark.png';

export default function BrandLogo({ variant = 'light', height = 42, className = '' }) {
  const src = variant === 'dark' ? logoDark : logoLight;
  return (
    <img
      src={src}
      alt="ServiGest Ecuador"
      className={`brand-logo-img ${className}`}
      style={{ height: `${height}px`, width: 'auto', display: 'block', objectFit: 'contain' }}
    />
  );
}
