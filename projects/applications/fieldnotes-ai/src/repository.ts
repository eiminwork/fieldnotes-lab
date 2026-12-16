import { spawn } from 'node:child_process';
import { lstat, realpath, readFile, readdir, writeFile, access } from 'node:fs/promises';
import path from 'node:path';

export interface Project { id: string; title: string; summary: string; status: string; languages: string[]; tags: string[]; category: string; path: string; branch: string }
export interface Lab { root: string; categories: { id: string; label: string; description?: string }[]; projects: Project[] }
export interface Execution { status: 'success'|'failed'|'timeout'|'cancelled'|'start-error'; code: number|null; output: string; durationMs: number }
export const validateSlug = (s: string) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s) && s.length < 100;
export function validateBranch(s: string): void {
  if (!s || s.length > 200 || s.startsWith('-') || s.startsWith('/') || s.endsWith('/') || s.endsWith('.') || /[\s~^:?*\[\\\x00-\x1f\x7f]/.test(s) || s.includes('..') || s.includes('@{') || s.includes('//') || s === '@' || s.split('/').some(x => x.startsWith('.') || x.endsWith('.lock'))) throw Error('Invalid branch name');
}
export async function safePath(root: string, relative: string, allowMissing = false): Promise<string> {
  if (!relative || path.isAbsolute(relative) || relative.includes('\0') || relative.includes('\\') || relative.split('/').some(x => x === '..' || x === '.git')) throw Error('Unsafe relative path');
  const base = await realpath(root);
  let current = base;
  for (const part of relative.split('/').filter(Boolean)) {
    current = path.join(current, part);
    try { if ((await lstat(current)).isSymbolicLink()) throw Error('Symbolic links are not allowed'); }
    catch (e) { if (!allowMissing || (e as NodeJS.ErrnoException).code !== 'ENOENT') throw e; }
  }
  if (!current.startsWith(base + path.sep)) throw Error('Path escapes approved root');
  return current;
}
export function run(executable: string, args: string[], cwd: string, options: { timeoutMs?: number; maxBytes?: number; signal?: AbortSignal } = {}): Promise<Execution> {
  if (!executable || executable.includes('\0') || args.some(a => typeof a !== 'string' || a.includes('\0')) || args.length > 200) throw Error('Invalid subprocess arguments');
  const start = Date.now(), limit = options.maxBytes ?? 65536;
  return new Promise(resolve => {
    let output = '', bytes = 0, status: Execution['status']|undefined;
    const env: NodeJS.ProcessEnv = { PATH: process.env.PATH, HOME: process.env.HOME, LANG: 'C.UTF-8', LC_ALL: 'C', GIT_TERMINAL_PROMPT: '0', GIT_PAGER: 'cat' };
    const child = spawn(executable, args, { cwd, env, shell: false, detached: process.platform === 'linux', stdio: ['ignore', 'pipe', 'pipe'] });
    const kill = () => { try { if (child.pid && process.platform === 'linux') process.kill(-child.pid, 'SIGKILL'); else child.kill('SIGKILL'); } catch { /* Already exited. */ } };
    const collect = (b: Buffer) => { const remaining = limit - bytes; if (remaining > 0) output += b.subarray(0, remaining).toString('utf8'); bytes += b.length; if (bytes > limit) { status = 'failed'; kill(); } };
    child.stdout.on('data', collect); child.stderr.on('data', collect);
    const timer = setTimeout(() => { status = 'timeout'; kill(); }, options.timeoutMs ?? 15000);
    const abort = () => { status = 'cancelled'; kill(); };
    options.signal?.addEventListener('abort', abort, { once: true });
    if (options.signal?.aborted) abort();
    const finish = (code: number|null, error?: Error) => { clearTimeout(timer); options.signal?.removeEventListener('abort', abort); resolve({ status: error ? 'start-error' : status ?? (code === 0 ? 'success' : 'failed'), code, output: error ? 'Executable could not start: ' + error.message : output + (bytes > limit ? '\n[Output limit exceeded; process stopped]' : ''), durationMs: Date.now() - start }); };
    child.on('error', e => finish(null, e)); child.on('close', code => finish(code));
  });
}
async function git(root: string, args: string[]): Promise<string> {
  const result = await run('git', ['--no-optional-locks', '-c', 'core.fsmonitor=false', ...args], root);
  if (result.status !== 'success') throw Error(result.output || `Git ${result.status}`);
  return result.output.trimEnd();
}
export async function discover(root: string): Promise<Lab> {
  root = await realpath(root);
  if (await git(root, ['rev-parse', '--show-toplevel']) !== root) throw Error('Open the Fieldnotes Git root, not a nested folder');
  const config = JSON.parse(await readFile(await safePath(root, 'config/lab.json'), 'utf8'));
  if (config.name !== 'Fieldnotes / Lab' || !Array.isArray(config.categories) || !config.categories.length) throw Error('Not a recognized Fieldnotes Lab configuration');
  const seen = new Set<string>();
  for (const c of config.categories) {
    if (!validateSlug(c.id) || typeof c.label !== 'string' || !c.label.trim() || seen.has(c.id)) throw Error('Invalid category configuration');
    seen.add(c.id);
  }
  await safePath(root, 'projects');
  const projects: Project[] = [];
  for (const category of config.categories) {
    const folder = await safePath(root, `projects/${category.id}`, true);
    let entries; try { entries = await readdir(folder, { withFileTypes: true }); } catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') continue; throw e; }
    for (const entry of entries.filter(e => e.isDirectory())) {
      if (!validateSlug(entry.name)) continue;
      const directory = await safePath(root, `projects/${category.id}/${entry.name}`);
      let p; try { p = JSON.parse(await readFile(await safePath(directory, 'project.json'), 'utf8')); } catch { continue; }
      if (p.id !== entry.name || !['Planned', 'In progress', 'Completed', 'Archived'].includes(p.status) || !['title','summary'].every(k => typeof p[k] === 'string' && p[k].trim()) || !['languages','tags'].every(k => Array.isArray(p[k]) && p[k].every((x: unknown) => typeof x === 'string'))) continue;
      if (projects.some(x => x.id === p.id)) throw Error('Duplicate project identifier');
      projects.push({ ...p, category: category.id, path: directory, branch: `${category.id}/${p.id}` });
    }
  }
  return { root, categories: config.categories, projects };
}
const mutationQueues = new Map<string, Promise<unknown>>();
export class Git {
  constructor(readonly root: string) {}
  private serial<T>(fn: () => Promise<T>): Promise<T> { const next = (mutationQueues.get(this.root) ?? Promise.resolve()).then(fn, fn); mutationQueues.set(this.root, next.catch(() => {})); return next; }
  async inspect() {
    const branch = await git(this.root, ['branch', '--show-current']);
    const identity = await git(this.root, ['var', 'GIT_AUTHOR_IDENT']);
    const dirty = Boolean(await git(this.root, ['status', '--porcelain=v1', '--untracked-files=normal']));
    let operation = '';
    for (const marker of ['MERGE_HEAD', 'REBASE_HEAD', 'CHERRY_PICK_HEAD', 'REVERT_HEAD', 'BISECT_LOG', 'rebase-merge', 'rebase-apply', 'sequencer', 'index.lock']) {
      const p = await git(this.root, ['rev-parse', '--git-path', marker]);
      try { await access(path.resolve(this.root, p)); operation = marker; break; } catch { /* No operation. */ }
    }
    const branches = (await git(this.root, ['for-each-ref', '--format=%(refname:short)', 'refs/heads/'])).split('\n').filter(Boolean);
    const remoteBranches = (await git(this.root, ['for-each-ref', '--format=%(refname:short)', 'refs/remotes/'])).split('\n').filter(Boolean);
    const worktrees = await git(this.root, ['worktree', 'list', '--porcelain']);
    return { branch, identity, dirty, operation, branches, remoteBranches, worktrees };
  }
  private async safeSwitch(name: string, create: boolean) {
    validateBranch(name);
    const state = await this.inspect();
    if (state.dirty) throw Error('Working tree or index is dirty. Commit changes or use a separate worktree; nothing was stashed.');
    if (state.operation) throw Error(`Conflicting Git operation: ${state.operation}`);
    if (state.worktrees.split('\n').includes(`branch refs/heads/${name}`) && state.branch !== name) throw Error('Another worktree holds this branch');
    if (create && state.branches.includes(name)) throw Error('Branch already exists');
    if (!create && !state.branches.includes(name)) throw Error('Target is not a verified local branch. Create a local branch explicitly first.');
    // Recheck immediately before the mutation, including worktrees and operation markers.
    const fresh = await this.inspect();
    if (fresh.dirty || fresh.operation || fresh.branch !== state.branch || fresh.worktrees !== state.worktrees) throw Error('Repository state changed; retry');
    await git(this.root, create ? ['switch', '-c', name] : ['switch', name]);
  }
  createBranch(name: string) { return this.serial(() => this.safeSwitch(name, true)); }
  switchBranch(name: string) { return this.serial(() => this.safeSwitch(name, false)); }
  commit(message: string, files: string[]) { return this.serial(async () => {
    if (!message.trim() || message.length > 2000 || message.includes('\0') || !files.length) throw Error('Commit message and explicit files required');
    for (const file of files) await safePath(this.root, file, true);
    const state = await this.inspect(); if (state.operation) throw Error('Git operation in progress');
    if (await git(this.root, ['diff', '--cached', '--name-only'])) throw Error('Existing staged changes must be reviewed manually before committing');
    await git(this.root, ['add', '--', ...files]);
    await git(this.root, ['commit', '--only', '-m', message, '--', ...files]);
  }); }
  push() { return this.serial(async () => {
    const state = await this.inspect();
    if (!state.branch || state.operation || state.dirty) throw Error('Push requires a clean named branch without conflicting operations');
    validateBranch(state.branch);
    const upstream = await git(this.root, ['rev-parse', '--abbrev-ref', '--symbolic-full-name', '@{upstream}']);
    if (!upstream.startsWith('origin/')) throw Error('Configure and inspect the origin upstream manually first');
    validateBranch(upstream.slice(7));
    await git(this.root, ['push', 'origin', `HEAD:refs/heads/${upstream.slice(7)}`]);
  }); }
}
export async function createProject(lab: Lab, data: { id: string; title: string; category: string; language: string; summary: string; status: string }): Promise<Project> {
  if (!validateSlug(data.id) || !lab.categories.some(c => c.id === data.category) || !data.title.trim() || data.title.length > 200 || !data.summary.trim() || !['Planned','In progress','Completed','Archived'].includes(data.status) || lab.projects.some(p => p.id === data.id)) throw Error('Invalid or duplicate project metadata');
  const target = await safePath(lab.root, `projects/${data.category}/${data.id}`, true);
  try { await lstat(target); throw Error('Project destination already exists'); } catch (e) { if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e; }
  const script = await safePath(lab.root, 'scripts/new.mjs');
  const result = await run('node', [script, 'project', data.category, data.id, data.title], lab.root);
  if (result.status !== 'success') throw Error(result.output);
  await writeFile(await safePath(target, 'project.json'), JSON.stringify({ id: data.id, title: data.title, summary: data.summary, status: data.status, languages: data.language ? [data.language] : [], tags: [] }, null, 2) + '\n');
  return (await discover(lab.root)).projects.find(p => p.id === data.id)!;
}
export async function addCategory(lab: Lab, id: string, label: string, description: string) {
  if (!validateSlug(id) || !label.trim() || label.length > 200 || lab.categories.some(c => c.id === id)) throw Error('Invalid or duplicate category');
  await safePath(lab.root, `projects/${id}`, true);
  const result = await run('node', [await safePath(lab.root, 'scripts/new.mjs'), 'category', id, label, description], lab.root);
  if (result.status !== 'success') throw Error(result.output);
}
