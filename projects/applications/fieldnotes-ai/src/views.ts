import * as vscode from 'vscode';
import { randomUUID } from 'node:crypto';
import { modes } from './core';
import { parseSessionSetup, type SessionSetup } from './workflow';

function html(nonce: string, body: string, script: string) {
  return `<!doctype html><html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}';"><style nonce="${nonce}">
  body{font-family:var(--vscode-font-family);font-size:var(--vscode-font-size);color:var(--vscode-foreground);background:var(--vscode-editor-background);padding:20px;max-width:850px;margin:auto}h1{font-size:20px;font-weight:600}pre{white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.55}label{display:block;margin:16px 0 6px}input,textarea,select{box-sizing:border-box;width:100%;padding:8px;color:var(--vscode-input-foreground);background:var(--vscode-input-background);border:1px solid var(--vscode-input-border,transparent);font:inherit}textarea{min-height:75px;resize:vertical}button{padding:8px 12px;margin:12px 8px 0 0;background:var(--vscode-button-background);color:var(--vscode-button-foreground);border:0;font:inherit;cursor:pointer}button:active{opacity:.8}button:disabled{opacity:.5;cursor:default}:focus-visible{outline:2px solid var(--vscode-focusBorder);outline-offset:2px}.muted{color:var(--vscode-descriptionForeground)}#error{color:var(--vscode-errorForeground)}fieldset{border:0;padding:0;margin:0}details{margin-top:16px}summary{cursor:pointer}#actions{position:sticky;bottom:0;background:var(--vscode-editor-background);padding:8px 0} </style></head><body>${body}<script nonce="${nonce}">${script}</script></body></html>`;
}

export function mentorHtml(nonce:string) {
  return html(nonce, `<h1>Fieldnotes / Mentor</h1><p id="status" class="muted"></p><p id="error" role="status" aria-live="polite"></p><p class="muted">Local history, not your existing ChatGPT conversations. The current authorized exercise, mapped source and test evidence are retrieved automatically. Inspect the exact preview before sending; no manual file copying is needed.</p><div id="history"></div><pre id="stream" aria-live="polite"></pre><label for="question">Your question</label><textarea id="question" maxlength="4000"></textarea><div><button id="send">Preview and send</button><button id="cancel">Cancel</button></div>`, `
    const api=acquireVsCodeApi(),history=document.getElementById('history'),stream=document.getElementById('stream');let previous='',projectId='';
    window.addEventListener('message',e=>{const m=e.data;if(m.type==='history'){
      document.getElementById('status').textContent=[m.project,m.mode,m.provider,m.model].join(' | ');
      projectId=m.projectId||'';
      document.getElementById('error').textContent=m.error||'';
      document.getElementById('send').disabled=m.busy||m.mode==='Exam practice';
      document.getElementById('cancel').disabled=!m.busy;
      const signature=JSON.stringify(m.messages);if(signature!==previous){previous=signature;history.replaceChildren();for(const x of m.messages){const h=document.createElement('h3');h.textContent=x.role;const p=document.createElement('pre');p.textContent=x.text;history.append(h,p)}}
      stream.textContent=m.stream||'';
    }if(m.type==='delta'&&m.projectId===projectId&&stream.textContent.length<16000)stream.textContent+=m.text});
    document.getElementById('send').onclick=()=>{const q=document.getElementById('question');if(q.value.trim()){document.getElementById('send').disabled=true;api.postMessage({action:'send',text:q.value,projectId})}};
    document.getElementById('cancel').onclick=()=>api.postMessage({action:'cancel'});api.postMessage({action:'ready'});
  `);
}

/** One reusable, text-only surface for intentional previews. No background event opens it. */
export class DetailsView implements vscode.Disposable {
  private panel?: vscode.WebviewPanel;
  private revision = '';
  private content?: { title: string; text: string; actions: string[]; revision: string };
  private actions: Record<string, () => Promise<unknown>> = {};
  private busy = false;
  show(title: string, text: string, actions: Record<string, () => Promise<unknown>> = {}) {
    this.revision = randomUUID(); this.actions = actions; this.busy = false;
    this.content = { title, text, actions: Object.keys(actions), revision: this.revision };
    if (!this.panel) {
      const panel = this.panel = vscode.window.createWebviewPanel('fieldnotes.details', 'Fieldnotes', vscode.ViewColumn.Beside, { enableScripts: true, localResourceRoots: [], retainContextWhenHidden: true });
      panel.webview.html = html(randomUUID(), '<h1 id="title"></h1><p id="error" role="status" aria-live="polite"></p><pre id="content"></pre><div id="actions"></div>', `
        const api=acquireVsCodeApi();let revision='';window.addEventListener('message',e=>{const m=e.data;if(m.type==='content'){revision=m.revision;document.getElementById('title').textContent=m.title;document.getElementById('content').textContent=m.text;document.getElementById('error').textContent='';const actions=document.getElementById('actions');actions.replaceChildren();for(const label of m.actions){const button=document.createElement('button');button.textContent=label;button.onclick=()=>{for(const b of actions.children)b.disabled=true;api.postMessage({action:label,revision})};actions.append(button)}}if(m.type==='error'){document.getElementById('error').textContent=m.text}if(m.type==='idle'){for(const b of document.getElementById('actions').children)b.disabled=false}});api.postMessage({action:'ready'});`);
      panel.onDidDispose(() => { if(this.panel===panel){this.panel=undefined;this.actions={};this.content=undefined;} });
      panel.webview.onDidReceiveMessage(async (message: unknown) => {
        if (!message || typeof message !== 'object' || Array.isArray(message)) return;
        const m = message as Record<string, unknown>;
        if (m.action === 'ready' && Object.keys(m).length === 1) { this.publish(); return; }
        if (Object.keys(m).length !== 2 || m.revision !== this.revision || typeof m.action !== 'string' || !Object.hasOwn(this.actions, m.action) || this.busy) return;
        this.busy=true; const revision=this.revision;
        try { await this.actions[m.action](); }
        catch(e) { if(revision===this.revision) void panel.webview.postMessage({type:'error',text:e instanceof Error?e.message:'Operation failed'}); }
        finally { if(revision===this.revision){this.busy=false;void panel.webview.postMessage({type:'idle'});} }
      });
    } else this.panel.reveal(vscode.ViewColumn.Beside);
    this.panel.title=title; this.publish();
  }
  private publish() { if(this.content) void this.panel?.webview.postMessage({ type:'content', ...this.content }); }
  dispose() { this.panel?.dispose(); }
}

/** Single local form: incomplete information is valid and can be revisited without new sessions. */
export class SessionForm implements vscode.Disposable {
  private panel?: vscode.WebviewPanel;
  private identity='';
  private revision = '';
  private content?: { revision:string; title:string; algorithm:boolean; values:SessionSetup };
  private save?: (value:SessionSetup)=>Promise<void>;
  private busy=false;
  show(title:string, algorithm:boolean, values:SessionSetup, save:(value:SessionSetup)=>Promise<void>,identity=title) {
    if(this.busy){this.panel?.reveal(vscode.ViewColumn.Beside);return;}
    if(this.panel){this.panel.reveal(vscode.ViewColumn.Beside);if(identity!==this.identity)throw Error('Save or close the existing session form before setting up another project');return;}
    this.identity=identity;
    this.revision=randomUUID();this.save=save;this.content={revision:this.revision,title,algorithm,values};
    if(!this.panel){
      const panel=this.panel=vscode.window.createWebviewPanel('fieldnotes.sessionSetup','Study session',vscode.ViewColumn.Beside,{enableScripts:true,localResourceRoots:[],retainContextWhenHidden:true});
      panel.webview.html=html(randomUUID(), `<h1 id="title"></h1><p class="muted">Keep your own reasoning here. All fields are optional; save what you know and continue later. Nothing is sent to a provider.</p><form id="form"><fieldset id="fields"><label for="exercise">Exercise / session title</label><input id="exercise" maxlength="4000"><label for="objective">Session objective / learning objectives</label><textarea id="objective" maxlength="4000"></textarea><div id="algorithm"><label for="problem">Problem statement</label><textarea id="problem" maxlength="4000"></textarea><label for="constraints">Constraints</label><textarea id="constraints" maxlength="4000"></textarea></div><label for="concepts">Concepts to practice (optional)</label><input id="concepts" maxlength="4000"><label for="reasoning">My proposed approach</label><textarea id="reasoning" maxlength="4000"></textarea><label for="mode">Assistance mode</label><select id="mode"></select><p id="error" role="status" aria-live="polite"></p><button type="submit">Save and continue</button></fieldset></form>`, `
        const api=acquireVsCodeApi();let revision='';const ids={title:'exercise',objective:'objective',problem:'problem',constraints:'constraints',concepts:'concepts',reasoning:'reasoning',mode:'mode'};window.addEventListener('message',e=>{const m=e.data;if(m.type==='setup'){revision=m.revision;document.getElementById('title').textContent=m.title;document.getElementById('algorithm').hidden=!m.algorithm;const select=document.getElementById('mode');select.replaceChildren();for(const mode of m.modes){const option=document.createElement('option');option.value=mode;option.textContent=mode;select.append(option)}for(const [key,id] of Object.entries(ids))document.getElementById(id).value=m.values[key];document.getElementById('fields').disabled=false;document.getElementById('error').textContent=''}if(m.type==='error'){document.getElementById('fields').disabled=false;document.getElementById('error').textContent=m.text}});document.getElementById('form').onsubmit=e=>{e.preventDefault();const values={};for(const [key,id] of Object.entries(ids))values[key]=document.getElementById(id).value;document.getElementById('fields').disabled=true;api.postMessage({action:'save',revision,values})};api.postMessage({action:'ready'});`);
      panel.onDidDispose(()=>{if(this.panel===panel){this.panel=undefined;this.save=undefined;this.content=undefined;this.identity='';}});
      panel.webview.onDidReceiveMessage(async(message:unknown)=>{
        if(!message||typeof message!=='object'||Array.isArray(message))return;
        const m=message as Record<string,unknown>;
        if(m.action==='ready'&&Object.keys(m).length===1){this.publish();return;}
        if(m.action!=='save'||Object.keys(m).length!==3||m.revision!==this.revision||this.busy)return;
        this.busy=true;
        try{await this.save?.(parseSessionSetup(m.values));panel.dispose();}
        catch(e){void panel.webview.postMessage({type:'error',text:e instanceof Error?e.message:'Could not save session'});}
        finally{this.busy=false;}
      });
    }
    this.panel.title=title;this.publish();
  }
  private publish(){if(this.content)void this.panel?.webview.postMessage({type:'setup',...this.content,modes});}
  dispose(){this.panel?.dispose();}
}
