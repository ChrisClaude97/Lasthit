/** Temporary guide for the Midway of Madness event. Remove with src/midway.ts when Valve closes Dark Carnival Act II. */
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Portrait } from '../art';
import { Page } from '../creators/parts';
import { SearchBox } from '../heroList';
import { MIDWAY_HEROES, MIDWAY_UPGRADES, type MidHero, type MidTier } from '../midway';
import { heroes, useStore } from '../store';
import { c, Card, Chip, Head, Row, Section, Tx } from '../ui';
import { fold } from '../ui-text';

const TIERS: MidTier[] = ['S+', 'S', 'A', 'B', 'C'];
const TIER_COLOR: Record<MidTier, string> = { 'S+': c.good, S: c.good, A: c.hot, B: c.warn, C: c.bad };

const TEXT = {
  es: {
    title: 'Midway of Madness', sub: 'Guía del evento, mientras dure. Cooperativo de 4 contra el juego: oleadas, jefes y Cogliacci al final.', base: 'BASE: PUPPET KING (NIVEL 5) E INSANITY (6+). Las primeras 4 dificultades (Clown, Joker, Jester, Harlequin) no cuentan: el tier y el orden de héroes salen de Puppet King, donde importa.',
    warn: 'Datos de la comunidad, no de partidas pro/7k+: este modo PvE no tiene esos datos. Tier y orden: 22.521 partidas de Puppet King hasta el 28 dic 2026, cruzadas con 185.997 de Puppet King + Insanity. Revisado el 1 de enero de 2027. Valve cambia el modo sin notas: si algo no coincide con tu partida, manda tu partida. SIN DATO donde las fuentes no coinciden.',
    how: 'Cómo se juega', howSteps: [
      'Cada uno elige 1 de 31 héroes (9 gratis, el resto 100 Cogs). Todos empiezan de cero.',
      'Acto 1 y 2: tres combates, un jefe autómata y un espectáculo por oro. Acto 3: dos combates y la defensa Masacre en la Calle. Gran Final: Cogliacci y justo después su segunda forma, el Bis.',
      'Un combate dura hasta que se acaba el temporizador, no hasta matar a todos. Cuando se abre la salida, sal: Roshan viene a echarte y cada vez más rápido.',
      'Empiezas con 2 vidas. Morir cuesta una; sin vidas vuelves con 30% menos de vida máxima cada vez. Una vida extra cuesta 500 de oro en Clown y hasta 800 en dificultades altas.',
      'Entre fases, tras el escenario: tienda (3 objetos, uno con 20% de descuento), augments, antigüedades y souvenirs con Crumpy tras los dos primeros jefes. Tienes 30 segundos para elegir souvenir.',
      'Vencer a Cogliacci abre la siguiente dificultad: Clown, Joker, Jester, Harlequin, Puppet King e Insanity. Cada nivel: enemigos con +6% de daño y +9% de vida, y una regla nueva.',
    ],
    team: 'El equipo que gana en Puppet King', teamSteps: [
      'Legion Commander es el centro: gratis y +10,7 sobre el promedio de Puppet King, el mejor compañero para casi todo el roster. Largo es el mejor socio de los melee y apoyos de la mitad baja.',
      'Arriba con ella: Oracle, Marci, Kez, Arc Warden y Keeper of the Light. Primeros 100 Cogs: Oracle o Marci, no un tirador.',
      'Dúos con datos en Puppet King: Oracle+Marci 60,2%, Keeper of the Light+Marci 59,0%, Legion+Marci 56,1%, Marci+Largo 56,3%.',
      'Los gratis están partidos: Legion y Timbersaw aguantan; Kunkka, Lina, Gyrocopter, Crystal Maiden y Bex & Bogg están entre los que menos ganan en Puppet King. Déjalos para tu equipo más fuerte.',
      'En Insanity siguen arriba Kez, Legion, Oracle, Snapfire y Marci. Lo que gana en Clown no dice nada aquí.',
    ],
    heroes: 'Los 31 héroes', heroesNote: 'Tier y orden de Puppet King (nivel 5): el número es cuánto gana cada héroe sobre el promedio de esa dificultad. Toca un héroe para ver habilidades, souvenirs y build. La build es el inventario final que más se repite en partidas ganadas: la tienda manda, no fuerces piezas que no salen.',
    search: 'Buscar héroe del evento', free: 'Gratis', cogs: '100 Cogs', skills: 'Sube primero', souvenirs: 'Souvenirs a buscar', build: 'Build final', tip: 'Cómo jugarlo',
    upgrades: 'Mejoras permanentes (Strange Exchange)', upgradesNote: '8 ramas de 8 nodos, 146 puntos en total, máximo 80 puestos. Se reasignan gratis antes de cada partida: cambia la ruta según tu héroe. Cada punto cuesta 20 Cogs y 2 más que el anterior.',
    shop: 'Tienda, oro y augments', shopSteps: [
      'Comprar las piezas de un objetivo atrae el resto a la tienda: un objeto que mejora lo que ya tienes sale 12 veces más. Fija lo que quieres seguir viendo.',
      'No rerollees mucho en el Acto 1: los equipos que lo hacen ganan 5-6 puntos menos. Reroll: 50 de oro, 125 tras el primer jefe, 200 tras el segundo, y sube con cada uso.',
      'Compra el objeto con descuento: ahorras oro y trae huecos libres para augments.',
      'Augments a la habilidad que hace tu daño principal, no al bonus más raro. Saltarte el Augment Upgrader cuesta casi 8 puntos de victoria.',
      'Eul\'s Scepter / Wind Waker es el objeto salvavidas del modo: te saca de zonas y esquiva ataques de Cogliacci. Robo de vida temprano (Vladmir\'s Offering con que lo tenga uno basta).',
      'Souvenir: primero el exclusivo que desbloquea o mejora tu daño principal. Si ya tienes tu souvenir clave, mejora ese antes que agarrar otro. Desde Jester lee la maldición Eldritch antes de aceptar.',
      'Guarda oro para una vida extra antes de Cogliacci y los cooldowns grandes para el Bis.',
    ],
    boss: 'Cogliacci y el jefe secreto', bossSteps: [
      'Trae daño mágico: tiene mucha armadura y solo ~35% de resistencia mágica, los hechizos pegan unas 3 veces más que los ataques.',
      'Wheel of Wonder hace daño puro y atraviesa BKB. Las ruedas nunca vienen desde abajo: quédate bajo y pasa por los huecos.',
      'Pelea dentro del foco de luz: la oscuridad daña y, tras transformarse, corta la curación. Rompe la caja cuando encierre a un aliado.',
      'Mage Slayer ya no reduce su daño de hechizos desde el 10-11 dic. No lo compres para él.',
      'Desde Harlequin los jefes ganan un modificador Eldritch al 50% de vida: guarda algo para la segunda mitad.',
      'Aghanim secreto (solo Insanity): si Rubick aparece tras la primera fase (1 de cada 4), compra su Tome of Aghanim por 500 y guárdalo sin usar. Vuelve 12 fases después, antes de Cogliacci: entrégaselo y todos a los botones para abrir el portal.',
    ],
    sources: 'Fuentes: orden Puppet King de 22.521 partidas hasta el 28 dic 2026 (midwayofmadnesss.wiki), 185.997 partidas Puppet King + Insanity (midwaytracker.app, 26 dic 2026), victorias públicas y guías de archivos del juego revisadas el 1 ene 2027 (midwaymadness.org, dotaantiques.com, Dotaflix 30 dic 2026, guía de Steam 19 dic 2026). Valve no ha anunciado fecha de fin del evento: esta guía se quita cuando el evento cierre.',
  },
  en: {
    title: 'Midway of Madness', sub: 'Event guide, while it lasts. Four-player co-op against the game: waves, bosses and Cogliacci at the end.', base: 'BASE: PUPPET KING (LEVEL 5) AND INSANITY (6+). The first four difficulties (Clown, Joker, Jester, Harlequin) do not count: tier and hero order come from Puppet King, where it matters.',
    warn: 'Community data, not pro/7k+ matches: this PvE mode has no such data. Tier and order: 22,521 Puppet King runs to Dec 28, 2026, cross-checked with 185,997 Puppet King + Insanity runs. Checked January 1, 2027. Valve changes the mode without notes: if something does not match your run, your run wins. NO DATA where sources disagree.',
    how: 'How it plays', howSteps: [
      'Each player picks 1 of 31 heroes (9 free, the rest 100 Cogs). Everyone starts from zero.',
      'Acts 1 and 2: three fights, an Automaton boss and a sideshow for gold. Act 3: two fights and the Street Massacre defense. Grand Finale: Cogliacci and right after, his second form, the Encore.',
      'A fight lasts until the timer ends, not until everything is dead. When the exit opens, leave: Roshan comes to throw you out, faster and faster.',
      'You start with 2 lives. Dying costs one; with no lives you return with 30% less max health each time. An extra life costs 500 gold on Clown and up to 800 on high difficulties.',
      'Between stages, backstage: shop (3 items, one 20% off), augments, antiques and souvenirs from Crumpy after the first two bosses. You get 30 seconds to pick a souvenir.',
      'Beating Cogliacci opens the next difficulty: Clown, Joker, Jester, Harlequin, Puppet King and Insanity. Each level: enemies with +6% damage and +9% health, plus a new rule.',
    ],
    team: 'The team that wins on Puppet King', teamSteps: [
      'Legion Commander is the center: free and +10.7 over the Puppet King average, the best teammate for almost the whole roster. Largo is the best partner for the melee and support heroes of the bottom half.',
      'Up there with her: Oracle, Marci, Kez, Arc Warden and Keeper of the Light. First 100 Cogs: Oracle or Marci, not a shooter.',
      'Duos with Puppet King data: Oracle+Marci 60.2%, Keeper of the Light+Marci 59.0%, Legion+Marci 56.1%, Marci+Largo 56.3%.',
      'The free heroes are split: Legion and Timbersaw hold up; Kunkka, Lina, Gyrocopter, Crystal Maiden and Bex & Bogg are among the lowest winners on Puppet King. Save them for your strongest team.',
      'In Insanity, Kez, Legion, Oracle, Snapfire and Marci stay on top. What wins on Clown says nothing here.',
    ],
    heroes: 'All 31 heroes', heroesNote: 'Tier and order from Puppet King (level 5): the number is how much each hero wins over that difficulty average. Tap a hero for skills, souvenirs and build. The build is the final inventory most repeated in winning runs: the shop decides, do not force pieces that do not show up.',
    search: 'Search an event hero', free: 'Free', cogs: '100 Cogs', skills: 'Max first', souvenirs: 'Souvenirs to look for', build: 'Final build', tip: 'How to play it',
    upgrades: 'Permanent upgrades (Strange Exchange)', upgradesNote: '8 paths of 8 nodes, 146 points total, 80 placed at most. Freely reassigned before every run: change the route per hero. Each point costs 20 Cogs and 2 more than the last.',
    shop: 'Shop, gold and augments', shopSteps: [
      'Buying pieces of a target attracts the rest to the shop: an item upgrading what you own shows 12 times more. Pin what you want to keep seeing.',
      'Do not reroll much in Act 1: teams that do win 5-6 points less. Reroll: 50 gold, 125 after the first boss, 200 after the second, rising with each use.',
      'Buy the discounted item: you save gold and it comes with empty augment slots.',
      'Augments go on the ability that does your main damage, not the rarest bonus. Skipping the Augment Upgrader costs almost 8 win points.',
      'Eul\'s Scepter / Wind Waker is the lifesaver item of the mode: it leaves zones and dodges Cogliacci attacks. Early lifesteal (one Vladmir\'s Offering on the team is enough).',
      'Souvenir: first the exclusive that unlocks or upgrades your main damage. If you already hold your key souvenir, upgrade it before taking another. From Jester, read the Eldritch curse before accepting.',
      'Bank gold for an extra life before Cogliacci and big cooldowns for the Encore.',
    ],
    boss: 'Cogliacci and the secret boss', bossSteps: [
      'Bring magic damage: high armor and only ~35% magic resistance, spells hit about 3 times harder than attacks.',
      'Wheel of Wonder deals pure damage through BKB. Wheels never come from the bottom edge: stay low and pass through the gaps.',
      'Fight inside the spotlight: darkness deals damage and, after he transforms, cuts healing. Break the box when he boxes up a teammate.',
      'Mage Slayer no longer reduces his spell damage since Dec 10-11. Do not buy it for him.',
      'From Harlequin, bosses gain an Eldritch modifier at 50% health: keep something for the second half.',
      'Secret Aghanim (Insanity only): if Rubick shows after stage 1 (1 run in 4), buy his Tome of Aghanim for 500 and keep it unused. He returns 12 stages later, before Cogliacci: hand it over and everyone on the buttons to open the portal.',
    ],
    sources: 'Sources: Puppet King order from 22,521 runs to Dec 28, 2026 (midwayofmadnesss.wiki), 185,997 Puppet King + Insanity runs (midwaytracker.app, Dec 26, 2026), public wins and game-file guides checked Jan 1, 2027 (midwaymadness.org, dotaantiques.com, Dotaflix Dec 30, 2026, Steam guide Dec 19, 2026). Valve has not announced an end date: this guide comes down when the event closes.',
  },
} as const;

function Steps({ list }: { list: readonly string[] }) {
  return <Card style={{ gap: 10 }}>{list.map((x, i) => <View key={i} style={{ flexDirection: 'row', gap: 10 }}><Tx bold color={c.hot}>{`${i + 1}.`}</Tx><Tx style={{ flex: 1 }}>{x}</Tx></View>)}</Card>;
}

function HeroCard({ x, open, onPress }: { x: MidHero; open: boolean; onPress: () => void }) {
  const { lang } = useStore(), t = TEXT[lang], hero = heroes.find((y) => y.name === x.name);
  return (
    <Card style={{ gap: 8, padding: 12 }}>
      <Pressable testID={`midway-${x.name}`} accessibilityRole="button" aria-expanded={open} onPress={onPress} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, opacity: pressed ? 0.7 : 1 })}>
        {hero ? <Portrait hero={hero} w={72} /> : null}
        <View style={{ flex: 1, gap: 1 }}>
          <Tx bold size={17}>{x.name}</Tx>
          <Tx size={14} color={c.dim}>{`${x.role[lang]} · ${x.free ? t.free : t.cogs}`}</Tx>
          <Tx size={14} bold color={x.pk >= 0 ? c.good : c.bad}>{`${x.pk >= 0 ? '+' : ''}${x.pk.toLocaleString(lang === 'es' ? 'es' : 'en')} ${lang === 'es' ? 'en Puppet King' : 'on Puppet King'}`}</Tx>
        </View>
        <View style={{ borderRadius: 8, paddingHorizontal: 9, paddingVertical: 3, borderWidth: 1.5, borderColor: TIER_COLOR[x.tier] }}><Tx bold color={TIER_COLOR[x.tier]}>{x.tier}</Tx></View>
        <Tx size={20} color={c.dim}>{open ? '⌃' : '⌄'}</Tx>
      </Pressable>
      {open ? <View style={{ gap: 8, borderTopWidth: 1, borderTopColor: c.line, paddingTop: 10 }}>
        <Tx><Tx bold color={c.hot}>{`${t.skills}: `}</Tx>{x.skills}</Tx>
        <Tx><Tx bold color={c.hot}>{`${t.souvenirs}: `}</Tx>{x.souvenirs.join(' · ')}</Tx>
        <Tx><Tx bold color={c.hot}>{`${t.build}: `}</Tx>{x.build.join(' · ')}</Tx>
        <Tx><Tx bold color={c.hot}>{`${t.tip}: `}</Tx>{x.tip[lang]}</Tx>
      </View> : null}
    </Card>
  );
}

export default function Midway() {
  const { lang } = useStore(), t = TEXT[lang], [q, setQ] = useState(''), [tier, setTier] = useState<MidTier | null>(null), [open, setOpen] = useState<string | null>('Legion Commander');
  const list = useMemo(() => MIDWAY_HEROES.filter((x) => (!tier || x.tier === tier) && (!q.trim() || fold(x.name).includes(fold(q.trim())))), [q, tier]);
  return (
    <Page wide="read" title={t.title}>
      <View style={{ gap: 10 }}><Tx size={17}>{t.sub}</Tx><Card style={{ borderColor: c.warn, borderWidth: 2, backgroundColor: c.tint, padding: 14 }}><Tx size={16} bold color={c.warn}>{t.base}</Tx></Card><Tx size={14} bold color={c.warn}>{t.warn}</Tx></View>
      <Section title={t.how}><Steps list={t.howSteps} /></Section>
      <Section title={t.team}><Steps list={t.teamSteps} /></Section>
      <Section title={t.heroes} note={t.heroesNote}>
        <SearchBox id="midway-search" value={q} onChange={setQ} placeholder={t.search} />
        <Row><Chip label={lang === 'es' ? 'Todos' : 'All'} on={!tier} onPress={() => setTier(null)} />{TIERS.map((x) => <Chip key={x} label={x} on={tier === x} onPress={() => setTier(tier === x ? null : x)} />)}</Row>
        <View style={{ gap: 10 }}>{list.map((x) => <HeroCard key={x.name} x={x} open={open === x.name} onPress={() => setOpen(open === x.name ? null : x.name)} />)}</View>
      </Section>
      <Section title={t.upgrades} note={t.upgradesNote}>
        <View style={{ gap: 10 }}>{MIDWAY_UPGRADES.map((u) => <Card key={u.kind} style={{ gap: 8 }}><Head h={3} size={20}>{u.title[lang]}</Head>{u.steps.map((x, i) => <Tx key={i}>{`• ${x[lang]}`}</Tx>)}</Card>)}</View>
      </Section>
      <Section title={t.shop}><Steps list={t.shopSteps} /></Section>
      <Section title={t.boss}><Steps list={t.bossSteps} /></Section>
      <Tx size={14} color={c.dim}>{t.sources}</Tx>
    </Page>
  );
}
