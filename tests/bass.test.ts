import test from "node:test";
import assert from "node:assert/strict";
import {guitarFrames} from "../src/pcm.ts";
import {liveTracker,stableStrum,strumSeconds} from "../src/strum.ts";
import {forms} from "../src/engine.ts";

function stroke(notes:number[],rate:number,weakBass:boolean,reverse:boolean){
  const track=liveTracker(), grade=stableStrum(), hits:number[][]=[];
  let seed=194;
  const pcm=Float32Array.from({length:Math.floor(rate*1.1)},(_,j)=>{
    seed=seed*16807%2147483647;
    let v=0.0005*(seed/2147483647-0.5);
    notes.forEach((n,k)=>{
      const t=j/rate-0.16-(reverse?2-k:k)*0.031;
      if(t<0)return;
      const x=2*Math.PI*440*2**((n-69+(k-1)*0.08)/12)*t;
      const a=k===0 && weakBass?[0.055,1,0.52,0.16,0.115]:[0.54,0.62,0.19,0.12,0.04];
      a.forEach((g,i)=>v+=0.065*g*Math.exp(-t*(2+i*0.13))*Math.sin(x*(i+1)*(1+i*i*0.00013)));
    });
    return v;
  });
  guitarFrames(rate,strumSeconds)(pcm,(w,hz)=>{
    const hit=grade(track(w,hz));
    if(hit) hits.push(hit);
  });
  return hits;
}

test("D-flat diminished on strings 4-6, all inversions and both attack directions",()=>{
  for(const i of [0,1,2]){
    const chord=forms({r:1,q:2,s:3,i})[0].map(t=>t.pitch).sort((a,b)=>a-b);
    for(const rate of [44100,48000,96000])for(const weak of [true,false])for(const reverse of [true,false])
      assert.deepEqual(stroke(chord,rate,weak,reverse),[chord],JSON.stringify({chord,rate,weak,reverse}));
  }
});
test("sus2: distinguish a weak bass from a real upper inversion",()=>{
  for(const chord of [[59,61,66],[57,62,67],[61,66,71],[62,67,69]]){
    for(const weak of [true,false])for(const reverse of [true,false])
      assert.deepEqual(stroke(chord,48000,weak,reverse),[chord],JSON.stringify({chord,weak,reverse}));
  }
});
