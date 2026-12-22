/**
 * Tells the owner what the job found, as issues in the project's own GitHub repository (GitHub then sends the e-mail).
 * One issue per new patch and one per failure, never a pile: later news about the same thing is a comment, and it closes by itself.
 * Runs inside GitHub Actions only: npm run notify
 */
import type { Entry, Status } from '../src/types';
import { readJson } from './files';

export interface Round { news: Entry[]; review: string[]; status: Status }
export interface Hub { list(label: string): Promise<{ number: number; title: string }[]>; open(title: string, body: string, label: string): Promise<number>; comment(n: number, body: string): Promise<void>; close(n: number): Promise<void> }
const when = (t: number) => `${new Date(t * 1000).toISOString().slice(0, 16).replace('T', ' ')} UTC`, n = (x: number) => x.toLocaleString('es').replace(/\s/g, ' ');
const PATCH = 'parche', FAIL = 'fallo-de-datos', CHECK = 'por-revisar';

export async function notify(r: Round, hub: Hub, run = ''): Promise<string[]> {
  const did: string[] = [], about = async (id: string) => ((await hub.list(PATCH)).some((x) => x.title === `Parche ${id} detectado`) ? `Parche ${id} detectado` : `Novedades del Parche ${id}`);
  const foot = run ? `\n\n[Ver la ejecución](${run})` : '', st = r.status;
  const review = r.review.length ? `\n\nPor revisar a mano:\n${r.review.slice(0, 40).map((x) => `- ${x}`).join('\n')}` : '';
  const say = async (label: string, title: string, body: string, close = false, fresh = false) => {
    const old = (await hub.list(label)).find((x) => fresh ? x.title === title : true);
    const id = old?.number ?? (close ? 0 : await hub.open(title, body + foot, label));
    if (old) await hub.comment(old.number, body + foot);
    if (close && id) await hub.close(id);
    if (id) did.push(`${old ? 'comment' : 'issue'} #${id}: ${title}`);
  };
  let used = false;
  for (const e of r.news) {
    if (e.k === 'patch') {
      used = true;
      await say(PATCH, `Parche ${e.id} detectado`, `La tarea diaria detectó el **Parche ${e.id}** el ${when(e.at)}.\n\n- Primera partida profesional: ${e.first ? when(e.first) : 'todavía ninguna'}.\n- La app ya marca los datos y las guías de creadores del parche anterior como «posiblemente desactualizado».\n- ${st.wait === 'matches' ? `Partidas clasificatorias del parche nuevo: ${n(st.live.ranked ?? 0)}. Hacen falta 150.000 para cambiar.` : st.wait === 'facts' ? 'Falta que se publiquen los archivos del juego de este parche. Se comprueba cada 3 horas.' : 'Los datos nuevos ya están publicados.'}\n- Nadie cambia los consejos escritos ni las guías de creadores: solo se etiquetan.${review}`, false, true);
    }
    if (e.k === 'switch') { used = true; await say(PATCH, `Parche ${e.id} detectado`, `La app ya usa el **Parche ${e.id}** desde el ${when(e.at)}: ${n(e.ranked)} partidas clasificatorias y ${n(e.pro)} profesionales. Cada bloque de datos profesionales cambia solo cuando llega a su muestra mínima. Mientras tanto muestra el Parche ${e.from}, etiquetado.${review}`, true, true); }
    if (e.k === 'heroes') await say(PATCH, await about(e.id), `Héroes nuevos: ${e.list.join(', ')}. Su página dice «No hay datos suficientes» hasta tener muestra.`, false, true);
    if (e.k === 'items') await say(PATCH, await about(e.id), `Objetos nuevos: ${e.list.join(', ') || 'ninguno'}. Objetos eliminados: ${e.gone.join(', ') || 'ninguno'}.`, false, true);
    if (e.k === 'fail') await say(FAIL, 'La actualización de datos falló', `Falló el ${when(e.at)}. La app sigue con los últimos datos buenos: Parche ${st.patch}, del ${when(st.at)}.\n\nMotivo:\n\`\`\`\n${e.what.slice(0, 1500)}\n\`\`\`\nSe vuelve a intentar cada 3 horas.`);
    if (e.k === 'fixed') await say(FAIL, 'La actualización de datos falló', `Resuelto el ${when(e.at)}. Los datos vuelven a estar al día: Parche ${st.patch}, del ${when(st.at)}.`, true);
  }
  // Small things for a person to look at, when there was no patch notice to put them in.
  if (review && !used && !r.news.some((e) => e.k === 'fail')) {
    const open = await hub.list(CHECK), title = `Por revisar (Parche ${st.live.latest}): ${r.review[0].slice(0, 80)}`;
    if (!open.some((x) => x.title === title)) did.push(`issue #${await hub.open(title, `La actualización funcionó, pero esto necesita una persona.${review}${foot}`, CHECK)}: ${title}`);
  }
  return did;
}

export function github(repo: string, token: string, owner: string, get: typeof fetch = fetch): Hub {
  const call = async (method: string, path: string, body?: unknown) => {
    const res = await get(`https://api.github.com/repos/${repo}${path}`, { method, headers: { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json', 'user-agent': 'lasthit' }, ...(body ? { body: JSON.stringify(body) } : {}) });
    if (!res.ok) throw new Error(`GitHub ${method} ${path}: ${res.status} ${(await res.text()).slice(0, 200)}`);
    return res.json() as any;
  };
  return {
    list: async (label) => (await call('GET', `/issues?state=open&labels=${encodeURIComponent(label)}&per_page=50`)).map((x: any) => ({ number: x.number, title: x.title })),
    open: async (title, body, label) => (await call('POST', '/issues', { title, body, labels: [label], assignees: [owner] })).number,
    comment: async (id, body) => { await call('POST', `/issues/${id}/comments`, { body }); },
    close: async (id) => { await call('PATCH', `/issues/${id}`, { state: 'closed' }); },
  };
}
if (process.argv[1]?.endsWith('notify.ts')) {
  const { GITHUB_REPOSITORY: repo = '', GITHUB_TOKEN: token = '', GITHUB_RUN_ID: id = '' } = process.env;
  const hub = github(repo, token, repo.split('/')[0]), run = `https://github.com/${repo}/actions/runs/${id}`;
  const now = Math.floor(Date.now() / 1000), round: Round = readJson('cache/round.json');
  (process.argv.includes('--test')
    // Proves that notices arrive, without saying anything false: it opens one marked as a test and closes it.
    ? hub.open('Prueba de avisos', `Esto es una prueba, no pasó nada malo. Así te llegarán los avisos de LastHit: parche nuevo detectado, y fallos de la actualización diaria. Enviado el ${when(now)}.\n\n[Ver la ejecución](${run})`, 'prueba').then(async (x) => { await hub.close(x); return [`test issue #${x}`]; })
    : notify(round, hub, run)
  ).then((x) => console.log(x.join('\n') || 'Nothing to tell.')).catch((e) => { console.error(e); process.exit(1); });
}
