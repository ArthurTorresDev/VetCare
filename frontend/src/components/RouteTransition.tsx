'use client';

import React, { createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';

type NavigationMode = 'push' | 'replace';

interface RouteTransitionContextValue {
  navigate: (href: string, mode?: NavigationMode) => void;
}

const RouteTransitionContext = createContext<RouteTransitionContextValue>({
  navigate: () => undefined,
});

export function useRouteTransition() {
  return useContext(RouteTransitionContext);
}

export function RouteTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [isExiting, setIsExiting] = useState(false);
  const exitPath = useRef<string | null>(null);
  const navigationTimer = useRef<number | null>(null);

  const navigate = useCallback((href: string, mode: NavigationMode = 'push') => {
    if (navigationTimer.current !== null) {
      window.clearTimeout(navigationTimer.current);
      navigationTimer.current = null;
    }

    const goToRoute = () => {
      if (mode === 'replace') router.replace(href);
      else router.push(href);
    };

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      goToRoute();
      return;
    }

    exitPath.current = pathname;
    setIsExiting(true);
    navigationTimer.current = window.setTimeout(() => {
      navigationTimer.current = null;
      goToRoute();
    }, 210);
  }, [router, pathname]);

  useEffect(() => {
    setIsExiting(false);
  }, [pathname]);

  useEffect(() => () => {
    if (navigationTimer.current !== null) window.clearTimeout(navigationTimer.current);
  }, []);

  const handleInternalLink = (event: React.MouseEvent<HTMLDivElement>) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) return;

    const target = event.target;
    if (!(target instanceof Element)) return;

    const link = target.closest('a[href]') as HTMLAnchorElement | null;
    if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;

    const destination = new URL(link.href);
    if (destination.origin !== window.location.origin || destination.pathname === pathname) return;

    event.preventDefault();
    navigate(`${destination.pathname}${destination.search}${destination.hash}`, 'push');
  };

  return (
    <RouteTransitionContext.Provider value={{ navigate }}>
      <div
        key={pathname}
        className={`route-transition${isExiting && exitPath.current === pathname ? ' route-transition-exit' : ''}`}
        data-route-transition={pathname}
        onClickCapture={handleInternalLink}
      >
        {children}
      </div>
    </RouteTransitionContext.Provider>
  );
}
