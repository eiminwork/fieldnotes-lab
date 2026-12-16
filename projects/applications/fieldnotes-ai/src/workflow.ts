import type { State, Session, Mode, Finding } from './core';
import { modes } from './core';

export interface SessionSetup {
  title: string; objective: string; problem: string; constraints: string;
  concepts: string; reasoning: string; mode: Mode;
}
export function parseSessionSetup(value: unknown): SessionSetup {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('Invalid session form');
  const record = value as Record<string, unknown>;
  const fields = ['title', 'objective', 'problem', 'constraints', 'concepts', 'reasoning', 'mode'];
  if (Object.keys(record).length !== fields.length || fields.some(k => typeof record[k] !== 'string' || (record[k] as string).length > 4000) || !modes.includes(record.mode as Mode)) throw Error('Invalid or oversized session information');
  return record as unknown as SessionSetup;
}
export function nextAction(state: State, projectId?: string, branchReady = true): { label: string; command: string } {
  if (!projectId) return { label: 'Select project', command: 'selectProject' };
  if (state.drafts[projectId]) return { label: 'Review journal draft', command: 'journal' };
  if (state.sessions.some(s => s.projectId === projectId && !s.end)) return { label: 'Continue development', command: 'continue' };
  if (!branchReady) return { label: 'Prepare project branch', command: 'prepareBranch' };
  return { label: state.sessions.some(s => s.projectId === projectId) ? 'Start another session' : 'Start study / development session', command: 'startSession' };
}
export function sessionSummary(session: Session, state: State): string {
  const tasks = state.tasks.filter(t => t.projectId === session.projectId && (t.status === 'Open' || t.status === 'In progress'));
  return [
    session.exerciseTitle || 'Development session', session.objective || 'Objective not yet recorded.',
    `Started: ${session.start}`, `Finished: ${session.end ?? 'Still active'}`, `Initial assistance: ${session.mode}`,
    ...(session.study?['\nProblem statement',session.study.problem||'Not yet recorded.','\nConstraints',session.study.constraints||'Not yet recorded.','\nDeveloper-proposed approach',session.study.reasoning||'Not yet recorded.']:[]),
    '\nSaved files', session.files.join('\n') || 'No saved files recorded.',
    '\nConfirmed decisions', session.decisions.join('\n') || 'None recorded.',
    '\nTest outcomes', ...session.tests.map(t => `${t.status} | exit ${t.code ?? 'none'} | ${t.durationMs} ms\n${t.command}\n${t.output.slice(-4000)}`),
    ...(session.tests.length ? [] : ['No test execution recorded.']),
    '\nUnresolved tasks', ...tasks.map(t => `${t.title} (${t.status})${t.criteria ? '\nCompletion criteria: ' + t.criteria : ''}`),
    ...(tasks.length ? [] : ['None recorded.']),
    '\nProcess success alone does not establish assertion coverage, correctness or exam readiness.'
  ].join('\n');
}
export function conciseFindings(findings: Finding[]): Finding[] {
  const ranges = new Set<string>();
  return findings.filter(f => {
    const key = `${f.projectId}:${f.file}:${f.startLine}`;
    if (ranges.has(key)) return false;
    ranges.add(key); return true;
  });
}
export function meaningfulSourceChange(before: string, after: string): boolean {
  let start=0,endBefore=before.length,endAfter=after.length;
  while(start<Math.min(endBefore,endAfter)&&before[start]===after[start])start++;
  while(endBefore>start&&endAfter>start&&before[endBefore-1]===after[endAfter-1]){endBefore--;endAfter--;}
  return Math.max(endBefore-start,endAfter-start)>=80;
}
