import { rms } from "./pitch.ts";

export type Peak = {freq:number; midi:number; level:number};
type Frame = {end:number; samples:Float32Array; detected:number[]; accepted:number[]; peaks:Peak[]; level:number};
type Block = {at:number; samples:Float32Array};
export class Trace {
  active = false;
  comparisons: (import("./basicPitch").Decision & {end:number})[]=[];
  compare(d:import("./basicPitch").Decision){
    if(!this.active)return;
    this.comparisons.push({...d,end:this.end});
    if(this.comparisons.length>64)this.comparisons.shift();
  }
  frames:Frame[] = [];
  blocks:Block[] = [];
  rate = 0;
  hz = 0;
  device = "";
  end = 0;
  dropped = false;
  start = 0;
  reset() {
    this.comparisons = [];
    this.frames = [];
    this.blocks = [];
    this.start = this.end = this.rate = this.hz = 0;
    this.dropped = false;
    this.device = "";
  }
  raw(data:Float32Array, rate:number, device:string, at=this.end) {
    if (!this.active || !data.length) return;
    this.device=device;
    this.rate=rate;
    const skip=Math.max(0,this.end-at);
    if (skip>=data.length) return;
    this.blocks.push({at:at+skip,samples:data.slice(skip)});
    this.end=at+data.length;
    this.start=Math.max(0,this.end-6*rate);
    while(this.blocks.length && this.blocks[0].at+this.blocks[0].samples.length<=this.start)
      this.blocks.shift();
  }
  log(samples:Float32Array,hz:number,detected:number[],accepted:number[],peaks:Peak[],end=this.end) {
    if (!this.active) return;
    this.hz=hz;
    this.frames.push({end,samples:samples.slice(),detected,accepted,peaks,level:rms(samples)});
    while(this.frames.length && (this.frames.length>210 ||
      this.frames[0].end-Math.round(this.frames[0].samples.length*this.rate/hz)<this.start)) {
      this.frames.shift();
      this.dropped=true;
    }
  }
  export(details:object) {
    if (!this.frames.length || !this.rate) throw Error("No input");
    const pcm=new Float32Array(this.end-this.start);
    let recorded=0;
    for(const block of this.blocks){
      const data=block.samples.subarray(Math.max(0,this.start-block.at));
      pcm.set(data,Math.max(0,block.at-this.start));
      recorded+=data.length;
    }
    const windows:Float32Array[]=[];
    let size=0, prev:Frame|undefined;
    const frames=this.frames.map(frame=>{
      const {samples,end,...meta}=frame;
      // Reuse identical overlapping samples only. Never approximate detector input.
      const hop=prev?Math.round((end-prev.end)*this.hz/this.rate):samples.length;
      const old=prev?.samples;
      const same=old && old.length===samples.length && hop>=0 && hop<samples.length &&
        samples.subarray(0,samples.length-hop).every((v,i)=>v===old[i+hop]);
      const tail=same?samples.subarray(samples.length-hop):samples;
      windows.push(tail);
      size+=tail.length;
      prev=frame;
      return {...meta,endSample:end-this.start,offset:size-samples.length,length:samples.length};
    });
    const exact=new Float32Array(size);
    let at=0;
    for (const w of windows){exact.set(w,at);at+=w.length}
    const report={version:"1.19",comparisons:this.comparisons.filter(d=>d.end>=this.start).map(({end,...d})=>({...d,endSample:end-this.start})),...details,source:this.device,rate:this.rate,analysisRate:this.hz,
      duration:pcm.length/this.rate,missingSamples:pcm.length-recorded,
      truncated:this.dropped,frames};
    return archive([
      ["input.wav",wave(pcm,this.rate)],
      ["report.json",new TextEncoder().encode(JSON.stringify(report,null,2))],
      ["analysis.f32",new Uint8Array(exact.buffer)]
    ]);
  }
}

function wave(pcm:Float32Array,rate:number){
  const b=new Uint8Array(44+pcm.length*2), d=new DataView(b.buffer);
  const tag=(at:number,s:string)=>b.set(new TextEncoder().encode(s),at);
  tag(0,"RIFF");d.setUint32(4,b.length-8,true);tag(8,"WAVEfmt ");
  d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,1,true);
  d.setUint32(24,rate,true);d.setUint32(28,rate*2,true);
  d.setUint16(32,2,true);d.setUint16(34,16,true);tag(36,"data");d.setUint32(40,b.length-44,true);
  pcm.forEach((v,i)=>d.setInt16(44+2*i,Math.round(Math.max(-1,Math.min(1,v))*32767),true));
  return b;
}

// ZIP store, ASCII names and fixed-size entries. No external dependencies.
const table=Uint32Array.from({length:256},(_,i)=>{
  for(let j=0;j<8;j++) i=(i>>>1)^((i&1)?0xedb88320:0);
  return i;
});
function archive(files:[string,Uint8Array][]){
  const out=new Uint8Array(22+files.reduce((s,[name,data])=>s+76+2*name.length+data.length,0));
  const d=new DataView(out.buffer);
  let pos=0;
  function u16(n:number){d.setUint16(pos,n,true);pos+=2}
  function u32(n:number){d.setUint32(pos,n,true);pos+=4}
  function put(b:Uint8Array){out.set(b,pos);pos+=b.length}
  const entries=files.map(([name,data])=>{
    let crc=0xffffffff;
    for (const v of data) crc=table[(crc^v)&255]^(crc>>>8);
    const offset=pos;
    u32(0x04034b50);u16(20);u16(0);u16(0);u16(0);u16(33);
    u32(~crc);u32(data.length);u32(data.length);u16(name.length);u16(0);
    put(new TextEncoder().encode(name));put(data);
    return {offset,name};
  });
  const start=pos;
  for(const {offset,name} of entries){
    u32(0x02014b50);u16(20);put(out.subarray(offset+4,offset+30));
    u16(0);u16(0);u16(0);u32(0);u32(offset);put(new TextEncoder().encode(name));
  }
  const length=pos-start;
  u32(0x06054b50);u16(0);u16(0);u16(entries.length);u16(entries.length);
  u32(length);u32(start);u16(0);
  return out;
}
