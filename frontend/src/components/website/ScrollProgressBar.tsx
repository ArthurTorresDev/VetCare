'use client';

import { useEffect, useState } from 'react';

/**
 * Indicador sutil de progresso de rolagem acelerado por GPU (transform: scaleX).
 * Usa listener passivo + requestAnimationFrame para manter 60fps sem travamentos.
 */
export function ScrollProgressBar() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let rafId: number | null = null;

    const update = () => {
      rafId = null;
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      if (maxScroll <= 0) {
        setProgress(0);
        return;
      }
      setProgress(Math.min(1, Math.max(0, scrollTop / maxScroll)));
    };

    const onScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  if (progress <= 0.005) return null;

  return (
    <div
      aria-hidden="true"
      className="vc-scroll-progress pointer-events-none fixed left-0 right-0 top-0 z-[120] h-[2px] origin-left bg-brand"
      style={{ transform: `scaleX(${progress})` }}
    />
  );
}
