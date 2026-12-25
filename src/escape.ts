import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { useShown } from './nav';

/** The Escape key closes what is open. It listens before the text boxes do: they keep their keys for themselves. */
export function useEscape(open: boolean, close: () => void) {
  const shown = useShown(), now = useRef(close); now.current = close;
  useEffect(() => {
    if (Platform.OS !== 'web' || !open || !shown) return;
    const press = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); now.current(); } };
    window.addEventListener('keydown', press, true); return () => window.removeEventListener('keydown', press, true);
  }, [open, shown]);
}
