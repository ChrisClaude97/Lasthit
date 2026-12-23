/**
 * The legal pages. Every statement about data is what the code does today: when the server starts keeping something new,
 * this file changes with it (test/legal.test.ts checks the tables and the waiting times against these words).
 */
import type { Lang } from './types';

export const DOCS = ['about', 'terms', 'privacy', 'rules'] as const;
export type Doc = (typeof DOCS)[number];
/** The day these texts took effect. */
export const SINCE = '2026-12-23';
export interface Part { h: string; p: string[] }
export interface Page { title: string; parts: Part[] }

export const LEGAL: Record<Lang, Record<Doc, Page>> = {
  es: {
    about: { title: 'Sobre LastHit', parts: [
      { h: 'Guía no oficial', p: ['LastHit la hace un fan para otros jugadores. No está afiliada a Valve, ni patrocinada ni respaldada por Valve.', 'Dota 2, el logo de Dota y Valve son marcas de Valve Corporation. Los nombres, las imágenes de héroes, habilidades y objetos, y los textos cortos del juego son de Valve. Se muestran solo para identificar cada cosa.'] },
      { h: 'De dónde salen los datos', p: ['Las estadísticas vienen de OpenDota (opendota.com), un proyecto abierto y aparte. OpenDota no revisa ni respalda LastHit.', 'Los datos de héroes, habilidades, objetos y cambios de parche vienen de los archivos públicos del juego.', 'Cada número lleva su parche y cuántas partidas tiene detrás. Con pocas partidas, no lo mostramos.'] },
      { h: 'Gratis', p: ['La app no tiene anuncios, compras ni donaciones.'] },
    ] },
    terms: { title: 'Términos de uso', parts: [
      { h: 'Qué es LastHit', p: ['Una guía gratis y no oficial de Dota 2. Al usarla aceptas estos términos. Si no estás de acuerdo, no la uses.'] },
      { h: 'Sin garantías', p: ['Las estadísticas describen partidas pasadas. No prometen que ganarás una partida.', 'Los datos pueden tener errores o quedar viejos después de un parche. La app te lo avisa cuando lo sabe, pero la usas bajo tu propia responsabilidad.', 'La app puede cambiar, fallar o dejar de funcionar en cualquier momento.'] },
      { h: 'Tu cuenta', p: ['Solo la necesitas para publicar, dar like, comentar y seguir a creadores. Tienes que tener 13 años o más, o la edad que pida tu país para usar servicios como este.', 'Una cuenta por persona, con un correo tuyo. No aceptamos correos temporales. Cuida tu contraseña y no la compartas.', 'Puedes borrar tu cuenta cuando quieras desde Mi cuenta.'] },
      { h: 'Lo que publicas', p: ['Tus guías y comentarios siguen siendo tuyos. Al publicarlos nos das permiso, gratis, para mostrarlos en LastHit y en sus enlaces mientras sigan publicados.', 'Publica solo lo que tengas derecho a publicar, y sigue las reglas de la comunidad.', 'Lo que dice una guía de creador es la opinión de quien la firma, no de LastHit.'] },
      { h: 'Moderación', p: ['Podemos esconder o borrar una publicación, y cerrar una cuenta, si rompe las reglas. Si crees que fue un error, escríbenos.'] },
      { h: 'Derechos de autor', p: ['Si algo publicado aquí usa tu trabajo sin permiso, repórtalo en la propia guía o escríbenos con el enlace. Lo revisa una persona.'] },
      { h: 'Enlaces a otros sitios', p: ['Los videos están en YouTube, Twitch y TikTok, con sus propias reglas y su propia política de privacidad.'] },
      { h: 'Cambios', p: ['Si estos términos cambian, verás la fecha nueva aquí y un aviso en Novedades.'] },
    ] },
    privacy: { title: 'Política de privacidad', parts: [
      { h: 'En corto', p: ['Para ver las guías no pedimos nada. Para crear una cuenta pedimos un correo. Nunca pedimos tu nombre real, tu teléfono ni tu cuenta de Steam. No hay anuncios ni rastreadores. No vendemos ni regalamos tus datos.'] },
      { h: 'Sin cuenta', p: ['Tus héroes, tu rol, tu idioma y tus cronómetros se guardan solo en tu dispositivo. Se borran al borrar los datos del sitio en tu navegador o al quitar la app.', 'Para contar vistas y frenar abusos, el servidor convierte tu dirección de internet en un código que cambia cada día y no se puede revertir. Lo borra a los 2 días.', 'Si una pantalla falla, la app avisa al servidor de qué pantalla fue y del mensaje técnico, sin decir de quién. Se borra 30 días después de la última vez.', 'Si nos escribes y dejas un correo para que te respondamos, lo guardamos junto a tu mensaje. Se borra 90 días después de atenderlo, o al borrar tu cuenta si la tienes.'] },
      { h: 'Con cuenta', p: ['Guardamos tu correo, tu nombre de usuario, tu idioma, tus héroes, tu rol y qué notificaciones quieres para que valgan en todos tus dispositivos, cuándo creaste la cuenta y cuándo entraste por última vez. También lo que tú añades: tu texto, tus canales, la foto de tu canal, guías, likes, comentarios, a quién sigues o bloqueas y lo que reportas.', 'Tu correo solo sirve para entrar, confirmar la cuenta, cambiar la contraseña y avisarte si alguien la cambia. No mandamos publicidad y nadie más lo ve. Los correos los envía Resend.', 'Tu contraseña y los códigos y enlaces que te mandamos se guardan de forma que nadie puede leerlos, tampoco nosotros. Un código vale 15 minutos y un enlace para cambiar la contraseña, 1 hora. Si no confirmas la cuenta, borramos el registro en 1 día.', 'Para que sigas dentro usamos una cookie que solo sirve para eso.', 'Son públicos tu nombre, tu foto, tu texto, tus canales, tus guías, tus comentarios y tu número de seguidores.', 'Si llegaste por la invitación de alguien, esa persona ve cuántos amigos se unieron, nunca quiénes.'] },
      { h: 'Si activas las notificaciones', p: ['Guardamos la dirección que tu navegador o tu teléfono da para avisarte, tus héroes favoritos, tu idioma, tu zona horaria y tus horas de silencio, con una clave que solo tiene tu dispositivo para que nadie más pueda cambiarlas. Al apagarlas se borra. También se borra si pasas 180 días sin abrir la app.', 'Los mensajes llegan a través del servicio de tu navegador: Apple, Google, Mozilla o Microsoft. Van cifrados y ellos no pueden leerlos. En la app instalada de una tienda pasan por Expo.'] },
      { h: 'Si nos escribes', p: ['Guardamos tu mensaje, la página en la que estabas y tu nombre de usuario si entraste con tu cuenta. Lo borramos 90 días después de resolverlo.'] },
      { h: 'Otros servicios que reciben tu dirección de internet', p: ['Al abrir LastHit, tu dispositivo descarga los datos de GitHub y las imágenes de la red de Steam. Las miniaturas y fotos de creadores vienen de YouTube, Twitch o TikTok. Los videos de TikTok se ven dentro de la guía con el reproductor de TikTok, que puede guardar sus propias cookies. Como cualquier sitio web, ellos ven tu dirección de internet. La empresa que aloja nuestro servidor también puede verla.'] },
      { h: 'Cuánto tiempo', p: ['Tu cuenta y lo que publicas: hasta que lo borres. Los avisos: 90 días. Las sesiones: 60 días desde tu última visita. El registro de notificaciones enviadas: 30 días. El historial de moderación: 1 año.'] },
      { h: 'Borrar tus datos', p: ['En Mi cuenta puedes borrar tu cuenta. Al momento desaparecen tus guías, comentarios, likes y seguidos. Tus mensajes a LastHit quedan sin tu nombre. Las copias de seguridad del servidor pueden tardar unos días más.', 'Para preguntar por tus datos o corregirlos, usa Escríbenos en Ajustes.'] },
      { h: 'Menores', p: ['Las cuentas son para mayores de 13 años. Si sabes de una cuenta de alguien menor, escríbenos y la borramos.'] },
    ] },
    rules: { title: 'Reglas de la comunidad', parts: [
      { h: 'Respeta', p: ['Nada de insultos, racismo, amenazas ni acoso, tampoco escondidos con números o espacios. Aplica a guías, comentarios y nombres.'] },
      { h: 'Publica lo tuyo', p: ['Escribe tus propias guías. No copies las de otra persona ni te hagas pasar por nadie.'] },
      { h: 'Di la verdad', p: ['No inventes números ni resultados. Si es tu opinión, dilo. Si la guía es de un parche viejo, actualízala o avísalo.'] },
      { h: 'Videos y enlaces', p: ['Los enlaces van solo en su campo, y solo de YouTube, Twitch y TikTok. Las cuentas nuevas tienen que esperar 3 días o estar verificadas.'] },
      { h: 'Sin negocio', p: ['Nada de publicidad, apuestas, venta de cuentas, subida de rango pagada ni trampas.'] },
      { h: 'Sin datos personales', p: ['No publiques el nombre real, la dirección, el teléfono ni las fotos privadas de nadie.'] },
      { h: 'Qué pasa si alguien las rompe', p: ['Un filtro revisa cada texto antes de publicarlo. Cualquiera puede reportar, y una persona decide.', 'Según lo grave que sea, borramos la publicación o cerramos la cuenta. Si crees que nos equivocamos, escríbenos.'] },
      { h: 'Cuentas verificadas', p: ['La marca azul dice que comprobamos quién es el creador. No significa que LastHit respalde sus consejos.'] },
    ] },
  },
  en: {
    about: { title: 'About LastHit', parts: [
      { h: 'Unofficial guide', p: ['LastHit is made by a fan for other players. It is not affiliated with Valve, nor sponsored or endorsed by Valve.', "Dota 2, the Dota logo and Valve are trademarks of Valve Corporation. The names, the pictures of heroes, skills and items, and the short in-game texts belong to Valve. They are shown only to identify each thing."] },
      { h: 'Where the data comes from', p: ['Statistics come from OpenDota (opendota.com), a separate open project. OpenDota does not review or endorse LastHit.', "Facts about heroes, skills, items and patch changes come from the game's public files.", 'Every number shows its patch and how many games are behind it. With too few games, we show nothing.'] },
      { h: 'Free', p: ['The app has no ads, purchases or donations.'] },
    ] },
    terms: { title: 'Terms of use', parts: [
      { h: 'What LastHit is', p: ['A free, unofficial Dota 2 guide. By using it you accept these terms. If you do not agree, do not use it.'] },
      { h: 'No guarantees', p: ['Statistics describe past games. They do not promise that you will win one.', 'Data can have errors or go out of date after a patch. The app tells you when it knows, but you use it at your own risk.', 'The app can change, fail or stop working at any time.'] },
      { h: 'Your account', p: ['You only need one to publish, like, comment and follow creators. You must be 13 or older, or the age your country asks for services like this one.', 'One account per person, with an email of your own. We do not accept temporary emails. Look after your password and do not share it.', 'You can delete your account whenever you want from My account.'] },
      { h: 'What you publish', p: ['Your guides and comments stay yours. By publishing them you give us permission, for free, to show them in LastHit and in its links for as long as they are published.', 'Publish only what you have the right to publish, and follow the community rules.', 'What a creator guide says is the opinion of the person who signs it, not of LastHit.'] },
      { h: 'Moderation', p: ['We can hide or delete a post, and close an account, if it breaks the rules. If you think it was a mistake, write to us.'] },
      { h: 'Copyright', p: ['If something published here uses your work without permission, report it on the guide itself or write to us with the link. A person reviews it.'] },
      { h: 'Links to other sites', p: ['Videos live on YouTube, Twitch and TikTok, with their own rules and their own privacy policy.'] },
      { h: 'Changes', p: ["If these terms change, you will see the new date here and a note in What's new."] },
    ] },
    privacy: { title: 'Privacy policy', parts: [
      { h: 'In short', p: ['To read the guides we ask for nothing. To create an account we ask for an email. We never ask for your real name, phone or Steam account. There are no ads and no trackers. We do not sell or give away your data.'] },
      { h: 'Without an account', p: ['Your heroes, role, language and timers are kept only on your device. They go when you clear the site data in your browser or remove the app.', 'To count views and stop abuse, the server turns your internet address into a code that changes every day and cannot be reversed. It deletes it after 2 days.', 'If a screen fails, the app tells the server which screen it was and the technical message, without saying whose device. It is deleted 30 days after the last time.', 'If you write to us and leave an email for the answer, we keep it with your message. It is deleted 90 days after we deal with it, or when you delete your account if you have one.'] },
      { h: 'With an account', p: ['We keep your email, your username, your language, your heroes, your role and which notifications you want, so they work on all your devices, when you created the account and when you last came in. Also what you add: your bio, your channels, the photo of your channel, guides, likes, comments, who you follow or block, and what you report.', 'Your email is only for signing in, confirming the account, changing the password and telling you if somebody changes it. We send no advertising and nobody else sees it. Emails are sent by Resend.', 'Your password, and the codes and links we send you, are stored so that nobody can read them, not even us. A code works for 15 minutes and a link to change the password for 1 hour. If you do not confirm the account, we delete the sign-up in 1 day.', 'To keep you signed in we use one cookie that does only that.', 'Your name, photo, bio, channels, guides, comments and number of followers are public.', "If you came through someone's invitation, that person sees how many friends joined, never who."] },
      { h: 'If you turn on notifications', p: ['We keep the address your browser or phone gives for notifying you, your favorite heroes, your language, your time zone and your quiet hours, with a key that only your device has, so nobody else can change them. Turning them off deletes it. It is also deleted if you go 180 days without opening the app.', 'Messages arrive through the service of your browser: Apple, Google, Mozilla or Microsoft. They are encrypted and those services cannot read them. In an app installed from a store they go through Expo.'] },
      { h: 'If you write to us', p: ['We keep your message, the page you were on, and your username if you were signed in. We delete it 90 days after solving it.'] },
      { h: 'Other services that receive your internet address', p: ["When you open LastHit, your device downloads the data from GitHub and the pictures from Steam's network. Thumbnails and creator photos come from YouTube, Twitch or TikTok. TikTok videos show inside the guide with TikTok's player, which can store its own cookies. Like any website, they see your internet address. The company that hosts our server can also see it."] },
      { h: 'For how long', p: ['Your account and what you publish: until you delete it. Notices: 90 days. Sessions: 60 days since your last visit. The record of sent notifications: 30 days. The moderation history: 1 year.'] },
      { h: 'Deleting your data', p: ['You can delete your account in My account. Your guides, comments, likes and follows disappear at once. Your messages to LastHit stay without your name. Server backups can take a few more days.', 'To ask about your data or correct it, use Write to us in Settings.'] },
      { h: 'Children', p: ['Accounts are for people 13 or older. If you know of an account of someone younger, write to us and we will delete it.'] },
    ] },
    rules: { title: 'Community rules', parts: [
      { h: 'Be respectful', p: ['No insults, racism, threats or harassment, not even hidden with numbers or spaces. This applies to guides, comments and names.'] },
      { h: 'Publish your own work', p: ["Write your own guides. Do not copy someone else's or pretend to be another person."] },
      { h: 'Tell the truth', p: ['Do not make up numbers or results. If it is your opinion, say so. If the guide is from an old patch, update it or say so.'] },
      { h: 'Videos and links', p: ['Links go only in their own field, and only from YouTube, Twitch and TikTok. New accounts have to wait 3 days or be verified.'] },
      { h: 'No business', p: ['No advertising, betting, account selling, paid boosting or cheats.'] },
      { h: 'No personal data', p: ["Do not publish anyone's real name, address, phone or private photos."] },
      { h: 'What happens when someone breaks them', p: ['A filter checks every text before it is published. Anybody can report, and a person decides.', 'Depending on how serious it is, we delete the post or close the account. If you think we got it wrong, write to us.'] },
      { h: 'Verified accounts', p: ['The blue mark says we checked who the creator is. It does not mean that LastHit endorses their advice.'] },
    ] },
  },
};
