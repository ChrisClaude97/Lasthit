import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { useShown } from '../nav';
import { heroes, items } from '../store';
import { CONNECTED, useServer } from './api';
import { draftKey, FIRST_KEY, readDraft, type Draft } from './draft';

/** The guide somebody was writing on this device and hasn't published. Home and Creators say the same about it. */
export function useMyDraft(): Draft | null {
  const { me } = useServer(), shown = useShown(), [guide, set] = useState<Draft | null>(null), user = me?.name;
  useEffect(() => {
    if (!shown || !CONNECTED) return; let off = false;
    (async () => { const facts = { heroes, items }, x = readDraft(await AsyncStorage.getItem(draftKey(user)), facts) ?? readDraft(await AsyncStorage.getItem(FIRST_KEY), facts); if (!off) set(x); })().catch(() => {});
    return () => { off = true; };
  }, [shown, user]);
  return guide;
}
