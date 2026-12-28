/** The personal summary: its frame, and the Steam button that brings their games. The words of each summary are in src/me/text.ts. */
export const es = {
  title: 'Tu resumen',
  medals: ['', 'Heraldo', 'Guardián', 'Cruzado', 'Arconte', 'Leyenda', 'Ancestro', 'Divino', 'Inmortal'],
  acc: {
    connect: 'Conectar Steam', why: 'Conecta tu cuenta de Dota y cada clasificatoria nueva te deja su resumen: qué hiciste bien y qué hiciste mal, con tus números al lado de los de tu medalla. Cada 10, uno general con lo que más se repite.',
    first1: 'Antes de conectar', need: (p: string, free: boolean) => [...(free ? ['Una cuenta de LastHit, gratis. Ahí se guarda tu número de Dota.'] : []), 'Que tus partidas sean públicas. En los ajustes de Dota 2 la opción se llama "Expose Public Match Data". Si está apagada, nadie las puede leer y no hay resumen.', `Que juegues clasificatorias. Solo cuentan las del Parche ${p}: las normales, Turbo y contra bots no entran.`],
    how: ['Se abre la página oficial de Steam. Tu contraseña la escribes allí: LastHit no la pide ni la ve.', 'Steam solo nos dice tu número público de Dota. En tu cuenta quedan ese número y los conteos de tus resúmenes generales.', 'Puedes desconectarla cuando quieras y se borra al momento.'],
    safe: 'Se abre la página oficial de Steam. LastHit nunca pide ni ve tu contraseña: guarda tu número público de Dota y los conteos de tus resúmenes, y los puedes borrar cuando quieras.',
    account: 'Para conectar Steam primero necesitas tu cuenta de LastHit.', signIn: 'Entrar o crear cuenta', soon: 'Tu resumen personal todavía está en pruebas. Pronto podrás conectar tu cuenta de Steam.', web: 'Steam se conecta desde la web. Al volver aquí ya estará.', openWeb: 'Abrir la web',
    ok: 'Steam conectado.', no: 'Steam no confirmó el inicio de sesión. No se conectó nada.', late: 'El inicio de sesión caducó o se abrió en otro navegador. Inténtalo otra vez.', fail: 'No pudimos hablar con Steam. Inténtalo en un rato.',
    yours: 'Tu cuenta de Dota', id: (n: number) => `Número público de Dota: ${n}`, off: 'Desconectar y borrar', gone: 'Listo. Borramos tu número de Dota y tus resúmenes de tu cuenta, y tus partidas de este dispositivo.',
    where: 'Tus partidas se leen de OpenDota desde este dispositivo y se quedan aquí. En tu cuenta van solo tu número y los conteos de cada 10 partidas, para que no los pierdas si cambias de teléfono. Al desconectar se borran.',
    gift: 'Dar mis partidas para los datos', giftText: 'Es aparte y opcional. Con tu permiso, tus partidas cuentan para saber qué es lo normal en tu rango. En la ficha de los héroes solo cuentan si son de 7k+. Van sin tu nombre y sin tu número de Dota.', giftTrue: 'Las clasificatorias son públicas: aunque digas que no, OpenDota puede tener alguna y salir en nuestra muestra al azar, también sin nombre.',
    reading: 'Buscando tus partidas...', first: 'Preparando tu primer resumen', again: 'Buscar partidas nuevas', busy: 'OpenDota llegó a su límite gratis para tu conexión. Seguimos solos más tarde.', net: 'No pudimos leer tus partidas ahora. Lo intentamos otra vez más tarde.',
    wait: (n: number) => `${n === 1 ? 'Falta analizar 1 partida' : `Falta analizar ${n} partidas`}. Ya lo pedimos a OpenDota: suele tardar unos minutos. No hace falta que juegues más: esta página se actualiza sola.`, lost: (n: number) => `${n === 1 ? '1 partida no entra' : `${n} partidas no entran`}: nadie ${n === 1 ? 'la' : 'las'} analizó a tiempo y Valve ya borró la repetición.`,
    short: 'Esta cuenta no tiene partidas para leer', few: (p: string) => `No tiene ninguna clasificatoria del Parche ${p} que podamos leer. Con una sale tu primer resumen.`,
    is: (name: string, medal: string) => `Conectaste: ${name}${medal ? `, ${medal}` : ''}`, change: 'Conectar otra cuenta', other: '¿No es la cuenta con la que juegas? Steam conecta la que esté abierta en ese navegador. Mira el nombre antes de aceptar y, si es otra, cierra esa sesión en Steam y entra con la tuya.',
    none: 'OpenDota no ve tus partidas', noneText: 'En los ajustes de Dota 2 activa la opción de mostrar tus partidas públicas (en inglés, "Expose Public Match Data"). Luego juega una clasificatoria y vuelve.', card: 'Tu resumen', open: 'Ver mi resumen',
  },
};
export type TenText = typeof es;
export const en: TenText = {
  title: 'Your summary',
  medals: ['', 'Herald', 'Guardian', 'Crusader', 'Archon', 'Legend', 'Ancient', 'Divine', 'Immortal'],
  acc: {
    connect: 'Connect Steam', why: 'Connect your Dota account and each new ranked game leaves its summary: what you did well and what you did badly, with your numbers next to the ones of your medal. Every 10, a general one with what repeats the most.',
    first1: 'Before you connect', need: (p, free) => [...(free ? ['A LastHit account, free. Your Dota number is kept in it.'] : []), 'Your games have to be public. In the Dota 2 settings the option is called "Expose Public Match Data". If it is off, nobody can read them and there is no summary.', `You have to play ranked. Only games of Patch ${p} count: normal, Turbo and bot games are left out.`],
    how: ["Steam's official page opens. You write your password there: LastHit never asks for it or sees it.", 'Steam only tells us your public Dota number. Your account keeps that number and the counts of your general summaries.', 'You can disconnect it at any time and it is deleted right away.'],
    safe: "Steam's official page opens. LastHit never asks for or sees your password: it keeps your public Dota number and the counts of your summaries, and you can delete them at any time.",
    account: 'To connect Steam you first need your LastHit account.', signIn: 'Sign in or create an account', soon: 'Your personal summary is still being tested. You will be able to connect your Steam account soon.', web: 'Steam is connected from the website. It will be ready when you come back here.', openWeb: 'Open the website',
    ok: 'Steam connected.', no: 'Steam did not confirm the sign-in. Nothing was connected.', late: 'The sign-in ran out or was opened in another browser. Try again.', fail: 'We could not reach Steam. Try again in a while.',
    yours: 'Your Dota account', id: (n) => `Public Dota number: ${n}`, off: 'Disconnect and delete', gone: 'Done. We deleted your Dota number and your summaries from your account, and your games from this device.',
    where: 'Your games are read from OpenDota by this device and stay here. Your account only gets your number and the counts of every 10 games, so you do not lose them if you change phones. Disconnecting deletes them.',
    gift: 'Give my games to the numbers', giftText: 'It is separate and optional. With your permission, your games help to know what is normal at your rank. On the hero pages they count only if they are 7k+. They go without your name and without your Dota number.', giftTrue: 'Ranked games are public: even if you say no, OpenDota may have some and they can come up in our random sample, also without a name.',
    reading: 'Looking for your games...', first: 'Preparing your first summary', again: 'Look for new games', busy: 'OpenDota reached its free limit for your connection. We will go on by ourselves later.', net: 'We could not read your games now. We will try again later.',
    wait: (n) => `${n === 1 ? '1 game is' : `${n} games are`} still to be analyzed. We already asked OpenDota: it usually takes a few minutes. You do not need to play more: this page updates by itself.`, lost: (n) => `${n === 1 ? '1 game is' : `${n} games are`} left out: nobody analyzed ${n === 1 ? 'it' : 'them'} in time and Valve already deleted the replay.`,
    short: 'This account has no games to read', few: (p) => `It has no ranked game of patch ${p} that we can read. Your first summary takes one.`,
    is: (name, medal) => `Connected: ${name}${medal ? `, ${medal}` : ''}`, change: 'Connect another account', other: 'Not the account you play on? Steam connects the one that is open in that browser. Check the name before you accept and, if it is another one, sign out of Steam there and sign in with yours.',
    none: 'OpenDota can not see your games', noneText: 'In the Dota 2 settings turn on "Expose Public Match Data". Then play a ranked game and come back.', card: 'Your summary', open: 'See my summary',
  },
};
