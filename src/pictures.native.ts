import { Directory, File, Paths } from 'expo-file-system';
import { addNetworkStateListener, getNetworkStateAsync, NetworkStateType } from 'expo-network';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { CDN } from './images';
import { Shelf } from './shelf';

const dir = new Directory(Paths.cache, 'pictures');
const shelf = new Shelf({
  list: () => { if (!dir.exists) dir.create({ intermediates: true, idempotent: true }); return dir.list().filter((f): f is File => f instanceof File && f.name.endsWith('.png')).map((f) => f.name); },
  save: async (path, name) => {
    // Half a file must never look like a picture: it gets its real name only when it is whole.
    const part = new File(dir, `${name}.part`); await File.downloadFileAsync(CDN + path, part, { idempotent: true });
    if (!part.size || part.size < 100) { part.delete(); throw new Error('empty picture'); }
    const done = new File(dir, name); if (done.exists) done.delete(); part.move(done);
  },
  uri: (name) => new File(dir, name).uri, drop: (name) => { const f = new File(dir, name); if (f.exists) f.delete(); },
});
AppState.addEventListener('change', (s) => { if (s === 'active') shelf.retry(); });
let online = true;
addNetworkStateListener((n) => { const was = online; online = n.isInternetReachable !== false && n.isConnected !== false; if (online && !was) shelf.retry(); });
/** Goes up when the connection comes back, so pictures that failed are tried again. */
export const useRound = () => useSyncExternalStore((f) => shelf.onChange(f), () => shelf.round);
/** The saved file. The first time, it is saved and then shown; if the phone can't save it, it comes straight from Valve. */
export function usePicture(path: string, _tries = 0): string | null {
  const [, again] = useState(0), saved = shelf.uri(path), [direct, setDirect] = useState(false);
  useEffect(() => { let on = true; if (!shelf.uri(path)) shelf.want(path).then((ok) => { if (on) { setDirect(!ok); again((n) => n + 1); } }); return () => { on = false; }; }, [path]);
  return saved ?? (direct ? CDN + path : null);
}
export const broken = (path: string) => shelf.broken(path);
export async function savePictures(paths: string[], onStep: (n: number) => void): Promise<number> {
  shelf.retry(); const off = shelf.onChange(() => onStep(shelf.count(paths)));
  try { return await shelf.fill(paths); } finally { off(); }
}
export const savedPictures = (paths: string[]): number | null => shelf.count(paths);
/** All of them, on their own, only over Wi-Fi: it is about 50 MB. On mobile data the phone saves just what it shows. */
let saving = false;
export async function saveOnWifi(paths: string[]) {
  if (saving || shelf.count(paths) === paths.length) return;
  const net = await getNetworkStateAsync().catch(() => null);
  if (net?.type !== NetworkStateType.WIFI || net.isInternetReachable === false) return;
  saving = true; try { await shelf.fill(paths, () => AppState.currentState === 'active', 3); } finally { saving = false; }
}
