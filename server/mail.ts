/** Every email LastHit can send. Four are about the person's own account; the last one only goes to LastHit's own contact address. There is no way to write another one. */
import type { Lang } from '../src/types';
import { json } from './net';
import { html } from './web';

export interface Mail { to: string; subject: string; text: string; html: string }
export type Send = (m: Mail) => Promise<void>;

/** Through Resend's web address: Render's free servers can't use the usual mail ports. `from` is a full sender: LastHit <address>.
    `backup` is a second sender, used only while Resend refuses the first one because its domain isn't verified yet. */
export const resend = (key: string, from: string, get: typeof fetch = fetch, backup?: string): Send => async (m) => {
  const r = await get('https://api.resend.com/emails', { method: 'POST', headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' }, body: JSON.stringify({ from, to: [m.to], subject: m.subject, text: m.text, html: m.html }), signal: AbortSignal.timeout(15_000) });
  const where = from.split('@').pop()!.replace('>', '');
  if (r.ok) return console.log(`Email sent from ${where}.`);
  const x = (await json(r).catch(() => ({}))) as { name?: string; message?: string };
  if (r.status === 403 && backup && /not verified/i.test(x.message ?? '')) { console.log(`${where} is not verified in Resend yet: using the other sender.`); return resend(key, backup, get)(m); }
  // The reason has no address in it, so it can be written down.
  throw new Error(`Resend answered ${r.status} ${String(x.name ?? '').slice(0, 60)}`.trim());
};

interface Body { subject: string; title: string; code?: string; lines: string[]; button?: string; link?: string; after?: string[] }
const FOOT = { es: 'LastHit es una guía gratis y no oficial de Dota 2. Solo te escribimos por tu cuenta, nunca con publicidad. Nunca compartas tu contraseña ni tu código: LastHit no te los pedirá en un mensaje.', en: 'LastHit is a free, unofficial Dota 2 guide. We only write to you about your account, never with advertising. Never share your password or your code: LastHit will not ask for them in a message.' };
function make(to: string, lang: Lang, b: Body): Mail {
  const text = [`LastHit: ${b.title}`, ...(b.code ? [b.code] : []), ...b.lines, ...(b.link ? [`${b.button}:\n${b.link}`] : []), ...(b.after ?? []), '--', FOOT[lang]].join('\n\n');
  const p = (x: string, more = '') => `<p style="margin:0 0 16px;font-size:16px;line-height:24px;color:#12282b;${more}">${html(x)}</p>`;
  const page = `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${html(b.subject)}</title></head><body style="margin:0;background:#e9f0ef;font-family:Helvetica,Arial,sans-serif"><div style="display:none;max-height:0;overflow:hidden">${html(b.lines[0])}</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:16px;overflow:hidden"><tr><td style="background:#082226;padding:20px 24px;font-size:26px;font-weight:bold;color:#ffffff">Last<span style="color:#ff6b4a">Hit</span></td></tr><tr><td style="padding:24px"><h1 style="margin:0 0 16px;font-size:22px;line-height:28px;color:#082226">${html(b.title)}</h1>${b.code ? `<p style="margin:0 0 16px;padding:16px;border-radius:12px;background:#e9f0ef;text-align:center;font-size:34px;font-weight:bold;letter-spacing:8px;color:#082226">${b.code}</p>` : ''}${b.lines.map((x) => p(x)).join('')}${b.link ? `<p style="margin:0 0 16px"><a href="${html(b.link)}" style="display:inline-block;padding:14px 22px;border-radius:26px;background:#ff6b4a;color:#2a0b04;font-size:16px;font-weight:bold;text-decoration:none">${html(b.button ?? '')}</a></p>` : ''}${(b.after ?? []).map((x) => p(x)).join('')}<p style="margin:24px 0 0;padding-top:16px;border-top:1px solid #d5e0df;font-size:13px;line-height:19px;color:#4c6366">${html(FOOT[lang])}</p></td></tr></table></td></tr></table></body></html>`;
  return { to, subject: b.subject, text, html: page };
}
const NOT_YOU = { es: 'Si no fuiste tú, ignora este correo. Sin el código no se crea ninguna cuenta.', en: 'If it was not you, ignore this email. Without the code no account is created.' };
export const mails = {
  /** The six digits, and a link for who opens the email on another device. Both also need the password they chose. */
  code: (to: string, lang: Lang, code: string, link: string) => make(to, lang, lang === 'es'
    ? { subject: `${code} es tu código de LastHit`, title: 'Confirma tu correo', code, lines: ['Escribe este código en LastHit para activar tu cuenta. Vale 15 minutos.', 'También puedes usar este botón durante 24 horas. Te pedirá la contraseña que elegiste.'], button: 'Confirmar mi correo', link, after: [NOT_YOU.es] }
    : { subject: `${code} is your LastHit code`, title: 'Confirm your email', code, lines: ['Type this code in LastHit to activate your account. It works for 15 minutes.', 'You can also use this button for 24 hours. It will ask for the password you chose.'], button: 'Confirm my email', link, after: [NOT_YOU.en] }),
  /** Somebody signed up with an email that already has an account. The website doesn't say so; only its owner reads it here. */
  already: (to: string, lang: Lang, link: string) => make(to, lang, lang === 'es'
    ? { subject: 'Ya tienes una cuenta de LastHit', title: 'Este correo ya tiene cuenta', lines: ['Alguien intentó crear una cuenta de LastHit con este correo, pero ya tienes una. No creamos otra ni cambiamos nada.', 'Si fuiste tú, entra con tu contraseña. Si la olvidaste, pide una nueva en la misma pantalla.'], button: 'Entrar en LastHit', link, after: ['Si no fuiste tú, no tienes que hacer nada.'] }
    : { subject: 'You already have a LastHit account', title: 'This email already has an account', lines: ['Someone tried to create a LastHit account with this email, but you already have one. We did not create another one or change anything.', 'If it was you, sign in with your password. If you forgot it, ask for a new one on the same screen.'], button: 'Sign in to LastHit', link, after: ['If it was not you, there is nothing you need to do.'] }),
  /** To LastHit's own public address, once each time it changes: whether what people write there arrives. */
  contact: (to: string, link: string) => make(to, 'es', { subject: 'Prueba del correo de contacto de LastHit', title: 'El correo de contacto funciona', lines: ['Este mensaje salió de LastHit hacia la dirección pública de contacto. Si lo lees, lo que escriban ahí te llega.', 'Se envía una sola vez, al poner o cambiar esa dirección. No tienes que hacer nada.'], button: 'Ver dónde se muestra', link }),
  reset: (to: string, lang: Lang, link: string) => make(to, lang, lang === 'es'
    ? { subject: 'Cambia tu contraseña de LastHit', title: 'Elige una contraseña nueva', lines: ['Pediste cambiar la contraseña de tu cuenta de LastHit. El botón vale 1 hora y funciona una sola vez.'], button: 'Elegir contraseña nueva', link, after: ['Al cambiarla se cierra la sesión en todos tus dispositivos.', 'Si no fuiste tú, ignora este correo. Tu contraseña sigue siendo la misma.'] }
    : { subject: 'Change your LastHit password', title: 'Choose a new password', lines: ['You asked to change the password of your LastHit account. The button works for 1 hour, and only once.'], button: 'Choose a new password', link, after: ['Changing it signs you out on all your devices.', 'If it was not you, ignore this email. Your password stays the same.'] }),
  changed: (to: string, lang: Lang, link: string) => make(to, lang, lang === 'es'
    ? { subject: 'Cambió tu contraseña de LastHit', title: 'Tu contraseña cambió', lines: ['La contraseña de tu cuenta de LastHit acaba de cambiar.', 'Si fuiste tú, no tienes que hacer nada. Si no fuiste tú, elige otra ahora con «Olvidé mi contraseña».'], button: 'Abrir LastHit', link }
    : { subject: 'Your LastHit password was changed', title: 'Your password was changed', lines: ['The password of your LastHit account was just changed.', 'If it was you, there is nothing you need to do. If it was not you, choose another one now with "I forgot my password".'], button: 'Open LastHit', link }),
};
