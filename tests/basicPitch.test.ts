import assert from "node:assert/strict";
import test from "node:test";
import {judge,decide,modelInput,type Decision} from "../src/basicPitch.ts";

const frame=new Float32Array(5440).fill(0.1);
const notes=[59,61,66], octave=[61,66,71];
const scores=Array.from({length:49},(_,i)=>notes.includes(i+40)?0.63:0.07);
test("Basic Pitch 22.05 kHz input is centered with silent padding",()=>{
  const v=modelInput(frame,16000);
  assert.equal(v.length,43844);
  assert.equal(v[24000],frame[0]);
  assert.equal(v[24001],0);
  assert.equal(v[16000],0);
});
test("Only repair a clear octave; preserve unrelated wrong answers",()=>{
  const input=modelInput(Float32Array.from(frame,(_,i)=>{
    const x=2*Math.PI*246.94*i/16000;
    return 0.05*Math.sin(x)+0.5*Math.sin(2*x)+0.12*Math.sin(3*x);
  }),16000);
  assert.deepEqual(decide("Hybrid",octave,octave,scores,[],input).final,notes);
  assert.deepEqual(decide("Hybrid",octave,octave,scores,[]).final,octave);
  assert.deepEqual(decide("Hybrid",notes,notes,scores,[],input).final,notes);
  const wrong=[59,62,66];
  assert.deepEqual(decide("Hybrid",wrong,wrong,scores,[]).final,wrong);
  const uncertain=scores.slice();uncertain[71-40]=0.59;
  assert.deepEqual(decide("Hybrid",octave,octave,uncertain,[]).final,octave);
  assert.deepEqual(decide("Hybrid",[],[61,66],scores,notes).final,notes);
  assert.deepEqual(decide("Hybrid",[],[61,66,68,71],scores,notes).final,[]);
  assert.deepEqual(decide("AI",[],[],scores,[]).final,[]);
  assert.deepEqual(decide("AI",[],[],scores,notes).final,notes);
});
const done=()=>new Promise(r=>setTimeout(r,5));
test("Inference errors fall back, stale replies do not submit, DSP bypasses AI",async()=>{
  const results:number[][]=[],logs:Decision[]=[];
  let valid=true;
  const run=async()=>{throw Error("test")};
  const make=(mode:"Hybrid"|"DSP")=>judge(mode,()=>valid,d=>logs.push(d),n=>results.push(n),run);
  make("DSP")(frame,16000,notes,notes);
  assert.equal(logs[0].reason,"dsp");
  make("Hybrid")(frame,16000,notes,notes);
  await done();
  assert.equal(logs[1].reason,"fallback");
  make("Hybrid")(frame,16000,notes,notes);
  valid=false;
  await done();
  assert.deepEqual(results,[notes,notes]);
});
