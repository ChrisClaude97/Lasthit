/** What the color of a win rate means, next to the ones that have it. */
import { fastText } from './fastText';
import { useStore } from './store';
import { Tx } from './ui';

export const WrKey = () => { const { lang } = useStore(); return <Tx testID="wr-key" size={13}>{fastText[lang].key}</Tx>; };
