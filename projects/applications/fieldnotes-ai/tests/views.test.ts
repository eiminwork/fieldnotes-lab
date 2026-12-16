import { test, expect, mock } from 'bun:test';
const panels:any[]=[];
mock.module('vscode',()=>({ViewColumn:{Beside:2},window:{createWebviewPanel(){
  const panel:any={title:'',messages:[],disposed:false,reveal(){},onDidDispose(fn:any){this.onDispose=fn;},dispose(){this.disposed=true;this.onDispose?.();},webview:{html:'',postMessage(m:any){panel.messages.push(m);return Promise.resolve(true);},onDidReceiveMessage(fn:any){panel.receive=fn;}}};panels.push(panel);return panel;
}}}));
const {DetailsView,SessionForm,mentorHtml}=await import('../src/views');
test('details use a reusable text-only webview, not generated editor documents',async()=>{
  const view=new DetailsView();let calls=0;view.show('Evidence','<script>untrusted text</script>',{'Apply approved draft':async()=>{calls++;}});const panel=panels.at(-1),first=panel.messages.at(-1);
  expect(panel.webview.html).not.toContain('<script>untrusted text</script>');expect(panel.webview.html).toContain('textContent');expect(panel.webview.html).toContain("default-src 'none'");
  await panel.receive({action:'Apply approved draft',revision:'stale'});await panel.receive({action:'toString',revision:first.revision});await panel.receive({action:'Apply approved draft',revision:first.revision,extra:true});expect(calls).toBe(0);
  await panel.receive({action:'Apply approved draft',revision:first.revision});expect(calls).toBe(1);
  const count=panels.length;view.show('New evidence','Human-readable report');expect(panels.length).toBe(count);await panel.receive({action:'Apply approved draft',revision:first.revision});expect(calls).toBe(1);view.dispose();expect(panel.disposed).toBe(true);
});
test('session form validates its revision and values, including incomplete saves',async()=>{
  const view=new SessionForm(),values={title:'',objective:'',problem:'',constraints:'',concepts:'',reasoning:'',mode:'Mentor' as const};let saved:any;
  view.show('Start study',true,values,async v=>{saved=v;});const panel=panels.at(-1),setup=panel.messages.at(-1);
  await panel.receive({action:'save',revision:'stale',values});expect(saved).toBeUndefined();
  await panel.receive({action:'save',revision:setup.revision,values:{...values,mode:'Unknown'}});expect(saved).toBeUndefined();expect(panel.messages.at(-1).type).toBe('error');
  await panel.receive({action:'save',revision:setup.revision,values});expect(saved).toEqual(values);expect(panel.disposed).toBe(true);
});
test('session submission is serialized and does not change projects while saving',async()=>{
  const view=new SessionForm(),values={title:'Exercise',objective:'',problem:'',constraints:'',concepts:'',reasoning:'',mode:'Mentor' as const};let complete!:()=>void,calls=0;
  view.show('Project A',true,values,async()=>{calls++;await new Promise<void>(resolve=>{complete=resolve;});});const panel=panels.at(-1),setup=panel.messages.at(-1);
  const saving=panel.receive({action:'save',revision:setup.revision,values});view.show('Project B',true,values,async()=>{calls+=100;});await panel.receive({action:'save',revision:setup.revision,values});expect(calls).toBe(1);expect(panel.messages.filter((m:any)=>m.type==='setup').at(-1).title).toBe('Project A');complete();await saving;
});
test('reopening the same session form preserves unsaved input rather than resetting it',()=>{
  const view=new SessionForm(),values={title:'Exercise',objective:'',problem:'',constraints:'',concepts:'',reasoning:'',mode:'Mentor' as const};
  view.show('Project A',true,values,async()=>{},'project-a');const panel=panels.at(-1),count=panel.messages.length;
  view.show('Project A',true,{...values,title:'Reset would lose input'},async()=>{},'project-a');expect(panel.messages.length).toBe(count);
  expect(()=>view.show('Project B',true,values,async()=>{},'project-b')).toThrow('existing session form');view.dispose();
});
test('mentor rendering retains stream and shows connection/model/error state safely',()=>{
  const html=mentorHtml('synthetic-nonce');expect(html).toContain('textContent=m.stream');expect(html).toContain('m.model');expect(html).toContain('m.error');expect(html).toContain("m.mode==='Exam practice'");expect(html).not.toContain('innerHTML');
});
