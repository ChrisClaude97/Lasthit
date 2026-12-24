/**
 * Deletes a test account once, by name, on the owner's word. It says what the account held, and leaves it alone if there is anything besides
 * comments, likes, follows and reports about things that are gone: that would need another word from the owner. A message it sent stays in the
 * owner's panel, without a name, as when anybody deletes their account. The owner's own account is never touched.
 */
import type { Db } from './db';

export async function dropTester(db: Db, key: string): Promise<string | null> {
  return db.tx(async (q) => {
    const [u] = await q<{ id: number; name: string; owner: boolean; dota: string | null }>('select id, name, owner, dota from users where key = $1 for update', [key]); if (!u) return null;
    const n = async (sql: string) => (await q<{ n: number }>(`select count(*)::int n from ${sql}`, [u.id]))[0].n;
    const had = { guides: await n('guides where user_id = $1'), comments: await n('comments where user_id = $1'), likes: await n('likes where user_id = $1'), follows: await n('follows where follower = $1 or creator = $1'), reports: await n('reports where by_id = $1'), open: await n("reports r where r.by_id = $1 and not (r.kind = 'guide' and not exists (select 1 from guides g where g.id = r.ref) or r.kind = 'comment' and not exists (select 1 from comments c where c.id = r.ref))"), messages: await n('feedback where user_id = $1'), phones: await n('devices where user_id = $1'), steam: u.dota ? 1 : 0 };
    const text = Object.entries(had).map(([k, v]) => `${k} ${v}`).join(', '), keep = u.owner || had.guides || had.open || had.phones || had.steam;
    if (keep) return `Test account ${u.name} NOT deleted, it holds something else: ${text}.`;
    const liked = await q<{ guide_id: number }>('delete from likes where user_id = $1 returning guide_id', [u.id]);
    if (liked.length) await q('update guides set likes = (select count(*) from likes l where l.guide_id = guides.id) where id = any($1::int[])', [liked.map((l) => l.guide_id)]);
    await q('update feedback set email = null where user_id = $1', [u.id]);
    await q('delete from users where id = $1', [u.id]);
    return `Test account ${u.name} deleted. It held: ${text}.`;
  });
}
