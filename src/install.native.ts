/** The installed app is already on the phone. */
export type How = 'ask' | 'iphone' | 'android' | 'computer' | 'inside';
export const IPHONE = false, STANDALONE = false;
export const useInstall = (): How | null => null;
export const install = async () => {};
export const already = () => {};
