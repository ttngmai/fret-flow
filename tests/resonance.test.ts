import test from "node:test";
import assert from "node:assert/strict";
import {guitarFrames} from "../src/pcm.ts";
import {liveTracker,stableStrum,strumSeconds,strumFrets} from "../src/strum.ts";

// A quiet picked string with clear partials competes with a louder
// narrow-band resonance. Use actual overlapping capture windows.
function play(rate:number, notes:number[], quiet:number, ringing:number, gain:number) {
  const track=liveTracker(), grade=stableStrum();
  const hits:number[][]=[];
  let seed=117;
  const pcm=Float32Array.from({length:Math.round(rate*0.96)},(_,i)=>{
    seed=seed*16807%2147483647;
    const t=i/rate-0.18;
    let v=0.0008*(seed/2147483647-0.5);
    if(t<0)return v;
    const angle=(n:number,s:number)=>2*Math.PI*s*440*2**((n-69)/12);
    if(ringing) v+=0.008*Math.exp(-2*t)*Math.sin(angle(ringing,t));
    notes.forEach((n,k)=>{
      const age=t-0.023*k;
      if(age<0)return;
      const x=angle(n+0.06*(k-1),age);
      v+=0.08*(n===quiet?gain:1)*Math.exp(-2.2*age)*
        (Math.sin(x)+0.66*Math.sin(2.001*x)+0.38*Math.sin(3.004*x)+0.19*Math.sin(4.009*x));
    });
    return v;
  });
  guitarFrames(rate,strumSeconds)(pcm,(frame,hz)=>{
    const hit=grade(track(frame,hz));
    if(hit) hits.push(hit);
  });
  return hits;
}

test("weak voices with competing resonance",()=>{
  const failures:string[]=[];
  for(const rate of [44100,48000,96000]){
    for(const [notes,weak,ring] of [
      [[67,71,74],67,64], [[67,72,76],67,64],
      [[62,66,69],66,76], [[66,69,74],66,76],
      [[60,64,67],64,70], [[57,61,64],61,67],
    ] as const){
      for(const gain of [0.018,0.027,0.032,0.04,0.065,0.12]){
        const hits=play(rate,[...notes],weak,ring,gain);
        if(JSON.stringify(hits)!==JSON.stringify([notes]))
          failures.push([rate,notes,gain,JSON.stringify(hits)].join("/"));
      }
    }
  }
  console.log("misses out of 108",failures.length,failures.slice(0,10));
  assert.equal(failures.length,0);
});

test("preserve genuine E notes, different qualities and incomplete chords",()=>{
  for(const notes of [[64,71,74],[62,69,76],[62,65,69],[62,67,69],[62,66],[62,66,69,76]]){
    assert.deepEqual(play(48000,notes,-1,0,1),notes.length===3?[notes]:[]);
  }
  assert.deepEqual(strumFrets([62,69,76],[],0,0,15),[12,10,7]);
  assert.deepEqual(strumFrets([62,66,69],[],0,0,15),[5,7,7]);
  assert.deepEqual(strumFrets([67,71,74],[],0,0,15),[10,12,12]);
});

