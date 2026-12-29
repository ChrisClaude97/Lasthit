/** The words of the way in, the first page of LastHit for whoever isn't signed in (owner, Dec 28 2026). */
import type { Lang } from './types';

const es = {
  lead: 'La guía de Dota 2 que sale de partidas reales', what: 'Qué elegir, qué comprar y cuándo, según tu posición y tus rivales.',
  high: 'partidas de 7k+', pro: 'partidas profesionales', patch: (days: string) => `parche actual${days}`,
  inside: 'Dentro tienes', list: ['La guía de los 128 héroes, por posición', 'Qué elegir y qué evitar contra el equipo rival', 'Temporizadores y tips encima de Dota 2, en Windows', 'El resumen de tus partidas contra tu propia medalla'],
  legal: 'Gratis y no oficial: Valve no lo ha revisado ni aprobado. Dota 2 es una marca de Valve Corporation. Guardamos tu correo, tu nombre de usuario y tus ajustes. La contraseña de Steam no se pide nunca.', terms: 'Términos', privacy: 'Privacidad', rules: 'Reglas',
};
const en: typeof es = {
  lead: 'The Dota 2 guide that comes from real matches', what: 'What to pick, what to buy and when, by your position and your enemies.',
  high: 'matches of 7k+', pro: 'pro matches', patch: (days) => `current patch${days}`,
  inside: 'What is inside', list: ['The guide to the 128 heroes, by position', 'What to pick and what to avoid against the enemy team', 'Timers and tips on top of Dota 2, on Windows', 'The summary of your matches against your own medal'],
  legal: 'Free and unofficial: Valve has not reviewed or approved it. Dota 2 is a trademark of Valve Corporation. We keep your email, your username and your settings. The Steam password is never asked for.', terms: 'Terms', privacy: 'Privacy', rules: 'Rules',
};
export const frontText: Record<Lang, typeof es> = { es, en };
