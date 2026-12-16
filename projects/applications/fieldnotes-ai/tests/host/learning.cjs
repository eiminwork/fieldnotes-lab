const vscode=require('vscode');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const command=(name,...args)=>vscode.commands.executeCommand('fieldnotes.'+name,...args);

exports.restore=async function(api){
  assert.equal(api.selectedProject(),'python-fundamentals');assert.equal(api.mode(),'Exam practice');
  const home=()=>api.home()[0].children,row=label=>home().find(n=>n.label===label);
  assert.equal(row('Current exercise').description,'Numeric Conversions');assert.equal(row('Exercise progress').description,'Reading');
  const count=api.testing?.state().sessions.length;
  const pick=vscode.window.showQuickPick;
  try{Reflect.set(vscode.window,'showQuickPick',async items=>(await items).find(item=>item==='Keep current branch'));await command('startLearning');}finally{Reflect.set(vscode.window,'showQuickPick',pick);}
  assert.equal(row('Current exercise').description,'Numeric Conversions');if(count!==undefined)assert.equal(api.testing.state().sessions.length,count);
  assert.equal(row('Observation').description,'Exam practice');
  if(api.testing)assert.equal(api.testing.state().intelligence.profile.style,'Progressive conceptual hints; synthetic saved preference.');
  fs.writeFileSync(path.join(process.env.FIELDNOTES_HOST_ROOT,'restore-success'),'Restored current exercise, session, profile and mode');
  console.log('FIELDNOTES 0.2.0 RESTORE HOST: selected project, current exercise, active session and Exam practice survive a full host restart without duplicate session records.');
};

exports.run=async function(api){
  const root=process.env.FIELDNOTES_HOST_ROOT,project=path.join(root,'projects/programming-languages/python-fundamentals');
  const original={pick:vscode.window.showQuickPick,input:vscode.window.showInputBox,warning:vscode.window.showWarningMessage,error:vscode.window.showErrorMessage,panel:vscode.window.createWebviewPanel,show:vscode.window.showTextDocument};
  const picks=[],inputs=[],errors=[],panels=new Map();let warnings=0,shown=0;
  const home=()=>api.home()[0].children,row=label=>home().find(n=>n.label===label);
  const content=()=>panels.get('fieldnotes.details').messages.filter(m=>m.type==='content').at(-1);
  const action=async label=>{const b=panels.get('fieldnotes.details'),c=content();assert.ok(c.actions.includes(label),label);await b.receive({action:label,revision:c.revision});};
  const edit=async(doc,text)=>{const change=new vscode.WorkspaceEdit();change.insert(doc.uri,doc.positionAt(doc.getText().length),text);assert.ok(await vscode.workspace.applyEdit(change));};
  try{
    Reflect.set(vscode.window,'showQuickPick',async items=>{assert.ok(picks.length,'Unexpected learning picker');const desired=picks.shift();const found=(await items).find(x=>(typeof x==='string'?x:x.label)===desired);assert.ok(found,'Missing '+desired);return found;});
    Reflect.set(vscode.window,'showInputBox',async()=>{assert.ok(inputs.length,'Unexpected learning input');return inputs.shift();});
    Reflect.set(vscode.window,'showWarningMessage',async()=>{warnings++;return 'Approve';});
    Reflect.set(vscode.window,'showErrorMessage',async message=>{errors.push(message);});
    Reflect.set(vscode.window,'showTextDocument',function(...args){shown++;return original.show.apply(this,args);});
    Reflect.set(vscode.window,'createWebviewPanel',function(...args){const panel=original.panel.apply(this,args),b={panel,messages:[],receive:undefined};panels.set(args[0],b);const post=panel.webview.postMessage,receive=panel.webview.onDidReceiveMessage;Reflect.set(panel.webview,'postMessage',function(m){b.messages.push(m);return post.call(this,m);});Reflect.set(panel.webview,'onDidReceiveMessage',function(fn,...rest){b.receive=fn;return receive.call(this,fn,...rest);});return panel;});
    const before=shown;await command('activateProject',project);assert.equal(shown,before);assert.ok(home().some(n=>n.label==='Start Learning'));
    picks.push('Keep current branch');await command('startLearning');assert.equal(row('Current exercise').description,'Variables And Expressions');assert.equal(row('Exercise progress').description,'Reading');assert.ok(content().text.includes('Explain a named value'));assert.ok(content().text.includes('Print only requested results'));const approvals=warnings;
    const sessions=api.testing?.state().sessions.length;await command('startLearning');assert.equal(warnings,approvals);if(sessions!==undefined)assert.equal(api.testing.state().sessions.length,sessions);
    const file=vscode.Uri.file(path.join(project,'src/variables.py'));await vscode.workspace.fs.writeFile(file,Buffer.from('# independently written synthetic placeholder, not a solution\n'));const doc=await vscode.workspace.openTextDocument(file);await vscode.window.showTextDocument(doc);await edit(doc,'# changed by synthetic learner\n');await doc.save();await wait(1000);assert.equal(row('Exercise progress').description,'Implementing');
    const unrelated=await vscode.workspace.openTextDocument(path.join(root,'projects/algorithms/other/src/main.ts'));await vscode.window.showTextDocument(unrelated);assert.equal(row('Current exercise').description,'Variables And Expressions');
    await command('chat');let mentor=panels.get('fieldnotes.mentor');await mentor.receive({action:'send',projectId:project,text:'What am I supposed to do?'});
    await command('inspectContext');let request=JSON.parse(content().text.split('Last exact request (not a new transmission)\n')[1]);assert.equal(request.contextual.exercise.id,'exercises/INTRO.md#1');assert.ok(request.contextual.exercise.requirements.includes('Explain a named value'));assert.ok(request.contextual.snapshot.files[0].text.includes('synthetic placeholder'));assert.ok(request.contextual.profile.languages.includes('JavaScript'));assert.ok(!JSON.stringify(request).includes('DO_NOT_TRANSMIT'));assert.ok(!JSON.stringify(request).includes('export const other'));
    const initialWarnings=warnings;await command('runExerciseTests');assert.equal(warnings,initialWarnings+1);assert.ok(row('Last test').description.includes('success'));await command('runExerciseTests');assert.equal(warnings,initialWarnings+1);
    await command('chat');mentor=panels.get('fieldnotes.mentor');await mentor.receive({action:'send',projectId:project,text:'Why did my test fail?'});await command('inspectContext');request=JSON.parse(content().text.split('Last exact request (not a new transmission)\n')[1]);assert.equal(request.contextual.test.status,'success');assert.equal(request.contextual.test.appliesToCurrentSource,true);assert.ok(request.contextual.test.output.includes('OK'));
    await edit(doc,'# further independent change\n');await doc.save();await wait(600);await command('testResults');assert.ok(content().text.includes('Applies to current source: false'));
    await command('observation');const proactiveWarnings=warnings,quietShown=shown,quietPanels=panels.size;
    await wait(6500);assert.ok(row('Latest mentoring observation').description.includes('[MOCK'));assert.equal(shown,quietShown);assert.equal(panels.size,quietPanels);assert.equal(warnings,proactiveWarnings);
    const activity=api.testing?.state().intelligence.projects[project].events.filter(e=>e.type==='Mentor observation').length;
    await doc.save();await doc.save();await wait(5500);if(activity!==undefined)assert.equal(api.testing.state().intelligence.projects[project].events.filter(e=>e.type==='Mentor observation').length,activity);
    if(api.testing){
      const mock=api.testing.mock,originalRequest=mock.request;let release,entered=false;mock.request=async()=>{entered=true;return new Promise(resolve=>{release=resolve;});};
      await command('chat');const pending=mentor.receive({action:'send',projectId:project,text:'Am I doing this correctly?'});for(let i=0;i<100&&!entered;i++)await wait(20);assert.ok(entered);await edit(doc,'# edit during pending request\n');release('STALE RESPONSE MUST NOT BE PRESENTED');await pending;mock.request=originalRequest;
      assert.ok(!api.testing.state().conversations[project].some(m=>m.text.includes('STALE RESPONSE')));assert.ok(errors.some(e=>/cancelled|Stale|changed/i.test(e))||panels.get('fieldnotes.mentor').messages.some(m=>m.error?.includes('cancelled')));
    }
    await command('localObservation');assert.ok(row('Observation').description.includes('paused'));await doc.save();
    await command('finishExercise');assert.ok(content().text.includes('No test or AI judgment establishes mastery'));await action('Mark exercise completed (not mastery)');await command('finishExercise');await action('Activate next exercise');assert.equal(row('Current exercise').description,'Numeric Conversions');assert.equal(row('Last test').description,'Not recorded');
    const newApproval=warnings;await command('runExerciseTests');assert.equal(warnings,newApproval+1);assert.ok(row('Last test').description.includes('failed'));picks.push('Reading');await command('exerciseProgress');
    picks.push('style');inputs.push('Progressive conceptual hints; synthetic saved preference.');await command('profile');
    if(api.testing){
      const mock=api.testing.mock,originalRequest=mock.request;let release,entered=false;mock.request=async()=>{entered=true;return new Promise(resolve=>{release=resolve;});};
      await command('chat');mentor=panels.get('fieldnotes.mentor');const pending=mentor.receive({action:'send',projectId:project,text:'Help me understand the new exercise'});for(let i=0;i<100&&!entered;i++)await wait(20);assert.ok(entered);await command('exam');release('EXAM PENDING RESPONSE MUST BE DISCARDED');await pending;mock.request=originalRequest;
      assert.ok(!api.testing.state().conversations[project].some(m=>m.text.includes('EXAM PENDING RESPONSE')));
    }else await command('exam');assert.equal(api.mode(),'Exam practice');assert.equal(row('Observation').description,'Exam practice');
    await command('chat');mentor=panels.get('fieldnotes.mentor');await mentor.receive({action:'send',projectId:project,text:'Give me a solution'});assert.ok(mentor.messages.some(m=>m.error?.includes('Exam practice disables every model request')));
    const beforeRefresh=shown;for(let i=0;i<3;i++)await command('refresh');assert.equal(shown,beforeRefresh);assert.equal(picks.length,0);assert.equal(inputs.length,0);assert.equal(errors.length,0,errors.join('; '));
    console.log('FIELDNOTES 0.2.0 LEARNING HOST: deterministic exercise discovery, one-click/resumed session, expected-file association, unrelated-editor stability, exact contextual mock payloads, privacy exclusion, exercise-specific test approval/results/freshness, quiet authorized proactive observation, duplicate suppression, stale in-flight response rejection (development host), pause, completion/next exercise, profile persistence and exam blocking passed. No live model or real learning source modified.');
  }finally{
    Reflect.set(vscode.window,'showQuickPick',original.pick);Reflect.set(vscode.window,'showInputBox',original.input);Reflect.set(vscode.window,'showWarningMessage',original.warning);Reflect.set(vscode.window,'showErrorMessage',original.error);Reflect.set(vscode.window,'createWebviewPanel',original.panel);Reflect.set(vscode.window,'showTextDocument',original.show);
  }
};
