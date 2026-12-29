/**
 * Accounts by email, with a database, people and passwords only for LastHit.
 * Nothing exists until the email is confirmed, and no answer ever says whether an email has an account.
 */
import { readFileSync } from 'node:fs';
import { path } from '../pipeline/files';
import type { Lang } from '../src/types';
import { fits, hash, seal, sixDigits, tidyEmail, token } from './auth';
import type { Q } from './db';
import { mails, type Mail, type Send } from './mail';
import type { App, User } from './app';
import { Refused, RESERVED, str } from './app';
import { hasLink, judge, plain } from './words';

const MIN = 60_000, HOUR = 60 * MIN, DAY = 24 * HOUR;
export const RULES = { code: 15 * MIN, link: DAY, reset: HOUR, again: MIN, tries: 5, mailsPerDay: 5, signupsPerHour: 5 };
/** The free email plan is shared with other things: LastHit never uses more than this in a day. */
export const MAILS_A_DAY = 60;
const DISPOSABLE = new Set(readFileSync(path('server/data/disposable.txt'), 'utf8').split('\n').map((x) => x.trim()).filter(Boolean));
/** Also when it is a part of a listed address: anything.mailinator.com. */
export const disposable = (email: string) => { const p = email.slice(email.lastIndexOf('@') + 1).split('.'); return p.some((_, i) => i < p.length - 1 && DISPOSABLE.has(p.slice(i).join('.'))); };
const no = (status: number, code: string, more?: Record<string, unknown>): never => { throw new Refused(status, code, more); };

export interface AccountOptions { app: App; origin: string; send?: Send; signups: boolean; ownerEmail?: string; mailsADay?: number }
export function accounts(o: AccountOptions) {
  const { app } = o, { db, on, use, at, now } = app, owner = tidyEmail(o.ownerEmail), DUMMY = seal('nobody has this password');
  const slot = (ms: number) => String(Math.floor(now() / ms)), tooMany = (): never => no(429, 'limit');
  const goodPassword = (p: string, name = '') => p.length >= 8 && p.length <= 200 && (!name || plain(p) !== plain(name));

  /** Work that goes on after the answer, so how long the answer takes says nothing. */
  const running = new Set<Promise<unknown>>();
  const after = (fn: () => Promise<unknown>) => { const p = fn().catch((e) => console.error('accounts:', (e as Error).message)).finally(() => running.delete(p)); running.add(p); };
  const settled = async () => { while (running.size) await Promise.all(running); };

  const isOpen = async () => { const [r] = await db.q("select value from settings where key = 'signups'"); return typeof r?.value === 'boolean' ? r.value : o.signups; };
  const note = (key: string, value: unknown) => db.q('insert into settings (key, value) values ($1, $2) on conflict (key) do update set value = excluded.value', [key, JSON.stringify(value)]);
  async function mail(m: Mail) {
    if (!o.send) no(503, 'mail');
    if (!(await use(db.q, 'mails:all', o.mailsADay ?? MAILS_A_DAY))) { console.error('mail: the limit for today was reached'); no(503, 'mail'); }
    try { await o.send!(m); } catch (e) { console.error('mail:', (e as Error).message); await note('mail_fail', { at: now(), why: (e as Error).message.slice(0, 200) }).catch(() => {}); no(503, 'mail'); }
    await note('mail_ok', now());
  }
  /** One email a minute and five a day per address, whether or not it has an account. */
  async function mayMail(h: string, wait: boolean) {
    const [free] = await db.q("insert into limits (key, win, n, at) values ($1, '-', 1, $2) on conflict (key, win) do update set at = excluded.at where limits.at <= $3 returning n", [`again:${h}`, at(), new Date(now() - RULES.again)]);
    if (!free && wait) { const [r] = await db.q("select at from limits where key = $1 and win = '-'", [`again:${h}`]); no(429, 'wait', { wait: Math.max(1, Math.ceil((new Date(r.at).getTime() + RULES.again - now()) / 1000)) }); }
    if (!(await use(db.q, `mail:${h}`, RULES.mailsPerDay))) no(429, 'mails');
  }
  const enter = async (u: User, q: Q) => ({ token: await app.open(u.id, q), me: app.me({ ...u, dotas: (await q('select dota from dotas where user_id = $1 order by at, dota', [u.id])).map((d) => Number(d.dota)) }) });
  const secrets = () => { const code = sixDigits(), link = token(); return { code, link, args: [hash(code), new Date(now() + RULES.code), hash(link), new Date(now() + RULES.link)] }; };
  const letter = (r: { email: string; lang: Lang; decoy: boolean }, s: { code: string; link: string }) => (r.decoy ? mails.already(r.email, r.lang, `${o.origin}/account`) : mails.code(r.email, r.lang, s.code, `${o.origin}/verify#token=${s.link}`));

  // Step 1 of 2: a sign-up that waits, and an email with six digits and a link.
  on('POST', '/api/signup', async (r) => {
    const b = r.body ?? {}, email = tidyEmail(b.email), name = str(b.name, 40).trim(), password = str(b.password, 200), lang: Lang = b.lang === 'en' ? 'en' : 'es', mine = !!email && email === owner;
    if (!(await isOpen()) && !(mine && !(await db.q('select 1 from users where owner')).length)) no(403, 'closed');
    if (!email) return no(422, 'email', { field: 'email' });
    if (disposable(email)) no(422, 'disposable', { field: 'email' });
    if (!/^[\p{Script=Latin}\d][\p{Script=Latin}\d_.-]{2,19}$/u.test(name) || !/\p{L}/u.test(name)) no(422, 'name', { field: 'name' });
    const key = plain(name);
    if (RESERVED.test(key.replace(/[_.-]/g, '')) && !mine) no(422, 'reserved', { field: 'name' });
    if (judge(name, true) !== 'ok' || hasLink(name)) no(422, 'words', { field: 'name' });
    if (!goodPassword(password, name)) no(422, 'password', { field: 'password' });
    if (b.age !== true) no(422, 'age', { field: 'age' });
    if (b.rules !== true) no(422, 'rules', { field: 'rules' });
    // Counted before the slow part, which is scrambling the password.
    const h = hash(email);
    if (!(await use(db.q, `signup:${r.who}`, RULES.signupsPerHour, slot(HOUR))) || !(await use(db.q, `signup:${h}`, RULES.signupsPerHour, slot(HOUR)))) tooMany();
    if (!o.send) no(503, 'mail');
    const pass = await seal(password), s = secrets();
    const row = await db.tx(async (q) => {
      await q('delete from signups where until < $1', [at()]);
      if ((await q('select 1 from users where key = $1 union all select 1 from signups where key = $1 and email <> $2', [key, email])).length) no(409, 'taken', { field: 'name' });
      const decoy = (await q('select 1 from users where email = $1', [email])).length > 0;
      const [x] = await q(`insert into signups (email, name, key, pass, lang, inviter, decoy, code, code_until, link, until) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
        on conflict (email) do update set name = excluded.name, key = excluded.key, pass = excluded.pass, lang = excluded.lang, inviter = excluded.inviter, decoy = excluded.decoy, code = excluded.code, code_until = excluded.code_until, link = excluded.link, until = excluded.until, tries = 0 returning email, lang, decoy`,
        [email, name, key, pass, lang, b.from ? plain(str(b.from, 40).trim()) : null, decoy, ...s.args]);
      return x;
    }).catch((e) => (e?.code === '23505' ? no(409, 'taken', { field: 'name' }) : Promise.reject(e)));
    try { await mayMail(h, false); await mail(letter(row, s)); } catch (e) { await db.q('delete from signups where email = $1 and link = $2', [email, s.args[2]]); throw e; }
    return { pending: true, email, wait: RULES.again / 1000 };
  });
  // Step 2 of 2: the six digits, or the link. Both also need the password they chose, so reading the email is not enough.
  on('POST', '/api/verify', async (r) => {
    const b = r.body ?? {}, link = str(b.token, 100), email = tidyEmail(b.email), password = str(b.password, 200);
    if (!(await use(db.q, `verify:${r.who}`, 30, slot(15 * MIN)))) tooMany();
    // The try is counted before looking, so many at once count too.
    const [p] = await db.q(`update signups set tries = tries + 1 where ${link ? 'link' : 'email'} = $1 and until > $2 returning *`, [link ? hash(link) : email ?? '', at()]);
    if (!p) return no(403, link ? 'linkOld' : 'badCode', link ? {} : { field: 'code' });
    if (p.tries > RULES.tries) no(403, 'locked', { field: 'code' });
    if (!link) {
      if (p.decoy || p.code !== hash(str(b.code, 20).replace(/\D/g, ''))) no(403, 'badCode', { field: 'code', left: RULES.tries - p.tries });
      if (new Date(p.code_until).getTime() < now()) no(403, 'codeOld', { field: 'code' });
    }
    if (!(await fits(password, p.pass))) no(403, 'wrongPass', { field: 'password' });
    return db.tx(async (q) => {
      if (!(await q('delete from signups where email = $1 and link = $2 returning email', [p.email, p.link])).length) no(403, 'linkOld');
      const boss = p.email === owner, [u] = await q<User>('insert into users (name, key, email, pass, lang, owner, verified, created_at, seen_at) values ($1,$2,$3,$4,$5,$6,$6,$7,$7) on conflict do nothing returning *', [p.name, p.key, p.email, p.pass, p.lang, boss, at()]);
      if (!u) no(409, 'taken', { field: 'name' });
      if (p.inviter) await q('update users set invited_by = (select id from users where key = $2 and banned_at is null and id <> $1) where id = $1', [u.id, p.inviter]);
      return enter(u, q);
    });
  });
  on('POST', '/api/resend', async (r) => {
    const email = tidyEmail(r.body?.email), h = hash(email ?? ''); if (!email) no(422, 'email', { field: 'email' });
    if (!(await use(db.q, `resend:${r.who}`, 10, slot(HOUR)))) tooMany();
    await mayMail(h, true); const s = secrets();
    const [p] = await db.q('update signups set code = $2, code_until = $3, link = $4, until = $5, tries = 0 where email = $1 and until > $6 returning email, lang, decoy', [email, ...s.args, at()]);
    if (p) await mail(letter(p, s));
    return { wait: RULES.again / 1000 };
  });

  on('POST', '/api/login', async (r) => {
    const email = tidyEmail(r.body?.email) ?? '', password = str(r.body?.password, 200), h = hash(email), quarter = slot(15 * MIN), fails = `fail:${h}`, hour = slot(HOUR);
    if (!(await use(db.q, `login:${r.who}`, 30, quarter)) || !(await use(db.q, `login:${r.who}:${h}`, 10, quarter)) || ((await db.q('select n from limits where key = $1 and win = $2', [fails, hour]))[0]?.n ?? 0) >= 20) tooMany();
    const [u] = await db.q<User>('select * from users where email = $1', [email]);
    if (!(await fits(password, u?.pass ?? (await DUMMY))) || !u) {
      await use(db.q, fails, 20, hour);
      // The right password of a sign-up that still waits for its code goes back to that screen. Looked at always, so it takes the same time.
      const [p] = await db.q('select pass, decoy from signups where email = $1 and until > $2', [email, at()]);
      if ((await fits(password, p?.pass ?? (await DUMMY))) && p && !p.decoy) return { pending: true, email, wait: 0 };
      return no(403, 'wrong');
    }
    if (u.banned_at) no(403, 'banned');
    return enter(u, db.q);
  });
  on('POST', '/api/logout', async (r) => { if (r.token) await db.q('delete from sessions where hash = $1', [hash(r.token)]); return {}; });

  // The answer is always the same, and goes out before looking for the account.
  on('POST', '/api/forgot', async (r) => {
    const email = tidyEmail(r.body?.email); if (!email) return no(422, 'email', { field: 'email' });
    if (!(await use(db.q, `forgot:${r.who}`, 5, slot(15 * MIN)))) tooMany();
    if (!o.send) no(503, 'mail');
    after(async () => {
      if (!(await use(db.q, `forgot:${hash(email)}`, 3, slot(HOUR)))) return;
      const [u] = await db.q<User>('select * from users where email = $1 and banned_at is null', [email]); if (!u) return;
      const t = token(); await db.q('insert into resets (user_id, hash, until) values ($1,$2,$3) on conflict (user_id) do update set hash = excluded.hash, until = excluded.until', [u.id, hash(t), new Date(now() + RULES.reset)]);
      await mail(mails.reset(email, u.lang, `${o.origin}/reset#token=${t}`));
    });
    return {};
  });
  on('POST', '/api/reset', async (r) => {
    const password = str(r.body?.password, 200), t = hash(str(r.body?.token, 100));
    if (!(await use(db.q, `reset:${r.who}`, 20, slot(15 * MIN)))) tooMany();
    if (!goodPassword(password)) no(422, 'password', { field: 'password' });
    const pass = await seal(password);
    const out = await db.tx(async (q) => {
      const [x] = await q('delete from resets where hash = $1 and until > $2 returning user_id', [t, at()]); if (!x) no(403, 'resetOld');
      const [u] = await q<User>('update users set pass = $2 where id = $1 and banned_at is null returning *', [x.user_id, pass]); if (!u) no(403, 'banned');
      await q('delete from sessions where user_id = $1', [u.id]);
      return { u, x: await enter(u, q) };
    });
    after(() => mail(mails.changed(out.u.email, out.u.lang, `${o.origin}/account`)));
    return out.x;
  });
  /** Changing it from My account: the current one first. The other devices are signed out. */
  app.onPassword = async (r, u) => {
    if (!(await use(db.q, `password:${u.id}`, 10))) no(429, 'limit');
    if (!(await fits(str(r.body.current, 200), u.pass))) no(403, 'wrongPass', { field: 'current' });
    if (!goodPassword(r.body.password, u.name)) no(422, 'password', { field: 'password' });
    await db.q('update users set pass = $2 where id = $1', [u.id, await seal(r.body.password)]);
    await db.q('delete from sessions where user_id = $1 and hash <> $2', [u.id, hash(r.token!)]); await db.q('delete from resets where user_id = $1', [u.id]);
    after(() => mail(mails.changed(u.email, u.lang, `${o.origin}/account`)));
  };

  // The owner opens and closes the door from the app.
  on('POST', '/api/owner/signups', async (r, x) => { const u = app.boss(x), want = r.body?.open === true; await note('signups', want); await app.note(db.q, u, want ? 'open' : 'close', 'signups', 0, ''); return { signups: want }; });
  app.isOpen = isOpen;
  app.mailState = async () => {
    const v = Object.fromEntries((await db.q("select key, value from settings where key in ('mail_ok', 'mail_fail')")).map((r) => [r.key, r.value])), ok = Number(v.mail_ok ?? 0), bad = v.mail_fail as { at: number; why: string } | undefined;
    return { on: !!o.send, last: ok ? Math.floor(ok / 1000) : null, fail: bad && bad.at > ok ? { at: Math.floor(bad.at / 1000), why: bad.why } : null, today: (await db.q('select n from limits where key = $1 and win = $2', ['mails:all', app.today()]))[0]?.n ?? 0, most: o.mailsADay ?? MAILS_A_DAY };
  };
  /** The account with the owner's email is the owner, also when it was created before that setting. */
  const crown = async () => {
    // Once: the channels of who was already verified when each channel got its own mark.
    if ((await db.q("insert into settings (key, value) values ('channels_checked', 'true') on conflict do nothing returning key")).length) await db.q(`update users set channels = (select coalesce(jsonb_agg(c || '{"ok": true}'), '[]') from jsonb_array_elements(channels) c) where verified`);
    if (owner) await db.q('update users set owner = (email = $1), verified = verified or email = $1 where owner <> (email = $1)', [owner]);
  };
  const tidy = async () => { await db.q('delete from signups where until < $1', [at()]); await db.q('delete from resets where until < $1', [at()]); };
  /** The public address people write to: one test email when it is new or changes. */
  const contact = async (to: string | null) => {
    if (!to || !o.send) return false; const h = JSON.stringify(hash(to));
    if (!(await db.q("insert into settings (key, value) values ('contact_tried', $1) on conflict (key) do update set value = excluded.value where settings.value <> excluded.value returning key", [h])).length) return false;
    try { await o.send(mails.contact(to, `${o.origin}/about`)); return true; } catch (e) { await db.q("delete from settings where key = 'contact_tried'"); throw e; }
  };
  return { settled, crown, tidy, contact };
}
