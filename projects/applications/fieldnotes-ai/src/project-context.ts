import { readdir, readFile, lstat } from 'node:fs/promises';
import path from 'node:path';
import { safePath, type Project } from './repository';
import { safeContext, fingerprint, type TestEvidence } from './core';
import { parseExercises, pythonTestMapping, type Exercise } from './exercises';

export interface ContextIndex { files:string[]; exercises:Exercise[]; errors:string[]; curriculum?:string }
export async function readContext(root:string,file:string,max=32000):Promise<string>{
  safeContext(file,'');const target=await safePath(root,file),s=await lstat(target);
  if(!s.isFile()||s.size>max)throw Error(`${file}: not a regular file or exceeds ${max} bytes`);
  const text=await readFile(target,'utf8');if(text.includes('\0'))throw Error(`${file}: binary context excluded`);
  safeContext(file,text);return text;
}
export async function indexProject(project:Project,labRoot:string):Promise<ContextIndex>{
  const index:ContextIndex={files:[],exercises:[],errors:[]};
  if(project.status==='Archived'||project.tags.includes('historical-recovery'))return {...index,errors:['Archived/historical project source is excluded from learning discovery and inference.']};
  async function add(file:string){try{await readContext(project.path,file);index.files.push(file);}catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')index.errors.push(String(e));}}
  await add('project.json');await add('README.md');
  async function walk(folder:string,depth:number){
    let entries;try{entries=await readdir(await safePath(project.path,folder),{withFileTypes:true});}catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')index.errors.push(String(e));return;}
    for(const entry of entries.sort((a,b)=>a.name.localeCompare(b.name)).slice(0,60)){
      if(index.files.length>=100)return;
      const file=folder+'/'+entry.name;try{safeContext(file,'');}catch{continue;}
      if(entry.isSymbolicLink())continue;
      if(entry.isDirectory()&&depth>0)await walk(file,depth-1);
      else if(entry.isFile()&&/\.(?:md|py|ts|js|java|cpp|c|h|rs|go|cs|swift)$/.test(file))await add(file);
    }
  }
  for(const folder of ['exercises','docs','notes','research','src','tests','test'])await walk(folder,1);
  for(const file of index.files.filter(f=>f.startsWith('exercises/')&&f.endsWith('.md'))){
    try{index.exercises.push(...parseExercises(file,await readContext(project.path,file)));}catch(e){index.errors.push(String(e));}
  }
  // Only explicit local curriculum links from the project README are eligible.
  const readme=index.files.includes('README.md')?await readContext(project.path,'README.md'):'';
  for(const link of readme.matchAll(/\]\(([^)#]+)\)/g)){
    const relative=path.relative(labRoot,path.resolve(project.path,link[1]));
    if(/^docs\/curricula\/[\w-]+\.md$/.test(relative)){try{await readContext(labRoot,relative,64000);index.curriculum=relative;}catch(e){index.errors.push(String(e));}break;}
  }
  return index;
}
export async function mappedTest(project:Project,index:ContextIndex,exercise:Exercise){
  const tests=[];for(const file of index.files.filter(f=>/^tests\/[\w-]+\.py$/.test(f)))tests.push({file,text:await readContext(project.path,file)});
  return pythonTestMapping(exercise,tests);
}
export interface SourceSnapshot { id:string; files:{file:string;text:string;hash:string;missing?:boolean;truncated?:boolean}[] }
export async function sourceSnapshot(project:Project,exercise:Exercise,overlay?:(file:string)=>string|undefined):Promise<SourceSnapshot>{
  const files:SourceSnapshot['files']=[];
  if(exercise.source){
    let text='',missing=false;
    try{const target=await safePath(project.path,exercise.source,true);const open=overlay?.(target);text=open??await readContext(project.path,exercise.source);safeContext(exercise.source,text);if(text.length>32000)throw Error('Source exceeds context limit');}
    catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e;missing=true;}
    files.push({file:exercise.source,text:text.slice(0,6000),hash:fingerprint(text),missing,truncated:text.length>6000});
  }
  return {id:fingerprint(JSON.stringify({exerciseId:exercise.id,requirements:exercise.requirements,shared:exercise.shared,files:files.map(({file,hash,missing})=>({file,hash,missing}))})),files};
}
export function testForSnapshot(test:TestEvidence|undefined,snapshot:SourceSnapshot,exerciseId:string){return test?{...test,output:test.output.slice(-2000),appliesToCurrentSource:test.snapshotStable!==false&&test.snapshotId===snapshot.id&&test.exerciseId===exerciseId}:undefined;}
export async function exerciseContext(project:Project,root:string,index:ContextIndex,exercise:Exercise,snapshot:SourceSnapshot){
  if(exercise.requirements.length>4500||exercise.shared.length>2500)throw Error('Exercise requirements exceed bounded context. Shorten/split the exercise document or use an explicitly selected manual context. No incomplete requirement payload was sent.');
  const readme=index.files.includes('README.md')?(await readContext(project.path,'README.md')).slice(0,1200):'';
  const test=await mappedTest(project,index,exercise);
  const learningDocuments:{file:string;text:string}[]=[];
  for(const file of ['docs/LEARNING.md','research/LOG.md'])if(index.files.includes(file))learningDocuments.push({file,text:(await readContext(project.path,file)).slice(-1200)});
  let curriculum='';if(index.curriculum){const text=await readContext(root,index.curriculum,64000);curriculum=text.split('\n').filter(line=>line.includes('`'+project.id+'`')||line.includes('/'+project.id+'/')).join('\n').slice(0,1500);}
  return {exercise:{id:exercise.id,title:exercise.title,requirements:exercise.requirements.slice(0,4500),sharedContract:exercise.shared.slice(0,2500),recall:exercise.recall.slice(0,1500),source:exercise.source},snapshot,projectReadme:readme,relatedTest:test?{file:test.file,definition:test.definition.slice(0,2000)}:undefined,learningDocuments,curriculum};
}
