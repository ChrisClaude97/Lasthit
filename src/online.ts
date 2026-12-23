import { useEffect, useState } from 'react';

/** Whether the browser has a connection. */
export function useOnline() {
  const [on, setOn] = useState(true);
  useEffect(() => {
    const read = () => setOn(navigator.onLine !== false); read();
    window.addEventListener('online', read); window.addEventListener('offline', read);
    return () => { window.removeEventListener('online', read); window.removeEventListener('offline', read); };
  }, []);
  return on;
}
/** Lets the browser version open without a connection. In the installed app everything is on the phone already. */
export function keepOffline() {
  if (!('serviceWorker' in navigator) || !window.isSecureContext || window.top !== window.self || !process.env.EXPO_PUBLIC_API_URL) return;
  navigator.serviceWorker.register('/sw.js').catch(() => {});
}
