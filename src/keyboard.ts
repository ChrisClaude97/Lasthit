import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

/**
 * The part of the screen the phone's keyboard leaves free, or null while it is closed. The browser doesn't make the page smaller
 * when the keyboard comes up: it lies over it, and the heroes found stayed behind it.
 */
export function useRoom(): number | null {
  const [room, set] = useState<number | null>(null);
  useEffect(() => {
    const v = Platform.OS === 'web' && typeof window !== 'undefined' ? window.visualViewport : null; if (!v) return;
    const read = () => { const up = v.scale < 1.05 && window.innerHeight - v.height > 140; set(up ? Math.round(v.height) : null); if (up && (window.scrollY || v.offsetTop)) window.scrollTo(0, 0); };
    v.addEventListener('resize', read); v.addEventListener('scroll', read); return () => { v.removeEventListener('resize', read); v.removeEventListener('scroll', read); };
  }, []);
  return room;
}
/** On a phone, the box where somebody is about to type goes to the top, so what it finds is seen above the keyboard. */
export function toTop(el: HTMLElement | null) {
  if (Platform.OS !== 'web' || !el?.scrollIntoView || !matchMedia('(pointer: coarse)').matches) return;
  setTimeout(() => { if (document.activeElement === el || el.contains(document.activeElement)) { el.scrollIntoView({ block: 'start', behavior: 'smooth' }); window.scrollTo(0, 0); } }, 350);
}
