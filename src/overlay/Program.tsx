import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Toggle } from '../AlertsUI';
import { report, setTold, TOLD } from '../crash';
import { host } from '../scan/eye';
import { useStore } from '../store';
import { c, Card, s, Section, Tx } from '../ui';

/** What the Windows program does on this computer: opening with Windows, and telling us when it fails. Both off until the person turns them on. */
export function ProgramCard() {
  const { t } = useStore(), w = t.ov.prog, [on, setOn] = useState<boolean | null>(null), [tell, setTell] = useState(false);
  // What broke the last time is told once, and only if they had turned reports on. If not, it is forgotten here.
  useEffect(() => { AsyncStorage.getItem(TOLD).catch(() => null).then((v) => { setTell(v === '1'); host?.boot?.((x) => { setOn(x.on); if (x.broke && v === '1') report('program', new Error(x.broke)); }); }); }, []);
  if (!host?.boot) return null;
  const rows = [['boot', on === true, (v: boolean) => host?.boot?.((x) => setOn(x.on), v)], ['told', tell, (v: boolean) => { setTell(v); setTold(v); }]] as const;
  return <Section title={w.title}><Card testID="over-program" style={{ gap: 14 }}>{rows.map(([k, is, set]) => <View key={k} style={s.between}><View style={{ flex: 1, gap: 2 }}><Tx bold>{w[k]}</Tx><Tx size={14} color={c.dim}>{w.note[k]}</Tx></View><Toggle label={w[k]} on={is} onChange={set} /></View>)}</Card></Section>;
}
