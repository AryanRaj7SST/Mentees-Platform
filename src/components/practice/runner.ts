import { buildPreviewDocument } from '@/lib/preview';
import type { RunOutcome } from '@/components/exam/TestResults';
import type { Exercise } from './library';

export type Code = Pick<Exercise, 'html' | 'css' | 'js'>;

// Opaque frames cannot access real browser storage. Keep the theme exercise
// isolated and expose only the Storage methods needed for this exercise.
export function previewJs(id: string, js: string) {
  return (
    (id === 'dom-28'
      ? `Object.defineProperty(window,'localStorage',{value:{
 data:new Map(),get length(){return this.data.size},key(i){return [...this.data.keys()][i]??null},
 getItem(k){return this.data.get(String(k))??null},setItem(k,v){this.data.set(String(k),String(v))},
 removeItem(k){this.data.delete(String(k))},clear(){this.data.clear()}
}});\n`
      : id === 'dom-35'
        ? 'window.alert=message=>console.log(message);\n'
        : '') + js
  );
}

export function testDocument(exercise: Exercise, code: Code) {
  const student = previewJs(exercise.id, code.js);
  const doc = buildPreviewDocument(code.html, code.css, student);
  // Separate script so syntax errors in the editor cannot suppress the checks.
  const cases = exercise.checks.map(([, body]) => 'async()=>{' + body + '}').join(',\n');
  return doc.replace(
    '</body>',
    () => `<script>
 window.addEventListener('load',async()=>{
 const one=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
 const text=s=>one(s).textContent.trim(),style=s=>getComputedStyle(one(s));
 const visible=s=>!!one(s)?.getClientRects().length && style(s).visibility!=='hidden' && style(s).opacity!=='0';
 const click=s=>one(s).click(),fire=(s,type)=>one(s).dispatchEvent(new Event(type,{bubbles:true,cancelable:true}));
 const input=(s,v,type='input')=>{one(s).value=v;fire(s,type)};
 const key=(el,key,opts={})=>el.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true,cancelable:true,...opts}));
 const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 const rejects=async action=>{
   const result=action();
   return typeof result?.then==='function' && await result.then(()=>false,()=>true);
 };
 const callbackResult=(action,delay,check)=>new Promise((resolve,reject)=>{
   const start=performance.now();
   let returned=false;
   action((err,value)=>{
     try{ resolve((!delay || (returned && performance.now()-start>=delay-25)) && check(err,value)); }
     catch(error){ reject(error); }
   });
   returned=true;
 });
 const logsAfter=async (action,level,pattern,delay)=>{
   const original=console[level];
   const start=performance.now();
   const messages=[];
   console[level]=(...args)=>{messages.push([args.map(String).join(' '),performance.now()-start]);};
   try{
     action();
     if(delay) await wait(delay+100);
     return messages.some(([message,elapsed])=>pattern.test(message) && elapsed>=delay-25);
   }finally { console[level]=original; }
 };
 const chooseFile=async color=>{
 const dt=new DataTransfer();
 dt.items.add(new File(['<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10" fill="'+color+'"/></svg>'],color+'.svg',{type:'image/svg+xml'}));
 one('#file').files=dt.files;fire('#file','change');await wait(150);
 };
 const drag=()=>{
 const dataTransfer=new DataTransfer();
 for(const type of ['dragstart','dragover','drop','dragend']){
 const el=type==='dragstart'?one('li:last-child'):one('li');
 el.dispatchEvent(new DragEvent(type,{bubbles:true,cancelable:true,dataTransfer,clientY:el.getBoundingClientRect().top+1}));
 }};
 window.alert=value=>{window.lastAlert=value};
 const results=[];
 for(const run of [${cases}]){
  let timer;
 try{
   const result=await Promise.race([
     run(),
     new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('This check did not finish in time.')),3500);})
   ]);
   results.push(result===true);
 }catch(error){results.push(String(error).slice(0,300))}
 finally{clearTimeout(timer);}
 }
 parent.postMessage({practiceResults:results},'*');
 });
 </script></body>`,
  );
}

export function runChecks(exercise: Exercise, code: Code, signal: AbortSignal): Promise<RunOutcome> {
  return new Promise((resolve, reject) => {
    const frame = document.createElement('iframe');
    frame.sandbox.add('allow-scripts');
    frame.setAttribute('aria-hidden', 'true');
    frame.tabIndex = -1;
    frame.style.cssText =
      'position:fixed;top:0;left:0;width:640px;height:520px;opacity:0;pointer-events:none';
    const start = performance.now();
    const timer = setTimeout(() => {
      cleanup();
      reject(new Error('Checks timed out. Check for an unresolved Promise or a page reload.'));
    }, 14000);
    function cleanup() {
      frame.remove();
      clearTimeout(timer);
      window.removeEventListener('message', receive);
      signal.removeEventListener('abort', abort);
    }
    function abort() {
      cleanup();
      reject(new Error('Cancelled'));
    }
    function receive(event: MessageEvent) {
      if (event.source !== frame.contentWindow) return;
      const values = event.data?.practiceResults;
      if (!Array.isArray(values) || values.length !== exercise.checks.length) return;
      cleanup();
      const results = exercise.checks.map(([testName], i) => ({
        testName,
        passed: values[i] === true,
        points: 0,
        pointsAwarded: 0,
        durationMs: 0,
        message: typeof values[i] === 'string' ? values[i].slice(0, 300) : undefined,
      }));
      const passedCount = results.filter((r) => r.passed).length;
      resolve({
        results,
        passedCount,
        failedCount: results.length - passedCount,
        totalCount: results.length,
        score: 0,
        maxScore: 0,
        percentage: 0,
        graded: false,
        durationMs: Math.round(performance.now() - start),
      });
    }
    frame.srcdoc = testDocument(exercise, code);
    window.addEventListener('message', receive);
    signal.addEventListener('abort', abort);
    document.body.appendChild(frame);
    frame.focus({ preventScroll: true });
  });
}
