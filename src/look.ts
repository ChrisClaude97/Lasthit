import { NEW_LOOK } from './newLook';
import { Platform } from 'react-native';

/**
 * The colors. One meaning each: `hot` is what can be tapped or is chosen, `good` and `bad` are only that, `warn` is a notice.
 * The new ones (dark blue, and a light theme) wait for the owner's yes: until then only a copy built with EXPO_PUBLIC_LOOK=1 has them.
 */
export { NEW_LOOK };
export type Shade = 'bg' | 'card' | 'raised' | 'line' | 'edge' | 'ink' | 'dim' | 'hot' | 'onHot' | 'tint' | 'good' | 'bad' | 'warn' | 'onWarn' | 'alarm' | 'onAlarm' | 'fresh' | 'onFresh' | 'pick' | 'onPick' | 'goodBack' | 'goodLine' | 'even' | 'str' | 'agi' | 'int' | 'all' | 'onAll' | 'old' | 'onOld' | 'q' | 'w' | 'e' | 'r';
type Shades = Record<Shade, string>;
const BEFORE: Shades = {
  bg: '#082226', card: '#0F3238', raised: '#17434A', line: '#235159', edge: '#0F3238', ink: '#F0F4EC', dim: '#A3BDB9', hot: '#FF6B4A', onHot: '#2A0B04', tint: '#3A1A10', good: '#B4DC72', bad: '#FF9A85', warn: '#FF6B4A', onWarn: '#2A0B04', alarm: '#FF6B4A', onAlarm: '#2A0B04', fresh: '#FF6B4A', onFresh: '#2A0B04', pick: '#F0F4EC', onPick: '#082226',
  goodBack: '#0B2A1E', goodLine: '#2E5B3C', even: '#D9B45B', str: '#E2674B', agi: '#7DBE6B', int: '#5BA7E0', all: '#D9B45B', onAll: '#241A02', old: '#C9B3FF', onOld: '#1B1238', q: '#8FD0DA', w: '#B4DC72', e: '#E9C46A', r: '#FF8A6E',
};
/** Night blue, with the blue of Aghanim for what can be tapped: green, red and yellow stay free for what they mean. */
export const DARK: Shades = {
  bg: '#0A1330', card: '#16234D', raised: '#24356B', line: '#40558F', edge: '#2A3C74', ink: '#F7F9FF', dim: '#C9D5F2', hot: '#3CCBFF', onHot: '#04182F', tint: '#123A66', good: '#5EE68C', bad: '#FF8080', warn: '#FFD34D', onWarn: '#2A1E00', alarm: '#FF8080', onAlarm: '#2B0408', fresh: '#FFD34D', onFresh: '#2A1E00', pick: '#F7F9FF', onPick: '#0A1536',
  goodBack: '#0D3A33', goodLine: '#2C7A5C', even: '#9DB0DC', str: '#FF9C7A', agi: '#9BD8C0', int: '#8FB8FF', all: '#FFD34D', onAll: '#2A1E00', old: '#FFD34D', onOld: '#2A1E00', q: '#BFD6FF', w: '#A3C1FF', e: '#C3B4FF', r: '#E0B8FF',
};
export const LIGHT: Shades = {
  bg: '#E6EDFA', card: '#FFFFFF', raised: '#CBD9F6', line: '#9FB2DA', edge: '#C6D3EE', ink: '#0A1536', dim: '#3B4A75', hot: '#0A58B4', onHot: '#FFFFFF', tint: '#D3E6FF', good: '#086233', bad: '#B01E27', warn: '#855400', onWarn: '#FFFFFF', alarm: '#B01E27', onAlarm: '#FFFFFF', fresh: '#FFC21A', onFresh: '#2A1E00', pick: '#0A1536', onPick: '#FFFFFF',
  goodBack: '#DDF5E6', goodLine: '#6DBB8D', even: '#7A8BB8', str: '#C4532F', agi: '#2E7D66', int: '#2F66C9', all: '#855400', onAll: '#FFFFFF', old: '#FFC21A', onOld: '#2A1E00', q: '#BFD6FF', w: '#A3C1FF', e: '#C3B4FF', r: '#E0B8FF',
};
const names = Object.keys(DARK) as Shade[], web = Platform.OS === 'web';
/** On the website each color is a name the page can change at once, without drawing anything again. Phones take the dark ones. */
export const c: Shades = !NEW_LOOK ? BEFORE : web ? (Object.fromEntries(names.map((k) => [k, `var(--${k})`])) as Shades) : DARK;
/** Letters over the colors of the keys, which are pale in both themes. */
export const ON_KEY = NEW_LOOK ? '#0A1536' : '#0A1D20';
/** Over the picture of the map, which is dark in both themes. */
export const ON_MAP = NEW_LOOK ? { mark: '#FFD34D', heat: '#3CCBFF', dark: '#0A1330', ink: '#F7F9FF', radiant: '#8FD6FF', dire: '#D7B0FF' } : { mark: BEFORE.all, heat: BEFORE.hot, dark: BEFORE.bg, ink: BEFORE.ink, radiant: BEFORE.agi, dire: BEFORE.bad };

/** Over the game: the same meanings, always on dark. */
export const OVER = NEW_LOOK ? { calm: '#3CCBFF', soon: '#FFE28A', now: '#FFB81F', may: '#C9D5F2', back: '#FF7070', plate: 'rgba(8,14,38,0.94)', corner: '#0A1330', near: '#FFE9B8', close: '#FFE28A', alarm: '#B3202A', hint: '#C9D5F2', red: '#FF6B6B', yellow: '#FFD34D', green: '#5EE68C' }
  : { calm: '#8FE8CF', soon: '#FFC93C', now: '#FF6B3D', may: '#FFE38A', back: '#B4F06A', plate: 'rgba(7,20,38,0.92)', corner: '#071426', near: '#FFB199', close: '#FFE08A', alarm: '#C93A1B', hint: '#A9BBD0', red: '#FF5A47', yellow: '#FFC93C', green: '#8BE05A' };

export type Theme = 'dark' | 'light';
const KEEP = 'lh.look';
export const themeNow = (): Theme => { try { return NEW_LOOK && web && localStorage.getItem(KEEP) === 'light' ? 'light' : 'dark'; } catch { return 'dark'; } };
/** Puts the colors on the page. */
export function paint(theme: Theme, keep = false) {
  if (!NEW_LOOK || !web || typeof document === 'undefined') return; const all = theme === 'light' ? LIGHT : DARK, root = document.documentElement;
  for (const k of names) root.style.setProperty(`--${k}`, all[k]); root.style.colorScheme = theme; document.body.style.background = all.bg; document.body.style.color = all.ink;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', all.bg); if (keep) try { localStorage.setItem(KEEP, theme); } catch { /* Only for this visit. */ }
}
paint(themeNow());
/** Letters one or two points bigger, the small ones the most: nothing to read under 15. */
export const grown = (size: number) => (!NEW_LOOK ? size : size < 13 ? size + 2 : size <= 14 ? size + 2 : size <= 18 ? size + 1 : size);
