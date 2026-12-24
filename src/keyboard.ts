import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

/**
 * The part of the screen the phone's keyboard leaves free, or null while it is closed. The browser doesn't make the page smaller
 * when the keyboard comes up: it lies over it, and the heroes found stayed behind it.
 * While a finger is on the screen nothing moves: what is being pressed would go away from under it, and the press would be lost.
 */
export function useRoom(): number | null {
  const [room, set] = useState<number | null>(null);
  useEffect(() => {
    const v = Platform.OS === 'web' && typeof window !== 'undefined' ? window.visualViewport : null; if (!v) return;
    let down = false;
    const read = () => { if (down) return; const up = v.scale < 1.05 && window.innerHeight - v.height > 140; set(up ? Math.round(v.height) : null); if (up && (window.scrollY || v.offsetTop)) window.scrollTo(0, 0); };
    const press = () => { down = true; }, free = () => { setTimeout(() => { down = false; read(); }, 60); }; // The click comes right after the finger leaves.
    v.addEventListener('resize', read); v.addEventListener('scroll', read); window.addEventListener('pointerdown', press, true); for (const x of ['pointerup', 'pointercancel']) window.addEventListener(x, free, true);
    return () => { v.removeEventListener('resize', read); v.removeEventListener('scroll', read); window.removeEventListener('pointerdown', press, true); for (const x of ['pointerup', 'pointercancel']) window.removeEventListener(x, free, true); };
  }, []);
  return room;
}
/** On a phone, the box where somebody is about to type goes to the top, so what it finds is seen above the keyboard. */
export function toTop(el: HTMLElement | null) {
  if (Platform.OS !== 'web' || !el?.scrollIntoView || !matchMedia('(pointer: coarse)').matches) return;
  setTimeout(() => { if (document.activeElement === el || el.contains(document.activeElement)) { el.scrollIntoView({ block: 'start', behavior: 'smooth' }); window.scrollTo(0, 0); } }, 350);
}
