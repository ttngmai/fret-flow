import test from "node:test";
import assert from "node:assert/strict";
import {noiseGate, type NoiseMode} from "../src/noise.ts";
import {liveTracker,stableStrum} from "../src/strum.ts";
import {guitarFrames} from "../src/pcm.ts";
import {detectPitch,pluckDetector} from "../src/pitch.ts";

const rate=16000;
function listen(mode:NoiseMode, notes:number[], start:number, duration:number, gain:number, harmonics:boolean){
  const strum=notes.length>1;
  const gate=noiseGate(mode,strum),track=liveTracker(),vote=stableStrum(),pluck=pluckDetector();
  const heard:number[][]=[];
  const data=Float32Array.from({length:rate*1.4},(_,i)=>{
    const t=i/rate-start;
    if(t<0||t>duration)return 0;
    return notes.reduce((v,n)=>{
      const x=2*Math.PI*440*2**((n-69)/12)*t;
      return v+gain*(harmonics ? Math.exp(-2*t)*(Math.sin(x)+0.45*Math.sin(2*x)+0.2*Math.sin(3*x)):Math.sin(x));
    },0);
  });
  guitarFrames(rate,strum?0.34:0.085)(data,(frame,hz)=>{
    const evidence=new Set<number>();
    if(strum){
      const live=track(frame,hz,undefined,evidence);
      const hit=vote(gate(frame,hz,evidence,live)?live:null);
      if(hit)heard.push(hit);
    }else{
      const pitch=detectPitch(frame,hz);
      const hit=pluck(frame,hz,gate(frame,hz,evidence,undefined,pitch)?pitch:null);
      if(hit!==null)heard.push([hit]);
    }
  });
  return heard;
}
test("steady interference, new unrelated tones and short impacts",()=>{
  assert.deepEqual(listen("normal",[57],0.4,0.8,0.012,false),[]);
  const noise=[47,58,64];
  assert.deepEqual(listen("off",noise,0,1,0.004,false),[noise]);
  assert.deepEqual(listen("normal",noise,0,1,0.004,false),[]);
  assert.deepEqual(listen("normal",noise,0.4,0.75,0.004,false),[]);
  assert.deepEqual(listen("normal",[57],0,1,0.012,false),[]);
  assert.deepEqual(listen("normal",[57],0.4,0.045,0.08,true),[]);
});
test("quiet pluck and independent chord inputs",()=>{
  assert.deepEqual(listen("normal",[48,52,55],0,0.8,0.02,true),[[48,52,55]]);
  assert.deepEqual(listen("normal",[53],0,0.6,0.02,true),[[53]]);
  assert.deepEqual(listen("normal",[53],0.4,0.6,0.0018,true),[[53]]);
  assert.deepEqual(listen("normal",[48,52,55],0.4,0.7,0.0018,true),[[48,52,55]]);
  assert.deepEqual(listen("strong",[48,51,55],0.4,0.7,0.03,true),[[48,51,55]]);
});

