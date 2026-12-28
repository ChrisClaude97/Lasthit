/** Texts of the row over the game, and of the page where it is set up. */
import type { Show, Tone } from './cells';
import type { Hand } from '../scan/keys';
import type { Need } from './ready';

export const es = {
  tab: 'Overlay', title: 'Overlay encima de Dota 2',
  notice: 'Temporizadores que marcas tú', noticeText: 'LastHit no detecta ultis, BKB ni recompras: el juego no da esa información y no la prometemos. Cuando veas a un rival usarla, pulsa tu tecla y empieza su cuenta. Lo único que sale solo son las runas y el primer Torturador, porque van con el reloj de la partida.',
  valve: 'Valve no ha revisado ni aprobado este programa.',
  safe: 'No está conectado a Dota 2: es una ventana transparente puesta encima, que solo dibuja. No abre el juego, no lee su memoria ni sus archivos, no le manda nada, y tus clics pasan a Dota 2 como si no estuviera.',
  on: 'Mostrar encima de Dota 2', onNote: 'Pon Dota 2 en «Ventana sin bordes» (Ajustes, Vídeo). En pantalla completa exclusiva Windows no deja verlo.',
  // The program's own window says whether the row is there, and what is missing
  ready: {
    t: { account: 'El overlay está apagado', off: 'El overlay está apagado', hidden: 'Overlay oculto', game: 'No veo Dota 2', black: 'No puedo ver el juego', match: 'Overlay listo' } as Record<Need, string>, on: 'Overlay encima del juego',
    why: { account: 'Entra con tu cuenta en esta ventana y se enciende solo. Aunque ya estés dentro en el navegador, aquí hace falta una vez.', off: 'Lo apagaste tú. Enciéndelo aquí.', hidden: 'Lo ocultaste con tu tecla.', game: 'Abre Dota 2 o vuelve a él si lo minimizaste.', black: 'La imagen llega en negro: en Dota 2, Ajustes, Vídeo, pon «Ventana sin bordes».', match: 'Vuelve a Dota 2. Sale solo cuando empiece la partida.' } as Record<Need, string>, onWhy: 'Deja esta ventana abierta. Puede quedar detrás del juego.',
    full: 'Windows dice que un programa ocupa toda la pantalla. Si no ves el overlay encima de Dota 2, ponlo en «Ventana sin bordes» (Ajustes, Vídeo).', turnOn: 'Encender', unhide: 'Enseñar', hello: 'LASTHIT LISTO', sign: 'OVERLAY APAGADO: ENTRA EN LASTHIT',
    fresh: (v: string) => `Hay una versión nueva de LastHit para Windows (${v})`, freshNote: 'Pesa menos en tu partida, y los tips salen pequeños encima del minimapa. Descárgala, cierra esta y abre la nueva.',
  },
  // In a browser
  web: 'El navegador no puede poner nada encima de Dota 2', steps: ['Descarga LastHit para Windows y ábrelo.', 'Entra ahí con esta misma cuenta: trae tus teclas, tu tamaño y tu posición.', 'En Dota 2, Ajustes, Vídeo, elige «Ventana sin bordes». El overlay sale solo cuando empieza la partida.'], twice: 'Con el programa abierto, no detectes también desde aquí: serían dos detectores a la vez, y el del navegador copia toda tu pantalla. Es trabajo de más para tu computadora.', stopHere: 'Dejar de detectar aquí',
  sample: 'EJEMPLO', look: 'Así se ve', lookNote: 'Con tu tamaño y lo que elegiste. Los números son un ejemplo.',
  size: 'Tamaño', sizes: { 80: 'Pequeño', 100: 'Normal', 125: 'Grande', 150: 'Muy grande' } as Record<number, string>,
  place: 'Posición', move: 'Moverlo', moving: 'Listo, déjalo ahí', moveNote: 'Arrástralo con el ratón donde quieras. No tapa la barra de arriba, porque de ahí se lee el reloj, ni el centro de la pantalla.', reset: 'Volver a su sitio', drag: 'ARRÁSTRAME',
  show: 'Qué se muestra', shows: { power: 'Runa de poder', bounty: 'Runas de recompensa', water: 'Runas de agua', wisdom: 'Santuarios de sabiduría', roshan: 'Roshan, desde que marcas su muerte', tormentor: 'Torturador', ult: 'Ultis rivales', bkb: 'BKB rivales', back: 'Recompras rivales' } as Record<Show, string>,
  when: 'Cuándo sale cada cosa', late: '2 minutos antes', all: 'Siempre a la vista', whenNote: 'Con «2 minutos antes», las runas, Roshan, el Torturador y las recompras salen solo cuando les faltan 2 minutos. Las ultis y los BKB se ven siempre, desde que los marcas. El borde se pone dorado a 30 segundos y naranja a 10.',
  keys: 'Teclas del overlay', keysNote: 'Todas funcionan con el juego delante. Sin elegir ninguno, actúan sobre lo último que marcaste.', pad: 'Usar el teclado numérico', padNote: '9 elegir, punto quitar, − y + corregir 5 segundos, / nivel de la ulti, * ocultar todo. No cambia las teclas que ya tienes.',
  hands: { pick: 'Elegir otro', drop: 'Quitar', less: '5 s menos', more: '5 s más', level: 'Nivel de la ulti', hide: 'Ocultar todo' } as Record<Hand, string>,
  fps: 'Si notas que el juego baja de FPS, ocúltalo con tu tecla y cuéntanoslo en «Escríbenos».', only: 'Esto se ve en LastHit para Windows. Aquí solo puedes prepararlo.', old: (v: string) => `Tienes LastHit para Windows ${v}. El overlay necesita la versión 1.1: descárgala, cierra esta y abre la nueva.`,
  // On the row itself, in capitals
  names: { power: 'RUNA DE PODER', bounty: 'RECOMPENSA', water: 'RUNA DE AGUA', wisdom: 'SABIDURÍA', roshan: 'ROSHAN', tormentor: 'TORTURADOR', ult: 'ULTI', bkb: 'BKB', back: 'RECOMPRA' } as Record<Show, string>,
  level: (n: number) => (n ? `NIVEL ${n}` : 'NIVEL ?'), may: 'QUIZÁ', here: { roshan: 'VIVO', tormentor: 'LISTO', bkb: 'LISTA', ult: 'LISTA', back: 'LISTA' } as Partial<Record<Show, string>>,
  held: 'PARTIDA EN PAUSA', lost: 'RELOJ PERDIDO: EN PAUSA', lostHere: 'no puedo leer el reloj ahora', more: (n: number) => `+${n}`,
  // What a key just did
  picked: (x: string) => `Elegido: ${x}`, none: 'Ninguno elegido', kept: (x: string) => `Anotado: ${x}`, dropped: (x: string) => `Quitado: ${x}`, less: (x: string) => `${x}: 5 s menos`, more5: (x: string) => `${x}: 5 s más`, lv: (x: string, n: number) => (n ? `${x}: nivel ${n}` : `${x}: nivel sin marcar`), clock: 'Las runas van con el reloj: no se corrigen', noUlt: 'Marca primero una ulti', oneLevel: 'Esa ulti tarda lo mismo en todos los niveles', nothing: 'No hay nada marcado', hidden: 'Overlay oculto', shown: 'Overlay a la vista', early: 'Muy pronto: pulsa otra vez si es seguro',
  // In the panel, below the enemies
  talent: (h: string, x: string, s: number) => `${h}, talento que trae ${x} ${s} s antes: SIN DATO. Tócalo solo si ves que lo tiene.`, talentOn: (h: string, x: string, s: number) => `${h} tiene el talento: ${x} vuelve ${s} s antes y la cuenta ya lo tiene en cuenta.`, talentYes: 'Tiene el talento',
};
export const en: typeof es = {
  tab: 'Overlay', title: 'Overlay on top of Dota 2',
  notice: 'Timers that you mark', noticeText: "LastHit doesn't detect ultimates, BKBs or buybacks: the game doesn't give that information and we don't promise it. When you see an enemy use one, press your key and its countdown starts. Only the runes and the first Tormentor show by themselves, because they go by the match clock.",
  valve: 'Valve has not reviewed or approved this program.',
  safe: "It isn't connected to Dota 2: it is a transparent window on top, that only draws. It doesn't open the game, read its memory or its files, or send it anything, and your clicks go to Dota 2 as if it weren't there.",
  on: 'Show it on top of Dota 2', onNote: 'Set Dota 2 to “Borderless window” (Settings, Video). In exclusive full screen Windows doesn’t let it show.',
  ready: {
    t: { account: 'The overlay is off', off: 'The overlay is off', hidden: 'Overlay hidden', game: "I can't see Dota 2", black: "I can't see the game", match: 'Overlay ready' }, on: 'Overlay on top of the game',
    why: { account: "Sign in with your account in this window and it turns on by itself. Even if you are already in on the browser, it's needed once here.", off: 'You turned it off. Turn it on here.', hidden: 'You hid it with your key.', game: 'Open Dota 2, or go back to it if you minimised it.', black: 'The picture comes out black: in Dota 2, Settings, Video, choose “Borderless window”.', match: 'Go back to Dota 2. It shows by itself when the match starts.' }, onWhy: 'Leave this window open. It can stay behind the game.',
    full: "Windows says a program has the whole screen. If you don't see the overlay on top of Dota 2, set the game to “Borderless window” (Settings, Video).", turnOn: 'Turn it on', unhide: 'Show it', hello: 'LASTHIT READY', sign: 'OVERLAY OFF: SIGN IN TO LASTHIT',
    fresh: (v) => `There is a new version of LastHit for Windows (${v})`, freshNote: 'It weighs less on your match, and the tips come out small above the minimap. Download it, close this one and open the new one.',
  },
  web: "A browser can't put anything on top of Dota 2", steps: ['Download LastHit for Windows and open it.', 'Sign in there with this same account: it brings your keys, your size and your place.', 'In Dota 2, Settings, Video, choose “Borderless window”. The overlay shows by itself when the match starts.'], twice: "With the program open, don't detect from here too: that would be two detectors at once, and the browser's one copies your whole screen. It is extra work for your computer.", stopHere: 'Stop detecting here',
  sample: 'EXAMPLE', look: 'This is how it looks', lookNote: 'With your size and what you chose. The numbers are an example.',
  size: 'Size', sizes: { 80: 'Small', 100: 'Normal', 125: 'Large', 150: 'Very large' },
  place: 'Place', move: 'Move it', moving: 'Done, leave it there', moveNote: "Drag it with the mouse wherever you like. It never covers the bar at the top, because the clock is read there, or the middle of the screen.", reset: 'Back to its place', drag: 'DRAG ME',
  show: 'What it shows', shows: { power: 'Power rune', bounty: 'Bounty runes', water: 'Water runes', wisdom: 'Shrines of Wisdom', roshan: 'Roshan, once you mark his death', tormentor: 'Tormentor', ult: 'Enemy ultimates', bkb: 'Enemy BKBs', back: 'Enemy buybacks' },
  when: 'When each thing shows', late: '2 minutes before', all: 'Always in sight', whenNote: 'With “2 minutes before”, runes, Roshan, the Tormentor and buybacks only show when 2 minutes are left. Ultimates and BKBs always show, from the moment you mark them. The edge turns gold at 30 seconds and orange at 10.',
  keys: 'Keys of the overlay', keysNote: 'They all work with the game in front. With none chosen, they act on the last thing you marked.', pad: 'Use the number pad', padNote: "9 choose, point remove, − and + correct 5 seconds, / level of the ultimate, * hide everything. It doesn't change the keys you already have.",
  hands: { pick: 'Choose another', drop: 'Remove', less: '5 s less', more: '5 s more', level: 'Ultimate level', hide: 'Hide everything' },
  fps: 'If you notice fewer FPS in the game, hide it with your key and tell us in “Write to us”.', only: 'This shows in LastHit for Windows. Here you can only prepare it.', old: (v) => `You have LastHit for Windows ${v}. The overlay needs version 1.1: download it, close this one and open the new one.`,
  names: { power: 'POWER RUNE', bounty: 'BOUNTY', water: 'WATER RUNE', wisdom: 'WISDOM', roshan: 'ROSHAN', tormentor: 'TORMENTOR', ult: 'ULTIMATE', bkb: 'BKB', back: 'BUYBACK' },
  level: (n) => (n ? `LEVEL ${n}` : 'LEVEL ?'), may: 'MAYBE', here: { roshan: 'ALIVE', tormentor: 'READY', bkb: 'READY', ult: 'READY', back: 'READY' },
  held: 'MATCH PAUSED', lost: 'CLOCK LOST: PAUSED', lostHere: "I can't read the clock right now", more: (n) => `+${n}`,
  picked: (x) => `Chosen: ${x}`, none: 'None chosen', kept: (x) => `Noted: ${x}`, dropped: (x) => `Removed: ${x}`, less: (x) => `${x}: 5 s less`, more5: (x) => `${x}: 5 s more`, lv: (x, n) => (n ? `${x}: level ${n}` : `${x}: level not marked`), clock: "Runes go by the clock: they can't be corrected", noUlt: 'Mark an ultimate first', oneLevel: 'That ultimate takes the same at every level', nothing: 'Nothing is marked', hidden: 'Overlay hidden', shown: 'Overlay shown', early: 'Very early: press again if you are sure',
  talent: (h, x, s) => `${h}, talent that brings ${x} ${s} s sooner: NO DATA. Tap it only if you see they have it.`, talentOn: (h, x, s) => `${h} has the talent: ${x} is back ${s} s sooner and the countdown already knows.`, talentYes: 'Has the talent',
};
/** What a square says in place of the time and under it. */
export function words(t: typeof es, x: { kind: Show; lv?: number; left: number | null; tone: Tone }, time: string): { time: string; label: string } {
  const name = t.names[x.kind]; if (x.left === null) return { time: t.here[x.kind] ?? '', label: name };
  return { time, label: x.tone === 'may' ? `${name} ${t.may}` : x.lv === undefined ? name : `${name} ${t.level(x.lv)}` };
}
