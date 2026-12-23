/** Short messages about what just happened, and the drafts of the guide editor. */
export const es = {
  saved: 'Cambios guardados.', savedReview: 'Cambios guardados. Tu guía está en revisión y por ahora solo la ves tú.',
  published: 'Tu guía ya está publicada.', publishedReview: 'Guía enviada. Está en revisión y por ahora solo la ves tú.', deleted: 'Borrado.',
  copied: 'Enlace copiado.', copyFail: 'No se pudo copiar. Mantén pulsado el enlace y cópialo a mano.', shared: 'Enlace compartido.', shareFail: 'No se pudo abrir el menú de compartir. Copiamos el enlace.', openFail: 'No se pudo abrir ese enlace.', done: 'Hecho.', storeFail: 'No se pudo guardar en este dispositivo. Puede que no quede espacio o que sea una ventana privada.', oops: 'No se pudo hacer. Inténtalo otra vez.',
  followed: (n: string) => `Sigues a ${n}.`, unfollowed: (n: string) => `Ya no sigues a ${n}.`, unblocked: (n: string) => `Desbloqueaste a ${n}.`,
  draftKept: 'Borrador guardado en este dispositivo.', draftFail: 'No se pudo guardar el borrador en este dispositivo. Copia tu texto antes de salir.', draftGone: 'Borrador borrado.',
  draftBack: (d: string) => `Recuperamos tu borrador del ${d}.`, draftEdit: (d: string) => `Recuperamos los cambios que no guardaste el ${d}.`,
  draftDelete: 'Borrar borrador', draftDiscard: 'Descartar estos cambios',
  draftOther: 'Ya tienes un borrador sin publicar', draftOtherText: (h: string, title: string, d: string) => `${h}${title ? `: "${title}"` : ''}. ${d}.`, draftOtherNote: 'Solo se guarda un borrador de guía nueva a la vez.', draftGo: 'Seguir con ese borrador', draftNew: 'Borrarlo y empezar otra',
  prepare: (d: string) => `Las cuentas nuevas publican enlaces desde el ${d}. Escríbelos ya si quieres: la guía sale sin ellos, los guardamos en este dispositivo y te avisamos en tu guía cuando puedas añadirlos.`,
  howItGoes: 'Cómo va tu guía', prepared: (n: number) => (n === 1 ? 'Tienes 1 enlace de video preparado.' : `Tienes ${n} enlaces de video preparados.`), preparedFrom: (d: string) => `Podrás añadirlos desde el ${d}.`, preparedNow: 'Ya puedes añadirlos.', preparedGo: 'Añadirlos a la guía',
  broke: 'Algo falló en esta pantalla', brokeText: 'Tus datos y tus guías publicadas están bien. Ya avisamos del fallo.', reload: 'Recargar', goBack: 'Volver', dropDraft: 'Borrar el borrador y recargar', dropDraftNote: 'Si estabas escribiendo una guía y vuelve a fallar, el borrador puede estar dañado.',
  crashes: 'Pantallas que fallaron', crashesNote: 'En los dispositivos de la gente, sin decir de quién. Se borran a los 30 días.', noCrashes: 'Ninguna en los últimos 30 días.', times: (n: string) => (n === '1' ? '1 vez' : `${n} veces`),
  loadingAll: 'Cargando los datos…', loadFail: 'No se pudieron cargar los datos. Revisa tu conexión.',
};
export type SayText = typeof es;
export const en: SayText = {
  saved: 'Changes saved.', savedReview: 'Changes saved. Your guide is under review and only you can see it for now.',
  published: 'Your guide is live.', publishedReview: 'Guide sent. It is under review and only you can see it for now.', deleted: 'Deleted.',
  copied: 'Link copied.', copyFail: 'We could not copy it. Press and hold the link to copy it yourself.', shared: 'Link shared.', shareFail: 'We could not open the share menu, so we copied the link.', openFail: 'We could not open that link.', done: 'Done.', storeFail: 'We could not save it on this device. It may be out of space or a private window.', oops: 'That did not work. Try again.',
  followed: (n) => `You follow ${n}.`, unfollowed: (n) => `You no longer follow ${n}.`, unblocked: (n) => `You unblocked ${n}.`,
  draftKept: 'Draft saved on this device.', draftFail: 'We could not save the draft on this device. Copy your text before you leave.', draftGone: 'Draft deleted.',
  draftBack: (d) => `We brought back your draft from ${d}.`, draftEdit: (d) => `We brought back the changes you did not save on ${d}.`,
  draftDelete: 'Delete draft', draftDiscard: 'Discard these changes',
  draftOther: 'You already have an unpublished draft', draftOtherText: (h, title, d) => `${h}${title ? `: "${title}"` : ''}. ${d}.`, draftOtherNote: 'Only one draft of a new guide is kept at a time.', draftGo: 'Continue that draft', draftNew: 'Delete it and start another',
  prepare: (d) => `New accounts can publish links from ${d}. You can write them now: the guide goes out without them, we keep them on this device, and your guide tells you when you can add them.`,
  howItGoes: 'How your guide is doing', prepared: (n) => (n === 1 ? 'You have 1 video link ready.' : `You have ${n} video links ready.`), preparedFrom: (d) => `You can add them from ${d}.`, preparedNow: 'You can add them now.', preparedGo: 'Add them to the guide',
  broke: 'Something failed on this screen', brokeText: 'Your data and your published guides are fine. We already reported the failure.', reload: 'Reload', goBack: 'Go back', dropDraft: 'Delete the draft and reload', dropDraftNote: 'If you were writing a guide and it fails again, the draft may be damaged.',
  crashes: 'Screens that failed', crashesNote: 'On people\'s devices, without saying whose. They are deleted after 30 days.', noCrashes: 'None in the last 30 days.', times: (n) => (n === '1' ? 'once' : `${n} times`),
  loadingAll: 'Loading the data…', loadFail: 'We could not load the data. Check your connection.',
};
