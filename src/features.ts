/** New things in the app, by hand, newest first. Patches and data updates are not written here: they come from the daily job's log. */
export interface Feature { day: string; es: string; en: string; /** Only in builds that know where the server is. */ server?: boolean }
export const FEATURES: Feature[] = [
  { day: '2026-12-23', es: 'LastHit es una página que se instala: agrégala a la pantalla de inicio de tu iPhone o Android', en: 'LastHit is a website you can install: add it to the home screen of your iPhone or Android', server: true },
  { day: '2026-12-23', es: 'Cuentas con correo, código de confirmación y contraseña nueva por correo', en: 'Accounts with email, a confirmation code, and a new password by email', server: true },
  { day: '2026-12-23', es: 'Cada héroe tiene su propio enlace para compartir', en: 'Every hero has its own link to share', server: true },
  { day: '2026-12-23', es: 'Cronómetros de partida con avisos de voz, Aprende en 1 minuto, héroe de la semana y esta pantalla de novedades', en: 'Match timers with voice alerts, Learn in 1 minute, hero of the week, and this list of changes' },
  { day: '2026-12-23', es: 'Reportar un error, sugerir una mejora e invitar amigos con tu enlace', en: 'Report an error, suggest an improvement, and invite friends with your link', server: true },
  { day: '2026-12-23', es: 'Notificaciones de tres tipos, cada una con su interruptor', en: 'Three kinds of notifications, each with its own switch', server: true },
  { day: '2026-12-23', es: 'Tu rol y tus héroes primero, ¿Qué elijo?, comparar dos héroes y uso sin conexión', en: 'Your role and heroes first, What do I pick?, compare two heroes, and offline use' },
  { day: '2026-12-23', es: 'Imágenes oficiales de los 128 héroes, sus habilidades y los objetos', en: 'Official pictures of all 128 heroes, their skills and the items' },
  { day: '2026-12-22', es: 'La app detecta los parches nuevos sola y marca lo que puede estar desactualizado', en: 'The app detects new patches by itself and labels what may be out of date' },
  { day: '2026-12-22', es: 'Guías de creadores con videos, likes y comentarios', en: 'Creator guides with videos, likes and comments', server: true },
  { day: '2026-12-22', es: 'Los huecos del Parche 7.42 se llenan con datos del 7.41, siempre con su etiqueta', en: 'Gaps in Patch 7.42 are filled with 7.41 data, always labelled' },
  { day: '2026-12-22', es: 'Primera versión: los 128 héroes, el mapa y el draft, en español e inglés', en: 'First version: all 128 heroes, the map and the draft, in Spanish and English' },
];
