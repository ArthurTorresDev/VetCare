'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';

/**
 * Continuidade — Barra discreta de progresso de leitura no topo do viewport.
 */
export function ScrollProgressBar() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let rafId = 0;
    const update = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(docHeight > 0 ? Math.min(1, Math.max(0, scrollTop / docHeight)) : 0);
      rafId = 0;
    };
    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-[3px] bg-transparent"
    >
      <div
        className="h-full origin-left bg-gradient-to-r from-[#0F7A49] via-[#15965B] to-[#45C08B] transition-transform duration-75"
        style={{ transform: `scaleX(${progress})` }}
      />
    </div>
  );
}

/**
 * Escalonamento + Entrada e Saída Suaves + Frequência de Uso (revela uma única vez).
 */
export function Reveal({
  children,
  delay = 0,
  className = '',
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setVisible(true);
          observer.unobserve(el);
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      data-visible={visible ? 'true' : 'false'}
      style={{ '--vc-reveal-delay': `${delay}ms` } as React.CSSProperties}
      className={`vc-reveal ${className}`}
    >
      {children}
    </div>
  );
}

function spawnRipple(event: React.PointerEvent<HTMLElement>) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const host = event.currentTarget;
  const rect = host.getBoundingClientRect();
  const size = Math.max(rect.width, rect.height) * 2.1;
  const dot = document.createElement('span');
  dot.className = 'vc-ripple-dot';
  dot.style.width = `${size}px`;
  dot.style.height = `${size}px`;
  dot.style.left = `${event.clientX - rect.left}px`;
  dot.style.top = `${event.clientY - rect.top}px`;
  host.appendChild(dot);
  window.setTimeout(() => dot.remove(), 620);
}

/**
 * Origem do Toque + Achatar e Esticar + Resposta Rápida + Lei de Fitts + Ação Secundária.
 */
export function RippleAction({
  href,
  children,
  className = '',
  useNextLink = false,
  ariaLabel,
  onClick,
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
  useNextLink?: boolean;
  ariaLabel?: string;
  onClick?: () => void;
}) {
  const combinedClass = `vc-ripple-host vc-tactile vc-arrow-shift ${className}`;

  if (useNextLink) {
    return (
      <Link
        href={href}
        aria-label={ariaLabel}
        onPointerDown={spawnRipple}
        onClick={onClick}
        className={combinedClass}
      >
        {children}
      </Link>
    );
  }

  return (
    <a
      href={href}
      aria-label={ariaLabel}
      onPointerDown={spawnRipple}
      onClick={onClick}
      className={combinedClass}
    >
      {children}
    </a>
  );
}

/**
 * Profundidade — Palco interativo com inclinação 3D sutil e reversível ao ponteiro.
 */
export function DepthStage({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const handleMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width - 0.5;
    const py = (event.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-py * 4.5).toFixed(2)),
      ry: Number((px * 5.5).toFixed(2)),
    });
  };

  const reset = () => setTilt({ rx: 0, ry: 0 });

  return (
    <div
      onPointerMove={handleMove}
      onPointerLeave={reset}
      className={className}
      style={{ perspective: '1200px' }}
    >
      <div
        className="transition-transform duration-300 ease-out"
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          transformStyle: 'preserve-3d',
        }}
      >
        {children}
      </div>
    </div>
  );
}
