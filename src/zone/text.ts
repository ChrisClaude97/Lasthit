/** Texts of the live panel: three cards, Partida, Overlay y tips and Avisos, and each switch in one of them only. */
import type { Switch } from '../tips/set';

export type CardKey = 'game' | 'tips' | 'alerts';
export const CARD_KEYS: CardKey[] = ['game', 'tips', 'alerts'];
/** The parts inside Overlay y tips, in their order. */
export type PartKey = 'picks' | 'build' | 'foes' | 'neutral' | 'you';
const es = {
  links: { tiers: ['Tier list', 'Por posición'], notes: ['Tus notas', 'Qué mejorar'], guides: ['Mis guías', 'Las que escribiste'], app: ['¿Funciona la app?', ''] } as Record<'tiers' | 'notes' | 'guides' | 'app', [string, string]>,
  app: { no: 'Falta el programa', old: 'Hay versión nueva', bad: 'Falta algo', ok: 'Todo listo' },
  cards: { game: ['Partida', 'Selección, línea, compras y farmeo'], tips: ['Overlay y tips', 'Picks, compras, rivales, neutrales y teclas'], alerts: ['Avisos', 'Runas, Roshan, ultis y voz'] } as Record<CardKey, [string, string]>,
  parts: { picks: ['Fase de picks', 'Qué elegir y qué banear'], build: ['Compra y poderes', 'Salida, poder, talento y siguiente objeto'], foes: ['Objetos contra rivales', 'Lo que responde a sus poderes'], neutral: ['Objetos neutrales', 'Cuál elegir en cada nivel'], you: ['Tu perfil', 'Cuenta, posición y programa'] } as Record<PartKey, [string, string]>,
  all: 'Encendido', none: 'Apagado', some: (n: number, of: number) => `${n} de ${of} encendidos`, noPos: 'Sin posición', back: 'Volver',
  match: 'Tu partida', matchNote: 'Reloj, rivales, línea y compras', matchOn: 'En curso',
  sw: {
    pick: ['Sugerir héroe', 'Hasta 5 con su porqué, los tuyos marcados.'], ban: ['Sugerir bans', 'Los que más le ganan a tus héroes. Sale antes del primer pick.'],
    start: ['Compra inicial', 'Con qué salir, con el oro que tienes.'], level: ['Poder a subir', 'Cuál va primero, y si cambia contra estos rivales.'], talent: ['Talento', 'Solo si la mayoría elige el mismo.'], next: ['Siguiente objeto', 'Cuál toca y a qué minuto es lo normal.'], mine: ['Guía de respaldo', 'Con pocas partidas de tu héroe, sale tu guía o la más votada de un creador.'],
    shop: ['Objetos baratos', 'Lo que te falta contra un rival y ya puedes pagar.'], versus: ['Objetos grandes', 'Cuando un rival cambia lo que toca comprar.'], skill: ['Poderes rivales', 'Qué guardar para cada poder y cuál esquivar.'],
    neutral: ['Sugerir neutral', 'El más usado con tu héroe en cada nivel, y otro por si no te sale.'],
    move: ['Movimiento', 'Dónde ponerte y qué pelea evitar.'], farm: ['Farmeo', 'Últimos golpes, jungla y campamentos.'], goal: ['Objetivos', 'Torre, Roshan y visión.'], remind: ['Recordatorios', 'Sin pergamino, oro sin gastar y recompra.'], recover: ['Si vas mal', 'Cómo volver a la partida.'], close: ['Si vas bien', 'Cómo cerrarla.'], map: ['Falta en el mapa', 'Lee tu minimapa. Es el aviso con más riesgo de todos.'],
  } as Record<Switch, [string, string]>,
  off: 'Neutrales ofrecidos: LastHit todavía no lee cuáles te salen.', bans: 'Bans para tus héroes', bansNote: 'Contra los que más juegas, con partidas de 7k o más.', beats: (h: string, p: string, n: string) => `Le gana ${p} a ${h} (${n} partidas)`, wins: (p: string, n: string) => `Gana ${p} este parche (${n} partidas)`,
  untested: 'La lectura de la pantalla de picks está sin probar en una clasificatoria real.', toDraft: 'Elegir héroe ahora', toBuy: 'Ver mi compra',
  spot: { title: 'Dónde sale', note: 'Arrástralo. No tapa el reloj, el minimapa ni tus objetos.', drag: (x: string) => `${x}: arrástralo o muévelo con las flechas`, bar: 'Retratos', map: 'Minimapa', items: 'Objetos', row: 'Tiempos', live: 'Consejos', tip: 'Consejo', pick: 'Picks', size: 'Tamaño', fade: 'Opacidad', back: 'Volver a su sitio', try: 'Ver un ejemplo sobre Dota' },
  how: 'Cómo te llegan', voice: 'Deja LastHit abierta durante la partida.', leadV: 'La voz avisa antes', leadS: 'En pantalla sale', over: 'Sobre Dota 2', overNote: 'Con Dota 2 en «Ventana sin bordes».', what: 'Qué te avisa', whatNote: 'Cada uno se ve y se oye, o ninguna de las dos.', stack: 'Campamentos apilados', stackNote: (n: number) => `Solo con voz, ${n} s antes.`, seen: 'Lotos, día y noche, Aegis y glifo: solo en pantalla.', mute: 'Sin voz: la apagaste antes. Apágalo y enciéndelo para oírlo.', advice: 'Consejos', adviceNote: 'De 3 a 5 cada 10 minutos, 8 segundos cada uno.', keys: 'Tus teclas', 
  acct: 'Tu cuenta', open: 'Ver mi cuenta', steam: 'Cuentas de Steam', pos: 'Tu posición', posNote: 'Decide qué avisos salen y qué se sugiere.', right: 'Minimapa a la derecha', rightNote: 'Los consejos salen encima de tu minimapa.', reading: 'Consejos de esta partida',
};
const en: typeof es = {
  links: { tiers: ['Tier list', 'By position'], notes: ['Your notes', 'What to improve'], guides: ['My guides', 'The ones you wrote'], app: ['Does the app work?', ''] },
  app: { no: 'The program is missing', old: 'New version out', bad: 'Something is missing', ok: 'All set' },
  cards: { game: ['Match', 'Draft, lane, items and farm'], tips: ['Overlay and tips', 'Picks, items, enemies, neutrals and keys'], alerts: ['Alerts', 'Runes, Roshan, ultimates and voice'] },
  parts: { picks: ['Picking phase', 'Who to pick and who to ban'], build: ['Items and skills', 'Start, skill, talent and next item'], foes: ['Items against enemies', 'What answers their skills'], neutral: ['Neutral items', 'Which one to choose at each tier'], you: ['Your profile', 'Account, position and program'] },
  all: 'On', none: 'Off', some: (n, of) => `${n} of ${of} on`, noPos: 'No position', back: 'Back',
  match: 'Your match', matchNote: 'Clock, enemies, lane and items', matchOn: 'Running',
  sw: {
    pick: ['Suggest a hero', 'Up to 5 with the reason, yours marked.'], ban: ['Suggest bans', 'The ones that beat your heroes the most. It shows before the first pick.'],
    start: ['Starting items', 'What to start with, within your gold.'], level: ['Skill to max', 'Which one goes first, and whether these enemies change it.'], talent: ['Talent', 'Only if most of them choose the same one.'], next: ['Next item', 'Which one is next and its usual minute.'], mine: ['Backup guide', "With few games of your hero, your guide shows, or a creator's most liked one."],
    shop: ['Cheap items', 'What you lack against an enemy and can already pay for.'], versus: ['Big items', 'When an enemy changes what to buy next.'], skill: ['Enemy skills', 'What to keep for each skill and which one to dodge.'],
    neutral: ['Suggest a neutral item', "The most used on your hero at each tier, and another in case it isn't offered."],
    move: ['Movement', 'Where to stand and which fight to skip.'], farm: ['Farming', 'Last hits, jungle and camps.'], goal: ['Objectives', 'Tower, Roshan and vision.'], remind: ['Reminders', 'No scroll, unspent gold and buyback.'], recover: ['When behind', 'How to get back into the match.'], close: ['When ahead', 'How to finish it.'], map: ['Missing from the map', 'It reads your minimap. It is the riskiest alert of all.'],
  },
  off: "Offered neutral items: LastHit doesn't read which ones you get yet.", bans: 'Bans for your heroes', bansNote: 'Against the ones you play the most, from games of 7k or more.', beats: (h, p, n) => `Beats ${h} ${p} (${n} games)`, wins: (p, n) => `Wins ${p} this patch (${n} games)`,
  untested: "Reading the picking screen hasn't been tried in a real ranked match.", toDraft: 'Pick a hero now', toBuy: 'See my items',
  spot: { title: 'Where it shows', note: 'Drag it. It never covers the clock, the minimap or your items.', drag: (x) => `${x}: drag it or move it with the arrows`, bar: 'Portraits', map: 'Minimap', items: 'Items', row: 'Timers', live: 'Advice', tip: 'Advice', pick: 'Picks', size: 'Size', fade: 'Opacity', back: 'Back to its place', try: 'See an example on top of Dota' },
  how: 'How they reach you', voice: 'Keep LastHit open during the match.', leadV: 'The voice warns before', leadS: 'On screen it shows', over: 'On top of Dota 2', overNote: 'With Dota 2 in “Borderless window”.', what: 'What it warns about', whatNote: 'Each one is seen and heard, or neither.', stack: 'Stacked camps', stackNote: (n) => `Voice only, ${n} s before.`, seen: 'Lotuses, day and night, Aegis and glyph: on screen only.', mute: 'No voice: you turned it off before. Turn it off and on to hear it.', advice: 'Advice', adviceNote: '3 to 5 every 10 minutes, 8 seconds each.', keys: 'Your keys', 
  acct: 'Your account', open: 'See my account', steam: 'Steam accounts', pos: 'Your position', posNote: 'It decides which alerts show and what is suggested.', right: 'Minimap on the right', rightNote: 'The advice shows above your minimap.', reading: 'Advice of this match',
};
export const zoneText = { es, en };
