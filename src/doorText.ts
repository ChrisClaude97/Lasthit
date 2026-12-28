/** The ways in to what lives on another page: Steam for somebody without an account, the tools that the creators page names, and what the test of an alert says. */
const es = {
  steam: {
    title: 'Conectar Steam', inside: 'Está dentro de tu cuenta de LastHit: entra o créala aquí y el botón sale en tu perfil. Tu contraseña de Steam no se pide nunca.', how: 'Ver cómo funciona',
    guest: 'Sin cuenta no se puede conectar: tu número público de Dota se guarda en ella y solo lo ves tú.', button: 'Entrar y conectar Steam', after: 'En cuanto entres vuelves a esta página, con el botón «Conectar Steam».', steps: 'Cómo es',
  },
  tools: {
    title: 'También en LastHit', note: 'Lo que tienes para jugar, además de las guías.',
    panel: ['Panel en vivo', 'El reloj de tu partida, las runas, Roshan y las definitivas del rival, en el teléfono o en otra pantalla. Sin cuenta.'], over: ['Overlay encima de Dota 2', 'Los mismos tiempos sobre el juego, con LastHit para Windows. Necesita tu cuenta de LastHit.'],
    voice: ['Avisos con voz', 'Te avisa en voz alta de runas, Roshan y campamentos. Enciende la voz y pruébala. Sin cuenta.'], steam: ['Conectar Steam', 'Un resumen de tus últimas clasificatorias al lado de lo normal en tu medalla. Necesita tu cuenta de LastHit.'],
  } as Record<'title' | 'note', string> & Record<'panel' | 'over' | 'voice' | 'steam', [string, string]>,
  over: { need: 'Para usarlo hace falta tu cuenta de LastHit. Es gratis.', enter: 'Entrar o crear cuenta', pc: 'Se prepara en una computadora con Windows: abre esta misma página allí.' },
  test: {
    off: 'La voz está apagada: así no se oye nada. Durante la partida el aviso solo se ve arriba, junto al reloj.', turn: 'Encender la voz y probar', wait: 'Probando...',
    own: (x: string) => `Sonó la voz de LastHit: «${x}».`, device: (x: string) => `Sonó la voz de este dispositivo: «${x}».`, tone: 'Sonó un tono corto: la voz de LastHit no cargó y este dispositivo no tiene voz en español.', none: 'No sonó: el navegador no dejó o no hay voz disponible. Toca otra vez y, si sigue igual, revisa que esta pestaña no esté silenciada.', shut: 'No sonó: este navegador no deja salir sonido ahora. Revisa que la pestaña no esté silenciada y que el equipo tenga altavoces o audífonos conectados, y toca otra vez.',
    loud: '¿No la oíste? Sube el volumen del dispositivo.', shown: 'Durante la partida, además, el aviso se ve arriba, junto al reloj, así:',
  },
};
const en: typeof es = {
  steam: {
    title: 'Connect Steam', inside: 'It is inside your LastHit account: sign in or create it here and the button shows on your profile. Your Steam password is never asked for.', how: 'See how it works',
    guest: "It can't be connected without an account: your public Dota number is kept in it and only you see it.", button: 'Sign in and connect Steam', after: 'Once you are in you come back to this page, with the "Connect Steam" button.', steps: 'How it goes',
  },
  tools: {
    title: 'Also in LastHit', note: 'What you have for playing, besides the guides.',
    panel: ['Live panel', "Your match clock, runes, Roshan and the enemy's ultimates, on your phone or another screen. No account needed."], over: ['Overlay on top of Dota 2', 'The same times over the game, with LastHit for Windows. It needs your LastHit account.'],
    voice: ['Voice alerts', 'It tells you out loud about runes, Roshan and camps. Turn the voice on and try it. No account needed.'], steam: ['Connect Steam', 'A summary of your latest ranked games next to what is normal at your medal. It needs your LastHit account.'],
  },
  over: { need: 'It needs your LastHit account. It is free.', enter: 'Sign in or create account', pc: 'It is set up on a computer with Windows: open this same page there.' },
  test: {
    off: 'The voice is off, so nothing is heard. During the match the alert only shows on top, next to the clock.', turn: 'Turn the voice on and try it', wait: 'Trying...',
    own: (x) => `LastHit's voice sounded: "${x}".`, device: (x) => `This device's voice sounded: "${x}".`, tone: "A short tone sounded: LastHit's voice didn't load and this device has no English voice.", none: "It didn't sound: the browser didn't let it or there is no voice available. Tap again and, if it stays the same, check that this tab isn't muted.", shut: "It didn't sound: this browser isn't letting any sound out right now. Check that the tab isn't muted and that the device has speakers or headphones connected, and tap again.",
    loud: "Didn't hear it? Turn the volume of the device up.", shown: 'During the match the alert also shows on top, next to the clock, like this:',
  },
};
export const doorText = { es, en };
