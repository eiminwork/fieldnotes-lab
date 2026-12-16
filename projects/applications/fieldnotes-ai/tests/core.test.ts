import { test, expect, afterEach } from 'bun:test';
import { mkdtemp, rm, readFile, writeFile, mkdir, symlink } from 'node:fs/promises';
import path from 'node:path';
import { Store, emptyState, decodeState, modes, assertModelAllowed, modeInstructions, safeContext, fingerprint, staleFindings, journalDraft, appendDraft, ReviewGate, type Finding, type Session, type VirtualTask } from '../src/core';
import { MockProvider, ChatGPTProvider } from '../src/provider';
const temporary: string[]=[];
async function fixture(){const dir=await mkdtemp('/tmp/kilo/fieldnotes-core-');temporary.push(dir);return dir;}
afterEach(async()=>{for(const dir of temporary.splice(0))await rm(dir,{recursive:true,force:true});});
test('all modes enforce trust and authorization; exam prevents provider invocation',async()=>{
  let requests=0;
  for(const mode of modes){
    expect(()=>assertModelAllowed({mode,trusted:false,approved:true})).toThrow();
    expect(()=>assertModelAllowed({mode,trusted:true,approved:false})).toThrow();
    if(mode==='Exam practice'){expect(()=>{assertModelAllowed({mode,trusted:true,approved:true});requests++;}).toThrow();expect(()=>modeInstructions(mode)).toThrow();}
    else {assertModelAllowed({mode,trusted:true,approved:true});expect(modeInstructions(mode)).toContain(mode);}
  }
  expect(requests).toBe(0);expect(modeInstructions('Mentor')).toContain('Never provide a completed');
});
test('context is bounded and filters sensitive paths and obvious secrets',()=>{
  expect(safeContext('src/solve.ts','x'.repeat(20000))).toHaveLength(12000);
  for(const file of ['../other/code.ts','/etc/passwd','.env','src/.env.local','config/credentials.json','keys/key.pem','db/data.sqlite','discovery/report.md','private/notes.md','node_modules/a.js','bun.lock'])expect(()=>safeContext(file,'data')).toThrow();
  for(const text of ['-----BEGIN RSA PRIVATE KEY-----','api_key = "not-a-real-secret-value"','sk-'+'a'.repeat(30)])expect(()=>safeContext('src/a.ts',text)).toThrow();
  expect(safeContext('src/a.ts','const count = 3;')).toContain('count');
});
test('versioned private tasks sessions conversations and learning persist',async()=>{
  const dir=await fixture(),store=new Store(path.join(dir,'state.json')),state=emptyState();
  expect(await store.load()).toEqual(state);
  const task:VirtualTask={id:'task1',projectId:'example',title:'Check boundary',description:'Boundary input',createdAt:'2026-12-14T00:00:00Z',status:'Open',criteria:'Explicit test observed',discussion:[]};state.tasks.push(task);
  const session:Session={id:'s',projectId:'example',start:'2026-12-14T00:00:00Z',mode:'Mentor',objective:'Practice',files:['src/main.ts'],branches:['algorithms/example'],decisions:['Use an invariant'],taskIds:['task1'],tests:[],findingIds:[]};state.sessions.push(session);
  state.conversations.example=[{role:'user',text:'Question',at:session.start}];
  state.learning.example={problem:'Problem',constraints:'n > 0',reasoning:'Invariant',concepts:'Loops',understanding:'Self reported',hints:1};
  state.drafts.example={target:'docs/LEARNING.md',text:'Approved evidence draft',createdAt:session.start,sessionId:session.id};
  await Promise.all([store.save(state),store.save(state)]);expect(await store.load()).toEqual(state);
  expect((await readFile(store.file,'utf8'))).not.toContain('accessToken');
});
test('corrupted and unsupported storage is preserved, not silently deleted',async()=>{
  const dir=await fixture(),file=path.join(dir,'state.json'),store=new Store(file);
  await writeFile(file,'{broken');await expect(store.load()).rejects.toThrow();expect(await readFile(file,'utf8')).toBe('{broken');
  for(const raw of [{version:2},{...emptyState(),tasks:[{}]},{...emptyState(),modes:{a:'Unlimited'}},{...emptyState(),findings:[{startLine:-1}]},{...emptyState(),testCommands:{a:{executable:3,args:'oops'}}}])expect(()=>decodeState(raw)).toThrow();
});
test('stale findings are invalidated instead of moving onto unrelated lines',()=>{
  const f:Finding={id:'f',projectId:'p',file:'a.ts',startLine:0,endLine:1,fingerprint:fingerprint('old'),category:'Learning opportunity',severity:'question',explanation:'Speculative',hint:'What if?',evidence:'Selection',status:'open'};
  staleFindings([f],'different.ts',fingerprint('new'));expect(f.status).toBe('open');
  staleFindings([f],'a.ts',fingerprint('new'));expect(f.status).toBe('stale');
});
test('journal is evidence based and only appends after approval',async()=>{
  const dir=await fixture(),state=emptyState(),session:Session={id:'s',projectId:'p',start:'2026-12-14T00:00:00Z',end:'2026-12-14T00:20:00Z',mode:'Mentor',objective:'Learn',files:[],branches:[],decisions:[],taskIds:[],tests:[{command:'test',status:'failed',output:'failure',code:1,durationMs:20}],findingIds:[]};
  const draft=journalDraft(session,state);expect(draft).toContain('process failed');expect(draft).toContain('No assertion coverage inferred');expect(draft).not.toContain('All tests passed');
  await expect(appendDraft(dir,'docs/LEARNING.md',draft,false)).rejects.toThrow('approval');
  await expect(appendDraft(dir,'../README.md',draft,true)).rejects.toThrow();
  await appendDraft(dir,'docs/LEARNING.md','existing\n',true);await appendDraft(dir,'docs/LEARNING.md',draft,true);expect(await readFile(path.join(dir,'docs/LEARNING.md'),'utf8')).toStartWith('existing\n');
});
test('journal rejects symbolic link directories',async()=>{
  const dir=await fixture(),outside=await fixture();await symlink(outside,path.join(dir,'docs'));
  await expect(appendDraft(dir,'docs/LEARNING.md','draft',true)).rejects.toThrow();
});
test('automatic reviews prevent duplicates, enforce interval and per-project limits',()=>{
  const gate=new ReviewGate();expect(gate.shouldReview('p','a',0)).toBe(true);gate.record('p','a',0);
  expect(gate.shouldReview('p','a',999999)).toBe(false);expect(gate.shouldReview('p','b',119999)).toBe(false);expect(gate.shouldReview('p','b',120000)).toBe(true);
  for(let i=1;i<5;i++)gate.record('p',String(i),i*120000);
  expect(gate.shouldReview('p','another',999999)).toBe(false);expect(gate.shouldReview('q','a',0)).toBe(true);
});
test('mock is explicitly labelled, deterministic and cancellable',async()=>{
  const mock=new MockProvider(),c=new AbortController();const first=await mock.request('mock','Mentor','source',c.signal);expect(first).toContain('[MOCK');expect(await mock.request('mock','Mentor','different',c.signal)).toBe(first);c.abort();await expect(mock.request('mock','','',c.signal)).rejects.toThrow();
});
test('official provider rejects inference without plan authorization and preserves credential boundary',async()=>{
  const dir=await fixture(),secrets=new Map<string,string>();let browserOpened=false;
  const provider=new ChatGPTProvider(dir,{get:async (k:string)=>secrets.get(k),store:async(k:string,v:string)=>{secrets.set(k,v);},delete:async (k:string)=>{secrets.delete(k);},onDidChange:()=>({dispose(){}})} as any,async()=>{browserOpened=true;});
  expect((await provider.client.getSession()).sharing).toBe(false);
  await expect(provider.request('test','instructions','data',new AbortController().signal)).rejects.toThrow('plan usage');expect(browserOpened).toBe(false);expect(secrets.size).toBe(0);
});
