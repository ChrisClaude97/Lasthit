/** New things in the app, by hand, newest first. Patches and data updates are not written here: they come from the daily job's log. */
export interface Feature { day: string; es: string; en: string; /** Only in builds that know where the server is. */ server?: boolean }
export const FEATURES: Feature[] = [
  { day: '2026-12-24', es: 'LastHit abre en tu cuenta. Al entrar ves Mi perfil, con tus héroes guardados. La guía se sigue pudiendo usar sin cuenta', en: 'LastHit opens on your account. Once in you see My profile, with your heroes saved. The guide still works without an account', server: true },
  { day: '2026-12-24', es: 'La política de privacidad explica qué se guarda si conectas Steam. El botón está en pruebas y se abrirá pronto', en: 'The privacy policy explains what is kept if you connect Steam. The button is being tested and will open soon', server: true },
  { day: '2026-12-23', es: 'La guía usa solo partidas de 7k+ de MMR y profesionales del Parche 7.42, de los últimos 30 días. Ya no se rellena con el 7.41 ni con rangos menores: si faltan partidas, lo dice', en: 'The guide only uses games of 7k+ MMR and pro games of Patch 7.42, from the last 30 days. It is no longer filled with 7.41 or lower ranks: when games are missing, it says so' },
  { day: '2026-12-23', es: 'Situacional: qué cambian los jugadores según el rival, en cada héroe y en las guías de creadores', en: 'Situational: what players change with the enemy, on every hero and in creator guides' },
  { day: '2026-12-23', es: 'Tus héroes, tu rol y tu idioma se guardan en tu cuenta y salen en todos tus dispositivos', en: 'Your heroes, your role and your language are saved in your account and show on all your devices', server: true },
  { day: '2026-12-23', es: 'Cada bloque de números dice su parche y cuántas partidas cuenta', en: 'Every block of numbers says its patch and how many games it counts' },
  { day: '2026-12-23', es: 'Cada comparación de dos héroes tiene su propio enlace', en: 'Every comparison of two heroes has its own link', server: true },
  { day: '2026-12-23', es: 'Invoker: los diez hechizos que invoca, con sus orbes, y sus dos puntos de los niveles 6, 12 y 18', en: 'Invoker: the ten spells he invokes, with their orbs, and his two points at levels 6, 12 and 18' },
  { day: '2026-12-23', es: '¿Qué elijo? y Comparar separan las muestras pequeñas y nunca juntan dos parches en una tabla', en: 'What do I pick? and Compare keep small samples apart and never put two patches in one table' },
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
  { day: '2026-12-22', es: 'Primera versión: los 128 héroes, el mapa y el draft, en español e inglés', en: 'First version: all 128 heroes, the map and the draft, in Spanish and English' },
];
