import {test} from "node:test";
import assert from "node:assert/strict";
import {Trace} from "../src/trace.ts";
import {guitarFrames} from "../src/pcm.ts";

function unpack(bytes:Uint8Array){
  const view=new DataView(bytes.buffer);
  const files=new Map<string,Uint8Array>();
  let at=0;
  while(view.getUint32(at,true)===0x04034b50){
    const size=view.getUint32(at+18,true),len=view.getUint16(at+26,true);
    at+=30;
    const name=new TextDecoder().decode(bytes.slice(at,at+len));
    at+=len;
    files.set(name,bytes.slice(at,at+size));
    at+=size;
  }
  assert.equal(view.getUint32(at,true),0x02014b50);
  assert.equal(view.getUint32(bytes.length-22,true),0x06054b50);
  return files;
}

test("off, six second limit, raw PCM alignment and replayable native windows",()=>{
  const trace=new Trace();
  const rate=48000;
  const signal=Float32Array.from({length:rate*9},(_,i)=>0.3*Math.sin(i*0.052));
  trace.raw(signal,rate,"off");
  assert.equal(trace.end,0);
  trace.active=true;
  const frames=guitarFrames(rate,0.34);
  for(let i=0;i<signal.length;i+=1152){
    const raw=signal.subarray(i,i+1152);
    trace.raw(raw,rate,"test");
    frames(raw,(f,hz,level,left)=>trace.log(f,hz,[67],[],[],trace.end-left));
  }
  const files=unpack(trace.export({memo:"기타"}));
  const report=JSON.parse(new TextDecoder().decode(files.get("report.json")));
  assert.equal(report.duration,6);
  assert.equal(report.truncated,true);
  assert.equal(report.missingSamples,0);
  assert.equal(report.memo,"기타");
  const wav=files.get("input.wav")!;
  assert.equal(wav.length,44+rate*12);
  assert.equal(new DataView(wav.buffer).getInt16(44,true),Math.round(signal[3*rate]*32767));
  const data=new Float32Array(files.get("analysis.f32")!.buffer);
  report.frames.forEach((f:{offset:number;length:number},i:number)=>{
    assert.deepEqual(data.slice(f.offset,f.offset+f.length),trace.frames[i].samples);
  });
  trace.reset();
  assert.equal(trace.frames.length+trace.blocks.length,0);
  assert.throws(()=>trace.export({}));
});

test("browser windows preserve overlap, timing gaps and changed samples",()=>{
  const trace=new Trace();
  trace.active=true;
  for(const at of [0,2,10]){
    const input=Float32Array.from([0.1,0.2,0.3,0.4]);
    trace.raw(input,48000,"test",at);
    trace.log(input,48000,[67],[67],[]);
  }
  const files=unpack(trace.export({}));
  const report=JSON.parse(new TextDecoder().decode(files.get("report.json")));
  assert.equal(report.missingSamples,4);
  assert.equal(report.frames[1].offset,4);
  assert.equal(report.frames[2].endSample,14);
});
