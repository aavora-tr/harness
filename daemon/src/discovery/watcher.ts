import chokidar, { type FSWatcher } from 'chokidar';
import { join } from 'node:path';
import { userClaudeDir, projectClaudeDir } from './scan.js';

/**
 * Watches the agent, skill and command folders so the dropdown and the "/"
 * menu update without a restart.
 */
export class CatalogWatcher {
  private watcher: FSWatcher | null = null;
  private timer: NodeJS.Timeout | null = null;

  constructor(private readonly onChange: (what: 'agents' | 'commands') => void) {}

  start(projects: string[]): void {
    this.stop();
    const u = userClaudeDir();
    const paths = [join(u, 'agents'), join(u, 'skills'), join(u, 'commands')];
    for (const p of projects) {
      const c = projectClaudeDir(p);
      paths.push(join(c, 'agents'), join(c, 'skills'), join(c, 'commands'));
    }
    this.watcher = chokidar.watch(paths, {
      ignoreInitial: true,
      depth: 6,
      awaitWriteFinish: { stabilityThreshold: 120, pollInterval: 20 },
    });
    const fire = (path: string) => {
      const what: 'agents' | 'commands' = path.includes(`${'/'}agents${'/'}`) || path.endsWith('/agents')
        ? 'agents' : 'commands';
      if (this.timer) clearTimeout(this.timer);
      this.timer = setTimeout(() => this.onChange(what), 80);
    };
    this.watcher.on('add', fire).on('change', fire).on('unlink', fire)
      .on('addDir', fire).on('unlinkDir', fire);
  }

  stop(): void {
    if (this.timer) { clearTimeout(this.timer); this.timer = null; }
    void this.watcher?.close();
    this.watcher = null;
  }
}
