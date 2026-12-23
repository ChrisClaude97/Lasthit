/** What our own jobs on GitHub need from here to read matches. GitHub signs who is asking (server/robot.ts); nobody else gets an answer. */
import { Refused, type App } from './app';
import type { Robot } from './robot';

export interface ReaderOptions { app: App; robot: Robot; /** OpenDota's paid key. It lives only in the server's settings. */ key?: string }
export function reader({ app, robot, key }: ReaderOptions) {
  /** The key goes to the job over its own connection and stays in its memory: never in the code, in a file or in a log. */
  app.on('GET', '/api/robot/key', async (r) => { if (!(await robot(r.token))) throw new Refused(403, 'robot'); return { key: key || null }; });
}
