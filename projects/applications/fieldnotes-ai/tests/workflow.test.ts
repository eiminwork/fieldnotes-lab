import { test, expect } from 'bun:test';
import { emptyState, decodeState, journalDraft, type Session, type Finding } from '../src/core';
import { nextAction, parseSessionSetup, sessionSummary, conciseFindings, meaningfulSourceChange } from '../src/workflow';

const session=():Session=>({id:'s',projectId:'p',start:'2026-12-14T10:00:00Z',mode:'Mentor',objective:'Practice independently',files:[],branches:[],decisions:[],taskIds:[],tests:[],findingIds:[]});
test('primary action follows branch, session and pending-documentation state without inferred progress',()=>{
  const state=emptyState();expect(nextAction(state).command).toBe('selectProject');
  expect(nextAction(state,'p',false).command).toBe('prepareBranch');expect(nextAction(state,'p').command).toBe('startSession');
  const current=session();state.sessions.push(current);expect(nextAction(state,'p',false).command).toBe('continue');
  current.end='2026-12-14T11:00:00Z';expect(nextAction(state,'p').label).toBe('Start another session');
  state.drafts.p={target:'docs/LEARNING.md',text:'Factual draft',createdAt:current.end,sessionId:current.id};expect(nextAction(state,'p').command).toBe('journal');expect(nextAction(state,'other').command).toBe('startSession');
});
test('one session form accepts incomplete information and rejects invalid or expanded messages',()=>{
  const form={title:'',objective:'',problem:'',constraints:'',concepts:'',reasoning:'',mode:'Mentor' as const};
  expect(parseSessionSetup(form)).toEqual(form);
  for(const invalid of [{...form,mode:'Solve everything'},{...form,extra:'run shell'},{...form,reasoning:'x'.repeat(4001)},{...form,objective:3},null,[]])expect(()=>parseSessionSetup(invalid)).toThrow();
});
test('existing 0.1.0 records survive additive optional workflow fields without reset',()=>{
  const old=emptyState();old.sessions.push(session());old.findings.push({id:'f',projectId:'p',file:'src/a.ts',startLine:0,endLine:0,fingerprint:'hash',category:'Learning opportunity',severity:'question',explanation:'Speculative',hint:'Question',evidence:'Selection',status:'open'});
  const loaded=decodeState(JSON.parse(JSON.stringify(old)));expect(loaded).toEqual(old);
  loaded.sessions[0].exerciseTitle='Exercise';loaded.sessions[0].study={problem:'Problem',constraints:'n > 0',reasoning:'My approach',concepts:'Loops',understanding:'Not confirmed',hints:1};loaded.findings[0].mode='Mentor';expect(decodeState(loaded)).toEqual(loaded);
  expect(()=>decodeState({...loaded,sessions:[{...loaded.sessions[0],study:{problem:'incomplete'}}]})).toThrow();
});
test('summary distinguishes missing evidence, actual failures, and unresolved tasks',()=>{
  const state=emptyState(),s=session();expect(sessionSummary(s,state)).toContain('No test execution recorded');expect(sessionSummary(s,state)).not.toContain('passed');
  s.tests.push({command:'node scoped-test.js',status:'timeout',output:'partial output',durationMs:30000,code:null});state.tasks.push({id:'t',projectId:'p',title:'Investigate boundary',description:'',createdAt:s.start,status:'Open',criteria:'Explicit evidence',discussion:[]});
  const summary=sessionSummary(s,state);expect(summary).toContain('timeout | exit none | 30000 ms');expect(summary).toContain('Investigate boundary');expect(summary).not.toContain('All tests passed');
});
test('finished journal uses its learning snapshot rather than a later exercise',()=>{
  const state=emptyState(),s=session();s.study={problem:'First',constraints:'n > 0',reasoning:'First invariant',concepts:'Loops',understanding:'Self reported',hints:1};state.learning.p={...s.study,reasoning:'Different later exercise'};
  expect(journalDraft(s,state)).toContain('First invariant');expect(journalDraft(s,state)).not.toContain('Different later exercise');
});
test('only one concise finding is shown on an overlapping source line',()=>{
  const finding:Finding={id:'a',projectId:'p',file:'src/a.ts',startLine:2,endLine:5,fingerprint:'hash',category:'Edge case',severity:'question',mode:'Mentor',explanation:'Question',hint:'What happens at zero?',evidence:'Selection',status:'open'};
  expect(conciseFindings([finding,{...finding,id:'b'},{...finding,id:'c',file:'src/b.ts'}]).map(f=>f.id)).toEqual(['a','c']);
});
test('small or unchanged saves do not qualify as meaningful source changes',()=>{
  expect(meaningfulSourceChange('same','same')).toBe(false);expect(meaningfulSourceChange('const n = 1;','const n = 2;')).toBe(false);expect(meaningfulSourceChange('', 'a'.repeat(80))).toBe(true);expect(meaningfulSourceChange('a'.repeat(100),'b'.repeat(100))).toBe(true);
  const source='const n = 1;\n'.repeat(30);expect(meaningfulSourceChange(source,' '+source)).toBe(false);expect(meaningfulSourceChange(source,source.slice(0,30)+' '+source.slice(30))).toBe(false);
});
