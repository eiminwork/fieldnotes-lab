import path from 'node:path';

export interface Exercise {
  id: string; title: string; document: string; line: number; requirements: string;
  shared: string; recall: string; source?: string; testSelector?: string;
}
// Only explicit numbered Markdown sections and explicit mappings are authoritative.
// Fenced text is never interpreted as headings or metadata.
export function parseExercises(document: string, markdown: string): Exercise[] {
  const lines=markdown.split(/\r?\n/), headings:{number:string;title:string;line:number}[]=[];
  let fence='';
  for(let i=0;i<lines.length;i++){
    const marker=lines[i].match(/^\s*(`{3,}|~{3,})/);
    if(marker){if(!fence)fence=marker[1][0];else if(marker[1][0]===fence)fence='';continue;}
    if(fence)continue;
    const heading=lines[i].match(/^##\s+(\d+)\.\s+(.+?)\s*#*$/);
    if(heading)headings.push({number:heading[1],title:heading[2],line:i});
  }
  const shared=lines.slice(0,headings[0]?.line??0).join('\n').slice(0,6000);
  const numbers=new Set<string>();
  return headings.slice(0,100).map((h,i)=>{
    if(numbers.has(h.number))throw Error(`Ambiguous duplicate exercise ${h.number} in ${document}`);
    numbers.add(h.number);
    const body=lines.slice(h.line+1,headings[i+1]?.line??lines.length).join('\n');
    if(body.length>10000)throw Error(`Exercise ${h.number} exceeds context limit`);
    const recallAt=body.search(/^Recall(?:\s*\/[^:\n]*)?:/mi);
    const requirements=(recallAt<0?body:body.slice(0,recallAt)).trim();
    const recall=recallAt<0?'':body.slice(recallAt).trim();
    const files=[...requirements.matchAll(/^File:\s*`([^`]+)`/gm)];
    let source=files.length===1?files[0][1]:undefined;
    if(source&&/^[\w-]+\.py$/.test(source)&&/filenames? below is relative to `src\/`/i.test(shared))source='src/'+source;
    // Unknown conventions require correction, not a guessed association.
    if(source&&(!source.startsWith('src/')||path.posix.normalize(source)!==source||source.includes('..')||source.includes('\\')))source=undefined;
    const selectors=[...requirements.matchAll(/Test selector:\s*`(test_\d+)`/g)];
    return {id:`${document}#${h.number}`,title:h.title,document,line:h.line,requirements,shared,recall,source,testSelector:selectors.length===1?selectors[0][1]:undefined};
  });
}

export const pythonReferences=[
  {concept:/variable|expression|numeric|conversion/i,label:'Python tutorial: informal introduction',url:'https://docs.python.org/3/tutorial/introduction.html'},
  {concept:/boolean|conditional|for loop|while loop|range/i,label:'Python tutorial: control flow',url:'https://docs.python.org/3/tutorial/controlflow.html'},
  {concept:/input|output|string/i,label:'Python tutorial: input and output',url:'https://docs.python.org/3/tutorial/inputoutput.html'},
];
export const referencesFor=(exercise:Exercise)=>pythonReferences.filter(r=>r.concept.test(exercise.title)).map(({label,url})=>({label,url}));

export function pythonTestMapping(exercise:Exercise, tests:{file:string;text:string}[]):{executable:string;args:string[];definition:string;file:string}|undefined {
  if(!exercise.source?.endsWith('.py')||!exercise.testSelector)return;
  const matches:{file:string;definition:string}[]=[];
  for(const test of tests){
    if(!/^tests\/[\w-]+\.py$/.test(test.file))continue;
    const methods=[...test.text.matchAll(/^    def (test_\w+)\(self\):\s*$/gm)];
    for(let i=0;i<methods.length;i++){
      const method=methods[i];if(!method[1].startsWith(exercise.testSelector+'_'))continue;
      const definition=test.text.slice(method.index,methods[i+1]?.index??test.text.length);
      if(!definition.includes(`"${path.posix.basename(exercise.source)}"`)&&!definition.includes(`'${path.posix.basename(exercise.source)}'`))continue;
      matches.push({file:test.file,definition:definition.slice(0,4000)});
    }
  }
  if(matches.length!==1)return;
  const match=matches[0];
  return {executable:'python3',args:['-m','unittest','discover','-s','tests','-p',path.posix.basename(match.file),'-k',exercise.testSelector,'-v'],...match};
}
