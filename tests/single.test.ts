import test from "node:test";
import assert from "node:assert/strict";
import {singleListener} from "../src/single.ts";
import {guitarFrames} from "../src/pcm.ts";
import type {NoiseMode} from "../src/noise.ts";

function run(notes:number[],rate=48000,spacing=0.46,mode:NoiseMode="normal",muted=false){
  const listen=singleListener(mode);
  const heard:number[]=[];
  let seed=53;
  const pcm=Float32Array.from({length:Math.round(rate*(2+spacing*notes.length))},(_,i)=>{
    seed=seed*16807%2147483647;
    let y=(seed/2147483647-0.5)*0.0003;
    notes.forEach((n,j)=>{
      const t=i/rate-0.35-j*spacing;
      if(t<0 || (muted && t>spacing-0.18)) return;
      const x=2*Math.PI*t*440*2**((n-69+[0.08,-0.09,0.03][j])/12);
      y+=[0.075,0.025,0.018][j]*Math.exp(-1.15*t)*
        (Math.sin(x)+0.56*Math.sin(2.001*x)+0.27*Math.sin(3.004*x)+0.11*Math.sin(4.009*x));
    });
    return y;
  });
  guitarFrames(rate)(pcm,(samples,hz)=>{
    const {hit}=listen(samples,hz);
    if(hit!==null)heard.push(hit);
  });
  return heard;
}
for(const notes of [[48,52,55],[48,51,55],[40,44,47],[53,57,60],[62,66,69],[59,61,66],[57,62,67],[48],[48,52]]){
  test("ringing strings "+notes,()=>assert.deepEqual(run(notes),notes));
}
test("muted repeated note",()=>assert.deepEqual(run([52,52,55],48000,0.55,"normal",true),[52,52,55]));
test("long gap with sustained bass",()=>assert.deepEqual(run([48,52,55],44100,1.9),[48,52,55]));
test("noise settings and rates",()=>{
  for(const mode of ["normal","strong","off"] as const)
    for(const rate of [16000,44100,48000,96000])
      assert.deepEqual(run([48,52,55],rate,0.36,mode),[48,52,55],mode+" "+rate);
});
