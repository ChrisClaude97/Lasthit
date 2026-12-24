import { Linking, Platform, type GestureResponderEvent } from 'react-native';
import { withLang } from './language';
import { addressOf, type Page } from './nav';
import { heroes } from './store';

/**
 * What makes a link a real one in the browser: an address behind it. Without it the browser ignores Enter and what screen readers and
 * other aids press, and nothing happens. With it, a press the app misses still opens the page, and it can be opened in another tab.
 */
interface Props { accessibilityRole: 'link'; onPress: (e: GestureResponderEvent) => void }
const WEB = Platform.OS === 'web';
/** To another page of LastHit. */
export function linkTo(page: Page, go: (p: Page) => void): Props {
  return { accessibilityRole: 'link', ...(WEB ? { href: withLang(addressOf(page, heroes)) } : {}), onPress: (e) => {
    const x = e as unknown as Partial<MouseEvent> | undefined; if (WEB && (x?.metaKey || x?.ctrlKey || x?.shiftKey)) return; // The browser opens it apart.
    if (WEB) x?.preventDefault?.(); go(page);
  } };
}
/** Out of LastHit: the browser opens it by itself, in another tab. */
export function linkOut(url: string, fail: () => void, seen?: () => void): Props {
  return { accessibilityRole: 'link', ...(WEB ? { href: url, hrefAttrs: { rel: 'noopener noreferrer', ...(url.startsWith('mailto:') ? {} : { target: '_blank' }) } } : {}), onPress: () => { seen?.(); if (!WEB) Linking.openURL(url).catch(fail); } };
}
