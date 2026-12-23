import * as N from 'expo-notifications';
import { Linking, Platform } from 'react-native';
import { PUSH_ID } from './config';
import { strings } from './i18n';
import { KINDS } from './notify';
import type { Phone } from './phone';

// With the app open nothing jumps on top of what they are reading; it stays in the phone's list.
N.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: false, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }) });
const read = (r: N.NotificationResponse | null) => { const u = r?.notification.request.content.data?.url; return typeof u === 'string' ? u : null; };

export const FIRST_INSTALL = false;
export const phone: Phone | null = PUSH_ID ? {
  async state() { const p = await N.getPermissionsAsync(); return p.granted || p.ios?.status === N.IosAuthorizationStatus.PROVISIONAL ? 'yes' : p.canAskAgain ? 'ask' : 'no'; },
  async allow() { return (await N.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true, allowBadge: false } })).granted; },
  async token() { try { return (await N.getExpoPushTokenAsync({ projectId: PUSH_ID })).data; } catch { return null; } },
  async names(lang) {
    if (Platform.OS !== 'android') return;
    for (const k of KINDS) await N.setNotificationChannelAsync(k, { name: strings[lang].push.kinds[k].name, importance: k === 'patch' ? N.AndroidImportance.HIGH : N.AndroidImportance.DEFAULT, ...(k === 'mine' ? { sound: null } : {}) }).catch(() => {});
  },
  onTap(open) {
    // The tap that opened the app, and the ones that come while it is open.
    const first = read(N.getLastNotificationResponse()); if (first) { N.clearLastNotificationResponse(); open(first); }
    const sub = N.addNotificationResponseReceivedListener((r) => { const u = read(r); if (u) { N.clearLastNotificationResponse(); open(u); } });
    return () => sub.remove();
  },
  settings() { Linking.openSettings().catch(() => {}); },
} : null;
