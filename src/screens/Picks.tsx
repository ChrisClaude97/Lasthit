import { useEffect } from 'react';
import { useAlerts } from '../alerts';
import { CONNECTED, useServer } from '../creators/api';
import { Button, Page } from '../creators/parts';
import { HeroPicker, Roles } from '../HeroPicker';
import { useNav } from '../nav';
import { useStore } from '../store';
import { c, Tx } from '../ui';

/** Where they choose their positions and their heroes. Each tap is kept at once: in their account if they are in, or on this device. */
export default function Picks() {
  const { t, fav, roles } = useStore(), { back } = useNav(), { me, state } = useServer(), { picking } = useAlerts();
  useEffect(() => { picking.current = true; return () => { picking.current = false; }; }, [picking]);
  return (
    <Page title={t.me.yourHeroes}>
      <Tx color={c.dim}>{`${t.me.welcomeNote} ${me ? t.cr.pickMe : CONNECTED && state === 'ok' ? t.cr.pickHere : ''}`.trim()}</Tx>
      <Roles /><HeroPicker id="picks-search" />
      <Button tone={fav.length + roles.length ? 'main' : 'plain'} label={t.me.done} onPress={back} />
    </Page>
  );
}
