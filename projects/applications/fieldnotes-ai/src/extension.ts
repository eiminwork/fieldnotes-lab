import * as vscode from 'vscode';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { discover, Git, safePath, createProject, addCategory, run, validateSlug, type Lab, type Project } from './repository';
import { Store, emptyState, modes, modeInstructions, assertModelAllowed, safeContext, fingerprint, staleFindings, journalDraft, appendDraft, ReviewGate, type State, type Mode, type Finding, type VirtualTask, type Session } from './core';
import { ChatGPTProvider, MockProvider, type Provider } from './provider';
import { DetailsView, SessionForm, mentorHtml } from './views';
import { nextAction, sessionSummary, conciseFindings, meaningfulSourceChange, type SessionSetup } from './workflow';
import { projectLearning, exerciseProgress, activateExercise, learningSession, recordEvent, exerciseSummary, progressStates, initialProfile, type Progress } from './learning';
import { indexProject, readContext, mappedTest, sourceSnapshot, exerciseContext, testForSnapshot, type ContextIndex } from './project-context';
import { referencesFor, type Exercise } from './exercises';
import { InterventionGate, parseIntervention, structuredInstructions, mergeIntervention } from './interventions';

const commandPrefix = 'fieldnotes.';
type Node = { label: string; icon?: string; description?: string; tooltip?: string; command?: string; args?: unknown[]; children?: Node[] };
class Tree implements vscode.TreeDataProvider<Node>,vscode.Disposable {
  private changed = new vscode.EventEmitter<Node|undefined>();
  onDidChangeTreeData = this.changed.event;
  nodes: Node[] = [];
  refresh(nodes: Node[]) { this.nodes = nodes; this.changed.fire(undefined); }
  getChildren(node?: Node) { return node?.children ?? this.nodes; }
  dispose(){this.changed.dispose();}
  getTreeItem(n: Node) { const item = new vscode.TreeItem(n.label, n.children ? vscode.TreeItemCollapsibleState.Expanded : vscode.TreeItemCollapsibleState.None); item.description = n.description; item.tooltip = n.tooltip; if (n.icon) item.iconPath = new vscode.ThemeIcon(n.icon); if (n.command) item.command = { command: commandPrefix + n.command, title: n.label, arguments: n.args }; return item; }
}
const now = () => new Date().toISOString();
const ask = (prompt: string, value?: string) => vscode.window.showInputBox({ prompt, value, ignoreFocusOut: true, validateInput: s => s.length > 4000 ? 'Maximum 4000 characters' : undefined });
async function approve(detail: string): Promise<boolean> { return await vscode.window.showWarningMessage(detail, { modal: true }, 'Approve') === 'Approve'; }

export async function activate(context: vscode.ExtensionContext) {
  const output = vscode.window.createOutputChannel('Fieldnotes AI'); context.subscriptions.push(output);
  if (process.platform !== 'linux' || vscode.env.remoteName || vscode.env.uiKind !== vscode.UIKind.Desktop) { output.appendLine('Only local Linux desktop workspaces are supported.'); return { recognized: false }; }
  if (!vscode.workspace.isTrusted) { output.appendLine('Workspace trust required. No subprocesses or source transmission performed.'); return { recognized: false }; }
  const labs: Lab[] = [];
  for (const folder of vscode.workspace.workspaceFolders ?? []) {
    if (folder.uri.scheme !== 'file') continue;
    try { labs.push(await discover(folder.uri.fsPath)); } catch (e) { output.appendLine(`Workspace not recognized: ${folder.name}: ${String(e)}`); }
  }
  if (!labs.length) { output.appendLine('No recognized Fieldnotes Lab Git root. Open the repository root containing config/lab.json and projects/.'); return { recognized: false }; }
  await vscode.commands.executeCommand('setContext', 'fieldnotes.recognized', true);
  const tree = new Tree(),treeView=vscode.window.createTreeView('fieldnotes.lab',{treeDataProvider:tree});context.subscriptions.push(tree,treeView);
  const status = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 30); status.command = commandPrefix + 'primary'; status.show(); context.subscriptions.push(status);
  const details = new DetailsView(), sessionForm = new SessionForm(); context.subscriptions.push(details,sessionForm);
  const preview = async(title:string,text:string,_language?:string) => { details.show(title,text); };
  const storageDir = context.storageUri?.fsPath ?? path.join(context.globalStorageUri.fsPath, fingerprint(labs.map(l => l.root).join('|')));
  const store = new Store(path.join(storageDir, 'state-v1.json'));
  let state: State = emptyState(), storageError = false;
  try { state = await store.load(); } catch { storageError = true; void vscode.window.showErrorMessage('Fieldnotes private records could not be read. They were preserved. Use Fieldnotes Settings to export/reset; record-changing operations are disabled.'); }
  let selected: Project|undefined = labs.flatMap(l=>l.projects).find(p=>p.path===context.workspaceState.get<string>('selectedProject'));
  if(!selected){const sessions=state.sessions.filter(s=>!s.end);if(sessions.length===1)selected=labs.flatMap(l=>l.projects).find(p=>p.path===sessions[0].projectId);}
  let panel: vscode.WebviewPanel|undefined;
  let controller: AbortController|undefined;
  let busy = false;
  let activity: 'idle'|'analyzing'|'testing' = 'idle';
  let providerStatus = 'Not connected';
  let mentorError = '';
  let mentorStream = '';
  let requestProject: string|undefined;
  let operationDone:Promise<void>=Promise.resolve();
  let settleOperation:(()=>void)|undefined;
  let disposed=false;
  const gitStates=new Map<string,{info?:Awaited<ReturnType<Git['inspect']>>;error?:string;at:number}>();
  const gitRequests=new Map<string,Promise<void>>();
  const gitTimers=new Map<string,ReturnType<typeof setTimeout>>();
  const gate = new ReviewGate();
  const learningGate=new InterventionGate(),indexes=new Map<string,ContextIndex>(),contextErrors=new Map<string,string>(),revisions=new Map<string,number>();
  for(const [project,record] of Object.entries(state.intelligence?.projects??{}))for(const review of record.reviews??[])learningGate.record(project,review.hash,review.at);
  const recentChanges=new Map<string,{file:string;before:string;after:string}>();
  const lastContexts=new Map<string,string>();
  const timers = new Map<string, ReturnType<typeof setTimeout>>();
  const savedHashes = new Map<string, { hash: string; text: string }>();
  const lastTests=new Map<string,Session['tests'][number]>();
  const branchAcknowledgements=new Map<string,string>();
  let providerKind = context.globalState.get<string>('provider', 'none');
  const chatGPT = new ChatGPTProvider(path.join(context.globalStorageUri.fsPath, 'chatgpt'), context.secrets, async url => { if (!await vscode.env.openExternal(vscode.Uri.parse(url))) throw Error('Could not open authorization browser'); });
  const mock = new MockProvider();
  const provider = (): Provider => { if (providerKind === 'mock') return mock; if (providerKind === 'chatgpt') return chatGPT; throw Error('Connect a provider first. The mock is an explicitly selected testing option.'); };
  const allProjects = () => labs.flatMap(l => l.projects);
  const labFor = (p: Project) => labs.find(l => p.path.startsWith(l.root + path.sep))!;
  const modeFor = (p: Project): Mode => state.modes[p.path] ?? 'Mentor';
  const runningSession = (p: Project) => state.sessions.find(s => s.projectId === p.path && !s.end);
  const development = () => selected && allProjects().find(p=>p.path===selected!.path);
  function primaryAction(){const p=development(),info=p&&gitStates.get(labFor(p).root)?.info;if(p&&indexes.get(p.path)?.exercises.length)return {label:runningSession(p)?'Continue Learning':'Start Learning',command:'startLearning'};return nextAction(state,p?.path,!p||!info||info.branch===p.branch||branchAcknowledgements.get(p.path)===info.branch);}
  async function select(p:Project){if(selected&&selected.path!==p.path){invalidate(selected);clearTimeout(timers.get(selected.path));timers.delete(selected.path);}selected=p;await context.workspaceState.update('selectedProject',p.path);refresh();}
  function invalidate(p:Project){revisions.set(p.path,(revisions.get(p.path)??0)+1);clearTimeout(timers.get(p.path));timers.delete(p.path);if(activity==='analyzing'&&requestProject===p.path)controller?.abort();}
  async function contextIndex(p:Project,force=false){
    if(!force&&indexes.has(p.path))return indexes.get(p.path)!;
    try{const index=await indexProject(p,labFor(p).root);indexes.set(p.path,index);if(index.errors.length)contextErrors.set(p.path,index.errors.join('\n'));else contextErrors.delete(p.path);return index;}
    catch(e){const reason=e instanceof Error?e.message:String(e);contextErrors.set(p.path,reason);throw Error(`Project context unavailable: ${reason}. Use Refresh Learning Context after fixing the path or file.`);}
  }
  function currentExercise(p:Project):Exercise|undefined{const record=state.intelligence?.projects[p.path],index=indexes.get(p.path),original=index?.exercises.find(e=>e.id===record?.current);return original?{...original,...record?.mappings[original.id]}:undefined;}
  const overlay=(file:string)=>vscode.workspace.textDocuments.find(d=>d.uri.scheme==='file'&&d.uri.fsPath===file)?.getText();
  async function permitLocal(p:Project){const record=projectLearning(state,p.path);if(record.authorized)return true;if(!await approve(`Allow local learning context and bounded activity evidence for ${p.title} only? Index project docs/exercises/src/tests and an explicitly linked docs/curricula file. No model transmission is authorized by this local consent.`))return false;record.authorized=true;await persist();return true;}
  async function chooseExercise(p:Project,id?:string){
    const index=await contextIndex(p);if(!index.exercises.length)throw Error(`No supported numbered exercise sections found. ${contextErrors.get(p.path)??'Use the optional manual session form or check exercises/*.md.'}`);
    const record=projectLearning(state,p.path);
    const choice=id?index.exercises.find(e=>e.id===id):(await vscode.window.showQuickPick(index.exercises.map(e=>({label:e.title,description:`${exerciseProgress(record,e.id).status} | ${e.source??'Mapping needs confirmation'}`,e})),{title:'Select current exercise'}))?.e;
    if(!choice)return;invalidate(p);activateExercise(record,choice,runningSession(p)?.id);if(runningSession(p))learningSession(state,p.path,choice,modeFor(p));await persist();scheduleLearning(p,'Exercise activated');
  }
  async function learningPayload(p:Project){
    const index=await contextIndex(p),exercise=currentExercise(p);if(!exercise)return;
    const record=projectLearning(state,p.path);if(!record.authorized)throw Error('Local project-context consent required. Use Start Learning.');
    const snapshot=await sourceSnapshot(p,exercise,overlay),contextual=await exerciseContext(p,labFor(p).root,index,exercise,snapshot);
    const diagnostic=exercise.source?vscode.languages.getDiagnostics(vscode.Uri.file(await safePath(p.path,exercise.source,true))).slice(0,8).map(d=>({line:d.range.start.line,message:d.message.slice(0,500),severity:d.severity})):[];
    const progress=exerciseProgress(record,exercise.id);
    const next=index.exercises.slice(index.exercises.findIndex(e=>e.id===exercise.id)+1).find(e=>record.exercises[e.id]?.status!=='Completed');
    return {...contextual,profile:state.intelligence!.profile,progress:{status:progress.status,understanding:progress.understanding,recall:progress.recall},nextExercise:next?{id:next.id,title:next.title,status:record.exercises[next.id]?.status??'Not started'}:undefined,diagnostics:diagnostic,recentChanges:recentChanges.get(p.path),test:testForSnapshot(progress.latestTest,snapshot,exercise.id),recentActivity:record.events.filter(e=>e.exerciseId===exercise.id).slice(-8),previousSessions:state.sessions.filter(s=>s.projectId===p.path&&s.end).slice(-2).map(s=>({objective:s.objective.slice(0,500),exerciseId:s.exerciseId,understanding:s.study?.understanding.slice(0,500),decisions:s.decisions.slice(-2)})),documentation:referencesFor(exercise),evidenceIds:['exercise','source','diagnostics',...(progress.latestTest?['test']:[]),'profile','activity']};
  }
  async function reviewLearning(p:Project,trigger:string){
    const record=projectLearning(state,p.path),session=runningSession(p),exercise=currentExercise(p);
    if(development()?.path!==p.path||!session||!exercise||!record.authorized||!record.contextSharing||!record.observation||!state.automatic[p.path]||modeFor(p)==='Observer'||modeFor(p)==='Exam practice'||busy)return;
    const revision=revisions.get(p.path)??0;
    const payload=await learningPayload(p);if(!payload)return;
    if(exercise.source&&vscode.workspace.textDocuments.some(d=>d.uri.fsPath===path.join(p.path,exercise.source!)&&d.isDirty))return;
    const hash=fingerprint(JSON.stringify({snapshot:payload.snapshot.id,diagnostics:payload.diagnostics,test:payload.test,profile:payload.profile}));
    const interval=Math.max(60,Number(vscode.workspace.getConfiguration('fieldnotes').get('reviewIntervalSeconds',60)))*1000;
    const limit=Number(vscode.workspace.getConfiguration('fieldnotes').get('reviewsPerHour',12));
    if(revision!==(revisions.get(p.path)??0))return;
    if(!learningGate.canReview(p.path,hash,Date.now(),interval,limit)){const delay=learningGate.delay(p.path,hash,Date.now(),interval,limit);if(delay!==undefined)timers.set(p.path,setTimeout(()=>{void reviewLearning(p,trigger).catch(e=>reviewFailed(p,e));},Math.max(1000,delay)));return;}
    learningGate.record(p.path,hash);
    record.reviews=[...(record.reviews??[]),{at:Date.now(),hash}].slice(-100);await persist();
    if(revision!==(revisions.get(p.path)??0))return;
    const result=await request(p,`Review opportunity: ${trigger}. ${structuredInstructions}`,'',true,false,payload);
    if(revision!==(revisions.get(p.path)??0)||currentExercise(p)?.id!==exercise.id||modeFor(p)==='Exam practice'||!record.observation)return;
    if((await sourceSnapshot(p,exercise,overlay)).id!==payload.snapshot.id)return;
    const intervention=parseIntervention(result,exercise.id,payload.snapshot.id,payload.snapshot.files,payload.evidenceIds);
    if(!intervention.required)return;
    let novel=true;
    if(intervention.location){const f=payload.snapshot.files.find(f=>f.file===intervention.location!.file)!;const finding:Finding={id:randomUUID(),projectId:p.path,file:f.file,startLine:intervention.location.line,endLine:intervention.location.line,fingerprint:f.hash,category:intervention.type,severity:'question',explanation:`${intervention.explanation}\nNext: ${intervention.nextAction}\nLimitation: ${intervention.limitation}`,hint:intervention.question||intervention.message,evidence:intervention.evidence.join(', '),mode:modeFor(p),status:'open'};novel=mergeIntervention(state.findings,finding);if(novel)session.findingIds.push(finding.id);}
    const detail=`${intervention.message} (speculative; ${intervention.limitation})`;
    if(novel&&!record.events.some(e=>e.exerciseId===exercise.id&&e.type==='Mentor observation'&&e.detail===detail))recordEvent(record,exercise.id,'Mentor observation',detail,session.id);
    await persist();
  }
  function scheduleLearning(p:Project,trigger:string){
    clearTimeout(timers.get(p.path));const record=state.intelligence?.projects[p.path];if(!record?.authorized||!record.observation||!state.automatic[p.path])return;
    const idle=Math.max(5,Number(vscode.workspace.getConfiguration('fieldnotes').get('reviewIdleSeconds',25)))*1000;
    timers.set(p.path,setTimeout(()=>{timers.delete(p.path);void reviewLearning(p,trigger).catch(e=>reviewFailed(p,e));},idle));
  }
  function reviewFailed(p:Project,error:unknown){output.appendLine(`Contextual review unavailable: ${String(error)}`);if(!(error instanceof DOMException&&error.name==='AbortError')){state.automatic[p.path]=false;void persist();}}
  async function projectCommand(p:Project,name:string,...args:unknown[]){await select(p);return vscode.commands.executeCommand(commandPrefix+name,...args);}
  async function inspectGit(root:string,force=false):Promise<void>{
    if(disposed||!vscode.workspace.isTrusted)return;
    if(gitRequests.has(root)){await gitRequests.get(root);if(force)return inspectGit(root,true);return;}
    const cached=gitStates.get(root);if(!force&&cached&&Date.now()-cached.at<2000)return;
    const request=(async()=>{try{const info=await new Git(root).inspect();gitStates.set(root,{info,at:Date.now()});let changed=false;for(const session of state.sessions.filter(s=>!s.end)){const p=allProjects().find(p=>p.path===session.projectId);if(p&&labFor(p).root===root&&info.branch&&!session.branches.includes(info.branch)){session.branches.push(info.branch);changed=true;}}if(changed&&!storageError)try{await store.save(state);}catch{output.appendLine('Could not persist a local branch observation; Git inspection remains available.');}}catch(e){gitStates.set(root,{error:e instanceof Error?e.message:'Git unavailable',at:Date.now()});}finally{gitRequests.delete(root);if(!disposed)refresh();}})();
    gitRequests.set(root,request);return request;
  }
  function scheduleGit(root:string){clearTimeout(gitTimers.get(root));gitTimers.set(root,setTimeout(()=>{if(!disposed)void inspectGit(root);},600));}
  async function updateProviderStatus(){
    if(providerKind==='mock')providerStatus='Deterministic mock (not live AI)';
    else if(providerKind!=='chatgpt')providerStatus='Disconnected';
    else try{const session=await chatGPT.client.getSession();providerStatus=`ChatGPT: ${session.status}${session.sharing?' / plan usage enabled':' / plan usage not granted'}`;}catch{providerStatus='ChatGPT connection unavailable; reconnect';}
    if(!disposed)refresh();
  }
  const trusted = () => { if (!vscode.workspace.isTrusted) throw Error('Workspace trust required'); };
  const writable = () => { trusted(); if (storageError) throw Error('Resolve corrupted private storage through Settings first'); };
  const persist = async () => { writable(); await store.save(state); refresh(); };
  const active = (): Project|undefined => {
    const editor = vscode.window.activeTextEditor;
    if (!editor || editor.document.isUntitled) return undefined;
    if (editor.document.uri.scheme !== 'file') return undefined;
    const file = editor.document.uri.fsPath;
    if (!existsSync(file)) return undefined;
    return allProjects().find(p => existsSync(path.join(p.path,'project.json')) && (file === p.path || file.startsWith(p.path + path.sep)));
  };
  const project = async (): Promise<Project> => {
    const p = development() ?? (!selected?active():undefined); if (p) { if(!development())await select(p);return p; }
    const choice = await vscode.window.showQuickPick(allProjects().map(p => ({ label: p.title, description: `${p.category} / ${p.id}`, p })), { title: 'Choose a Fieldnotes project' });
    if (!choice) throw Error('No project selected'); await select(choice.p); return choice.p;
  };
  const findNode = (f: Finding): Node => ({ label: f.hint.slice(0, 100), description: f.status, icon: 'comment-discussion', command: 'finding', args: [f.id], tooltip: `${f.category} (${f.severity}, speculative)\n${f.file}:${f.startLine + 1}\n${f.explanation}` });
  function refresh() {
    if(disposed)return;
    const p = development(), editorProject=active(), session=p&&runningSession(p), lab=p?labFor(p):labs[0];
    const git=gitStates.get(lab.root), info=git?.info;
    const observation=!p?'No project':modeFor(p)==='Exam practice'?'Exam practice':activity==='analyzing'?'Transmitting / analyzing project context':activity==='testing'?'Running tests':!session?'Observation idle':state.intelligence?.projects[p.path]?.observation===false?'Local observation paused / AI reviews paused':providerKind==='none'?'Observing locally / provider disconnected':state.automatic[p.path]&&modeFor(p)!=='Observer'?'Observing / automatic reviews enabled':'Observing locally / AI reviews paused';
    const primary=primaryAction();
    const activeExercise=p&&currentExercise(p);
    const lastTest=p?(activeExercise?state.intelligence?.projects[p.path]?.exercises[activeExercise.id]?.latestTest:(lastTests.get(p.path)??state.sessions.filter(s=>s.projectId===p.path).flatMap(s=>s.tests).at(-1))):undefined;
    const exercise=p&&currentExercise(p),learningRecord=p&&state.intelligence?.projects[p.path],progress=exercise&&learningRecord?.exercises[exercise.id];
    status.text = `$(notebook) ${p?.title ?? 'Fieldnotes'}${p ? ' | ' + modeFor(p) : ''} | ${activity==='idle'?(session?'Observing':'Idle'):activity}`;
    status.tooltip = `${observation}\n${p?.path??'Choose a development project'}\nExpected branch: ${p?.branch??'None'}\nActual branch: ${info?.branch||'Unknown / detached'}\n${providerStatus}\nNext: ${primary.label}`;
    const action = (label: string, command: string, icon: string, args?: unknown[]): Node => ({ label, command, icon, args });
    tree.refresh([
      {label:'Fieldnotes Home',icon:'home',children:[
        {label:'Repository',description:lab.root,tooltip:lab.root},
        {label:'Development project',description:p?.title??'Not selected',command:'selectProject',icon:'target'},
        {label:'Active editor project',description:editorProject?.title??'Infrastructure / unrelated / no source editor'},
        {label:'Expected branch',description:p?.branch??'Select a project'},
        ...(p&&info&&info.branch!==p.branch?[action('Prepare expected branch','prepareBranch','git-branch')]:[]),
        {label:'Actual branch',description:info?(info.branch||'Detached HEAD'):git?.error?'Unavailable':'Checking'},
        {label:'Git Guardian',description:git?.error?'Inspection failed':!info?'Checking':info.operation?`Blocked: ${info.operation}`:p&&info.branch!==p.branch?`Branch mismatch${info.dirty?' / uncommitted changes':''}`:info.dirty?'Uncommitted changes':'Ready / clean',command:'git',icon:'source-control'},
        {label:'Provider',description:providerStatus,command:'provider',icon:'plug'},
        {label:'Model',description:providerKind==='mock'?'mock (fixed response)':vscode.workspace.getConfiguration('fieldnotes').get<string>('model','')||'Not selected',command:'provider'},
        {label:'Assistance',description:p?modeFor(p):'Select a project',command:'mode'},
         {label:'Session',description:session?(session.objective||'Objective not yet recorded'):'No active session',command:'session'},
         ...(p&&indexes.get(p.path)?.exercises.length?[
           {label:'Current exercise',description:exercise?.title??'Start Learning to choose',command:'selectExercise',icon:'book'},
           {label:'Exercise objective',description:exercise?`Independently practice ${exercise.title}`:'Not selected'},
           {label:'Exercise progress',description:progress?.status??'Not started',command:'exerciseProgress'},
           ...(exercise?[{label:'Exercise test evidence',description:progress?.latestTest?`${progress.latestTest.status}; snapshot ${progress.latestTest.snapshotId?.slice(0,8)??'unknown'} (check freshness)`: 'Not recorded',command:'testResults'},
             action('View Exercise','viewExercise','book'),action('Run Exercise Tests','runExerciseTests','beaker'),action('Ask Mentor','chat','comment-discussion'),action('Finish Exercise','finishExercise','check')]:[]),
           action('Pause / Resume Observation','localObservation','eye'),action('Learning profile','profile','account'),action('Refresh Learning Context','refreshLearning','refresh'),
           action('Correct Exercise Mapping','correctExercise','edit'),action('Official concept reference','documentation','link-external'),
           {label:'Context status',description:contextErrors.get(p.path)??`${indexes.get(p.path)?.files.length??0} bounded local paths`,command:'inspectContext'},
           ...(modeFor(p)!=='Exam practice'?[{label:'Latest mentoring observation',description:learningRecord?.events.filter(e=>e.type==='Mentor observation').at(-1)?.detail??'No intervention recorded'}]:[]),
           {label:'Recent learning activity',children:learningRecord?.events.filter(e=>modeFor(p)!=='Exam practice'||e.type!=='Mentor observation').slice(-5).reverse().map(e=>({label:e.type,description:e.detail,tooltip:e.at}))??[]}
         ]:[]),
        {label:'Observation',description:observation,command:'observation'},
        {label:'Last test',description:activity==='testing'&&requestProject===p?.path?'Running':lastTest?`${lastTest.status} | exit ${lastTest.code??'none'} | ${lastTest.durationMs} ms`:'Not recorded',command:'testResults'},
        {label:'Open tasks',description:String(p?state.tasks.filter(t=>t.projectId===p.path&&['Open','In progress'].includes(t.status)).length:0)},
        {label:'Pending reviews',description:String(p?state.findings.filter(f=>f.projectId===p.path&&f.status==='open').length:0)},
        {label:'Pending documentation',description:p&&state.drafts[p.path]?'Journal draft ready':'None'},
        action(primary.label,primary.command,'play'),
        ...(p&&session?[action('Open mentor','chat','comment-discussion'),action('Run tests','runTests','beaker'),action('Finish session','finishSession','debug-stop'),action('Edit session information','editSession','edit')]:[]),
        ...(p&&!session?[...(primary.command!=='startSession'?[action('Start study / development session','startSession','play')]:[]),action('Prepare optional commit','git','git-commit',['Prepare commit']),action('Enter exam practice','exam','mortar-board')]:[]),
        action('Select project','selectProject','folder-opened'),action('Create project','createProject','new-folder')
      ]},
      { label: 'Laboratory projects', icon: 'library', children: labs.flatMap(l => l.categories.map(c => ({ label: c.label, description: labs.length > 1 ? path.basename(l.root) : undefined, children: l.projects.filter(p => p.category === c.id).map(p => ({ label: p.title, description: p.status, icon: 'folder', command: 'activateProject', args: [p.path], tooltip: `${p.summary}\nLanguages: ${p.languages.join(', ')}\nTags: ${p.tags.join(', ')}\nBranch: ${p.branch}\n${p.path}` })) }))) },
      ...(p?[action('Open project source / documentation','openProject','go-to-file')]:[]),
      action('Create project', 'createProject', 'new-folder'), action('Add category', 'addCategory', 'list-flat'),
      action('Git Guardian', 'git', 'source-control'), action('Mentor', 'chat', 'comment-discussion'),
      { label: 'Reviews', icon: 'inspect', children: state.findings.filter(f => p&&modeFor(p)!=='Exam practice'&&f.projectId===p.path&&['open','stale'].includes(f.status)).map(findNode) },
      { label: 'Development tasks', icon: 'checklist', children: [...state.tasks.filter(t => p&&t.projectId===p.path&&['Open','In progress'].includes(t.status)).map(t => ({ label: t.title, description: t.status, command: 'task', args: [t.id], icon: 'circle-outline' })),...(p?[action('Create task','task','add')]:[])] },
      action('Development session', 'session', 'history'), action('Journal', 'journal', 'notebook'), action('Study mode', 'study', 'mortar-board'),
      action('Project tests', 'tests', 'beaker'), action('Automatic reviews (opt-in)', 'observation', 'eye'), action('Provider connection', 'provider', 'plug'), action('Settings', 'settings', 'settings-gear')
    ]);
    decorate();
    if (panel) { panel.title = `Fieldnotes Mentor${p ? ': ' + p.title : ''}`; void panel.webview.postMessage({ type: 'history',projectId:p?.path,project:(p?.title??'No development project')+(exercise?' / '+exercise.title:''),mode: p ? modeFor(p) : 'No project', provider: providerStatus,model:providerKind==='mock'?'mock (fixed response)':vscode.workspace.getConfiguration('fieldnotes').get<string>('model','')||'No model selected',error:mentorError,stream:requestProject===p?.path?mentorStream:'',busy, messages: p&&modeFor(p)!=='Exam practice' ? state.conversations[p.path] ?? [] : [] }); }
  }
  const decoration = vscode.window.createTextEditorDecorationType({ textDecoration: 'underline dotted', color: new vscode.ThemeColor('editorInfo.foreground') });
  const lensChange = new vscode.EventEmitter<void>();
  context.subscriptions.push(decoration, lensChange);
  function validFindings(doc: vscode.TextDocument) {
    const p = allProjects().find(p => doc.uri.fsPath.startsWith(p.path + path.sep));
    if (!p || modeFor(p) === 'Exam practice') return [];
    const file = path.relative(p.path, doc.uri.fsPath),candidates=state.findings.filter(f=>f.projectId===p.path&&f.file===file&&f.status==='open');if(!candidates.length)return [];
    const hash=fingerprint(doc.getText());return conciseFindings(candidates.filter(f=>f.fingerprint===hash&&f.endLine<doc.lineCount));
  }
  function decorate() {
    for (const editor of vscode.window.visibleTextEditors) editor.setDecorations(decoration, validFindings(editor.document).map(f => ({ range: new vscode.Range(f.startLine,0,f.startLine,0), hoverMessage: new vscode.MarkdownString().appendText(`${f.mode??'Unrecorded assistance level'} | ${f.category} | ${f.status}\nSpeculative: ${f.hint}`) })));
    lensChange.fire();
  }
  context.subscriptions.push(vscode.languages.registerCodeLensProvider({ scheme: 'file' }, { onDidChangeCodeLenses: lensChange.event, provideCodeLenses: doc => validFindings(doc).map(f => new vscode.CodeLens(new vscode.Range(f.startLine,0,f.startLine,0), { title: `Fieldnotes: ${f.hint.replace(/\s+/g,' ').slice(0,75)}`, command: commandPrefix + 'finding', arguments: [f.id] })) }));
  context.subscriptions.push(vscode.languages.registerHoverProvider({ scheme: 'file' }, { provideHover(doc, pos) { const f = validFindings(doc).find(f => pos.line >= f.startLine && pos.line <= f.endLine); if (f) return new vscode.Hover(new vscode.MarkdownString().appendText(`Speculative observation, not a confirmed diagnostic\n${f.mode??'Unrecorded assistance level'} | ${f.category} | ${f.status}\n${f.hint}\nUse the Fieldnotes CodeLens for details and actions.`)); } }));
  const register = (name: string, fn: (...args: any[])=>unknown) => context.subscriptions.push(vscode.commands.registerCommand(commandPrefix + name, async (...args: unknown[]) => { try { trusted(); return await fn(...args); } catch (e) { void vscode.window.showErrorMessage(`Fieldnotes: ${e instanceof Error ? e.message : 'Operation failed'}`); } }));
  async function reload() { if(disposed||!vscode.workspace.isTrusted)return;for (let i=0;i<labs.length;i++) {labs[i] = await discover(labs[i].root);scheduleGit(labs[i].root);} refresh(); }
  register('refresh', reload);
  register('selectProject',async()=>{const choice=await vscode.window.showQuickPick(allProjects().map(p=>({label:p.title,description:`${p.category} / ${p.id}`,p})),{title:'Select development project'});if(choice)await vscode.commands.executeCommand(commandPrefix+'activateProject',choice.p.path);});
  register('primary',async()=>{const next=primaryAction();await vscode.commands.executeCommand(commandPrefix+next.command);});
  register('cancel', () => { controller?.abort(); chatGPT.client.cancelSignIn(); });
  register('mode', async () => {
    writable(); const p = await project(); const mode = await vscode.window.showQuickPick([...modes], { title: `Assistance mode for ${p.title}`, placeHolder: modeFor(p) }); if (!mode) return;
    controller?.abort(); state.modes[p.path] = mode as Mode;
    if(mode==='Exam practice')details.dispose();
    const session = runningSession(p); if (session) session.decisions.push(`Assistance mode explicitly changed to ${mode} at ${now()}`);
    await persist();
    if (mode === 'Exam practice') void vscode.window.showInformationMessage('Exam practice active: model requests cancelled, automatic reviews and annotations disabled. Local tests and Git remain available.');
  });
  register('activateProject', async (location?: string) => {
    const p = allProjects().find(p => p.path === location) ?? await project(); await select(p);
    const lab = labFor(p), git = new Git(lab.root), info = await git.inspect();
    gitStates.set(lab.root,{info,at:Date.now()});
    output.appendLine(`Project ${p.id}: branch ${info.branch || '(detached)'}, expected ${p.branch}; identity ${info.identity}; dirty=${info.dirty}`);
    if (info.branch !== p.branch) {
      if (vscode.workspace.getConfiguration('fieldnotes').get('autoSwitchBranch', false)) { try { await git.switchBranch(p.branch);await reload();await inspectGit(lab.root,true); } catch (e) { output.appendLine(`Automatic branch switch declined: ${String(e)}`); } }
    }
    await contextIndex(p,true);refresh();
  });
  register('refreshLearning',async()=>{const p=await project();invalidate(p);await contextIndex(p,true);refresh();});
  register('selectExercise',async(id?:string)=>{const p=await project();if(!await permitLocal(p))return;await chooseExercise(p,id);});
  register('startLearning',async()=>{
    writable();const p=await project();await contextIndex(p,true);await inspectGit(labFor(p).root,true);
    const info=gitStates.get(labFor(p).root)?.info;if(!info)throw Error('Git context unavailable; use Git Guardian diagnostics');
    if(info.operation)throw Error(`Git operation in progress: ${info.operation}`);
    if(info.branch!==p.branch&&branchAcknowledgements.get(p.path)!==info.branch){await vscode.commands.executeCommand(commandPrefix+'prepareBranch');await inspectGit(labFor(p).root,true);const branch=gitStates.get(labFor(p).root)?.info?.branch;if(branch!==p.branch&&branchAcknowledgements.get(p.path)!==branch)return;}
    if(!await permitLocal(p))return;const index=await contextIndex(p),record=projectLearning(state,p.path);
    if(!currentExercise(p)){const restored=runningSession(p)?.exerciseId,editorFile=vscode.window.activeTextEditor?.document.uri.fsPath,matches=index.exercises.filter(e=>e.source&&path.join(p.path,record.mappings[e.id]?.source??e.source)===editorFile);const exercise=index.exercises.find(e=>e.id===restored)??(matches.length===1?matches[0]:undefined)??index.exercises.find(e=>record.exercises[e.id]?.status!=='Completed')??index.exercises[0];if(!exercise)throw Error('No supported exercises found; use optional manual session configuration');activateExercise(record,exercise);}
    const exercise=currentExercise(p)!,existing=runningSession(p);const session=learningSession(state,p.path,exercise,modeFor(p));if(!existing)recordEvent(record,exercise.id,'Learning session started',session.objective,session.id);if(!session.branches.includes(info.branch))session.branches.push(info.branch);await persist();
    await showExercise(p);scheduleLearning(p,'Start Learning');
  });
  async function showExercise(p:Project){const exercise=currentExercise(p);if(!exercise)throw Error('Use Start Learning or Select Exercise first');const record=projectLearning(state,p.path),visibleRecord={...record,events:record.events.filter(e=>modeFor(p)!=='Exam practice'||e.type!=='Mentor observation')};details.show(exercise.title,`${exercise.shared}\n\n${exercise.requirements}\n\nConcept focus: ${exercise.title}\nFirst step: explain the requirement in your own words and predict a small case before coding.\n\nOfficial references (curated, user-opened)\n${referencesFor(exercise).map(r=>r.label+': '+r.url).join('\n')}\n\n${exerciseSummary(visibleRecord,exercise)}`,{
    'Open exercise document':async()=>vscode.window.showTextDocument(vscode.Uri.file(await safePath(p.path,exercise.document)),{selection:new vscode.Range(exercise.line,0,exercise.line,0),preserveFocus:true}),
    'Ask Mentor':async()=>projectCommand(p,'chat'),'Run Exercise Tests':async()=>projectCommand(p,'runExerciseTests'),
    'Enable proactive mentoring':async()=>projectCommand(p,'observation'),'Provider setup':async()=>projectCommand(p,'provider'),
    'Independent recall':async()=>{exerciseProgress(record,exercise.id).status='Independent recall';recordEvent(record,exercise.id,'Independent recall started','Developer activated recall; no outcome inferred',runningSession(p)?.id);await projectCommand(p,'exam');details.show('Independent recall',exercise.recall||'Choose an unaided variation yourself; no attempt outcome is inferred.');},
    'Finish Exercise':async()=>projectCommand(p,'finishExercise')
  });}
  register('viewExercise',async()=>showExercise(await project()));
  register('documentation',async()=>{const p=await project(),exercise=currentExercise(p);if(!exercise)throw Error('Select an exercise first');const reference=await vscode.window.showQuickPick(referencesFor(exercise).map(r=>({label:r.label,url:r.url})),{title:'Curated official Python reference'});if(reference)await vscode.env.openExternal(vscode.Uri.parse(reference.url));});
  register('localObservation',async()=>{const p=await project();if(!await permitLocal(p))return;const record=projectLearning(state,p.path);record.observation=!record.observation;if(!record.observation)invalidate(p);await persist();});
  register('inspectContext',async()=>{const p=await project(),index=await contextIndex(p);details.show('Project context inventory',`Local-only index\n${index.files.join('\n')}\nCurriculum: ${index.curriculum??'None explicitly linked'}\n\nRetrieval issues\n${index.errors.join('\n')||'None'}\n\nLast exact request (not a new transmission)\n${lastContexts.get(p.path)??'No request in this host session'}`,{'Refresh Learning Context':async()=>projectCommand(p,'refreshLearning')});});
  register('correctExercise',async()=>{
    writable();const p=await project(),exercise=currentExercise(p);if(!exercise)throw Error('Select an exercise first');
    const source=await ask('Confirmed project-relative source path under src/ (blank removes mapping)',exercise.source??'');if(source===undefined)return;
    if(source){if(!/^src\/[\w/.-]+\.(?:py|ts|js|java|cpp|c|rs|go|cs|swift)$/.test(source))throw Error('Unsupported source mapping');safeContext(source,'');await safePath(p.path,source,true);}
    const selector=await ask('Confirmed Python test selector, such as test_01 (blank removes mapping)',exercise.testSelector??'');if(selector===undefined)return;if(selector&&!/^test_\d+$/.test(selector))throw Error('Invalid selector');
    invalidate(p);const record=projectLearning(state,p.path);record.mappings[exercise.id]={source:source||undefined,testSelector:selector||undefined};delete record.commands[exercise.id];recordEvent(record,exercise.id,'Mapping corrected',source||'Source association removed',runningSession(p)?.id);await persist();
  });
  register('exerciseProgress',async()=>{writable();const p=await project(),exercise=currentExercise(p);if(!exercise)throw Error('Select an exercise first');const status=await vscode.window.showQuickPick([...progressStates],{title:'Developer-corrected progress, not mastery'});if(status){const record=projectLearning(state,p.path);exerciseProgress(record,exercise.id).status=status as Progress;recordEvent(record,exercise.id,'Progress confirmed',status,runningSession(p)?.id);await persist();}});
  register('profile',async()=>{
    writable();state.intelligence??={version:1,profile:initialProfile(),projects:{}};const profile=state.intelligence.profile;
    const choice=await vscode.window.showQuickPick(['Inspect profile',...Object.keys(initialProfile())],{title:'Local learning profile: confirmed statements only'});if(!choice)return;
    if(choice==='Inspect profile'){details.show('Learning profile',Object.entries(profile).map(([k,v])=>`${k}\n${v||'Not confirmed'}`).join('\n\n'));return;}
    const key=choice as keyof typeof profile,value=await ask(`Your confirmed ${key}`,profile[key]);if(value!==undefined){profile[key]=value;await persist();}
  });
  register('finishExercise',async()=>{
    writable();const p=await project(),exercise=currentExercise(p);if(!exercise)throw Error('Select an exercise first');const record=projectLearning(state,p.path),progress=exerciseProgress(record,exercise.id);
    details.show('Exercise completion review',`${exerciseSummary(record,exercise)}\n\nRemaining speculative concerns\n${state.findings.filter(f=>f.projectId===p.path&&f.status==='open').map(f=>f.hint).join('\n')||'None recorded; not proof of correctness.'}`,{
      'Record my explanation':async()=>{const value=await ask('What can you explain independently? Do not infer this from tests.',progress.understanding);if(value!==undefined){progress.understanding=value;recordEvent(record,exercise.id,'Understanding confirmed',value,runningSession(p)?.id);await persist();}},
      'Record independent recall outcome':async()=>{const value=await ask('Describe the actual recall attempt, assistance and remaining gaps',progress.recall);if(value!==undefined){progress.recall=value;recordEvent(record,exercise.id,'Recall outcome confirmed',value,runningSession(p)?.id);await persist();}},
      'Mark exercise completed (not mastery)':async()=>{progress.status='Completed';recordEvent(record,exercise.id,'Completion confirmed','Developer marked implementation exercise completed; mastery not inferred',runningSession(p)?.id);await persist();},
      'Activate next exercise':async()=>{const exercises=(await contextIndex(p)).exercises,next=exercises.slice(exercises.findIndex(e=>e.id===exercise.id)+1).find(e=>record.exercises[e.id]?.status!=='Completed');if(next){await chooseExercise(p,next.id);await showExercise(p);}else details.show('Next learning action','No further unfinished exercise in this document. Review recall gaps or consult the approved curriculum.');},
      'View recall variation':async()=>{details.show('Independent recall',exercise.recall||'No recall variation in the document.');},
      'Finish Session':async()=>finishSession(p)
    });
  });
  register('openProject',async()=>{
    const p=await project();
    const choice = await vscode.window.showQuickPick(['README.md', 'Source folder', 'Documentation folder'], { title: p.title });
    if (choice === 'README.md') await vscode.window.showTextDocument(vscode.Uri.file(await safePath(p.path, 'README.md')));
    else if (choice) { const target = choice === 'Source folder' ? p.path : await safePath(p.path, 'docs', true); await vscode.commands.executeCommand('revealInExplorer', vscode.Uri.file(target)); }
    refresh();
  });
  register('prepareBranch',async()=>{
    const p=await project(),lab=labFor(p),git=new Git(lab.root);await inspectGit(lab.root,true);const info=gitStates.get(lab.root)?.info;if(!info)throw Error('Git inspection unavailable');
    if(info.branch===p.branch)return;
    const operation=info.branches.includes(p.branch)?'Switch to expected branch':'Create expected branch';
    const choice=await vscode.window.showQuickPick([operation,'Keep current branch'],{title:`Expected ${p.branch}; actual ${info.branch||'detached'}${info.dirty?' (uncommitted changes)':''}`});
    if(choice==='Keep current branch'){branchAcknowledgements.set(p.path,info.branch);refresh();}
    if(choice===operation&&await approve(`${operation}: ${p.branch}? Clean-state and worktree protections apply.`)){if(info.branches.includes(p.branch))await git.switchBranch(p.branch);else await git.createBranch(p.branch);await reload();await inspectGit(lab.root,true);}
  });
  async function chooseLab() { if (labs.length === 1) return labs[0]; const pick = await vscode.window.showQuickPick(labs.map(l => ({ label:l.root,l }))); if (!pick) throw Error('No repository selected'); return pick.l; }
  register('createProject', async () => {
    writable(); const lab = await chooseLab();
    const title = await ask('Project title'); if (!title?.trim()) return;
    const id = await ask('Project identifier (lowercase hyphenated slug)'); if (!id || !validateSlug(id)) throw Error('Invalid project identifier');
    const category = await vscode.window.showQuickPick(lab.categories.map(c => ({ label: c.label, id: c.id }))); if (!category) return;
    const language = await ask('Programming language'); if (language === undefined) return;
    const summary = await ask('Short project description'); if (!summary?.trim()) return;
    const status = await vscode.window.showQuickPick(['Planned','In progress','Completed','Archived']); if (!status) return;
    const data = { id,title,category:category.id,language,summary,status };
    await preview('Create project',`${title}\n\nIdentifier: ${id}\nCategory: ${category.label}\nLanguage: ${language||'Not specified'}\nStatus: ${status}\nDestination: projects/${category.id}/${id}\n\n${summary}`);
    if (await approve(`Create projects/${category.id}/${id} using the existing Fieldnotes scaffolder?`)) {
      const expected=`${category.id}/${id}`, git=new Git(lab.root), info=await git.inspect();
      if(info.branch!==expected){
        const branchChoice=await vscode.window.showQuickPick(['Set up expected branch first','Keep current branch'],{title:`Expected branch: ${expected}. Scaffolding will make the worktree dirty.`});
        if(!branchChoice)return;
        if(branchChoice==='Set up expected branch first'){
          if(!await approve(`${info.branches.includes(expected)?'Switch to':'Create and switch to'} ${expected} before creating files? Clean-state checks still apply.`))return;
          if(info.branches.includes(expected))await git.switchBranch(expected);else await git.createBranch(expected);
        }
      }
      const created=await createProject(lab,data); await reload();await select(created);await inspectGit(lab.root,true);
    }
  });
  register('addCategory', async () => {
    writable(); const lab = await chooseLab(), id = await ask('Category identifier'); if (!id) return;
    const label = await ask('Category label'); if (!label?.trim()) return;
    const description = await ask('Category description'); if (description === undefined) return;
    await preview('Create category',`${label}\n\nIdentifier: ${id}\nDestination: projects/${id}\n\n${description}`);
    if (await approve(`Append category ${id} to config/lab.json and create projects/${id}?`)) { await addCategory(lab,id,label,description); await reload(); }
  });
  register('git', async (requested?:string) => {
    const p = await project(), lab = labFor(p), git = new Git(lab.root), info = await git.inspect();
    gitStates.set(lab.root,{info,at:Date.now()});refresh();
    const choice = requested==='Prepare commit'?requested:await vscode.window.showQuickPick(['Prepare expected branch','Create branch','Switch branch','Prepare commit','Push','Show diagnostic details'], { title: `${info.branch||'Detached HEAD'} | ${info.dirty?'Uncommitted changes':'Clean'}${info.operation?' | '+info.operation:''}`,placeHolder:`Expected ${p.branch}; ${info.identity}` });
    if(choice==='Prepare expected branch')await vscode.commands.executeCommand(commandPrefix+'prepareBranch');
    if(choice==='Show diagnostic details')await vscode.commands.executeCommand(commandPrefix+'diagnostics');
    if (choice === 'Create branch') { const name = await ask('New branch (also switches when safe)',p.branch); if (name && await approve(`Create and switch to branch ${name}?`)) await git.createBranch(name); }
    if (choice === 'Switch branch') { const name = await vscode.window.showQuickPick(info.branches); if (name && await approve(`Switch to ${name} only if clean and safe?`)) await git.switchBranch(name); }
    if (choice === 'Prepare commit') {
      writable();
      const changed = await run('git',['status','--porcelain=v1','--untracked-files=normal'],lab.root); output.appendLine(changed.output); output.show(true);
      const filesText = await ask('Exact repository-relative file paths as a JSON string array (review output first)', JSON.stringify([path.relative(lab.root,p.path) + '/project.json'])); if (!filesText) return;
      const files: unknown = JSON.parse(filesText); if (!Array.isArray(files) || !files.length || !files.every(x => typeof x === 'string')) throw Error('Explicit file array required');
      for (const file of files) { const resolved = await safePath(lab.root,file,true); if (!resolved.startsWith(p.path + path.sep)) throw Error('Only active project files may be committed here'); safeContext(file,''); }
      const message = await ask('Commit message',`${p.id}: record development progress`); if (!message) return;
      const diff = await run('git',['diff','--no-ext-diff','--no-textconv','--',...files],lab.root); await preview('Commit preview', diff.output + '\n\nExplicit paths:\n' + files.join('\n') + '\n\nMessage: ' + message,'diff');
      if (await approve(`Stage the listed paths and commit as ${info.identity}? Review untracked file contents independently; they are not in git diff.`)) await git.commit(message,files);
    }
    if (choice === 'Push' && await approve(`Push ${info.branch} to its configured origin upstream? No force or publication is permitted.`)) await git.push();
    await inspectGit(lab.root,true);
  });
  register('diagnostics',async()=>{const p=await project();await inspectGit(labFor(p).root,true);output.appendLine(JSON.stringify({repository:labFor(p).root,project:p.id,git:gitStates.get(labFor(p).root)},null,2));output.show(true);});
  register('provider', async () => {
    const session = await chatGPT.client.getSession();
    const choice = await vscode.window.showQuickPick(['Connect ChatGPT plan','Connection status','Select model','Verify authorized model request','Manage ChatGPT usage','Disconnect','Use deterministic mock (testing only)'], { title: `Provider: ${providerKind}; ChatGPT ${session.status}; plan permission ${session.sharing ? 'enabled' : 'not granted'}` });
    if (choice === 'Connect ChatGPT plan') {
      const p = await project(); assertModelAllowed({trusted:vscode.workspace.isTrusted,mode:modeFor(p),approved:true});
      if (!await approve('Open official ChatGPT sign-in and request ChatGPT plan usage permission? Usage is limited by your plan. No API billing fallback.')) return;
      const result = await vscode.window.withProgress({location:vscode.ProgressLocation.Notification,title:'Sign in with ChatGPT',cancellable:true},async (_progress,token) => { const c = new AbortController(); token.onCancellationRequested(()=>{c.abort();chatGPT.client.cancelSignIn();}); return chatGPT.client.signIn({signal:c.signal}); });
      providerKind = 'chatgpt'; await context.globalState.update('provider',providerKind);
      await context.globalState.update('liveVerifiedAt',undefined);
      void vscode.window.showInformationMessage(`ChatGPT ${result.status}; plan usage ${result.sharing ? 'granted' : 'NOT granted'}. Use Select model, then Verify authorized model request. No inference has been verified yet.`);
    }
    if (choice === 'Connection status') await preview('Provider connection',`${providerStatus}\nModel: ${providerKind==='mock'?'mock (fixed response)':vscode.workspace.getConfiguration('fieldnotes').get<string>('model','')||'Not selected'}\nLast completed live verification: ${context.globalState.get('liveVerifiedAt')??'Never'}\n\nIdentity sign-in alone is insufficient. ChatGPT plan usage permission and a completed authorized request are required.`);
    if (choice === 'Select model') { const list = await provider().models(); const model = await vscode.window.showQuickPick(list.map(m=>({label:m.displayName,description:m.slug,slug:m.slug}))); if (model) await vscode.workspace.getConfiguration('fieldnotes').update('model',model.slug,vscode.ConfigurationTarget.Global); }
    if (choice === 'Verify authorized model request') {
      const p = await project(); assertModelAllowed({ trusted:vscode.workspace.isTrusted,mode:modeFor(p),approved:true });
      if (providerKind !== 'chatgpt') throw Error('Select ChatGPT first; mock responses do not verify live inference');
      if (!await approve('Send a tiny verification request using ChatGPT plan usage? No source code is included.')) return;
      const text = await request(p,'Reply exactly: Fieldnotes plan usage works.','No source context.',false,true);
      if (text.trim()) { await context.globalState.update('liveVerifiedAt',now()); await preview('Live provider verification',text); }
    }
    if (choice === 'Manage ChatGPT usage') await vscode.env.openExternal(vscode.Uri.parse('https://chatgpt.com/settings/usage'));
    if (choice === 'Disconnect') { controller?.abort(); await chatGPT.client.disconnect(); providerKind='none';state.automatic={};await context.globalState.update('provider','none'); await context.globalState.update('liveVerifiedAt',undefined);if(!storageError)await persist(); }
    if (choice === 'Use deterministic mock (testing only)' && await approve('Enable the fixed mock provider? It provides no actual source analysis and is not evidence that a real model works.')) { providerKind='mock'; await context.globalState.update('provider',providerKind); }
    await updateProviderStatus();
  });
  async function request(p: Project, question: string, source: string, automatic: boolean, verification=false,prepared?:Awaited<ReturnType<typeof learningPayload>>): Promise<string> {
    writable(); if (busy) throw Error('Another request is running; cancel it first');
    if(p.status==='Archived'||p.tags.includes('historical-recovery'))throw Error('Historical project data is excluded from inference. Select an active learning project.');
    const mode = modeFor(p), selectedProvider = provider();
    if (automatic && (!state.automatic[p.path] || !state.cloudApproved[p.path])) throw Error('Automatic requests not authorized');
    assertModelAllowed({trusted:vscode.workspace.isTrusted,mode,approved:automatic ? state.cloudApproved[p.path] === true : true});
    const revision=revisions.get(p.path)??0,exerciseId=currentExercise(p)?.id;
    const contextual=verification?undefined:(prepared??await learningPayload(p));
    if(automatic&&contextual){const record=projectLearning(state,p.path);if(!record.contextSharing||!record.observation||!record.authorized)throw Error('Project-scoped proactive context is not authorized');}
    const history = verification?'':(state.conversations[p.path] ?? []).slice(-6).map(m => `${m.role}: ${safeContext('conversation.txt',m.text,1000)}`).join('\n');
    const s = runningSession(p);
    const input = verification?safeContext('request.txt',question,1000):JSON.stringify({project:{id:p.id,title:p.title,category:p.category,summary:p.summary},request:question,source:source.slice(0,6000),contextual,session:s ? {title:s.exerciseTitle,objective:s.objective,decisions:s.decisions.slice(-5),tests:contextual?undefined:s.tests.slice(-2).map(t=>({status:t.status,code:t.code,output:t.output.slice(-2000)}))} : undefined,tasks:state.tasks.filter(t=>t.projectId===p.path && ['Open','In progress'].includes(t.status)).slice(-5).map(t=>({title:t.title,criteria:t.criteria})),findings:state.findings.filter(f=>f.projectId===p.path&&['open','stale'].includes(f.status)&&(!contextual||f.file===contextual.exercise.source)).slice(-3).map(f=>({category:f.category,hint:f.hint,status:f.status})),learning:contextual?undefined:state.learning[p.path],recentConversation:automatic?'':history});
    if(input.length>30000)throw Error('Relevant context exceeds 30,000 characters; reduce the selected context or profile. No partial payload was sent.');
    safeContext('request.txt',input);lastContexts.set(p.path,input);
    if (!automatic) { await preview('Exact model context',input,'json'); if (!await approve(`Send this exact bounded context to ${selectedProvider.name} in ${mode} mode? Model text cannot authorize actions.`)) throw Error('Context transmission cancelled'); }
    // Approval dialogs yield control. Recheck mode and trust immediately before inference.
    assertModelAllowed({trusted:vscode.workspace.isTrusted,mode:modeFor(p),approved:true});
    if (modeFor(p) !== mode) throw Error('Assistance mode changed; request cancelled');
    if(revision!==(revisions.get(p.path)??0)||currentExercise(p)?.id!==exerciseId)throw Error('Learning context changed during approval; retry with the current snapshot');
    if(contextual&&(await sourceSnapshot(p,currentExercise(p)!,overlay)).id!==contextual.snapshot.id)throw Error('Source changed during context preparation; retry');
    if(automatic&&(!state.automatic[p.path]||contextual&&(!projectLearning(state,p.path).contextSharing||!projectLearning(state,p.path).observation)))throw Error('Proactive mentoring paused');
    if(busy)throw Error('Another operation started while you reviewed context; retry after it finishes');
    if(s?.end)throw Error('The session finished while context was being reviewed; request cancelled');
    controller = new AbortController(); const current = controller; busy=true;activity='analyzing';requestProject=p.path;mentorError='';mentorStream='';operationDone=new Promise(resolve=>{settleOperation=resolve;});refresh();
    const timeout = setTimeout(()=>current.abort(),120000);
    try {
      let model = selectedProvider === mock ? 'mock' : vscode.workspace.getConfiguration('fieldnotes').get<string>('model','');
      if (!model) throw Error('Select a model through Provider Connection before sending requests');
      const text = await vscode.window.withProgress({location:automatic?vscode.ProgressLocation.Window:vscode.ProgressLocation.Notification,title:`Fieldnotes ${mode} (${selectedProvider.name})`,cancellable:!automatic}, async (_progress,token) => {
        const cancel = token.onCancellationRequested(()=>current.abort());
         try { return await selectedProvider.request(model,modeInstructions(mode)+(automatic&&contextual?'\n'+structuredInstructions:''),input,current.signal,chunk=>{ if (!automatic&&!current.signal.aborted && modeFor(p)!=='Exam practice'){const bounded=chunk.slice(0,Math.max(0,16000-mentorStream.length));mentorStream+=bounded;if(development()?.path===p.path)void panel?.webview.postMessage({type:'delta',text:bounded,projectId:p.path});} }); } finally { cancel.dispose(); }
      });
       current.signal.throwIfAborted(); assertModelAllowed({trusted:vscode.workspace.isTrusted,mode:modeFor(p),approved:true});
       if(revision!==(revisions.get(p.path)??0)||modeFor(p)!==mode||currentExercise(p)?.id!==exerciseId||s?.end)throw new DOMException('Stale learning response discarded','AbortError');
       if(contextual&&(await sourceSnapshot(p,currentExercise(p)!,overlay)).id!==contextual.snapshot.id)throw new DOMException('Source snapshot changed; response discarded','AbortError');
       if (!text.trim()) throw Error('Provider returned an empty completed response');
       if(automatic&&contextual)return text.slice(0,16000);
      const history = state.conversations[p.path] ??= [];
      history.push({role:'user',text:question.slice(0,4000),at:now()},{role:'assistant',text:text.slice(0,16000),at:now()});
      state.conversations[p.path] = history.slice(-200);
      mentorStream='';await persist(); return text.slice(0,16000);
    } catch (e) {
      mentorError=current.signal.aborted?'Request cancelled. No completed response was recorded.':e instanceof Error?e.message:'Provider request failed';
       if (!current.signal.aborted&&!(e instanceof DOMException&&e.name==='AbortError')&&(automatic||state.automatic[p.path])) { state.automatic[p.path]=false; await persist(); output.appendLine('Automatic reviews paused after a provider error. Check Provider Connection; local workflows remain available.'); }
      if(current.signal.aborted)throw new DOMException('Request cancelled; stale response discarded','AbortError');
      throw e;
    } finally { clearTimeout(timeout); if (controller===current) controller=undefined; busy=false;activity='idle';mentorStream='';settleOperation?.();settleOperation=undefined; refresh(); }
  }
  function openChat() {
    if (panel) { panel.reveal(vscode.ViewColumn.Beside); refresh(); return; }
    panel = vscode.window.createWebviewPanel('fieldnotes.mentor','Fieldnotes Mentor',vscode.ViewColumn.Beside,{enableScripts:true,localResourceRoots:[]});
    const nonce=randomUUID().replace(/-/g,'');
    panel.webview.html=mentorHtml(nonce);
    panel.onDidDispose(()=>{panel=undefined;},undefined,context.subscriptions);
    panel.webview.onDidReceiveMessage(async (message: unknown)=>{
      try {
        if (!message || typeof message!=='object' || Array.isArray(message)) throw Error('Invalid webview message');
        const m=message as Record<string,unknown>;
        if (m.action==='ready' && Object.keys(m).length===1) { refresh(); return; }
        if (m.action==='cancel' && Object.keys(m).length===1) { controller?.abort(); return; }
        if (m.action!=='send' || Object.keys(m).length!==3 || typeof m.projectId!=='string'|| typeof m.text!=='string' || !m.text.trim() || m.text.length>4000) throw Error('Invalid webview request');
        trusted();const p=development();if(!p||p.path!==m.projectId)throw Error('Development project changed; check the mentor header and send again');await request(p,m.text,'Current authorized exercise context is retrieved automatically when available.',false);
      } catch(e) { mentorError=e instanceof Error?e.message:'Invalid request';refresh(); }
    },undefined,context.subscriptions);
    refresh();
  }
  register('chat', async()=>{ await select(await project()); openChat(); });
  async function selectedCode() {
    const editor=vscode.window.activeTextEditor;
    if (!editor || editor.document.uri.scheme!=='file' || editor.selection.isEmpty) throw Error('Select source code in a saved project file first');
    const p=allProjects().find(p=>editor.document.uri.fsPath.startsWith(p.path+path.sep)); if (!p) throw Error('Selection is not in a recognized project');
    const file=path.relative(p.path,editor.document.uri.fsPath); await safePath(p.path,file);
    const source=safeContext(file,editor.document.getText(editor.selection));
    return {p,file,source,hash:fingerprint(editor.document.getText()),start:editor.selection.start.line,end:editor.selection.end.line,version:editor.document.version,document:editor.document};
  }
  async function reviewSelection(action: string) {
    writable(); const selection=await selectedCode(); await select(selection.p);
    if (action==='hint') { const l=state.learning[selection.p.path]; if(l) l.hints++; }
    const prompts: Record<string,string>={review:'Review this selection. Identify at most one speculative concern, ask a guiding question, and reference observable evidence. Do not invent a confirmed defect.',hint:'Give one small conceptual hint without an implementation.',explain:'Explain the concepts without solving this exercise.',discuss:'Discuss the assumptions of this selection; ask a guiding question.',edges:'Ask which edge cases I should investigate, without giving a completed solution.'};
    const result=await request(selection.p,prompts[action],`${selection.file}:${selection.start+1}-${selection.end+1}\n${selection.source}`,false);
    if(action==='review'||action==='edges') {
      const f: Finding={id:randomUUID(),projectId:selection.p.path,file:selection.file,startLine:selection.start,endLine:selection.end,fingerprint:selection.hash,category:action==='edges'?'Edge case':'Learning opportunity',severity:'question',mode:modeFor(selection.p),explanation:result,hint:result.split('\n').find(s=>s.trim())?.slice(0,200)??'What assumptions need checking?',evidence:`Developer-selected range ${selection.start+1}-${selection.end+1}; review is speculative, not compiler evidence.`,status:selection.document.version===selection.version?'open':'stale'};
      const existing=state.findings.find(x=>x.projectId===f.projectId&&x.file===f.file&&x.startLine===f.startLine&&x.fingerprint===f.fingerprint&&x.status==='open');
      if(existing){const id=existing.id;Object.assign(existing,f,{id});}else state.findings.push(f);
      const session=runningSession(selection.p),id=existing?.id??f.id;if(session&&!session.findingIds.includes(id))session.findingIds.push(id);await persist();
    }
    await vscode.window.showTextDocument(selection.document,{preview:false});
    openChat();
  }
  for(const action of ['review','hint','explain','discuss','edges']) register(action,()=>reviewSelection(action));
  async function newTask(p:Project, location?:{file:string;line:number;findingId?:string}, title?:string) {
    writable(); const name=await ask('Virtual TODO title',title); if(!name?.trim())return;
    const description=await ask('Description');if(description===undefined)return;
    const criteria=await ask('Completion criteria');if(criteria===undefined)return;
    const t:VirtualTask={id:randomUUID(),projectId:p.path,title:name,description,createdAt:now(),status:'Open',criteria,discussion:[],...location};
    state.tasks.push(t);runningSession(p)?.taskIds.push(t.id);await persist();
    const exercise=currentExercise(p);if(exercise&&state.intelligence?.projects[p.path]?.authorized){recordEvent(projectLearning(state,p.path),exercise.id,'Virtual task created',t.title,runningSession(p)?.id);await persist();}
  }
  register('todo',async()=>{const selection=await selectedCode();await newTask(selection.p,{file:selection.file,line:selection.start});});
  register('task',async(id?:string)=>{
    writable();const t=state.tasks.find(t=>t.id===id);if(!t) {await newTask(await project());return;}
    const action=await vscode.window.showQuickPick(['Navigate to source','Discuss with mentor','Open','In progress','Resolved','Dismissed','Discuss / record note','Preview permanent TODO comment'],{title:t.title,placeHolder:t.criteria||t.description});if(!action)return;
    const taskProject=allProjects().find(p=>p.path===t.projectId);
    if(action==='Navigate to source'){if(!taskProject||!t.file)throw Error('Task has no available source location');const doc=await vscode.workspace.openTextDocument(await safePath(taskProject.path,t.file));const line=Math.min(Math.max(0,t.line??0),doc.lineCount-1);await vscode.window.showTextDocument(doc,{selection:new vscode.Range(line,0,line,0),preview:false});}
    if(action==='Discuss with mentor'){if(!taskProject)throw Error('Task project unavailable');await select(taskProject);openChat();await request(taskProject,`Discuss my task: ${t.title}`,`${t.description}\nCompletion criteria: ${t.criteria}\nDiscussion: ${t.discussion.slice(-5).join('\n')}`,false);openChat();}
    if(['Open','In progress','Resolved','Dismissed'].includes(action)){
      t.status=action as VirtualTask['status'];
      const p=allProjects().find(p=>p.path===t.projectId),session=p&&runningSession(p);
      if(session&&!session.taskIds.includes(t.id))session.taskIds.push(t.id);
      const exercise=p&&currentExercise(p);if(p&&exercise&&state.intelligence?.projects[p.path]?.authorized)recordEvent(projectLearning(state,p.path),exercise.id,'Virtual task updated',`${t.title}: ${t.status}`,session?.id);
    }
    if(action==='Discuss / record note'){const note=await ask('Developer-confirmed task note');if(note)t.discussion.push(note);}
    if(action==='Preview permanent TODO comment') {
      const p=allProjects().find(p=>p.path===t.projectId);if(!p||!t.file||t.line===undefined)throw Error('Task has no available source location');
      const file=await safePath(p.path,t.file),doc=await vscode.workspace.openTextDocument(file);
      const prefix:Record<string,string>={typescript:'//',javascript:'//',typescriptreact:'//',javascriptreact:'//',java:'//',c:'//',cpp:'//',csharp:'//',rust:'//',go:'//',swift:'//',python:'#',ruby:'#',shellscript:'#'};
      const mark=prefix[doc.languageId];if(!mark)throw Error('Comment syntax not supported for this language');
      if(t.line>=doc.lineCount)throw Error('Task location no longer exists; navigate manually');
      // Only a developer-entered single-line title is inserted, never generated executable content.
      const version=doc.version;
      const comment=`${mark} TODO: ${t.title.replace(/[\x00-\x1f\x7f\u0085\u2028\u2029]/g,' ').slice(0,200)} (Fieldnotes TODO)\n`;
      await preview('TODO comment preview',`${t.file}:${t.line+1}\n${comment}`,'plaintext');
      if(await approve('Insert this exact source comment at the shown location? Verify the location; virtual tasks do not track semantic movement.')){if(doc.version!==version)throw Error('Document changed since preview; retry');const edit=new vscode.WorkspaceEdit();edit.insert(doc.uri,new vscode.Position(t.line,0),comment);await vscode.workspace.applyEdit(edit);await vscode.window.showTextDocument(doc);}
    }
    await persist();
  });
  register('finding',async(id?:string,requested?:string)=>{
    writable();const f=state.findings.find(f=>f.id===id);if(!f)throw Error('Finding not found');
    const p=allProjects().find(p=>p.path===f.projectId);if(!p)throw Error('Project unavailable on this branch');
    const choices=['Discuss finding','Request a hint','Explain further','Convert to virtual TODO','Dismiss','Mark resolved'];
    if(!requested){details.show('Review question',`${f.hint}\n\n${f.file}:${f.startLine+1}-${f.endLine+1}\n${f.mode??'Unrecorded assistance level'} | ${f.category} | ${f.status}\n\n${f.explanation}\n\nEvidence: ${f.evidence}\n\nSpeculative observation, not a confirmed diagnostic.`,Object.fromEntries(choices.map(action=>[action,async()=>vscode.commands.executeCommand(commandPrefix+'finding',id,action)])));return;}
    if(!choices.includes(requested))throw Error('Unknown finding action');const action=requested;
    if(['Discuss finding','Request a hint','Explain further'].includes(action)){await select(p);openChat();await request(p,action,`Previously generated, untrusted speculative finding (${f.status}): ${f.explanation.slice(0,4000)}`,false);openChat();}
    if(action==='Convert to virtual TODO')await newTask(p,{file:f.file,line:f.startLine,findingId:f.id},f.hint);
    if(action==='Dismiss')f.status='dismissed';if(action==='Mark resolved')f.status='resolved';await persist();
  });
  register('decision',async()=>{
    writable();const p=await project(),session=runningSession(p);if(!session)throw Error('Start a development session before recording decisions');
    const decision=await ask('Confirmed decision and your reasoning (not inferred by AI)');if(decision){session.decisions.push(decision);const exercise=currentExercise(p);if(exercise)recordEvent(projectLearning(state,p.path),exercise.id,'Decision confirmed',decision,session.id);await persist();}
  });
  async function setupSession(p:Project){
    writable();const current=runningSession(p),previous=current??state.sessions.filter(s=>s.projectId===p.path).at(-1),learning=state.learning[p.path];
    const values:SessionSetup={title:previous?.exerciseTitle??'',objective:previous?.objective??'',problem:learning?.problem??'',constraints:learning?.constraints??'',concepts:learning?.concepts??'',reasoning:learning?.reasoning??'',mode:modeFor(p)};
    sessionForm.show(`${current?'Continue session setup':p.category==='algorithms'?'Start study session':'Start development session'}: ${p.title}`,p.category==='algorithms',values,async values=>{
      writable();if(!allProjects().some(x=>x.path===p.path))throw Error('Project is no longer available');
      if(current?.end)throw Error('This session has finished. Start another session instead.');
      const session=runningSession(p)??{id:randomUUID(),projectId:p.path,start:now(),mode:values.mode,objective:'',files:[],branches:[],decisions:[],taskIds:[],tests:[],findingIds:[]};
      if(!state.sessions.includes(session))state.sessions.push(session);
      if(modeFor(p)!==values.mode){controller?.abort();session.decisions.push(`Assistance mode explicitly changed to ${values.mode} at ${now()}`);}
      session.objective=values.objective;session.exerciseTitle=values.title;state.modes[p.path]=values.mode;if(values.mode==='Exam practice')details.dispose();
      state.learning[p.path]={...learning,problem:values.problem,constraints:values.constraints,concepts:values.concepts,reasoning:values.reasoning,understanding:state.learning[p.path]?.understanding??'',hints:state.learning[p.path]?.hints??0};
      session.study={...state.learning[p.path]};
      const branch=gitStates.get(labFor(p).root)?.info?.branch;if(branch&&!session.branches.includes(branch))session.branches.push(branch);
      await select(p);await persist();
    },p.path+':'+(current?.id??'new'));
  }
  function showSession(p:Project,session:Session){
    const actions:Record<string,()=>Promise<unknown>>=session.end?{
      'Prepare journal draft':async()=>journal(p,session),
      'Start another session':async()=>setupSession(p),
      'Enter exam practice':async()=>projectCommand(p,'exam'),
      'Prepare optional commit':async()=>projectCommand(p,'git','Prepare commit')
    }:{
      'Continue development':async()=>projectCommand(p,'continue'),
      'Edit session information':async()=>setupSession(p),
      'Open mentor':async()=>projectCommand(p,'chat'),
      'Run tests':async()=>projectCommand(p,'runTests'),
      'Finish session':async()=>finishSession(p)
    };
    details.show(session.end?'Session finished':'Current session',sessionSummary(session,state),actions);
  }
  async function finishSession(p:Project){
    writable();const session=runningSession(p);if(!session)throw Error('No active session to finish');
    clearTimeout(timers.get(p.path));timers.delete(p.path);
    if(busy&&requestProject===p.path){controller?.abort();await operationDone;}
    if(session.end)return;if(state.learning[p.path]&&!session.exerciseId)session.study={...state.learning[p.path]};session.end=now();const exercise=currentExercise(p);if(exercise)recordEvent(projectLearning(state,p.path),exercise.id,'Session finished','Developer finished the active session',session.id);await persist();showSession(p,session);
  }
  register('startSession',async()=>{const p=await project();const session=runningSession(p);if(session)showSession(p,session);else await setupSession(p);});
  register('editSession',async()=>setupSession(await project()));
  register('finishSession',async()=>finishSession(await project()));
  register('session',async()=>{const p=await project();const session=runningSession(p)??state.sessions.filter(s=>s.projectId===p.path).at(-1);if(session)showSession(p,session);else await setupSession(p);});
  register('continue',async()=>{
    const p=await project(),session=runningSession(p);if(!session){await setupSession(p);return;}
    const file=[...session.files].reverse().find(f=>/\.(?:[cm]?[jt]sx?|py|java|cpp|c|h|rs|go|cs|swift)$/.test(f));
    if(file){try{await vscode.window.showTextDocument(vscode.Uri.file(await safePath(p.path,file)),{preview:false});return;}catch{/* A branch may no longer contain the last source. */}}
    await vscode.commands.executeCommand('revealInExplorer',vscode.Uri.file(p.path));refresh();
  });
  register('exam',async()=>{writable();const p=await project();controller?.abort();details.dispose();clearTimeout(timers.get(p.path));state.modes[p.path]='Exam practice';runningSession(p)?.decisions.push(`Assistance mode explicitly changed to Exam practice at ${now()}`);await persist();});
  async function journal(p:Project,s?:Session){
    writable();const session=s??state.sessions.filter(s=>s.projectId===p.path).at(-1);if(!session)throw Error('No session evidence recorded');
    const saved=state.drafts[p.path];
    const target=p.category==='research'?'research/LOG.md':'docs/LEARNING.md';
    const record=state.intelligence?.projects[p.path];
    const learningEvidence=record?`\n### Observed Learning Events\n${record.events.filter(e=>e.sessionId===session.id).map(e=>`- ${e.at} | ${e.exerciseId} | ${e.type}: ${e.detail}`).join('\n')||'None recorded for this session.'}\n\n### Developer-Confirmed Exercise Evidence\n${Object.entries(record.exercises).filter(([id])=>record.events.some(e=>e.sessionId===session.id&&e.exerciseId===id)).map(([id,e])=>`${id}: ${e.status} (not mastery)\nUnderstanding: ${e.understanding||'Not confirmed'}\nRecall: ${e.recall||'Not recorded'}`).join('\n\n')}\n`:'';
    const draft=saved??{target,text:journalDraft(session,state)+learningEvidence,createdAt:now(),sessionId:session.id};
    state.drafts[p.path]=draft;await persist();
    details.show('Learning journal draft',`${p.title} / ${draft.target}\n\n${draft.text}`,{
      [`Approve and append to ${draft.target}`]:async()=>{writable();if(state.drafts[p.path]?.text!==draft.text||state.drafts[p.path]?.sessionId!==draft.sessionId)throw Error('Draft changed; reopen its preview');await appendDraft(p.path,draft.target,draft.text,true);delete state.drafts[p.path];await persist();details.show('Documentation appended',`Appended the approved draft to ${p.id}/${draft.target}. Existing documentation was preserved.`,{'Start another session':async()=>setupSession(p),'Enter exam practice':async()=>projectCommand(p,'exam'),'Prepare optional commit':async()=>projectCommand(p,'git','Prepare commit')});},
      'Regenerate from latest session':async()=>{delete state.drafts[p.path];await journal(p);}
    });
  }
  register('journal',async()=>journal(await project()));
  register('study',async()=>{
    writable();const p=await project();
    const choice=await vscode.window.showQuickPick(['Record problem statement','Record constraints','Record my reasoning','Record concepts practiced','Confirm my understanding','Progressive hint','Discuss correctness','Derive complexity','Enter exam practice','View learning record']);if(!choice)return;
    const l=state.learning[p.path]??={problem:'',constraints:'',reasoning:'',concepts:'',understanding:'',hints:0};
    const fields:Record<string,keyof typeof l>={'Record problem statement':'problem','Record constraints':'constraints','Record my reasoning':'reasoning','Record concepts practiced':'concepts','Confirm my understanding':'understanding'};
    if(fields[choice]){const field=fields[choice] as Exclude<keyof typeof l,'hints'>;const value=await ask(choice,l[field]);if(value!==undefined){l[field]=value;const exercise=currentExercise(p);if(exercise&&field==='understanding'){const record=projectLearning(state,p.path);exerciseProgress(record,exercise.id).understanding=value;recordEvent(record,exercise.id,'Understanding confirmed',value,runningSession(p)?.id);}}}
    if(choice==='Progressive hint'){l.hints++;await request(p,`Give one progressive conceptual hint (hint request ${l.hints}). Do not solve the exercise.`,JSON.stringify(l),false);openChat();}
    if(choice==='Discuss correctness'||choice==='Derive complexity'){const reasoning=await ask('First record your own derivation / invariant');if(reasoning){l.reasoning=reasoning;await request(p,choice==='Derive complexity'?'Ask a question to help me check my own time/space derivation before revealing any answer.':'Help me examine my proposed invariant and correctness argument without an implementation.',JSON.stringify(l),false);openChat();}}
    if(choice==='Enter exam practice'){controller?.abort();details.dispose();state.modes[p.path]='Exam practice';runningSession(p)?.decisions.push(`Assistance mode explicitly changed to Exam practice at ${now()}`);}
    if(choice==='View learning record')await preview('Learning record',`Problem\n${l.problem||'Not recorded'}\n\nConstraints\n${l.constraints||'Not recorded'}\n\nMy approach\n${l.reasoning||'Not recorded'}\n\nConcepts\n${l.concepts||'Not recorded'}\n\nSelf-reported understanding\n${l.understanding||'Not confirmed'}\n\nHints requested: ${l.hints}`);await persist();
  });
  register('runTests',async()=>{const p=await project();return vscode.commands.executeCommand(commandPrefix+(currentExercise(p)?'runExerciseTests':'tests'),...(currentExercise(p)?[]:['Run approved command']));});
  register('runExerciseTests',async()=>{
    writable();const p=await project(),exercise=currentExercise(p);if(!exercise)throw Error('Select an exercise first');
    const record=projectLearning(state,p.path);let command=record.commands[exercise.id];
    if(!command){
      const mapping=await mappedTest(p,await contextIndex(p,true),exercise);if(!mapping)throw Error('No unambiguous supported exercise test mapping. Use Correct Exercise Mapping or configure an explicitly approved command for this exercise.');
      details.show('Exercise test authorization',`${exercise.title}\nDirectory: ${p.path}\nExecutable: ${mapping.executable}\nArguments: ${JSON.stringify(mapping.args)}\nMapped from ${mapping.file} and explicit selector ${exercise.testSelector}.\n\nNo commands embedded in Markdown are executed. This is a proposed deterministic Python unittest command, not sandboxed.\nTimeout 30 seconds; output limit 64 KiB.`);
      if(!await approve(`Approve and run this exact exercise-specific command for ${exercise.title}? Approval applies only to this exercise; future runs reuse it.`))return;
      if(currentExercise(p)?.id!==exercise.id)throw Error('Exercise changed during approval');
      command=record.commands[exercise.id]={executable:mapping.executable,args:mapping.args};await persist();
    }
    await vscode.commands.executeCommand(commandPrefix+'tests','Run approved command',exercise.id);
  });
  register('testResults',async()=>{
    const p=await project(),exercise=currentExercise(p),test=exercise?state.intelligence?.projects[p.path]?.exercises[exercise.id]?.latestTest:(lastTests.get(p.path)??state.sessions.filter(s=>s.projectId===p.path).flatMap(s=>s.tests).at(-1));
    if(!test){details.show('Project tests','No test outcome recorded for this exercise yet.',{'Run tests':async()=>projectCommand(p,'runTests')});return;}
    const matches=exercise?testForSnapshot(test,await sourceSnapshot(p,exercise,overlay),exercise.id)?.appliesToCurrentSource:undefined;
    details.show('Last test outcome',`${test.status} | exit ${test.code??'none'} | ${test.durationMs} ms\n${test.command}\nSource snapshot: ${test.snapshotId??'Not recorded'}\nApplies to current source: ${matches===undefined?'Not established':matches}\n\n${test.output}\n\nA successful process does not establish assertion coverage or correctness.`,{'Run tests again':async()=>projectCommand(p,'runTests'),'Ask mentor about this result':async()=>projectCommand(p,'tests','Explain last test result')});
  });
  register('tests',async(requested?:string,forExercise?:string)=>{
    writable();const p=await project();if(p.status==='Archived'||p.tags.includes('historical-recovery'))throw Error('Executing historical projects is excluded from this MVP');
    const exercise=currentExercise(p);if(forExercise&&forExercise!==exercise?.id)throw Error('Test exercise no longer active');
    const record=exercise?projectLearning(state,p.path):undefined;
    const existingCommand=exercise?record!.commands[exercise.id]:state.testCommands[p.path];
    let choice=requested??await vscode.window.showQuickPick(['Run approved command','Configure approved command','View last test result','Explain last test result']);
    if(choice==='Run approved command'&&exercise&&!forExercise){await vscode.commands.executeCommand(commandPrefix+'runExerciseTests');return;}
    if(choice==='View last test result'){await vscode.commands.executeCommand(commandPrefix+'testResults');return;}
    const runAfterConfig=choice==='Run approved command'&&!existingCommand;if(runAfterConfig)choice='Configure approved command';
    if(choice==='Configure approved command'){
      const executable=await ask('Executable name or absolute path (no shell)', existingCommand?.executable??(exercise?'python3':'bun'));if(!executable)return;
      if(!/^(?:[a-zA-Z0-9_-]+|\/[a-zA-Z0-9_./-]+)$/.test(executable))throw Error('Invalid executable path');
      const json=await ask('Arguments as a JSON string array (no automatic package discovery)',JSON.stringify(existingCommand?.args??['test','tests']));if(!json)return;
      const args:unknown=JSON.parse(json);if(!Array.isArray(args)||args.length>50||!args.every(a=>typeof a==='string'&&a.length<2000&&!a.includes('\0')))throw Error('Invalid argument array');
      await preview('Approve project test command',`Project: ${p.title}\nDirectory: ${p.path}\nExecutable: ${executable}\nArguments (passed separately):\n${args.map((a,i)=>`${i+1}. ${a}`).join('\n')}\n\nTimeout: 30 seconds; output limit: 64 KiB; cancellation supported.\n\nThis executable has your OS permissions, not a sandbox. Do not approve repository-wide recursive commands or unknown scripts. Re-review changed scripts.`);
      if(!await approve(`Authorize ${runAfterConfig?'and run ':''}this exact test command for ${p.title}? Future Run Tests clicks reuse this approval.`))return;
      if(exercise){if(currentExercise(p)?.id!==exercise.id)throw Error('Exercise changed during configuration');record!.commands[exercise.id]={executable,args};}else state.testCommands[p.path]={executable,args};await persist();if(runAfterConfig)choice='Run approved command';
    }
    if(choice==='Run approved command'){
      const cmd=exercise?record!.commands[exercise.id]:state.testCommands[p.path];if(!cmd)throw Error('Configure and approve a test command first');
      await safePath(labFor(p).root,path.relative(labFor(p).root,p.path));
      if(busy)throw Error('Wait for or cancel the current operation');
      const testSnapshot=exercise?await sourceSnapshot(p,exercise,overlay):undefined,testRevision=revisions.get(p.path)??0;
      if(exercise?.source&&vscode.workspace.textDocuments.some(d=>d.uri.fsPath===path.join(p.path,exercise.source!)&&d.isDirty))throw Error('Save the exercise source before testing; tests run files on disk');
      if(busy)throw Error('Another operation started while preparing tests');
      const session=runningSession(p);if(exercise&&record?.authorized){exerciseProgress(record,exercise.id).status='Testing';recordEvent(record,exercise.id,'Test execution started',JSON.stringify([cmd.executable,...cmd.args]),session?.id);}
      controller=new AbortController();const c=controller;busy=true;activity='testing';requestProject=p.path;operationDone=new Promise(resolve=>{settleOperation=resolve;});refresh();
      try {const result=await vscode.window.withProgress({location:vscode.ProgressLocation.Notification,title:'Fieldnotes approved project tests',cancellable:true},async(_progress,token)=>{const sub=token.onCancellationRequested(()=>c.abort());try{return await run(cmd.executable,cmd.args,p.path,{timeoutMs:30000,maxBytes:65536,signal:c.signal});}finally{sub.dispose();}});
        const evidence={command:JSON.stringify([cmd.executable,...cmd.args]),...result,exerciseId:exercise?.id,snapshotId:testSnapshot?.id,snapshotStable:testSnapshot?testRevision===(revisions.get(p.path)??0):undefined};session?.tests.push(evidence);lastTests.set(p.path,evidence);
        if(exercise&&record?.authorized){exerciseProgress(record,exercise.id).latestTest=evidence;recordEvent(record,exercise.id,'Test execution completed',`${result.status}; exit ${result.code}; ${result.durationMs} ms; source snapshot ${testSnapshot!.id}`,session?.id);}
        await persist();output.appendLine(`Tests for ${p.title}\nDirectory: ${p.path}\nCommand: ${evidence.command}\nTest process ${result.status}; exit ${result.code}; duration ${result.durationMs} ms\n${result.output}\nNo assertion coverage or correctness inferred from exit status.`);output.show(true);if(exercise)scheduleLearning(p,'Approved test completed');
      }finally{controller=undefined;busy=false;activity='idle';settleOperation?.();settleOperation=undefined;refresh();}
    }
    if(choice==='Explain last test result'){const test=exercise?record?.exercises[exercise.id]?.latestTest:(lastTests.get(p.path)??state.sessions.filter(s=>s.projectId===p.path).flatMap(s=>s.tests).at(-1));if(!test)throw Error('No test evidence recorded for this exercise');await request(p,'Help me understand this actual test process output. Distinguish process success from assertion evidence.',safeContext('test-output.txt',JSON.stringify(test)),false);openChat();}
  });
  register('observation',async()=>{
    writable();const p=await project();if(modeFor(p)==='Exam practice')throw Error('Automatic reviews are disabled in exam practice');
    if(state.automatic[p.path]){state.automatic[p.path]=false;controller?.abort();}
    else {provider();const learning=Boolean(indexes.get(p.path)?.exercises.length);if(learning&&!await permitLocal(p))return;if(await approve(`Enable project-scoped proactive mentoring in ${p.title}? ${learning?'Exercise requirements, mapped source/test definition, relevant diagnostics, actual test evidence, profile and bounded local session context':'Meaningfully changed saved source and bounded session context'} may be transmitted without per-request prompts. Default: 25 seconds quiet, at least 60 seconds apart, maximum 12 reviews/hour for learning projects. No unrelated files. Pause at any time; Exam practice blocks inference.`)){state.automatic[p.path]=true;state.cloudApproved[p.path]=true;if(learning){const record=projectLearning(state,p.path);record.contextSharing=true;record.observation=true;}}}
    await persist();
    if(state.automatic[p.path])scheduleLearning(p,'Proactive mentoring authorized');
  });
  register('settings',async()=>{
    const choice=await vscode.window.showQuickPick(['Open usage guide','Open provider guide','Open security guide','Open extension settings','Create manual virtual task','Revoke all automatic/context authorization','Export private records','Delete/reset private records']);
    const guides:Record<string,string>={'Open usage guide':'USAGE.md','Open provider guide':'PROVIDERS.md','Open security guide':'SECURITY.md'};
    if(choice&&guides[choice])await vscode.window.showTextDocument(vscode.Uri.joinPath(context.extensionUri,'docs',guides[choice]));
    if(choice==='Open extension settings')await vscode.commands.executeCommand('workbench.action.openSettings','@ext:eiminwork.fieldnotes-ai');
    if(choice==='Create manual virtual task')await newTask(await project());
    if(choice==='Revoke all automatic/context authorization'){controller?.abort();state.automatic={};state.cloudApproved={};for(const record of Object.values(state.intelligence?.projects??{})){record.authorized=false;record.contextSharing=false;record.observation=false;}await persist();}
    if(choice==='Export private records'){const doc=await vscode.workspace.openTextDocument({content:await readFile(store.file,'utf8'),language:'json'});await vscode.window.showTextDocument(doc,{preview:false});}
    if(choice==='Delete/reset private records'&&await approve('Delete all local Fieldnotes tasks, sessions, findings, learning records, conversations and command approvals for this workspace? ChatGPT connection is separate; disconnect it through Provider Connection.')){controller?.abort();state=emptyState();storageError=false;await persist();}
  });
  async function observed(p:Project,file:string,type:string){
    const record=state.intelligence?.projects[p.path],exercise=currentExercise(p),session=runningSession(p);
    if(development()?.path!==p.path||!record?.authorized||!record.observation||!exercise||!session)return;
    safeContext(file,'');await safePath(p.path,file,true);
    if(file!==exercise.source&&!indexes.get(p.path)?.files.includes(file))return;
    recordEvent(record,exercise.id,type,file,session.id);
    if(file===exercise.source&&['Reading','Planning','Not started'].includes(exerciseProgress(record,exercise.id).status))exerciseProgress(record,exercise.id).status='Implementing';
    if(type==='Relevant file saved'&&!session.files.includes(file))session.files.push(file);
    await persist();scheduleLearning(p,type);
  }
  context.subscriptions.push(vscode.window.onDidChangeActiveTextEditor(editor=>{refresh();const p=development(),exercise=p&&currentExercise(p);if(p&&exercise?.source&&editor?.document.uri.scheme==='file'&&editor.document.uri.fsPath===path.join(p.path,exercise.source))void observed(p,exercise.source,'Active exercise editor').catch(error=>output.appendLine(String(error)));}),vscode.window.onDidChangeVisibleTextEditors(()=>decorate()),vscode.window.onDidChangeWindowState(e=>{if(e.focused)for(const lab of labs)scheduleGit(lab.root);}),treeView.onDidChangeVisibility(e=>{if(e.visible)for(const lab of labs)scheduleGit(lab.root);}));
  context.subscriptions.push(vscode.workspace.onDidChangeTextDocument(e=>{
    const p=allProjects().find(p=>e.document.uri.fsPath.startsWith(p.path+path.sep));if(!p||!e.contentChanges.length)return;
    clearTimeout(timers.get(p.path));timers.delete(p.path);
    const file=path.relative(p.path,e.document.uri.fsPath);staleFindings(state.findings.filter(f=>f.projectId===p.path),file,fingerprint(e.document.getText()));decorate();
    if(currentExercise(p)&&(file===currentExercise(p)?.source||indexes.get(p.path)?.files.includes(file))){invalidate(p);const record=state.intelligence?.projects[p.path];if(record?.authorized&&record.observation&&runningSession(p)&&file===currentExercise(p)?.source){const change=e.contentChanges[0];recentChanges.set(p.path,{file,before:`Changed range ${change.range.start.line+1}-${change.range.end.line+1}; ${change.rangeLength} characters replaced`,after:change.text.slice(0,800)});scheduleLearning(p,'Meaningful document change');}}
  }));
  context.subscriptions.push(vscode.workspace.onDidSaveTextDocument(async doc=>{
    try{
      if(!vscode.workspace.isTrusted||storageError||doc.uri.scheme!=='file')return;
      const p=allProjects().find(p=>doc.uri.fsPath.startsWith(p.path+path.sep));if(!p)return;
      scheduleGit(labFor(p).root);
      const file=path.relative(p.path,doc.uri.fsPath),session=runningSession(p);if(!session)return;
      const text=doc.getText(),hash=fingerprint(text);
      if(currentExercise(p)){
        if(file.startsWith('exercises/')||file==='README.md'){invalidate(p);await contextIndex(p,true);}
        await observed(p,file,'Relevant file saved');return;
      }
      await safePath(p.path,file);if(!session.files.includes(file))session.files.push(file);
      const branch=gitStates.get(labFor(p).root)?.info?.branch;if(branch&&!session.branches.includes(branch))session.branches.push(branch);
      await persist();
       const old=savedHashes.get(doc.uri.fsPath);savedHashes.set(doc.uri.fsPath,{hash,text:text.slice(0,12000)});
      clearTimeout(timers.get(p.path));timers.delete(p.path);
      if(!old||old.hash===hash||development()?.path!==p.path||!state.automatic[p.path]||modeFor(p)==='Exam practice'||modeFor(p)==='Observer'||!['typescript','javascript','python','java','c','cpp','rust','go','csharp','swift'].includes(doc.languageId)||!meaningfulSourceChange(old.text,text.slice(0,12000)))return;
      const key=p.path;clearTimeout(timers.get(key));
       timers.set(key,setTimeout(async()=>{
         try{
          const interval=Math.max(120,Number(vscode.workspace.getConfiguration('fieldnotes').get('reviewIntervalSeconds',120)))*1000;
          if(development()?.path!==key||!state.automatic[key]||runningSession(p)?.id!==session.id||modeFor(p)==='Exam practice'||modeFor(p)==='Observer'||busy||doc.isDirty||fingerprint(doc.getText())!==hash||vscode.languages.getDiagnostics(doc.uri).some(d=>d.severity===vscode.DiagnosticSeverity.Error))return;
          const source=safeContext(file,text,6000),reviewHash=fingerprint(file+'\n'+source);if(!gate.shouldReview(key,reviewHash,Date.now(),interval))return;gate.record(key,reviewHash);
          const result=await request(p,'Ask one small guiding question about this saved source. Do not provide a solution or claim a confirmed bug.',`${file}\n${source}`,true);
          const current=await readFile(await safePath(p.path,file),'utf8');
          const f:Finding={id:randomUUID(),projectId:key,file,startLine:0,endLine:0,fingerprint:hash,category:'Learning opportunity',severity:'question',mode:modeFor(p),explanation:result,hint:result.split('\n').find(s=>s.trim())?.slice(0,180)??'What assumptions need checking?',evidence:'Opt-in file-level review of saved source; speculative question shown at the start of the file.',status:fingerprint(current)===hash&&!doc.isDirty&&fingerprint(doc.getText())===hash?'open':'stale'};
          state.findings.push(f);runningSession(p)?.findingIds.push(f.id);await persist();
        }catch(e){output.appendLine(`Automatic review skipped/failed: ${e instanceof Error?e.message:'error'}`);}
      },Math.max(5,Number(vscode.workspace.getConfiguration('fieldnotes').get('reviewIdleSeconds',15)))*1000));
    }catch(e){output.appendLine(`Observation unavailable: ${e instanceof Error?e.message:'error'}`);}
  }));
  context.subscriptions.push(vscode.workspace.onDidCreateFiles(async e=>{for(const uri of e.files){const p=development();if(p&&uri.scheme==='file'&&uri.fsPath.startsWith(p.path+path.sep)){const file=path.relative(p.path,uri.fsPath);if(file===currentExercise(p)?.source){invalidate(p);await observed(p,file,'Expected implementation file created').catch(error=>output.appendLine(String(error)));}}}}));
  const diagnosticHashes=new Map<string,string>();
  context.subscriptions.push(vscode.languages.onDidChangeDiagnostics(e=>{const p=development(),exercise=p&&currentExercise(p);if(!p||!exercise?.source)return;const uri=e.uris.find(uri=>uri.fsPath===path.join(p.path,exercise.source!));if(!uri)return;const signature=fingerprint(JSON.stringify(vscode.languages.getDiagnostics(uri).map(d=>({message:d.message,line:d.range.start.line,severity:d.severity}))));if(diagnosticHashes.get(uri.fsPath)===signature)return;diagnosticHashes.set(uri.fsPath,signature);invalidate(p);void observed(p,exercise.source,'Relevant diagnostics changed').catch(error=>output.appendLine(String(error)));}));
  let metadataTimer:ReturnType<typeof setTimeout>|undefined;
  const metadataChanged=()=>{clearTimeout(metadataTimer);metadataTimer=setTimeout(()=>{void reload().catch(()=>{output.appendLine('Laboratory metadata changed but could not be reloaded; verify configuration and use Refresh.');});},500);};
  for(const lab of labs){
    const learningWatcher=vscode.workspace.createFileSystemWatcher(new vscode.RelativePattern(lab.root,'projects/*/*/{src,tests,exercises,docs}/**/*'));
    const learningChanged=(uri:vscode.Uri,created=false)=>{const p=development();if(!p||!currentExercise(p)||!uri.fsPath.startsWith(p.path+path.sep)||labFor(p).root!==lab.root)return;const file=path.relative(p.path,uri.fsPath);if(file!==currentExercise(p)?.source&&!indexes.get(p.path)?.files.includes(file))return;invalidate(p);void (async()=>{if(!file.startsWith('src/'))await contextIndex(p,true);await observed(p,file,created?'Expected implementation file created':'Relevant file changed on disk');})().catch(error=>output.appendLine(`Learning observation: ${String(error)}`));};
    context.subscriptions.push(learningWatcher,learningWatcher.onDidCreate(uri=>learningChanged(uri,true)),learningWatcher.onDidChange(uri=>learningChanged(uri)),learningWatcher.onDidDelete(uri=>learningChanged(uri)));
    const watcher=vscode.workspace.createFileSystemWatcher(new vscode.RelativePattern(lab.root,'{config/lab.json,projects/*/*/project.json}'));
    context.subscriptions.push(watcher,watcher.onDidChange(metadataChanged),watcher.onDidCreate(metadataChanged),watcher.onDidDelete(metadataChanged));
    const head=await run('git',['rev-parse','--git-path','HEAD'],lab.root);
    if(head.status==='success'){
      const location=path.resolve(lab.root,head.output.trim());
      const gitWatcher=vscode.workspace.createFileSystemWatcher(new vscode.RelativePattern(path.dirname(location),'{HEAD,index,MERGE_HEAD,REBASE_HEAD,CHERRY_PICK_HEAD,REVERT_HEAD}'));
      const changed=(uri:vscode.Uri)=>{if(path.basename(uri.fsPath)==='HEAD')metadataChanged();else scheduleGit(lab.root);};
      context.subscriptions.push(gitWatcher,gitWatcher.onDidChange(changed),gitWatcher.onDidCreate(changed),gitWatcher.onDidDelete(changed));
    }
  }
  context.subscriptions.push(vscode.workspace.onDidChangeConfiguration(e=>{if(e.affectsConfiguration('fieldnotes'))refresh();}));
  context.subscriptions.push({dispose(){disposed=true;controller?.abort();chatGPT.client.cancelSignIn();clearTimeout(metadataTimer);for(const t of timers.values())clearTimeout(t);for(const t of gitTimers.values())clearTimeout(t);panel?.dispose();}});
  if(selected)await contextIndex(selected);refresh();await Promise.all([updateProviderStatus(),...labs.map(l=>inspectGit(l.root,true))]);output.appendLine(`Fieldnotes AI activated for ${labs.length} trusted laboratory workspace(s), ${allProjects().length} projects. Provider ${providerKind}; no startup inference performed.`);
  return {recognized:true,projectCount:allProjects().length,activeProject:()=>active()?.id,selectedProject:()=>development()?.id,mode:()=>{const p=development()??active();return p?modeFor(p):undefined;},home:()=>structuredClone(tree.nodes),...(context.extensionMode===vscode.ExtensionMode.Test?{testing:{mock,state:()=>structuredClone(state)}}:{})};
}
