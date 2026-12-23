import { useEffect, useRef } from 'react';
import { Platform, type TextInputProps } from 'react-native';

/**
 * What a browser box really holds. React doesn't hear about text that an extension, a dictation tool or a password manager
 * puts straight into the box: it stayed on screen but was never saved.
 */
export function useTyped(p: TextInputProps) {
  const box = useRef<any>(null), now = useRef(p); now.current = p;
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
    on.forEach((k) => el.addEventListener(k, read)); el.addEventListener('keydown', down); el.addEventListener('keyup', up);
    return () => { on.forEach((k) => el.removeEventListener(k, read)); el.removeEventListener('keydown', down); el.removeEventListener('keyup', up); };
  }, []);
  return box;
}
/** On a computer nobody needs the browser to rewrite what they type. On a phone its corrections stay: they put the accents. */
export const DESK = Platform.OS === 'web' && typeof matchMedia !== 'undefined' && matchMedia('(hover: hover) and (pointer: fine)').matches ? { autoCorrect: false, autoCapitalize: 'none' as const } : {};
