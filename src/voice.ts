import * as Speech from 'expo-speech';
import { Vibration } from 'react-native';
import type { Lang } from './types';

/** Says it out loud with the phone's own voice. A phone without a voice just stays quiet. */
export function speak(text: string, lang: Lang) { try { Speech.stop(); Speech.speak(text, { language: lang === 'es' ? 'es-MX' : 'en-US' }); } catch { /* No voice here. */ } }
export function buzz() { try { Vibration.vibrate([0, 300, 150, 300]); } catch { /* No motor here. */ } }
