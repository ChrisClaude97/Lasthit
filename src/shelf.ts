/** Pictures saved on the phone. No React and no Expo here, so tests can run it. */
export interface Disk {
  /** Files already saved. */ list(): string[];
  /** Saves one file whole, or fails and leaves nothing. */ save(path: string, name: string): Promise<void>;
  uri(name: string): string; drop(name: string): void;
}
const AGAIN = 5 * 60_000;
const nameOf = (path: string) => path.replaceAll('/', '__');

export class Shelf {
  private kept: Set<string>; private busy = new Map<string, Promise<boolean>>(); private bad = new Map<string, number>(); private ears = new Set<() => void>();
  constructor(private disk: Disk, private now: () => number = Date.now) { let l: string[] = []; try { l = disk.list(); } catch { /* A phone that can't save still shows pictures from the internet. */ } this.kept = new Set(l); }
  /** Address of the saved file, or null. */
  uri(path: string) { const n = nameOf(path); return this.kept.has(n) ? this.disk.uri(n) : null; }
  count(paths: string[]) { return paths.filter((p) => this.kept.has(nameOf(p))).length; }
  onChange(f: () => void) { this.ears.add(f); return () => { this.ears.delete(f); }; }
  /** Saves a picture once, however many places ask for it. A failed one is tried again after five minutes. */
  want(path: string): Promise<boolean> {
    const n = nameOf(path); if (this.kept.has(n)) return Promise.resolve(true);
    const running = this.busy.get(n); if (running) return running;
    if (this.now() - (this.bad.get(n) ?? -Infinity) < AGAIN) return Promise.resolve(false);
    const job = this.disk.save(path, n).then(() => { this.kept.add(n); this.bad.delete(n); this.ears.forEach((f) => f()); return true; }, () => { this.bad.set(n, this.now()); return false; }).finally(() => this.busy.delete(n));
    this.busy.set(n, job); return job;
  }
  /** The saved file doesn't open. It goes, and the next time it is asked for it is downloaded again. */
  broken(path: string) { const n = nameOf(path); if (!this.kept.delete(n)) return; try { this.disk.drop(n); } catch { /* It will be written over. */ } this.ears.forEach((f) => f()); }
  /** The internet is back. Says whether anything had failed. */
  retry() { const any = this.bad.size > 0; this.bad.clear(); if (any) this.round++; this.ears.forEach((f) => f()); return any; }
  /** Goes up when failed pictures should be tried again. */ round = 0;
  /** Saves many, a few at a time. Stops when `go` says so or when ten in a row fail. */
  async fill(paths: string[], go: () => boolean = () => true, at = 4): Promise<number> {
    let i = 0, lost = 0;
    await Promise.all(Array.from({ length: at }, async () => { while (i < paths.length && go() && lost < 10) lost = (await this.want(paths[i++])) ? 0 : lost + 1; }));
    return this.count(paths);
  }
}
