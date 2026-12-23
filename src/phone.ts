import type { Lang } from './types';

/** What the phone does with notifications. */
export interface Phone {
  /** What the person answered to the phone's own question: not asked yet, yes, or no. */
  state(): Promise<'ask' | 'yes' | 'no'>;
  /** Shows the phone's own question. */
  allow(): Promise<boolean>;
  /** The address of this phone for Expo's service. */
  token(): Promise<string | null>;
  /** The three kinds in the phone's own settings, in the person's language. */
  names(lang: Lang): Promise<void>;
  onTap(open: (url: string) => void): () => void;
  settings(): void;
}
/** A browser has none: there the notices are inside the app. The preview brings a stand-in, to show the screens. */
export const phone: Phone | null = (globalThis as { LASTHIT_PHONE?: Phone }).LASTHIT_PHONE ?? null;
