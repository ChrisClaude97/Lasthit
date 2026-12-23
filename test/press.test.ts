import assert from 'node:assert/strict';
import { test } from 'node:test';
// @ts-expect-error It has no types of its own.
import PressResponder from 'react-native-web/dist/modules/usePressEvents/PressResponder';
import '../src/press';

test('a button never goes deaf: a press cut short by selecting text is forgotten when the gesture ends', async () => {
  const heard = new Map<string, Set<() => void>>(); (globalThis as any).document = { addEventListener: (k: string, f: () => void) => { (heard.get(k) ?? heard.set(k, new Set()).get(k)!).add(f); }, removeEventListener: (k: string, f: () => void) => heard.get(k)?.delete(f) };
  let taps = 0;
  const h = new PressResponder({ onPress: () => { taps++; } }).getEventHandlers(), el = { tagName: 'DIV', getAttribute: () => null }, click = () => h.onClick({ currentTarget: el, target: el, stopPropagation: () => {}, preventDefault: () => {}, nativeEvent: {}, altKey: false });
  click(); assert.equal(taps, 1);
  h.onResponderTerminate({ nativeEvent: { type: 'selectionchange' }, currentTarget: el, persist: () => {} }); click(); assert.equal(taps, 1, 'the click of that same gesture still does nothing'); click(); assert.equal(taps, 2, 'the next one does');
  // Without that click, as when the finger leaves somewhere else.
  h.onResponderTerminate({ nativeEvent: { type: 'selectionchange' }, currentTarget: el, persist: () => {} }); for (const f of [...(heard.get('touchend') ?? [])]) f(); assert.ok([...heard.values()].every((s) => !s.size)); await new Promise((f) => setTimeout(f, 450)); click(); assert.equal(taps, 3);
});
