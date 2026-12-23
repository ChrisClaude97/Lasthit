import { createElement, useEffect, useRef } from 'react';
import { View } from 'react-native';
import { c } from '../ui';

const HOME = 'https://www.tiktok.com';
/** TikTok's own player. Since late 2026 TikTok no longer hands out a video's picture, only this player, which shows the cover and plays it here. */
export const TikTok: ((p: { url: string; name: string; onPlay: () => void }) => React.ReactNode) | null = function TikTok({ url, name, onPlay }) {
  const box = useRef<HTMLIFrameElement>(null), told = useRef(false), id = /\/video\/(\d{8,22})$/.exec(url)?.[1];
  useEffect(() => {
    const hear = (e: MessageEvent) => { if (e.origin === HOME && e.source === box.current?.contentWindow && e.data?.type === 'onStateChange' && e.data.value === 1 && !told.current) { told.current = true; onPlay(); } };
    window.addEventListener('message', hear); return () => window.removeEventListener('message', hear);
  }, [onPlay]);
  if (!id) return null;
  return (
    <View style={{ width: '100%', maxWidth: 325, aspectRatio: 9 / 16, borderRadius: 10, overflow: 'hidden', backgroundColor: c.raised }}>
      {createElement('iframe', { ref: box, src: `${HOME}/player/v1/${id}?rel=0`, title: name, loading: 'lazy', allow: 'fullscreen', allowFullScreen: true, style: { border: 0, width: '100%', height: '100%' } })}
    </View>
  );
};
