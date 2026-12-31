import {minLevel,rms} from "./pitch.ts";
export type Engine="DSP"|"AI"|"Hybrid";
export type Decision={runtime?:string; engine:Engine; dsp:number[]; scores:number[]; ai:number[]; final:number[]; ms:number; reason:string};
export type Judge=(frame:Float32Array,rate:number,live:number[],stable:number[]|null,blocked?:boolean)=>void;

// Center a short, already band-limited guitar window in the official
// 22.05 kHz model input. Padding is silence, never future microphone data.
export function modelInput(frame:Float32Array,rate:number){
  const data=new Float32Array(43844);
  const length=Math.min(24001,Math.floor(frame.length*22050/rate));
  for(let t=0;t<length;t++){
    const index=Math.max(0,frame.length-1-t*rate/22050);
    const j=Math.floor(index), u=index-j;
    data[24000-t]=frame[j]*(1-u)+(frame[j+1]??0)*u;
  }
  return data;
}
let runtimeVersion="";
export async function infer(input:Float32Array){
  const api=(window as Window & {__TAURI__?:{core:{invoke:(cmd:string,body:Uint8Array)=>Promise<[number[],string]>}}}).__TAURI__;
  if(!api) throw Error("Windows AI unavailable");
  const [scores,version]=await api.core.invoke("basic_pitch",new Uint8Array(input.buffer,input.byteOffset,input.byteLength));
  if(scores.length!==49 || !scores.every(Number.isFinite)) throw Error("Invalid AI result");
  runtimeVersion=version;
  return scores;
}
export function rank(scores:number[]){
  return scores.map((score,i)=>({midi:i+40,score})).sort((a,b)=>b.score-a.score);
}
// Independent spectral check at the predicted fundamental. A strong
// octave alone is not enough to invent a lower string.
export function bassEvidence(samples:Float32Array,midi:number){
  const f=440*2**((midi-69)/12);
  // 340 ms of non-padded input; Hann-weighted Goertzel magnitude.
  function energy(hz:number){
    const c=2*Math.cos(2*Math.PI*hz/22050);
    let b=0,a=0;
    const count=7497;
    for(let i=0;i<count;i++){
      const x=samples[24001-count+i]*(0.5-0.5*Math.cos(2*Math.PI*i/(count-1)));
      const next=x+c*b-a;
      a=b;b=next;
    }
    return Math.sqrt(Math.max(0,b*b+a*a-c*a*b));
  }
  const peak=(h:number)=>Math.max(energy(f*h),energy(f*h*0.993),energy(f*h*1.007));
  const low=peak(1),oct=peak(2);
  const side=Math.max(energy(f-7),energy(f+7));
  return low>side*1.55 && low>oct*0.032 && oct>0.01 &&
         (peak(3)>oct*0.09 || peak(5)>oct*0.04);
}
export function decide(engine:Engine,dsp:number[],live:number[],scores:number[],previous:number[],input?:Float32Array){
  const ranked=rank(scores);
  const ai=ranked.slice(0,3).map(p=>p.midi).sort((a,b)=>a-b);
  const gap=ranked[2].score-ranked[3].score;
  const clear=ranked[2].score>=0.35 && gap>=0.065;
  const confirmed=clear && ai.join()===previous.join();
  const choose=(final:number[],reason:string)=>({final,reason,ai:clear?ai:[]});
  if(engine==="AI")return choose(confirmed?ai:[],confirmed?"AI":"pending");
  if(dsp.length===3){

    // AI may reinforce a weak bass, never promote it to its overtone.
    // Only the highest of three detected notes can fold below the
    // other two while staying inside a closed triad.
    const low=dsp[2]-12;
    if(input && low>=40 && low<dsp[0] && dsp[1]-low<12 &&
       scores[low-40]>=0.30 && scores[dsp[0]-40]>=0.32 &&
       scores[dsp[1]-40]>=0.32 && bassEvidence(input,low))
      return choose([low,dsp[0],dsp[1]],"octave");
    return choose(dsp,clear && ai.join()===dsp.join()?"agree":"dsp");
  }
  // Rescue only a repeated prediction that agrees with two persistent
  // tones. Never silently discard a fourth independent string.
  if(confirmed && live.length===2 && live.every(m=>ai.includes(m)) &&
     ranked[2].score>=0.42 && gap>=0.12 && ai[2]-ai[0]<12)
    return choose(ai,"recover");
  return choose([],"pending");
}

// Own all state per question. No chord name or expected answer is provided.
export function judge(engine:Engine,valid:()=>boolean,notify:(d:Decision)=>void,
                      deliver:(notes:number[])=>void,run=infer):Judge{
  let busy=false,failed=false,locked=false,quiet=0,tick=0,epoch=0;
  let previous:number[]=[];
  const publish=(d:Decision)=>{
    if(!valid())return;
    notify(d);
    if(d.final.length){locked=true;deliver(d.final)}
  };
  return (frame,rate,live,stable,blocked)=>{
    if(blocked){
      previous=[];tick=0;
      if(++quiet===3){epoch++;busy=false;locked=false}
      return;
    }
    if(!valid())return;
    if(engine==="DSP"||failed){
      if(stable)publish({engine,dsp:stable,ai:[],scores:[],ms:0,reason:failed?"fallback":"dsp",final:stable});
      return;
    }
    const priority=engine==="Hybrid" && !!stable;
    if(!priority && rms(frame.subarray(-Math.round(rate*0.04)))<minLevel){
      if(++quiet===3){
        tick=0;previous=[];locked=false;
        if(!busy || engine==="AI"){epoch++;busy=false}
      }
      return;
    }
    quiet=0;
    if(locked)return;
    tick++;
    // A stable chord supersedes any speculative request. Copy this
    // exact window before native capture shifts its reusable buffer.
    if(!priority && (busy || tick%4!==0 || (engine==="Hybrid" && live.length!==2)))return;
    const dsp=stable??[];
    const id=++epoch,start=performance.now();
    busy=true;
    let timer:ReturnType<typeof setTimeout>;
    const timeout=new Promise<number[]>((_,reject)=>{timer=setTimeout(()=>reject(Error("timeout")),1800)});
    const input=modelInput(frame,rate);
    void Promise.race([run(input),timeout]).then(scores=>{
      if(!valid()||id!==epoch)return;
      const choice=decide(engine,dsp,live,scores,previous,input);
      previous=choice.ai;
      publish({...choice,engine,dsp,scores,runtime:runtimeVersion,ms:Math.round(performance.now()-start)});
    },()=>{
      if(!valid()||id!==epoch)return;
      failed=true;
      publish({engine,dsp,ai:[],scores:[],final:dsp,ms:Math.round(performance.now()-start),reason:"fallback"});
    }).finally(()=>{clearTimeout(timer);if(id===epoch)busy=false});
  }
}
