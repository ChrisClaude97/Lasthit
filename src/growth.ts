/** Texts for feedback, the changelog, the hero of the week, learning cards, match timers and invitations. */
import type { Thing } from './timings';

export const es = {
  // Feedback
  wrong: 'Reportar un error en esta guía', idea: 'Sugerir una mejora', fbTitle: 'Escríbenos', fbKinds: { error: 'Hay un error', idea: 'Tengo una idea' } as Record<'error' | 'idea', string>,
  fbAsk: { error: '¿Qué está mal?', idea: '¿Qué mejorarías?' } as Record<'error' | 'idea', string>, fbHint: { error: 'Por ejemplo: el talento del nivel 15 no es ese.', idea: 'Por ejemplo: me gustaría ver los objetos neutrales.' } as Record<'error' | 'idea', string>,
  fbAbout: (x: string) => `Sobre: ${x}`, fbSend: 'Enviar', fbThanks: 'Gracias. Lo lee una persona.', fbNote: 'No hace falta cuenta. Si entraste con la tuya, veremos tu nombre.', fbAgain: 'Enviar otro', fbOff: 'Para enviarlo hace falta conexión con el servidor de LastHit.',
  inbox: 'Comentarios recibidos', fbBy: (n: string) => `De ${n}`, fbNobody: 'Sin cuenta', fbData: (d: string) => `Datos del ${d}`, fbDone: 'Marcar como resuelto', fbReopen: 'Volver a abrir', fbNone: 'Nada pendiente.', fbShowDone: 'Ver los resueltos', fbShowOpen: 'Ver los pendientes',
  // Changelog
  news: 'Novedades', newsNote: 'Todo lo que cambió, con su fecha.', newsAll: 'Ver más', newsTag: { patch: 'Parche', data: 'Datos', app: 'App' } as Record<'patch' | 'data' | 'app', string>,
  nPatch: (p: string) => `Detectamos el Parche ${p}`, nLetter: (p: string) => `Salió el Parche ${p}`, nSwitch: (p: string, r: string, g: string) => `La app pasó al Parche ${p}: ${r} partidas clasificatorias y ${g} profesionales`,
  nData: (p: string, r: string, g: string) => `Datos actualizados del Parche ${p}: ${r} partidas clasificatorias y ${g} profesionales`, nHeroes: (p: string, x: string) => `Héroes nuevos del Parche ${p}: ${x}`,
  nItems: (p: string, a: string, b: string) => `Objetos del Parche ${p}. Nuevos: ${a}. Eliminados: ${b}`, none: 'ninguno', nFail: 'La actualización falló. La app siguió con los últimos datos buenos', nFixed: 'La actualización volvió a funcionar', nWeek: (h: string) => `Héroe de la semana: ${h}`,
  // Hero of the week
  week: 'Héroe de la semana', weekNote: (a: string, b: string) => `De los que aún no han salido, el que más subió del Parche ${a} al ${b}.`, weekLine: (p: string, w: string, n: string) => `Parche ${p}: gana el ${w} en ${n} partidas clasificatorias`,
  weekGuide: 'Ver su guía', weekCreators: 'Guías de creadores', weekNoGuides: 'Ningún creador tiene una guía de este héroe todavía.', points: 'puntos',
  // Learn
  learn: 'Aprende en 1 minuto', learnNote: 'Una idea por tarjeta, para leer entre partidas.', topics: { lane: 'Línea', map: 'Mapa', fight: 'Peleas', data: 'Los números' } as Record<'lane' | 'map' | 'fight' | 'data', string>, next: 'Siguiente', prev: 'Anterior',
  cardN: (a: number, b: number) => `${a} de ${b}`, real: 'En partidas reales', openTimers: 'Abrir cronómetros', openMap: 'Ver el mapa', learnFrom: 'Explicación basada en el glosario y las notas de parche de Valve.', oldTimes: (a: string, b: string) => `Tiempos comprobados en el Parche ${a}. El Parche ${b} puede haberlos cambiado.`,
  // Timers
  timers: 'Cronómetros', timersNote: 'Avisos de Roshan, runas, Tormentor y campamentos, al ritmo de tu partida.', start: 'Empezar en 0:00', startNote: 'Tócalo cuando el reloj del juego llegue a 0:00.', already: '¿Ya empezó? Escribe el minuto del juego', set: 'Poner', badTime: 'Escríbelo así: 12:30',
  pause: 'Pausar', resume: 'Seguir', end: 'Terminar partida', paused: 'En pausa', soon: 'Lo que viene', at: (x: string) => `al ${x}`, now: 'ahora', back: (x: string) => `Retrasar ${x}`, forward: (x: string) => `Adelantar ${x}`,
  things: { roshan: 'Roshan', tormentor: 'Tormentor', power: 'Runa de poder', bounty: 'Runas de recompensa', wisdom: 'Santuarios de sabiduría', water: 'Runas de agua', stack: 'Apilar campamentos' } as Record<Thing, string>,
  roshMay: 'Roshan puede volver', roshSure: 'Roshan ya volvió seguro', isAlive: 'Está vivo', isDead: 'Todavía no vuelve', isMaybe: 'Puede haber vuelto', notYet: (x: string) => `Aparece al ${x}`, died: 'Murió ahora', fell: 'Cayó ahora', undo: 'Deshacer', deaths: (n: number) => (n === 1 ? '1 muerte' : `${n} muertes`),
  between: (a: string, b: string) => `Vuelve entre ${a} y ${b}`, backAt: (a: string) => `Vuelve al ${a}`,
  alerts: 'Avisos', lead: 'Avisar antes', secs: (n: number) => `${n} s`, voice: 'Voz', buzz: 'Vibración', what: 'De qué avisar', stackNote: 'Los campamentos se llenan al empezar cada minuto, si están vacíos.',
  keepOpen: 'Deja LastHit abierta: la pantalla no se apaga mientras corre el reloj. Con la app cerrada no hay avisos.', test: 'Probar el aviso', testSay: 'Así suenan los avisos',
  proof: (g: string, r: string, t: string, p: string) => `Reglas de Valve, comprobadas en ${g} partidas profesionales del Parche ${p}. Roshan volvió a morir ${r} veces y el Tormentor ${t}, y nunca antes de estos tiempos.`,
  say: { roshan: 'Roshan', tormentor: 'Tormentor', power: 'Runa de poder', bounty: 'Runas de recompensa', wisdom: 'Sabiduría', water: 'Runas de agua', stack: 'Campamentos' } as Record<Thing, string>, sayMay: 'Roshan puede volver', saySure: 'Roshan vuelve seguro', sayIn: (x: string, n: number) => `${x} en ${n} segundos`, sayAnd: ' y ',
  // Invite
  invite: 'Invitar amigos', inviteNote: 'Tu enlace personal abre LastHit con tu nombre. Es gratis y nadie recibe nada a cambio.', inviteShare: 'Compartir mi enlace', inviteCopy: 'Copiar mi enlace', friends: (n: number) => (n === 0 ? 'Todavía nadie creó su cuenta con tu enlace.' : n === 1 ? '1 amigo creó su cuenta con tu enlace.' : `${n} amigos crearon su cuenta con tu enlace.`),
  inviteLogin: 'Crea tu cuenta gratis para tener un enlace con tu nombre.', inviteText: 'Uso LastHit para mis partidas de Dota 2: builds, counters y parches con datos reales. Es gratis.', inviteOpen: 'Mientras tanto, puedes compartir la app:', invited: (n: string) => `${n} te invita a LastHit`, invitedText: 'Guía gratis y no oficial de Dota 2. Builds, counters, línea, mapa y parches con datos reales y sin anuncios.', enter: 'Entrar', invitedGone: 'Este enlace ya no sirve, pero la guía es la misma.',
  // Owner dashboard
  board: 'Panel de dueño', now2: 'De un vistazo', onlyYou: 'Solo tú ves esta página. Tu cuenta no se cuenta.', daily: 'Actualización diaria',
  dOk: 'Funciona', dLate: (h: string) => `Va tarde: los últimos datos son de hace ${h} horas`, dFail: (d: string) => `Falla desde el ${d}. La app sigue con los últimos datos buenos`, dWait: (p: string, n: string, m: string) => `El Parche ${p} ya salió. Espera ${m} partidas clasificatorias y lleva ${n}`, dFacts: (p: string) => `El Parche ${p} ya salió. Espera los archivos del juego de Valve`,
  dLast: 'Últimos datos', dCheck: 'Última revisión guardada', dCounts: (p: string, r: string, g: string) => `Parche ${p}: ${r} clasificatorias y ${g} profesionales`, dFails: 'Fallos anteriores', dNoFails: 'Ningún fallo registrado.', dRuns: 'Ver las ejecuciones en GitHub',
  nums: { users: 'Usuarios', guides: 'Guías publicadas', queue: 'Reportes y revisiones pendientes', feedback: 'Comentarios sin resolver', creators: 'Creadores activos', phones: 'Teléfonos con notificaciones' }, inWeek: (n: string) => `${n} en 7 días`, came: (n: string) => `${n} entraron en 7 días`, active30: 'Publicaron o actualizaron en 30 días', sentWeek: (a: string, b: string) => `${a} enviadas y ${b} fallidas en 7 días`,
  more2: (v: string, i: string, b: string) => `Verificados: ${v}. Llegaron por invitación: ${i}. Expulsados: ${b}.`, activity: (c: string, l: string) => `En 7 días: ${c} comentarios y ${l} likes.`, open: 'El registro está abierto para todos.', shut: 'El registro está cerrado. Solo entras tú con tu código de dueño.',
  // Legal
  legal: 'Información legal', since: (d: string) => `Vigente desde el ${d}.`, write: 'Escríbenos', readTerms: 'Leer los términos', readRules: 'Leer las reglas', readPrivacy: 'Leer la privacidad', accept: 'Acepto los términos de uso y las reglas de la comunidad',
};
type Words = typeof es;
export const en: Words = {
  wrong: 'Report an error in this guide', idea: 'Suggest an improvement', fbTitle: 'Write to us', fbKinds: { error: 'Something is wrong', idea: 'I have an idea' },
  fbAsk: { error: 'What is wrong?', idea: 'What would you improve?' }, fbHint: { error: 'For example: that is not the level 15 talent.', idea: 'For example: I would like to see neutral items.' },
  fbAbout: (x) => `About: ${x}`, fbSend: 'Send', fbThanks: 'Thank you. A person reads it.', fbNote: 'You need no account. If you are signed in, we will see your name.', fbAgain: 'Send another', fbOff: 'Sending it needs a connection to the LastHit server.',
  inbox: 'Feedback received', fbBy: (n) => `From ${n}`, fbNobody: 'No account', fbData: (d) => `Data from ${d}`, fbDone: 'Mark as solved', fbReopen: 'Open again', fbNone: 'Nothing pending.', fbShowDone: 'See the solved ones', fbShowOpen: 'See the pending ones',
  news: "What's new", newsNote: 'Everything that changed, with its date.', newsAll: 'See more', newsTag: { patch: 'Patch', data: 'Data', app: 'App' },
  nPatch: (p) => `We detected Patch ${p}`, nLetter: (p) => `Patch ${p} came out`, nSwitch: (p, r, g) => `The app moved to Patch ${p}: ${r} ranked and ${g} pro games`,
  nData: (p, r, g) => `Patch ${p} data updated: ${r} ranked and ${g} pro games`, nHeroes: (p, x) => `New heroes in Patch ${p}: ${x}`,
  nItems: (p, a, b) => `Patch ${p} items. New: ${a}. Removed: ${b}`, none: 'none', nFail: 'The update failed. The app kept the last good data', nFixed: 'The update works again', nWeek: (h) => `Hero of the week: ${h}`,
  week: 'Hero of the week', weekNote: (a, b) => `The one that rose most from Patch ${a} to ${b}, among those not shown yet.`, weekLine: (p, w, n) => `Patch ${p}: wins ${w} in ${n} ranked games`,
  weekGuide: 'See the guide', weekCreators: 'Creator guides', weekNoGuides: 'No creator has a guide for this hero yet.', points: 'points',
  learn: 'Learn in 1 minute', learnNote: 'One idea per card, to read between matches.', topics: { lane: 'Lane', map: 'Map', fight: 'Fights', data: 'The numbers' }, next: 'Next', prev: 'Previous',
  cardN: (a, b) => `${a} of ${b}`, real: 'In real games', openTimers: 'Open timers', openMap: 'See the map', learnFrom: "Explanation based on Valve's glossary and patch notes.", oldTimes: (a, b) => `Times checked in Patch ${a}. Patch ${b} may have changed them.`,
  timers: 'Match timers', timersNote: 'Alerts for Roshan, runes, Tormentor and camps, in step with your match.', start: 'Start at 0:00', startNote: 'Tap it when the game clock reaches 0:00.', already: 'Already playing? Type the game clock', set: 'Set', badTime: 'Type it like this: 12:30',
  pause: 'Pause', resume: 'Resume', end: 'End match', paused: 'Paused', soon: 'Coming up', at: (x) => `at ${x}`, now: 'now', back: (x) => `Back ${x}`, forward: (x) => `Forward ${x}`,
  things: { roshan: 'Roshan', tormentor: 'Tormentor', power: 'Power rune', bounty: 'Bounty runes', wisdom: 'Shrines of Wisdom', water: 'Water runes', stack: 'Stack camps' },
  roshMay: 'Roshan may be back', roshSure: 'Roshan is surely back', isAlive: 'Alive', isDead: 'Not back yet', isMaybe: 'May be back', notYet: (x) => `Appears at ${x}`, died: 'Died now', fell: 'Fell now', undo: 'Undo', deaths: (n) => (n === 1 ? '1 death' : `${n} deaths`),
  between: (a, b) => `Back between ${a} and ${b}`, backAt: (a) => `Back at ${a}`,
  alerts: 'Alerts', lead: 'Warn me before', secs: (n) => `${n} s`, voice: 'Voice', buzz: 'Vibration', what: 'What to warn about', stackNote: 'Camps fill at the start of every minute, if they are empty.',
  keepOpen: 'Keep LastHit open: the screen stays on while the clock runs. There are no alerts when the app is closed.', test: 'Try the alert', testSay: 'This is how alerts sound',
  proof: (g, r, t, p) => `Valve's rules, checked in ${g} pro games of Patch ${p}. Roshan died again ${r} times and the Tormentor ${t}, and never before these times.`,
  say: { roshan: 'Roshan', tormentor: 'Tormentor', power: 'Power rune', bounty: 'Bounty runes', wisdom: 'Wisdom', water: 'Water runes', stack: 'Camps' }, sayMay: 'Roshan may be back', saySure: 'Roshan is surely back', sayIn: (x, n) => `${x} in ${n} seconds`, sayAnd: ' and ',
  invite: 'Invite friends', inviteNote: 'Your personal link opens LastHit with your name on it. It is free and nobody gets anything in return.', inviteShare: 'Share my link', inviteCopy: 'Copy my link', friends: (n) => (n === 0 ? 'Nobody has created an account with your link yet.' : n === 1 ? '1 friend created an account with your link.' : `${n} friends created an account with your link.`),
  inviteLogin: 'Create your free account to get a link with your name.', inviteText: 'I use LastHit for my Dota 2 matches: builds, counters and patches with real data. It is free.', inviteOpen: 'Meanwhile, you can share the app:', invited: (n) => `${n} invites you to LastHit`, invitedText: 'Free, unofficial Dota 2 guide. Builds, counters, lanes, map and patches with real data and no ads.', enter: 'Come in', invitedGone: 'This link no longer works, but the guide is the same.',
  board: 'Owner dashboard', now2: 'At a glance', onlyYou: 'Only you see this page. Your own account is not counted.', daily: 'Daily update',
  dOk: 'Working', dLate: (h) => `Running late: the last data is ${h} hours old`, dFail: (d) => `Failing since ${d}. The app keeps the last good data`, dWait: (p, n, m) => `Patch ${p} is out. It waits for ${m} ranked games and has ${n}`, dFacts: (p) => `Patch ${p} is out. It waits for Valve's game files`,
  dLast: 'Last data', dCheck: 'Last saved check', dCounts: (p, r, g) => `Patch ${p}: ${r} ranked and ${g} pro`, dFails: 'Earlier failures', dNoFails: 'No failure on record.', dRuns: 'See the runs on GitHub',
  nums: { users: 'Users', guides: 'Published guides', queue: 'Pending reports and reviews', feedback: 'Unsolved feedback', creators: 'Active creators', phones: 'Phones with notifications' }, inWeek: (n) => `${n} in 7 days`, came: (n) => `${n} came in 7 days`, active30: 'Published or updated in 30 days', sentWeek: (a, b) => `${a} sent and ${b} failed in 7 days`,
  more2: (v, i, b) => `Verified: ${v}. Came by invitation: ${i}. Banned: ${b}.`, activity: (c, l) => `In 7 days: ${c} comments and ${l} likes.`, open: 'Sign-ups are open to everybody.', shut: 'Sign-ups are closed. Only you get in, with your owner code.',
  legal: 'Legal information', since: (d) => `In force since ${d}.`, write: 'Write to us', readTerms: 'Read the terms', readRules: 'Read the rules', readPrivacy: 'Read the privacy policy', accept: 'I accept the terms of use and the community rules',
};
