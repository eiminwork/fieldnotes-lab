import { test, expect, afterEach } from 'bun:test';
import { mkdtemp, mkdir, writeFile, readFile, rm, symlink, cp } from 'node:fs/promises';
import path from 'node:path';
import { discover, Git, safePath, validateBranch, validateSlug, run, createProject, addCategory } from '../src/repository';
const temporary:string[]=[];
async function command(dir:string,args:string[]){const result=await run('git',args,dir);if(result.status!=='success')throw Error(result.output);return result.output.trim();}
async function fixture(){
  const dir=await mkdtemp('/tmp/kilo/fieldnotes-repo-');temporary.push(dir);
  await command(dir,['init','-b','main']);await command(dir,['config','user.name','Synthetic Learner']);await command(dir,['config','user.email','learner@example.invalid']);
  await mkdir(path.join(dir,'config'));await mkdir(path.join(dir,'projects/algorithms/demo/src'),{recursive:true});await mkdir(path.join(dir,'scripts'));
  await writeFile(path.join(dir,'config/lab.json'),JSON.stringify({name:'Fieldnotes / Lab',categories:[{id:'algorithms',label:'Algorithms'}]}));
  await writeFile(path.join(dir,'projects/algorithms/demo/project.json'),JSON.stringify({id:'demo',title:'Demo',summary:'Synthetic fixture',status:'In progress',languages:['TypeScript'],tags:[]}));
  await writeFile(path.join(dir,'projects/algorithms/demo/README.md'),'# Demo\n');await writeFile(path.join(dir,'projects/algorithms/demo/src/a.ts'),'const a = 1;\n');
  await cp(path.resolve('../../../scripts/new.mjs'),path.join(dir,'scripts/new.mjs'));await cp(path.resolve('../../../scripts/build.mjs'),path.join(dir,'scripts/build.mjs'));
  await command(dir,['add','.']);await command(dir,['commit','-m','Synthetic fixture']);return dir;
}
afterEach(async()=>{for(const dir of temporary.splice(0))await rm(dir,{recursive:true,force:true});});
test('recognizes actual schema and nested project path without source scanning',async()=>{
  const dir=await fixture(),lab=await discover(dir);expect(lab.projects).toHaveLength(1);expect(lab.projects[0].branch).toBe('algorithms/demo');expect(lab.projects[0].languages).toEqual(['TypeScript']);
  expect((await new Git(dir).inspect()).identity).toContain('Synthetic Learner <learner@example.invalid>');
  await expect(discover(path.join(dir,'projects/algorithms/demo'))).rejects.toThrow('Git root');
  await writeFile(path.join(dir,'projects/algorithms/demo/project.json'),JSON.stringify({id:'bad'}));expect((await discover(dir)).projects).toHaveLength(0);
});
test('rejects invalid and duplicate category configuration',async()=>{
  const dir=await fixture();for(const categories of [[{id:'../oops',label:'Bad'}],[{id:'a',label:'A'},{id:'a',label:'B'}]]){await writeFile(path.join(dir,'config/lab.json'),JSON.stringify({name:'Fieldnotes / Lab',categories}));await expect(discover(dir)).rejects.toThrow();}
});
test('path validation rejects traversal, .git, absolute paths and symlink ancestors',async()=>{
  const dir=await fixture(),outside=await mkdtemp('/tmp/kilo/fieldnotes-outside-');temporary.push(outside);
  for(const file of ['../outside','/etc/passwd','.git/config','src/../../outside','a\\b'])await expect(safePath(dir,file,true)).rejects.toThrow();
  await symlink(outside,path.join(dir,'escape'));await expect(safePath(dir,'escape/new.txt',true)).rejects.toThrow();expect(await safePath(dir,'new/file.txt',true)).toBe(path.join(dir,'new/file.txt'));
});
test('branch and identifier validation blocks option and ref injection',()=>{
  for(const name of ['--force','a b','a..b','a@{b','/a','a/','a.lock','.secret','a//b','a\\b','a\nb'])expect(()=>validateBranch(name)).toThrow();
  for(const name of ['algorithms/demo','study-1'])expect(()=>validateBranch(name)).not.toThrow();expect(validateSlug('../oops')).toBe(false);expect(validateSlug('valid-project')).toBe(true);
});
test('clean branch creation/switch works, dirty and staged changes block it',async()=>{
  const dir=await fixture(),git=new Git(dir);await git.createBranch('algorithms/demo');expect((await git.inspect()).branch).toBe('algorithms/demo');await git.switchBranch('main');
  await writeFile(path.join(dir,'untracked.txt'),'do not discard');await expect(git.switchBranch('algorithms/demo')).rejects.toThrow('dirty');expect((await git.inspect()).branch).toBe('main');
  await command(dir,['add','untracked.txt']);await expect(git.switchBranch('algorithms/demo')).rejects.toThrow('dirty');expect(await readFile(path.join(dir,'untracked.txt'),'utf8')).toBe('do not discard');
});
test('Git operation markers block branch changes even with a clean index',async()=>{
  const dir=await fixture(),git=new Git(dir);await command(dir,['branch','study']);await writeFile(path.join(dir,'.git/MERGE_HEAD'),'synthetic operation');await expect(git.switchBranch('study')).rejects.toThrow('operation');
});
test('another worktree holding branch blocks switch',async()=>{
  const dir=await fixture(),other=await mkdtemp('/tmp/kilo/fieldnotes-tree-');temporary.push(other);await command(dir,['branch','study']);await command(dir,['worktree','add',other,'study']);await expect(new Git(dir).switchBranch('study')).rejects.toThrow('worktree');
});
test('serializes competing Git instances and never accepts unsafe branch input',async()=>{
  const dir=await fixture();const results=await Promise.allSettled([new Git(dir).createBranch('study'),new Git(dir).createBranch('study')]);expect(results.filter(r=>r.status==='fulfilled')).toHaveLength(1);await expect(new Git(dir).switchBranch('--discard-changes')).rejects.toThrow('Invalid');
});
test('subprocess passes literal arguments without shell interpretation',async()=>{
  const dir=await fixture(),value='$(touch owned); --force " literal';const result=await run('node',['-e','process.stdout.write(process.argv[1])',value],dir);expect(result.output).toBe(value);expect(result.status).toBe('success');
});
test('test runner distinguishes success failure start error timeout and cancellation',async()=>{
  const dir=await fixture();expect((await run('node',['-e','process.exit(0)'],dir)).status).toBe('success');expect((await run('node',['-e','process.exit(3)'],dir)).code).toBe(3);
  expect((await run('fieldnotes-nonexistent-executable',[],dir)).status).toBe('start-error');
  expect((await run('node',['-e','setInterval(()=>{},1000)'],dir,{timeoutMs:100})).status).toBe('timeout');
  const c=new AbortController();const operation=run('node',['-e','setInterval(()=>{},1000)'],dir,{signal:c.signal});c.abort();expect((await operation).status).toBe('cancelled');
  const output=await run('node',['-e','process.stdout.write("x".repeat(200000))'],dir,{maxBytes:1000});expect(output.status).toBe('failed');expect(output.output.length).toBeLessThan(1100);
});
test('existing scaffolder creates valid projects and categories with collision protection',async()=>{
  const dir=await fixture(),lab=await discover(dir);await createProject(lab,{id:'second',title:'Second',category:'algorithms',language:'Python',summary:'Practice',status:'Planned'});let next=await discover(dir);expect(next.projects).toHaveLength(2);expect(next.projects.find(p=>p.id==='second')?.languages).toEqual(['Python']);
  await expect(createProject(next,{id:'second',title:'Collision',category:'algorithms',language:'',summary:'No',status:'Planned'})).rejects.toThrow();
  await addCategory(next,'research','Research','Synthetic');next=await discover(dir);expect(next.categories).toHaveLength(2);
});
test('commit refuses existing staged changes and commits only explicit approved files',async()=>{
  const dir=await fixture(),git=new Git(dir);await writeFile(path.join(dir,'projects/algorithms/demo/src/a.ts'),'const a = 2;\n');await command(dir,['add','projects/algorithms/demo/src/a.ts']);await expect(git.commit('message',['projects/algorithms/demo/src/a.ts'])).rejects.toThrow('staged');
});
test('approved synthetic commit includes only listed paths and preserves unrelated changes',async()=>{
  const dir=await fixture(),git=new Git(dir);await writeFile(path.join(dir,'projects/algorithms/demo/src/a.ts'),'const a = 3;\n');await writeFile(path.join(dir,'unrelated.txt'),'preserve this untracked file');
  await git.commit('demo: record boundary work',['projects/algorithms/demo/src/a.ts']);
  expect(await command(dir,['show','--format=','--name-only','HEAD'])).toBe('projects/algorithms/demo/src/a.ts');expect((await git.inspect()).dirty).toBe(true);expect(await readFile(path.join(dir,'unrelated.txt'),'utf8')).toBe('preserve this untracked file');
});
