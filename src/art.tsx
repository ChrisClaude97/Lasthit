import { ON_KEY } from './look';
import { useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, Image, View, type ImageStyle, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { STATS } from './creators';
import { picture } from './images';
import { broken, usePicture, useRound } from './pictures';
import { placed, useTile } from './sheet';
import { skillInTalent } from './stats';
import { wait } from './late';
import { items, useStore } from './store';
import type { Ability, Hero } from './types';
import { c, chosen, Chip, Head, KEYS, KeyCap, Tx } from './ui';

/** Valve's talent tree icon (icons/talents.svg). */
const TREE = 'M37.6096 77C21.5893 76.9663 8.1562 67.3855 2.65317 52.9385C-3.52405 36.732 1.36379 17.9829 14.4177 7.80434C30.8088 -4.97568 53.4277 -1.74279 65.5377 15.1794C78.6759 33.5412 74.0493 59.7748 54.9362 71.6876C49.2646 75.2236 43.0453 76.8906 37.6096 77ZM60.5404 55.4726C55.9138 58.6719 52.113 63.2771 45.506 62.5699C41.3177 62.1236 38.5619 65.1713 38.5619 69.3556C38.5619 70.3995 38.6293 71.4519 38.5535 72.4958C38.4608 73.8429 39.0507 74.2554 40.3064 74.0449C43.3318 73.523 46.3151 72.8663 49.1466 71.6371C67.4086 63.6812 75.5073 41.8171 67.1052 23.1522C58.8633 4.82402 37.7361 -2.59311 20.6876 6.853C7.54101 14.1354 0.251387 29.7021 3.18409 44.8058C6.08308 59.7495 14.6789 69.7092 29.6964 73.4219C34.9803 74.7269 34.4073 74.9205 34.4494 69.8523C34.4494 69.7176 34.4494 69.5913 34.4494 69.4566C34.4494 65.1208 31.7695 62.2836 27.3957 62.5446C23.7046 62.7635 20.6118 61.7701 17.7465 59.5643C15.9767 58.2004 13.9963 57.0975 12.0075 55.1696C16.8448 54.8496 20.9826 54.9843 24.2945 58.394C25.0951 59.2191 25.7777 60.2799 27.1092 60.3557C29.3425 60.4735 31.2976 61.2228 32.9746 62.7214C33.9606 63.6054 34.5421 63.4118 34.6601 62.031C34.8961 59.2191 34.8286 56.4156 34.7191 53.6036C34.5927 50.3455 32.9831 48.5775 29.747 47.904C27.1514 47.3652 24.522 47.7777 21.9264 47.5504C19.8702 47.3736 17.5611 47.8619 15.8335 46.6327C12.5215 44.2754 10.0439 41.0593 7.49044 37.7759C8.67027 37.3718 9.52143 37.8517 10.3726 38.0538C14.0553 38.9125 17.7465 40.3353 20.1146 43.1473C22.0697 45.4709 23.9743 46.0097 26.6457 45.875C28.82 45.7656 31.0869 45.4541 32.9746 47.1294C34.2724 48.2744 34.8034 47.5504 34.7696 46.1444C34.7022 43.5345 34.5674 40.9246 34.5 38.3063C34.4831 37.5149 33.9016 37.2203 33.4381 36.7741C31.0363 34.4925 28.2638 33.4654 24.9013 33.8274C23.3843 33.9874 21.6989 34.2652 20.2915 33.356C16.2211 30.7124 14.207 26.5618 12.3361 22.3103C16.6509 24.7518 20.8646 27.2606 23.7467 31.4028C24.3619 32.2868 25.2131 32.5141 26.1317 32.4383C28.7694 32.2278 31.129 32.6825 33.1685 34.5515C34.2556 35.5533 34.7781 34.8209 34.7949 33.6254C34.8286 31.7311 34.8371 29.8368 34.8286 27.9426C34.8202 23.952 34.4073 23.4047 30.5307 22.4955C29.3003 22.2092 28.1711 21.8641 27.4042 20.7191C25.2215 17.4525 24.2776 13.7902 23.6287 9.57233C27.0081 12.1317 29.6627 14.8595 30.9689 18.4796C31.66 20.416 32.7977 21.4852 34.4578 22.3524C36.9607 23.6573 40.6772 22.0409 41.6042 19.3468C42.9863 15.3309 45.7083 12.3422 49.2056 9.69862C49.2393 11.635 48.6747 13.1757 48.2365 14.7248C47.0988 18.6901 45.7673 22.445 40.7109 23.0343C38.9159 23.2448 38.0479 24.676 38.1406 26.6292C38.2417 28.8434 38.149 31.0744 38.1743 33.297C38.1827 33.8611 37.9804 34.5767 38.6041 34.9051C39.2193 35.225 39.7755 34.7283 40.1547 34.3578C41.9497 32.6235 44.0987 32.2531 46.4667 32.472C47.7814 32.5898 48.7168 32.0931 49.5849 30.9397C52.4923 27.0754 56.4952 24.5413 61.0123 21.9567C59.6133 25.1559 58.0964 27.7152 56.2761 30.1062C54.3126 32.6824 51.9698 34.4589 48.4472 33.92C47.5539 33.7853 46.61 34.0126 45.7083 33.9116C42.5902 33.5496 40.9721 36.0416 38.8063 37.4813C38.5956 37.616 38.5198 38.0538 38.5029 38.3568C38.3765 40.9667 38.267 43.5766 38.1743 46.1865C38.1237 47.6767 38.6799 48.2323 39.9777 47.1631C41.3851 46.0097 42.9694 45.7235 44.7307 45.8413C45.9695 45.9255 47.2252 45.7656 48.4556 45.875C49.9978 46.0181 50.9501 45.3699 51.9192 44.1996C55.3576 40.0575 60.1358 38.5168 65.2849 37.7002C62.8916 41.0762 60.3128 44.2417 57.043 46.7674C56.6132 47.0958 56.116 47.1715 55.5767 47.2305C53.04 47.5167 50.495 47.6346 47.9415 47.6177C46.2476 47.6093 44.4948 47.4325 42.8767 47.9966C41.0648 48.6364 38.9496 49.2594 38.5282 51.4484C37.8625 54.9254 38.1574 58.4867 38.2333 62.0142C38.2585 63.3107 38.8569 63.6475 39.9356 62.7719C41.2671 61.7027 42.6239 60.6166 44.4273 60.583C46.3656 60.5493 47.655 59.4969 48.9275 58.2088C52.2057 54.9002 56.2846 54.8244 60.5404 55.4726Z';
/** Pictures that already opened, so going back to a screen doesn't blink. */
const opened = new Set<string>();
interface Box { w: number; h: number; r?: number; style?: StyleProp<ViewStyle>; label?: string }
/** One official picture. Until it is there, its small copy from the sheet stands in its place, and without the sheet `children`: never a broken picture. */
function Art({ path, fit = 'cover', children, ...box }: Box & { path: string; fit?: 'cover' | 'contain'; children: ReactNode }) {
  return <One key={`${path}|${useRound()}`} path={path} fit={fit} {...box}>{children}</One>;
}
/** A picture that doesn't come is asked for again this many times, the first one right away and from the original. After this many milliseconds the letters or the key that stand in its place take their full color, and the app says that pictures are on their way. */
const TRIES = 2, SLOW = 350;
/** What stands where a picture is on its way: a soft box that breathes, so it never reads as empty or broken. */
export const Waiting = ({ style }: { style?: StyleProp<ViewStyle> }) => <View {...({ dataSet: { wait: '' } } as object)} style={[{ backgroundColor: c.line }, style]} />;
/** The letters or the key of a picture from the very first moment, dim: a box with nothing inside reads as a picture that is missing. */
const Soft = ({ children }: { children: ReactNode }) => <View {...({ dataSet: { wait: '' } } as object)} style={{ backgroundColor: c.line }}><View style={{ opacity: 0.45 }}>{children}</View></View>;
/** Rows with the shape of what is coming: a picture, a name and a line under it. */
export const Bones = ({ n = 3 }: { n?: number }) => <>{Array.from({ length: n }, (_, i) => <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Waiting style={{ width: 64, height: 36, borderRadius: 7 }} /><View style={{ flex: 1, gap: 8 }}><Waiting style={{ width: `${[72, 50, 62][i % 3]}%`, height: 14, borderRadius: 7 }} /><Waiting style={{ width: `${[43, 30, 37][i % 3]}%`, height: 11, borderRadius: 6 }} /></View></View>)}</>;
function One({ path, fit, children, w, h, r = 8, style, label }: Box & { path: string; fit: 'cover' | 'contain'; children: ReactNode }) {
  const tile = useTile(path), [n, setN] = useState(0), src = usePicture(path, n), [state, set] = useState<'wait' | 'ok' | 'bad'>('wait'), [slow, setSlow] = useState(false), now = src && opened.has(src) && state !== 'bad' ? 'ok' : state;
  useEffect(() => { if (state !== 'wait') return; let off = () => {}; const id = setTimeout(() => { setSlow(true); off = wait(); }, SLOW); return () => { clearTimeout(id); off(); }; }, [state]);
  const again = useRef<ReturnType<typeof setTimeout> | undefined>(undefined); useEffect(() => () => clearTimeout(again.current), []);
  return (
    <View testID={`art:${now}:${path}`} accessible={!!label} accessibilityRole={label ? 'image' : undefined} accessibilityLabel={label} aria-hidden={label ? undefined : true}
      style={[{ width: w, height: h, borderRadius: r, overflow: 'hidden' }, style]}>
      {/* It stays below until this very picture is painted: a picture seen before still takes a moment on a new screen. */}
      {state === 'ok' ? null : tile ? <View style={{ width: w, height: h, ...(placed(tile, w, h) as object) }} /> : state === 'bad' || slow || !src ? children : <Soft>{children}</Soft>}
      {src && state !== 'bad' ? (
        <Image key={n} source={{ uri: src }} resizeMode={fit} style={[{ position: 'absolute', top: 0, left: 0, width: w, height: h } as ImageStyle, now === 'ok' ? null : { opacity: 0 }]}
          onLoad={() => { opened.add(src); set('ok'); }} onError={() => { opened.delete(src); if (n < TRIES) again.current = setTimeout(() => setN(n + 1), 900 * n); else { set('bad'); broken(path); } }} />
      ) : null}
    </View>
  );
}
const letters = (name: string) => {
  const w = name.replace(/[^A-Za-zÀ-ÿ' -]/g, '').split(/[ -]+/).filter((x) => x && !/^(of|the|de|del|la|el)$/i.test(x));
  return (w.length > 1 ? w[0][0] + w[1][0] : (w[0] ?? name).slice(0, 2)).toUpperCase();
};
const Mark = ({ w, h, text, back }: { w: number; h: number; text: string; back: string }) => (
  <View style={{ width: w, height: h, backgroundColor: back, alignItems: 'center', justifyContent: 'center' }}><Head size={0.56 * h} color={ON_KEY}>{text}</Head></View>
);
/** The hero's official portrait. `square` for tight places. Without the picture: initials on the attribute's color. */
export const Portrait = ({ hero, w = 64, square, r, style, label }: { hero: Hero; w?: number; square?: boolean } & Omit<Partial<Box>, 'w' | 'h'>) => {
  const h = square ? w : Math.round((w * 9) / 16);
  return <Art path={picture.hero(hero)} w={w} h={h} r={r ?? (w > 90 ? 10 : 7)} style={style} label={label}><Mark w={w} h={h} text={letters(hero.name)} back={c[hero.attr]} /></Art>;
};
/** Valve's renders are this many times wider than tall, with an empty background. */
const RENDER = 1.6;
/**
 * The large picture on the hero's page and on top of a creator guide: the whole hero, never cut, at any width.
 * Its size comes from the page itself, not from measuring it, so it can't be left without a picture. While the render arrives, or if it fails, the portrait fills the same place.
 */
export function Banner({ hero, children }: { hero: Hero; children?: ReactNode }) {
  const [far, setFar] = useState(0), src = usePicture(picture.big(hero), far), small = usePicture(picture.hero(hero), far), [lost, setLost] = useState<string | null>(null), [has, setHas] = useState<string | null>(null), round = useRound(), [state, set] = useState<{ of: string; is: 'ok' | 'bad' } | null>(null), mark = `${src}|${round}`, is = src && opened.has(src) ? 'ok' : state?.of === mark ? state.is : 'wait', id = `glow-${hero.key}`, all = { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 } as const;
  return (
    <View testID={`banner:${is}`} style={{ borderRadius: 18, overflow: 'hidden', backgroundColor: c.card }}>
      <View style={all}><Svg width="100%" height="100%"><Defs><LinearGradient id={id} x1="0.5" y1="0" x2="0.5" y2="1"><Stop offset="0" stopColor={c[hero.attr]} stopOpacity={0.34} /><Stop offset="1" stopColor={c.card} stopOpacity={1} /></LinearGradient></Defs><Rect width="100%" height="100%" fill={`url(#${id})`} /></Svg></View>
      <View accessible accessibilityRole="image" accessibilityLabel={hero.name} style={{ width: '100%', aspectRatio: RENDER }}>
        {is === 'ok' || (small && has === small) ? null : <View testID="banner-name" style={[all, { alignItems: 'center', justifyContent: 'center', opacity: small && lost !== small ? 0.45 : 1 }]}><Mark w={224} h={126} text={letters(hero.name)} back={c[hero.attr]} /></View>}
        {is !== 'ok' && small && lost !== small ? <Image testID="banner-small" source={{ uri: small }} resizeMode="contain" style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' } as ImageStyle} onLoad={() => setHas(small)} onError={() => { setLost(small); broken(picture.hero(hero)); }} /> : null}
        {src && is !== 'bad' ? <Image source={{ uri: src }} resizeMode="contain" style={[{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' } as ImageStyle, is === 'ok' ? null : { opacity: 0 }]}
          onLoad={() => { opened.add(src); set({ of: mark, is: 'ok' }); }} onError={() => { opened.delete(src); if (!far) return setFar(1); set({ of: mark, is: 'bad' }); broken(picture.big(hero)); }} /> : null}
      </View>
      {children}
    </View>
  );
}
const Letter = ({ k, size }: { k: string; size: number }) => (
  <View style={{ position: 'absolute', right: 0, bottom: 0, minWidth: size, height: size, borderTopLeftRadius: 5, backgroundColor: KEYS[k], alignItems: 'center', justifyContent: 'center' }}><Head size={0.86 * size} color={ON_KEY}>{k}</Head></View>
);
/** An ability's official icon with its key on the corner. Without the picture: the key alone, as big as the icon. */
export const Skill = ({ a, size = 38, bare }: { a: Ability; size?: number; /** No key on the corner. */ bare?: boolean }) => (
  <View style={{ width: size, height: size }}>
    <Art path={picture.skill(a)} w={size} h={size} r={Math.round(size / 5)}><KeyCap k={a.key} size={size} /></Art>
    {bare || size < 24 ? null : <Letter k={a.key} size={Math.round(0.4 * size)} />}
  </View>
);
export const Tree = ({ size = 38 }: { size?: number }) => (
  <View style={{ width: size, height: size, borderRadius: Math.round(size / 5), backgroundColor: c.raised, alignItems: 'center', justifyContent: 'center' }}><Svg width={0.72 * size} height={0.76 * size} viewBox="0 0 73 77"><Path d={TREE} fill={c.all} /></Svg></View>
);
/** One level of a skill order: an ability, a talent or attributes. `k`: Q W E R, T or S. */
export const Point = ({ hero, k, size = 42 }: { hero: Hero; k: string; size?: number }) => {
  const a = hero.ab.find((x) => x.key === k);
  return a ? <Skill a={a} size={size} /> : k === 'T' ? <Tree size={size} /> : <Art path={picture.stats} w={size} h={size} r={Math.round(size / 5)}><KeyCap k="+" size={size} /></Art>;
};
export const letterOf = (hero: Hero, id: number) => (id === STATS ? 'S' : hero.ab.find((a) => a.id === id)?.key ?? 'T');
/** A talent shows the ability it names. Talents about health, speed or damage show the talent tree. */
export const Talent = ({ hero, t, size = 32 }: { hero: Hero; t: { en: string; icon?: string }; size?: number }) => {
  const a = skillInTalent(hero, t.en);
  return a ? <Skill a={a} size={size} /> : t.icon ? <Art path={picture.extra(t.icon)} w={size} h={size} r={Math.round(size / 5)}><Tree size={size} /></Art> : <Tree size={size} />;
};
export const ItemArt = ({ k, w = 44, name }: { k: string; w?: number; /** For items that no longer exist. */ name?: string }) => {
  const { lang } = useStore(), h = Math.round((w * 64) / 88);
  return <Art path={picture.item(k)} w={w} h={h} r={Math.max(4, Math.round(w / 9))}><Mark w={w} h={h} text={letters(name ?? items[k]?.[lang] ?? k)} back={c.dim} /></Art>;
};
/** A small icon and its name, for lists inside a text. */
const Pair = ({ icon, children, color, size = 14, bold, sub }: { icon: ReactNode; children: ReactNode; color?: string; size?: number; bold?: boolean; sub?: string }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: size > 15 ? 10 : 6, flexShrink: 1 }}>{icon}<View style={{ flexShrink: 1 }}><Tx size={size} color={color} bold={bold ?? size > 15}>{children}</Tx>{sub ? <Tx size={13} color={c.dim}>{sub}</Tx> : null}</View></View>
);
export const TreeName = ({ children, color }: { children: string; color?: string }) => <Pair color={color} icon={<Tree size={20} />}>{children}</Pair>;
export const StatsName = ({ children, color }: { children: string; color?: string }) => <Pair color={color} icon={<Art path={picture.stats} w={20} h={20} r={4}><KeyCap k="+" size={20} /></Art>}>{children}</Pair>;
export const SkillName = ({ a, extra = '', color, size }: { a: Ability; extra?: string; color?: string; size?: number }) => { const { lang } = useStore(); return <Pair size={size} color={color} icon={<Skill a={a} size={20} bare />}>{a[lang] + extra}</Pair>; };
export const ItemName = ({ k, name, extra = '', color, size, w = 28, bold, sub }: { k: string; name?: string; extra?: string; color?: string; size?: number; w?: number; bold?: boolean; /** Its other name, below. */ sub?: string }) => { const { lang } = useStore(); return <Pair size={size} color={color} bold={bold} sub={sub} icon={<ItemArt k={k} w={w} name={name} />}>{(name ?? items[k]?.[lang] ?? k) + extra}</Pair>; };
export const HeroName = ({ hero, extra = '', color, size }: { hero: Hero; extra?: string; color?: string; size?: number }) => <Pair size={size} color={color} icon={<Portrait hero={hero} w={32} r={4} />}>{hero.name + extra}</Pair>;
export const Wrap = ({ children, gap = 8 }: { children: ReactNode; gap?: number }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', rowGap: gap, columnGap: 14 }}>{children}</View>;

const SHAPE = { str: 'M12 1 22 6V15.5L12 23 2 15.5V6Z', agi: 'M12 0 23 12 12 24 1 12Z', int: 'M12 1A11 11 0 1 1 11.9 1Z', all: 'M7.5 1.5H16.5L22.5 7.5V16.5L16.5 22.5H7.5L1.5 16.5V7.5Z' };
/** Strength, agility, intelligence or universal, with Valve's icon. */
export const Attribute = ({ attr, size = 18, label }: { attr: Hero['attr']; size?: number; label?: string }) => (
  <Art path={picture.attr(attr)} w={size} h={size} r={size / 2} label={label}><Svg width={size} height={size} viewBox="0 0 24 24"><Path d={SHAPE[attr]} fill={c[attr]} /></Svg></Art>
);
/** Our own drawings: Valve has no picture for roles or positions. */
const SWORD = 'M20.5 2 22 3.5 10.5 15l1.8 1.8-1.4 1.4-2.2-2.2-4 4 .3 1.5L3.5 23 1 20.5l1.5-1.5 1.5.3 4-4-2.2-2.2 1.4-1.4L9 13.5Z';
const SHIELD = 'M12 1.5 21 4.5V11C21 16.5 17.2 20.8 12 22.5 6.8 20.8 3 16.5 3 11V4.5ZM12 5 6.3 6.9V11c0 3.7 2.3 6.7 5.7 8.1Z';
const HEART = 'M12 21.5C5 16.5 2 12.9 2 8.9 2 5.7 4.4 3.5 7.2 3.5 9.1 3.5 10.9 4.5 12 6.2 13.1 4.5 14.9 3.5 16.8 3.5 19.6 3.5 22 5.7 22 8.9 22 12.9 19 16.5 12 21.5ZM11 8.5V11H8.5V13H11V15.5H13V13H15.5V11H13V8.5Z';
const BOLT = 'M13.5 1 4 13.5H11L9.5 23 20 9.5H12.5Z';
const WARD = 'M12 4C6.5 4 2.5 8 1 12 2.5 16 6.5 20 12 20S21.5 16 23 12C21.5 8 17.5 4 12 4ZM12 7.5A4.5 4.5 0 1 1 11.9 7.5ZM12 10A2 2 0 1 0 12.1 10Z';
const GLYPH: Record<string, string> = {
  1: SWORD, 2: BOLT, 3: SHIELD, 4: 'M2 11 9 4V8.5H15V4L22 11 15 18V13.5H9V18Z', 5: WARD,
  Carry: SWORD, Support: HEART, Nuker: 'M12 1 14.6 7.7 21.5 5.5 17.8 11.6 23 16.2 16.1 16.5 15 23 11 17.3 5 20.5 6.7 13.9 1 10.2 7.8 9.2Z', Durable: SHIELD,
  Disabler: 'M7 10V7A5 5 0 0 1 17 7V10H19V22H5V10ZM9.5 10H14.5V7A2.5 2.5 0 0 0 9.5 7Z', Initiator: 'M4 2H6V3.5L20 7.5 6 13V22H4Z',
  Escape: 'M13 2 22 12 13 22V16H9V8H13ZM2 8H4V16H2ZM5.5 8H7.5V16H5.5Z', Pusher: 'M5 2H8V4.5H10.5V2H13.5V4.5H16V2H19V9L17 11V18L20 22H4L7 18V11L5 9Z',
};
/** `of`: a position from 1 to 5, or one of Valve's role names. */
export const Role = ({ of, size = 16, color = c.dim }: { of: number | string; size?: number; color?: string }) => (GLYPH[of] ? <Svg width={size} height={size} viewBox="0 0 24 24" aria-hidden><Path d={GLYPH[of]} fill={color} fillRule="evenodd" /></Svg> : null);
/** Icon and name of each position: "Carry, Mid". */
export const Positions = ({ list, on, size = 14, color = c.dim }: { list: number[]; /** The one this is about, brighter. */ on?: number; size?: number; color?: string }) => {
  const { t } = useStore();
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 10 }}>{list.map((p) => <View key={p} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Role of={p} size={size} color={p === on ? c.ink : color} /><Tx size={size} bold={p === on} color={p === on ? c.ink : color}>{t.posName[p]}</Tx></View>)}</View>;
};
export const PosChip = ({ p, on, any, onPress }: { p: number; on?: boolean; /** How "all" is called here. */ any?: string; onPress: () => void }) => { const { t } = useStore(); return <Chip label={p ? t.posName[p] : any ?? t.all} icon={p ? <Role of={p} size={17} color={on ? c.onPick : c.dim} /> : undefined} on={on} onPress={onPress} />; };
/** The position somebody is going to play, all six choices on one line of any phone, so what comes below stays on the screen. */
export const PosPick = ({ value, any, onPick, real }: { value: number; /** Without it, only the five positions. */ any?: string; onPick: (p: number) => void; /** The only positions there are games of. The others can't be chosen. */ real?: number[] }) => {
  const { t } = useStore();
  return (
    <View style={{ flexDirection: 'row', gap: 5 }}>{(any ? [0, 1, 2, 3, 4, 5] : [1, 2, 3, 4, 5]).map((p) => { const on = value === p, name = p ? t.posName[p] : any!, off = !!real && !!p && !real.includes(p); return (
      <Pressable key={p} testID={`pos-${p}`} accessibilityRole="button" accessibilityLabel={off ? `${name}: ${t.ro.draft.off}` : name} {...chosen(on)} disabled={off} aria-disabled={off} onPress={() => onPick(p)} style={({ pressed }) => ({ flex: 1, maxWidth: 112, minHeight: 62, borderRadius: 12, borderWidth: 1.5, borderColor: on ? c.pick : c.line, backgroundColor: on ? c.pick : 'transparent', alignItems: 'center', justifyContent: 'center', gap: 3, paddingVertical: 5, paddingHorizontal: 4, opacity: pressed ? 0.7 : 1, ...(off ? { borderStyle: 'dashed' as const } : {}) })}>
        {p ? <Role of={p} size={17} color={on ? c.onPick : c.dim} /> : null}<Tx size={12} bold color={on ? c.onPick : off ? c.dim : c.ink} style={{ textAlign: 'center', lineHeight: 14 }}>{name}</Tx>{off ? <Tx size={11} color={c.dim} style={{ textAlign: 'center' }}>{t.ro.draft.off}</Tx> : null}
      </Pressable>); })}</View>
  );
};
/** A skill outside Q, W, E and R, from Valve's patch notes. */
export const Extra = ({ icon, size = 34 }: { icon: string; size?: number }) => <Art path={picture.extra(icon)} w={size} h={size} r={Math.round(size / 5)}><View style={{ width: size, height: size, backgroundColor: c.raised, alignItems: 'center', justifyContent: 'center' }}><Role of="Nuker" size={Math.round(0.5 * size)} /></View></Art>;
