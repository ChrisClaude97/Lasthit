import { useEffect, useLayoutEffect, useRef } from 'react';
import { Platform, type TextInputProps } from 'react-native';

/**
 * What a browser box really holds. React doesn't hear about text that an extension, a dictation tool or a password manager
 * puts straight into the box: it stayed on screen but was never saved.
 */
export function useTyped(p: TextInputProps) {
  const box = useRef<any>(null), now = useRef(p); useLayoutEffect(() => { now.current = p; });
  useEffect(() => {
    const el = box.current as HTMLInputElement | null; if (Platform.OS !== 'web' || !el?.addEventListener) return;
    const read = () => { space = null; if (el.value !== (now.current.value ?? '')) now.current.onChangeText?.(el.value); }, on = ['input', 'change', 'blur'] as const;
    // Some keyboards and programs send the space key alone, without its letter, and the words came out stuck together.
    // If the key goes up and the box is exactly as it was, the space is written here.
    let space: { text: string; at: number; to: number } | null = null;
    const isSpace = (e: KeyboardEvent) => e.isTrusted && !e.isComposing && !e.ctrlKey && !e.metaKey && !e.altKey && (e.key === ' ' || e.key === 'Space' || e.key === 'Spacebar' || e.code === 'Space');
    const write = () => {
      const w = space; space = null; if (!w || el.value !== w.text || el.readOnly || el.disabled || (el.maxLength >= 0 && el.value.length - (w.to - w.at) >= el.maxLength)) return;
      el.setRangeText(' ', w.at, w.to, 'end'); el.dispatchEvent(new Event('input', { bubbles: true }));
    };
    const down = (e: KeyboardEvent) => { if (space && !e.repeat) write(); if (isSpace(e) && !e.defaultPrevented) space = { text: el.value, at: el.selectionStart ?? el.value.length, to: el.selectionEnd ?? el.value.length }; }, up = (e: KeyboardEvent) => { if (isSpace(e)) write(); };
    // A program can also write in the box without telling the browser at all. React would wipe that text the next time it draws.
    // What React itself writes is always the value it already has, so only text from outside gets through.
    const own = Object.getOwnPropertyDescriptor(el, 'value'), base = own?.set && own.get ? own : Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value'); let live = true;
    if (base?.get && base.set) Object.defineProperty(el, 'value', { configurable: true, enumerable: base.enumerable, get() { return base.get!.call(el); }, set(v) { base.set!.call(el, v); queueMicrotask(() => { if (live && el.value !== (now.current.value ?? '')) now.current.onChangeText?.(el.value); }); } });
    on.forEach((k) => el.addEventListener(k, read)); el.addEventListener('keydown', down); el.addEventListener('keyup', up);
    return () => { live = false; if (own) Object.defineProperty(el, 'value', own); else delete (el as { value?: string }).value; on.forEach((k) => el.removeEventListener(k, read)); el.removeEventListener('keydown', down); el.removeEventListener('keyup', up); };
  }, []);
  return box;
}
/** On a computer nobody needs the browser to rewrite what they type. On a phone its corrections stay: they put the accents. */
export const DESK = Platform.OS === 'web' && typeof matchMedia !== 'undefined' && matchMedia('(hover: hover) and (pointer: fine)').matches ? { autoCorrect: false, autoCapitalize: 'none' as const } : {};
