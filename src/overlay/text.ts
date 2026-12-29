/** Texts of the row over the game, and of the page where it is set up. */
import type { Show, Tone } from './cells';
import type { Hand } from '../scan/keys';
import type { Need } from './ready';

export const es = {
  tab: 'Overlay', title: 'Overlay encima de Dota 2',
  notice: 'Qué lee y qué no', noticeText: 'LastHit no detecta ultis, BKB ni recompras: cuando veas a un rival usarla, pulsa tu tecla y empieza su cuenta.',
  valve: 'Valve no ha revisado ni aprobado este programa.',
  safe: 'Es una ventana transparente encima de Dota 2: solo mira tu pantalla y dibuja. No está conectada al juego, no lee su memoria ni sus archivos, no guarda ni envía imágenes, y tus clics pasan al juego.',
  on: 'Mostrar encima de Dota 2', onNote: 'Pon Dota 2 en «Ventana sin bordes» (Ajustes, Vídeo). En pantalla completa exclusiva Windows no deja verlo.',
  // The program's own window says whether the row is there, and what is missing
  ready: {
    t: { account: 'El overlay está apagado', off: 'El overlay está apagado', hidden: 'Overlay oculto', game: 'No veo Dota 2', black: 'No puedo ver el juego', match: 'Overlay listo' } as Record<Need, string>, on: 'Overlay encima del juego',
    why: { account: 'Entra con tu cuenta en esta ventana y se enciende solo. Aunque ya estés dentro en el navegador, aquí hace falta una vez.', off: 'Lo apagaste tú. Enciéndelo aquí.', hidden: 'Lo ocultaste con tu tecla.', game: 'Abre Dota 2 o vuelve a él si lo minimizaste.', black: 'La imagen llega en negro: en Dota 2, Ajustes, Vídeo, pon «Ventana sin bordes».', match: 'Vuelve a Dota 2. Sale solo cuando empiece la partida.' } as Record<Need, string>, onWhy: 'Deja esta ventana abierta. Puede quedar detrás del juego.',
    full: 'Windows dice que un programa ocupa toda la pantalla. Si no ves el overlay encima de Dota 2, ponlo en «Ventana sin bordes» (Ajustes, Vídeo).', turnOn: 'Encender', unhide: 'Enseñar', hello: 'LASTHIT LISTO', sign: 'OVERLAY APAGADO: ENTRA EN LASTHIT',
    fresh: (v: string) => `Hay una versión nueva de LastHit para Windows (${v})`, freshNote: 'Los segundos de las ultis salen bajo los retratos, y puede abrirse con Windows y esperar minimizada a Dota 2. Descárgala, cierra esta y abre la nueva.',
  },
  prog: { title: 'El programa', boot: 'Abrir LastHit con Windows', told: 'Enviar informes de fallos', note: { boot: 'Se abre minimizado y espera a que abras Dota 2. También lo puedes quitar en el Administrador de tareas, Inicio.', told: 'Solo qué falló y en qué parte del programa: sin tu nombre, tus claves ni imágenes. Se borran a los 30 días.' } },
  // What it needs on this computer, one line each
  works: {
    title: '¿Funciona LastHit?', checking: 'Comprobando', is: { ok: 'bien', wait: 'en espera', bad: 'falta' }, t: { program: 'Programa', game: 'Dota 2 abierto', session: 'Tu sesión', overlay: 'Overlay', screen: 'Lectura de pantalla', match: 'Partida detectada', voice: 'Voz', steam: 'Steam' },
    last: (v: string) => `Versión ${v}, la más reciente.`, old: (v: string, n: string) => `Tienes la ${v} y ya está la ${n}: descárgala aquí abajo.`, size: (w2: number, h: number) => `${w2} x ${h}`, ready: 'Encendido.', after: 'Se enciende al entrar con tu cuenta.', left: (n: number) => (n === 1 ? 'Falta 1 cosa: está en rojo, con su arreglo.' : `Faltan ${n} cosas: están en rojo, con su arreglo.`), failed: 'La última lectura falló. Toca «Comprobar otra vez».', never: 'Todavía ninguna: empieza con Dota 2 abierto.', ago: (n: number) => `Última lectura hace ${n} s.`, match: (n: number, at: string) => `${n} de 10 héroes, minuto ${at}.`, voiceOn: 'Encendida.', voiceOff: 'Apagada: se enciende en Avisos.', steamOn: 'Conectada.', steamOff: 'Sin conectar. Solo hace falta para tu resumen.',
    try: 'Alerta de prueba sobre Dota', tried: 'Sale 8 segundos encima de Dota 2.', again: 'Comprobar otra vez', done: 'Comprobado', probe: 'PRUEBA: ASÍ TE AVISA LASTHIT',
  },
  // In a browser
  steps: ['Descarga LastHit para Windows y ábrelo.', 'Entra ahí con esta misma cuenta: trae tus teclas, tu tamaño y tu posición.', 'En Dota 2, Ajustes, Vídeo, elige «Ventana sin bordes». El overlay sale solo cuando empieza la partida.'], twice: 'Con el programa abierto, deja de detectar aquí: serían dos detectores a la vez.', stopHere: 'Dejar de detectar aquí',
  sample: 'EJEMPLO', look: 'Así se ve', lookNote: 'Con tu tamaño y lo que elegiste. Los números son un ejemplo.',
  size: 'Tamaño', sizes: { 80: 'Pequeño', 100: 'Normal', 125: 'Grande', 150: 'Muy grande' } as Record<number, string>,
  place: 'Posición', move: 'Moverlo', moving: 'Listo, déjalo ahí', moveNote: 'Arrástralo con el ratón donde quieras. No tapa la barra de arriba, porque de ahí se lee el reloj, ni el centro de la pantalla.', reset: 'Volver a su sitio', drag: 'ARRÁSTRAME',
  show: 'Qué se muestra', shows: { power: 'Runa de poder', bounty: 'Runas de recompensa', water: 'Runas de agua', wisdom: 'Santuarios de sabiduría', roshan: 'Roshan, desde que marcas su muerte', tormentor: 'Tormentor', lotus: 'Estanques de lotos', sky: 'Día y noche', aegis: 'Aegis: cuánto le queda y quién lo tiene', glyph: 'Glifo rival: usos que les quedan', ult: 'Ultis', bkb: 'BKB', back: 'Recompras' } as Record<Show, string>,
  when: 'Cuándo sale cada cosa', late: '2 minutos antes', soon: { 30: '30 s antes', 60: '1 minuto antes' } as Record<30 | 60, string>, all: 'Siempre a la vista', whenNote: 'Las ultis y los BKB se ven desde que los marcas. Lo demás, solo cuando le falta ese tiempo: 2 minutos si no lo cambias. El borde se pone dorado a 30 segundos y naranja a 10.',
  till: 'Hasta', tills: (n: number) => (n ? `el ${n}:00` : 'el final'), byPos: (p: string) => (p ? `Elegido por tu posición: ${p}. Cambia lo que quieras y queda lo tuyo.` : 'Elige tu posición en el panel y se ajusta solo. Cambia lo que quieras y queda lo tuyo.'), mine: 'Es lo que elegiste tú.', usual: 'Volver a lo de mi posición', fade: 'Opacidad', fades: { 100: 'Sólido', 80: 'Suave', 60: 'Muy suave' } as Record<number, string>,
  keys: 'Overlay', 
  hands: { pick: 'Elegir otro', drop: 'Quitar', less: '5 s menos', more: '5 s más', level: 'Nivel de la ulti', hide: 'Ocultar todo' } as Record<Hand, string>,
  old: (v: string) => `Tienes LastHit para Windows ${v}. El overlay necesita la versión 1.1: descárgala, cierra esta y abre la nueva.`,
  // On the row itself, in capitals
  names: { power: 'RUNA DE PODER', bounty: 'RECOMPENSA', water: 'RUNA DE AGUA', wisdom: 'SABIDURÍA', roshan: 'ROSHAN', tormentor: 'TORMENTOR', lotus: 'LOTO', sky: 'NOCHE', aegis: 'AEGIS CADUCA', glyph: 'GLIFO RIVAL', ult: 'ULTI', bkb: 'BKB', back: 'RECOMPRA' } as Record<Show, string>,
  day: 'DÍA', level: (n: number) => (n ? `NIVEL ${n}` : 'NIVEL ?'), may: 'QUIZÁ', here: { roshan: 'VIVO', tormentor: 'LISTO', bkb: 'LISTA', ult: 'LISTA', back: 'LISTA' } as Partial<Record<Show, string>>,
  held: 'PARTIDA EN PAUSA', lost: 'RELOJ PERDIDO: EN PAUSA', lostHere: 'no puedo leer el reloj ahora', more: (n: number) => `+${n}`,
  // What a key just did
  picked: (x: string) => `Elegido: ${x}`, none: 'Ninguno elegido', kept: (x: string) => `Anotado: ${x}`, dropped: (x: string) => `Quitado: ${x}`, less: (x: string) => `${x}: 5 s menos`, more5: (x: string) => `${x}: 5 s más`, lv: (x: string, n: number) => (n ? `${x}: nivel ${n}` : `${x}: nivel sin marcar`), clock: 'Las runas van con el reloj: no se corrigen', noUlt: 'Marca primero una ulti', oneLevel: 'Esa ulti tarda lo mismo en todos los niveles', held1: (h: string) => `El Aegis lo tiene ${h}`, held0: 'Aegis sin dueño marcado', nothing: 'No hay nada marcado', hidden: 'Overlay oculto', shown: 'Overlay a la vista', early: 'Muy pronto: pulsa otra vez si es seguro',
  // In the panel, below the enemies
  talent: (h: string, x: string, s: number) => `${h}, talento que trae ${x} ${s} s antes: SIN DATO. Tócalo solo si ves que lo tiene.`, talentOn: (h: string, x: string, s: number) => `${h} tiene el talento: ${x} vuelve ${s} s antes y la cuenta ya lo tiene en cuenta.`, talentYes: 'Tiene el talento',
};
export const en: typeof es = {
  tab: 'Overlay', title: 'Overlay on top of Dota 2',
  notice: "What it reads and what it doesn't", noticeText: "LastHit doesn't detect ultimates, BKBs or buybacks: when you see an enemy use one, press your key and its countdown starts.",
  valve: 'Valve has not reviewed or approved this program.',
  safe: "It is a transparent window on top of Dota 2: it only looks at your screen and draws. It isn't connected to the game, doesn't read its memory or its files, doesn't save or send pictures, and your clicks go to the game.",
  on: 'Show it on top of Dota 2', onNote: 'Set Dota 2 to “Borderless window” (Settings, Video). In exclusive full screen Windows doesn’t let it show.',
  ready: {
    t: { account: 'The overlay is off', off: 'The overlay is off', hidden: 'Overlay hidden', game: "I can't see Dota 2", black: "I can't see the game", match: 'Overlay ready' }, on: 'Overlay on top of the game',
    why: { account: "Sign in with your account in this window and it turns on by itself. Even if you are already in on the browser, it's needed once here.", off: 'You turned it off. Turn it on here.', hidden: 'You hid it with your key.', game: 'Open Dota 2, or go back to it if you minimised it.', black: 'The picture comes out black: in Dota 2, Settings, Video, choose “Borderless window”.', match: 'Go back to Dota 2. It shows by itself when the match starts.' }, onWhy: 'Leave this window open. It can stay behind the game.',
    full: "Windows says a program has the whole screen. If you don't see the overlay on top of Dota 2, set the game to “Borderless window” (Settings, Video).", turnOn: 'Turn it on', unhide: 'Show it', hello: 'LASTHIT READY', sign: 'OVERLAY OFF: SIGN IN TO LASTHIT',
    fresh: (v) => `There is a new version of LastHit for Windows (${v})`, freshNote: 'The seconds of the ultimates show under the portraits, and it can open with Windows and wait minimized for Dota 2. Download it, close this one and open the new one.',
  },
  prog: { title: 'The program', boot: 'Open LastHit with Windows', told: 'Send failure reports', note: { boot: 'It opens minimized and waits for you to open Dota 2. You can also turn it off in Task Manager, Startup.', told: 'Only what failed and in which part of the program: without your name, your keys or pictures. They are deleted after 30 days.' } },
  works: {
    title: 'Is LastHit working?', checking: 'Checking', is: { ok: 'fine', wait: 'waiting', bad: 'missing' }, t: { program: 'Program', game: 'Dota 2 open', session: 'Your session', overlay: 'Overlay', screen: 'Screen reading', match: 'Match detected', voice: 'Voice', steam: 'Steam' },
    last: (v) => `Version ${v}, the newest.`, old: (v, n) => `You have ${v} and ${n} is out: download it right below.`, size: (w2, h) => `${w2} x ${h}`, ready: 'On.', after: 'It turns on when you sign in.', left: (n) => (n === 1 ? '1 thing is missing: it is in red, with its fix.' : `${n} things are missing: they are in red, with their fix.`), failed: 'The last reading failed. Tap “Check again”.', never: 'None yet: it starts with Dota 2 open.', ago: (n) => `Last reading ${n} s ago.`, match: (n, at) => `${n} of 10 heroes, minute ${at}.`, voiceOn: 'On.', voiceOff: 'Off: turn it on in Alerts.', steamOn: 'Connected.', steamOff: 'Not connected. Only your summary needs it.',
    try: 'Test alert on top of Dota', tried: 'It stays 8 seconds on top of Dota 2.', again: 'Check again', done: 'Checked', probe: 'TEST: THIS IS HOW LASTHIT WARNS YOU',
  },
  steps: ['Download LastHit for Windows and open it.', 'Sign in there with this same account: it brings your keys, your size and your place.', 'In Dota 2, Settings, Video, choose “Borderless window”. The overlay shows by itself when the match starts.'], twice: 'With the program open, stop detecting here: it would be two detectors at once.', stopHere: 'Stop detecting here',
  sample: 'EXAMPLE', look: 'This is how it looks', lookNote: 'With your size and what you chose. The numbers are an example.',
  size: 'Size', sizes: { 80: 'Small', 100: 'Normal', 125: 'Large', 150: 'Very large' },
  place: 'Place', move: 'Move it', moving: 'Done, leave it there', moveNote: "Drag it with the mouse wherever you like. It never covers the bar at the top, because the clock is read there, or the middle of the screen.", reset: 'Back to its place', drag: 'DRAG ME',
  show: 'What it shows', shows: { power: 'Power rune', bounty: 'Bounty runes', water: 'Water runes', wisdom: 'Shrines of Wisdom', roshan: 'Roshan, once you mark his death', tormentor: 'Tormentor', lotus: 'Lotus pools', sky: 'Day and night', aegis: 'Aegis: time left and who has it', glyph: 'Enemy glyph: uses they have left', ult: 'Ultimates', bkb: 'BKBs', back: 'Buybacks' },
  when: 'When each thing shows', late: '2 minutes before', soon: { 30: '30 s before', 60: '1 minute before' }, all: 'Always in sight', whenNote: 'Ultimates and BKBs show from the moment you mark them. Everything else, only when that much is left: 2 minutes unless you change it. The edge turns gold at 30 seconds and orange at 10.',
  till: 'Until', tills: (n) => (n ? `${n}:00` : 'the end'), byPos: (p) => (p ? `Chosen by your position: ${p}. Change what you like and yours stays.` : 'Choose your position in the panel and it adjusts by itself. Change what you like and yours stays.'), mine: 'This is what you chose.', usual: 'Back to my position', fade: 'Opacity', fades: { 100: 'Solid', 80: 'Soft', 60: 'Very soft' },
  keys: 'Overlay', 
  hands: { pick: 'Choose another', drop: 'Remove', less: '5 s less', more: '5 s more', level: 'Ultimate level', hide: 'Hide everything' },
  old: (v) => `You have LastHit for Windows ${v}. The overlay needs version 1.1: download it, close this one and open the new one.`,
  names: { power: 'POWER RUNE', bounty: 'BOUNTY', water: 'WATER RUNE', wisdom: 'WISDOM', roshan: 'ROSHAN', tormentor: 'TORMENTOR', lotus: 'LOTUS', sky: 'NIGHT', aegis: 'AEGIS ENDS', glyph: 'ENEMY GLYPH', ult: 'ULTIMATE', bkb: 'BKB', back: 'BUYBACK' },
  day: 'DAY', level: (n) => (n ? `LEVEL ${n}` : 'LEVEL ?'), may: 'MAYBE', here: { roshan: 'ALIVE', tormentor: 'READY', bkb: 'READY', ult: 'READY', back: 'READY' },
  held: 'MATCH PAUSED', lost: 'CLOCK LOST: PAUSED', lostHere: "I can't read the clock right now", more: (n) => `+${n}`,
  picked: (x) => `Chosen: ${x}`, none: 'None chosen', kept: (x) => `Noted: ${x}`, dropped: (x) => `Removed: ${x}`, less: (x) => `${x}: 5 s less`, more5: (x) => `${x}: 5 s more`, lv: (x, n) => (n ? `${x}: level ${n}` : `${x}: level not marked`), clock: "Runes go by the clock: they can't be corrected", noUlt: 'Mark an ultimate first', oneLevel: 'That ultimate takes the same at every level', held1: (h) => `${h} has the Aegis`, held0: 'Nobody marked with the Aegis', nothing: 'Nothing is marked', hidden: 'Overlay hidden', shown: 'Overlay shown', early: 'Very early: press again if you are sure',
  talent: (h, x, s) => `${h}, talent that brings ${x} ${s} s sooner: NO DATA. Tap it only if you see they have it.`, talentOn: (h, x, s) => `${h} has the talent: ${x} is back ${s} s sooner and the countdown already knows.`, talentYes: 'Has the talent',
};
/** What a square says in place of the time and under it. */
export function words(t: typeof es, x: { kind: Show; lv?: number; night?: true; uses?: number; left: number | null; tone: Tone }, time: string): { time: string; label: string } {
  const name = x.kind === 'sky' && !x.night ? t.day : x.kind === 'glyph' ? `${t.names.glyph} ${x.uses ?? 0}/2` : t.names[x.kind]; if (x.left === null) return { time: t.here[x.kind] ?? '', label: name };
  return { time, label: x.tone === 'may' ? `${name} ${t.may}` : x.lv === undefined ? name : `${name} ${t.level(x.lv)}` };
}
