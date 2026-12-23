/**
 * Buttons that went deaf. If the phone selects some text while a button is being pressed, react-native-web cancels that press, as it should, but it also
 * remembers it until the next real touch. A press without a touch (screen readers, assistants, some keyboards) was ignored from then on, until the page was reloaded.
 * Here the memory lasts only as long as the gesture it belongs to.
 */
// @ts-expect-error It has no types of its own.
import PressResponder from 'react-native-web/dist/modules/usePressEvents/PressResponder';

interface Inside { _selectionTerminated?: boolean; _longPressDispatched?: boolean }
type Handlers = Record<'onClick' | 'onResponderTerminate', (e: unknown) => void>;
const inside = PressResponder.prototype as { _createEventHandlers(this: Inside): Handlers }, make = inside._createEventHandlers;
/** The click of a touch arrives a moment after the finger leaves. */
const AFTER = 400;
inside._createEventHandlers = function () {
  const h = make.call(this), click = h.onClick, cut = h.onResponderTerminate, forget = () => { this._selectionTerminated = false; this._longPressDispatched = false; };
  h.onClick = (e) => { click(e); forget(); };
  h.onResponderTerminate = (e) => {
    cut(e); if (!this._selectionTerminated) return;
    const ends = ['mouseup', 'touchend', 'touchcancel', 'pointerup', 'pointercancel'], done = () => { ends.forEach((x) => document.removeEventListener(x, done, true)); setTimeout(forget, AFTER); };
    ends.forEach((x) => document.addEventListener(x, done, true));
  };
  return h;
};
