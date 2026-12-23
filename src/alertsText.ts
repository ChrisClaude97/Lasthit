/** Texts about notifications: the question, and Settings. */
export const es = {
  title: 'Notificaciones', intro: 'Solo tres tipos. Nada de publicidad ni recordatorios.',
  kinds: {
    patch: { name: 'Parche nuevo', what: 'Al salir un parche, con cuántos de tus héroes cambiaron.', ex: 'Parche 7.43 ya está en LastHit. Cambiaron 2 de tus héroes favoritos.' },
    creators: { name: 'Guías de creadores que sigues', what: 'Una al día como máximo. Si publican varios, van juntas.', ex: 'Ana subió una guía nueva de Invoker medio.' },
    mine: { name: 'Likes y comentarios en tus guías', what: 'Un resumen por la tarde, solo si publicas guías. Nunca uno por like.', ex: 'Tu guía de Pudge recibió 12 likes hoy.' },
  },
  example: 'Ejemplo', askTitle: '¿Te avisamos?', askFav: 'Cuando salga un parche te decimos cuántos de tus héroes cambiaron.', askFollow: (n: string) => `Cuando ${n} suba una guía, te avisamos. Una vez al día como máximo.`, askRules: 'De noche no suena, y puedes apagar cada tipo en Ajustes.',
  yes: 'Sí, avísame', no: 'Ahora no', turnOn: 'Activar notificaciones', blocked: 'El teléfono tiene apagadas las notificaciones de LastHit. Se encienden en los ajustes del teléfono.', openPhone: 'Abrir ajustes del teléfono',
  browser: 'Las notificaciones llegan a la app del teléfono. En el navegador, las guías nuevas de quienes sigues están en Avisos.', notYet: 'Las notificaciones todavía no están disponibles en esta versión de la app.', failed: 'No pudimos guardar el cambio en el servidor. Lo intentamos otra vez al abrir la app.',
  night: 'Silencio de noche', nightWhat: (a: string, b: string) => `De ${a} a ${b} no llega nada. Un parche que salga de noche se avisa a las ${b}.`, nightOff: 'Pueden llegar a cualquier hora.', from: 'Desde', to: 'Hasta', earlier: (w: string) => `${w}: una hora antes`, later: (w: string) => `${w}: una hora después`,
  privacy: 'Para avisarte guardamos en nuestro servidor la dirección de este teléfono, tus héroes, tu idioma y tu zona horaria. Si apagas los tres tipos, se borran.',
};
type Words = typeof es;
export const en: Words = {
  title: 'Notifications', intro: 'Only three kinds. No advertising and no reminders.',
  kinds: {
    patch: { name: 'New patch', what: 'When a patch comes out, with how many of your heroes changed.', ex: 'Patch 7.43 is now in LastHit. 2 of your favorite heroes changed.' },
    creators: { name: 'Guides by creators you follow', what: 'One a day at most. If several publish, they come together.', ex: 'Ana posted a new Invoker mid guide.' },
    mine: { name: 'Likes and comments on your guides', what: 'One summary in the evening, only if you publish guides. Never one per like.', ex: 'Your Pudge guide got 12 likes today.' },
  },
  example: 'Example', askTitle: 'Shall we tell you?', askFav: 'When a patch comes out, we tell you how many of your heroes changed.', askFollow: (n) => `When ${n} posts a guide, we tell you. Once a day at most.`, askRules: 'It stays quiet at night, and you can turn off each kind in Settings.',
  yes: 'Yes, tell me', no: 'Not now', turnOn: 'Turn on notifications', blocked: "Your phone has LastHit's notifications turned off. You can turn them on in the phone's settings.", openPhone: "Open the phone's settings",
  browser: 'Notifications arrive in the phone app. In the browser, new guides by people you follow are in Notices.', notYet: 'Notifications are not available in this version of the app yet.', failed: 'We could not save the change on the server. We try again when you open the app.',
  night: 'Quiet at night', nightWhat: (a, b) => `Nothing arrives from ${a} to ${b}. A patch that comes out at night is told at ${b}.`, nightOff: 'They can arrive at any time.', from: 'From', to: 'Until', earlier: (w) => `${w}: one hour earlier`, later: (w) => `${w}: one hour later`,
  privacy: 'To tell you, we keep the address of this phone, your heroes, your language and your time zone on our server. If you turn off all three kinds, they are deleted.',
};
