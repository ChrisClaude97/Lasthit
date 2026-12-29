/**
 * The guide is free for good. What may cost money one day is the overlay over Dota 2, and only when the owner opens it (Dec 28 2026: "nadie paga, nadie bloqueado,
 * no visible cobro hasta que CT decida abrirlo"). Closed, the server doesn't mention any of this and everybody has everything.
 */
export const CENTS = 799, PRICE = `$${(CENTS / 100).toFixed(2)}`;
/** What the server says about somebody's plan. It only says it when the plan is open, or to the owner while they try it with Stripe's test cards. */
export interface Plan { /** Open for everybody. */ open: boolean; /** The owner trying it: no real money, and nobody else sees it. */ test?: boolean; /** Paid until, in seconds. null: never paid, or over. */ until: number | null; /** They cancelled: it goes on until that day and then stops. */ ends: boolean; /** The last charge failed. */ unpaid: boolean; /** Has it without paying: the owner. */ gift?: boolean }
/** Whether the row and the tips may go over the game. Without a word from the server, or with the plan closed, always. */
export const mayOver = (p: Plan | null | undefined, now: number): boolean => !p?.open || !!p.gift || (p.until !== null && p.until * 1000 > now);

export const planText = {
  es: {
    title: 'Overlay', free: 'Gratis siempre', paid: `Overlay, ${PRICE} al mes`, freeList: ['La guía de los 128 héroes', 'Selección, mapa, objetos y aprender', 'Tu resumen contra tu medalla', 'El panel en el navegador'], paidList: ['Temporizadores encima de Dota 2', 'Tips y sugerencia de héroe en la partida', 'Avisos de runas, Roshan y Aegis sobre el juego'],
    get: `Suscribirme por ${PRICE} al mes`, terms: 'Se renueva solo cada mes. Cancelas cuando quieras y lo tienes hasta el final del mes pagado. El pago es en la página de Stripe: LastHit no ve tu tarjeta.', until: (d: string) => `Activo. Se renueva el ${d}.`, ends: (d: string) => `Cancelado. Lo tienes hasta el ${d} y no se cobra más.`, unpaid: 'El último cobro falló. Cambia la tarjeta para no perderlo.',
    cancel: 'Cancelar la suscripción', back: 'No cancelar', card: 'Cambiar la tarjeta', gift: 'Lo tienes sin pagar.', need: 'El overlay va con suscripción', needWhy: 'La guía y el panel siguen gratis.',
    owner: { title: 'Suscripción del overlay', shut: 'CERRADA: nadie paga, nadie está bloqueado y nadie ve un precio.', on: 'ABIERTA: el overlay pide suscripción.', key: { none: 'Falta la clave de Stripe de LastHit en Render (STRIPE_SECRET_KEY). Con una de prueba (sk_test_) pruebas el pago sin dinero real.', test: 'Stripe en modo prueba: puedes hacer el pago completo con la tarjeta 4242 4242 4242 4242. No se cobra nada y no se puede abrir así.', live: 'Stripe en modo real. Se puede abrir.' }, count: (n: number) => (n === 1 ? '1 suscripción activa' : `${n} suscripciones activas`), look: 'Así se vería abierta. Solo lo ves tú.', open: 'Abrir a todos', close: 'Cerrar', try: 'Probar el pago', tryStop: 'Terminar la prueba' },
  },
  en: {
    title: 'Overlay', free: 'Free for good', paid: `Overlay, ${PRICE} a month`, freeList: ['The guide to the 128 heroes', 'Selection, map, items and learning', 'Your summary against your medal', 'The panel in the browser'], paidList: ['Timers on top of Dota 2', 'Tips and hero suggestions in the match', 'Rune, Roshan and Aegis alerts over the game'],
    get: `Subscribe for ${PRICE} a month`, terms: "It renews by itself every month. Cancel whenever you want and keep it until the end of the month you paid. You pay on Stripe's page: LastHit never sees your card.", until: (d: string) => `Active. It renews on ${d}.`, ends: (d: string) => `Cancelled. You have it until ${d} and won't be charged again.`, unpaid: 'The last charge failed. Change the card so you don\'t lose it.',
    cancel: 'Cancel the subscription', back: 'Keep it', card: 'Change the card', gift: 'You have it without paying.', need: 'The overlay comes with a subscription', needWhy: 'The guide and the panel stay free.',
    owner: { title: 'Overlay subscription', shut: 'CLOSED: nobody pays, nobody is blocked and nobody sees a price.', on: 'OPEN: the overlay asks for a subscription.', key: { none: "LastHit's Stripe key is missing in Render (STRIPE_SECRET_KEY). With a test one (sk_test_) you can try the payment without real money.", test: 'Stripe in test mode: you can do the whole payment with card 4242 4242 4242 4242. Nothing is charged, and it can\'t be opened like this.', live: 'Stripe in real mode. It can be opened.' }, count: (n: number) => (n === 1 ? '1 active subscription' : `${n} active subscriptions`), look: 'This is how it would look open. Only you see it.', open: 'Open it to everybody', close: 'Close it', try: 'Try the payment', tryStop: 'End the trial' },
  },
};
