import { randomUUID } from 'node:crypto';
import type { State, Session, TestEvidence } from './core';
import type { Exercise } from './exercises';

export const progressStates=['Not started','Reading','Planning','Implementing','Testing','Reviewing','Independent recall','Completed'] as const;
export type Progress=typeof progressStates[number];
export interface Profile { experience:string; languages:string; goals:string; style:string; studying:string; confirmed:string; misunderstandings:string; practice:string; recall:string }
export interface LearningEvent { at:string; exerciseId:string; type:string; detail:string; sessionId?:string }
export interface ExerciseProgress { status:Progress; understanding:string; recall:string; latestTest?:TestEvidence }
export interface ProjectLearning {
  authorized:boolean; observation:boolean; contextSharing:boolean; current?:string;
  exercises:Record<string,ExerciseProgress>; events:LearningEvent[];
  mappings:Record<string,{source?:string;testSelector?:string}>;
  commands:Record<string,{executable:string;args:string[]}>;
  reviews?:{at:number;hash:string}[];
}
export interface Intelligence { version:1; profile:Profile; projects:Record<string,ProjectLearning> }
export const initialProfile=():Profile=>({experience:'Prior programming experience; I want to understand every line I write.',languages:'Java, JavaScript',goals:'Learn Python independently and prepare for HOGENT Classic Computer Science Algorithms.',style:'Conceptual guidance and progressive hints, not completed implementations.',studying:'Python',confirmed:'',misunderstandings:'',practice:'',recall:''});
export const emptyIntelligence=():Intelligence=>({version:1,profile:initialProfile(),projects:{}});
export function projectLearning(state:State,project:string):ProjectLearning {
  const intelligence=state.intelligence??=emptyIntelligence();
  return intelligence.projects[project]??={authorized:false,observation:true,contextSharing:false,exercises:{},events:[],mappings:{},commands:{},reviews:[]};
}
export function exerciseProgress(record:ProjectLearning,id:string):ExerciseProgress {return record.exercises[id]??={status:'Not started',understanding:'',recall:''};}
export function recordEvent(record:ProjectLearning,id:string,type:string,detail:string,sessionId?:string){record.events.push({at:new Date().toISOString(),exerciseId:id,type,detail:detail.slice(0,1000),sessionId});record.events=record.events.slice(-100);}
export function activateExercise(record:ProjectLearning,exercise:Exercise,sessionId?:string){
  if(record.current===exercise.id)return;
  record.current=exercise.id;const progress=exerciseProgress(record,exercise.id);
  if(progress.status==='Not started')progress.status='Reading';
  recordEvent(record,exercise.id,'Exercise activated',exercise.title,sessionId);
}
export function learningSession(state:State,projectId:string,exercise:Exercise,mode:Session['mode']):Session {
  let session=state.sessions.find(s=>s.projectId===projectId&&!s.end);
  if(!session){session={id:randomUUID(),projectId,start:new Date().toISOString(),mode,objective:'',files:[],branches:[],decisions:[],taskIds:[],tests:[],findingIds:[]};state.sessions.push(session);}
  const changed=session.exerciseId!==exercise.id;
  const replaceObjective=Boolean(session.exerciseId)&&changed;
  session.exerciseId=exercise.id;
  if(replaceObjective||!session.objective){session.exerciseTitle=exercise.title;session.objective=`Independently understand, implement, verify and recall: ${exercise.title}.`;session.study={problem:exercise.requirements,constraints:exercise.shared,concepts:exercise.title,reasoning:'',understanding:'',hints:0};}
  return session;
}
export function exerciseSummary(record:ProjectLearning,exercise:Exercise):string {
  const p=exerciseProgress(record,exercise.id),test=p.latestTest;
  return `${exercise.title}\nProgress: ${p.status} (not mastery)\nConcepts practiced: ${exercise.title}\n\nActual test evidence\n${test?`${test.status}; exit ${test.code}; ${test.durationMs} ms; snapshot ${test.snapshotId??'unrecorded'}\n${test.output.slice(-2000)}`:'No exercise-specific tests recorded.'}\n\nDeveloper-confirmed understanding\n${p.understanding||'Not confirmed'}\n\nIndependent recall outcome (self-reported)\n${p.recall||'Not recorded'}\n\nRecent actual events\n${record.events.filter(e=>e.exerciseId===exercise.id).slice(-12).map(e=>`${e.at} ${e.type}: ${e.detail}`).join('\n')}\n\nNo test or AI judgment establishes mastery.\n\nIndependent variation\n${exercise.recall||'No recall variation in the document; choose an independent variation yourself.'}`;
}
export function validateIntelligence(value:unknown):value is Intelligence {
  const object=(v:any)=>v&&typeof v==='object'&&!Array.isArray(v)&&!Object.keys(v).some(k=>['__proto__','constructor','prototype'].includes(k));
  const text=(v:any)=>typeof v==='string'&&v.length<=10000;
  const dictionary=(v:any,check:(x:any)=>boolean)=>object(v)&&Object.keys(v).length<=1000&&Object.values(v).every(check);
  const command=(v:any)=>object(v)&&text(v.executable)&&Array.isArray(v.args)&&v.args.length<=50&&v.args.every(text);
  const v=value as any;
  if(object(v)&&object(v.projects)&&Object.values(v.projects).some((p:any)=>p?.reviews!==undefined&&(!Array.isArray(p.reviews)||p.reviews.length>100||p.reviews.some((r:any)=>!object(r)||!Number.isFinite(r.at)||!text(r.hash)))))return false;
  if(object(v)&&object(v.projects)&&Object.values(v.projects).some((p:any)=>object(p)&&object(p.exercises)&&Object.values(p.exercises).some((e:any)=>e?.latestTest?.snapshotStable!==undefined&&typeof e.latestTest.snapshotStable!=='boolean')))return false;
  return !!(object(v)&&v.version===1&&object(v.profile)&&Object.keys(initialProfile()).every(k=>text(v.profile[k]))&&dictionary(v.projects,p=>object(p)&&typeof p.authorized==='boolean'&&typeof p.observation==='boolean'&&typeof p.contextSharing==='boolean'&&(p.current===undefined||text(p.current))&&dictionary(p.exercises,e=>object(e)&&progressStates.includes(e.status)&&text(e.understanding)&&text(e.recall)&&(e.latestTest===undefined||object(e.latestTest)&&text(e.latestTest.command)&&typeof e.latestTest.output==='string'&&e.latestTest.output.length<=65536&&text(e.latestTest.status)&&Number.isFinite(e.latestTest.durationMs)&&(e.latestTest.code===null||Number.isInteger(e.latestTest.code))&&(e.latestTest.snapshotId===undefined||text(e.latestTest.snapshotId))&&(e.latestTest.exerciseId===undefined||text(e.latestTest.exerciseId))))&&Array.isArray(p.events)&&p.events.length<=100&&p.events.every((e:any)=>object(e)&&['at','exerciseId','type','detail'].every(k=>text(e[k]))&&(e.sessionId===undefined||text(e.sessionId)))&&dictionary(p.mappings,m=>object(m)&&(m.source===undefined||text(m.source))&&(m.testSelector===undefined||text(m.testSelector)))&&dictionary(p.commands,command)));
}
