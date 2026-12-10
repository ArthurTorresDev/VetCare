import { useEffect, useState } from 'react';

export function useModalPresence(isOpen: boolean, exitDurationMs = 170) {
  const [shouldRender, setShouldRender] = useState(isOpen);
  const [isClosing, setIsClosing] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setShouldRender(true);
      setIsClosing(false);
      return;
    }

    if (!shouldRender) return;

    setIsClosing(true);
    const timer = window.setTimeout(() => {
      setShouldRender(false);
      setIsClosing(false);
    }, exitDurationMs);

    return () => window.clearTimeout(timer);
  }, [isOpen, shouldRender, exitDurationMs]);

  return {
    shouldRender,
    isClosing,
    backdropAnimationClass: isClosing ? 'modal-backdrop-exit' : 'modal-backdrop-enter',
    panelAnimationClass: isClosing ? 'modal-panel-exit' : 'modal-panel-enter',
  };
}
