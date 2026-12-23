import { API_URL } from './config';
import { IPHONE, STANDALONE } from './install';
import type { Lang } from './types';

/** What the phone does with notifications. */
export interface Phone {
  /** What the person answered to the phone's own question: not asked yet, yes, or no. */
  state(): Promise<'ask' | 'yes' | 'no'>;
  /** Shows the phone's own question. Called straight from the tap: browsers want it that way. */
  allow(): Promise<boolean>;
  /** The address of this phone: Expo's in the installed app, and the browser's own on the web. */
  token(): Promise<string | null>;
  /** The three kinds in the phone's own settings, in the person's language. */
  names(lang: Lang): Promise<void>;
  onTap(open: (url: string) => void): () => void;
  /** Opens the phone's settings, where that is possible. */
  settings?(): void;
}
const ON = !!API_URL && typeof window !== 'undefined' && window.top === window.self && window.isSecureContext;
const able = ON && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
/** On an iPhone notifications only exist for pages opened from the home screen. */
export const FIRST_INSTALL = ON && !able && IPHONE && !STANDALONE;

const bytes = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (x) => x.charCodeAt(0));
let key: Promise<Uint8Array<ArrayBuffer>> | null = null;
/** The server's public key. A browser only takes messages signed with it. */
const serverKey = () => (key ??= fetch(`${API_URL.replace(/\/$/, '')}/api/push/key`).then((r) => { if (!r.ok) throw new Error('no key'); return r.json(); }).then((x: { key: string }) => bytes(x.key)).catch((e) => { key = null; throw e; }));
async function subscribe() {
  const worker = await navigator.serviceWorker.ready, k = await serverKey(), old = await worker.pushManager.getSubscription(), same = old?.options.applicationServerKey;
  if (old && same && String(new Uint8Array(same)) === String(k)) return old;
  await old?.unsubscribe(); return worker.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: k });
}
const browser: Phone = {
  async state() { return { default: 'ask', granted: 'yes', denied: 'no' }[Notification.permission] as 'ask' | 'yes' | 'no'; },
  async allow() { const ok = (Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission()) === 'granted'; if (ok) await subscribe().catch(() => {}); return ok; },
  async token() { try { return JSON.stringify(await subscribe()); } catch { return null; } },
  async names() {},
  onTap(open) {
    const read = (e: MessageEvent) => { if (e.data?.lh === 'open' && typeof e.data.url === 'string') open(e.data.url); };
    navigator.serviceWorker.addEventListener('message', read); return () => navigator.serviceWorker.removeEventListener('message', read);
  },
};
/** The preview brings a stand-in, to show the screens. */
export const phone: Phone | null = (globalThis as { LASTHIT_PHONE?: Phone }).LASTHIT_PHONE ?? (able ? browser : null);
