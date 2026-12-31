import {readFileSync} from "node:fs";
import {join} from "node:path";
import {liveTracker,stableStrum} from "./src/strum.ts";
import {singleListener} from "./src/single.ts";
const folder=process.argv[2];
if(!folder) throw Error("Pass an extracted Triad-Trace directory");
const report=JSON.parse(readFileSync(join(folder,"report.json"),"utf8"));
const data=readFileSync(join(folder,"analysis.f32"));
const pcm=new Float32Array(data.buffer.slice(data.byteOffset,data.byteOffset+data.length));
import {noiseGate} from "./src/noise.ts";
const gate=noiseGate(process.argv[3]??report.question.noise??"off",report.question.mode==="strum");
const tracker=liveTracker(), grade=stableStrum(), detect=singleListener(process.argv[3]??report.question.noise??'off');
let differences=0;
for(const row of report.frames){
  const frame=pcm.subarray(row.offset,row.offset+row.length);
  let notes,accepted; const evidence=new Set();
  if(report.question.mode==="strum"){
    notes=tracker(frame,report.analysisRate,undefined,evidence);
    accepted=grade(gate(frame,report.analysisRate,evidence,notes)?notes:null)??[];
  }else{
    const {pitch,hit}=detect(frame,report.analysisRate);
    notes=pitch===null?[]:[pitch];
    accepted=hit===null?[]:[hit];
  }
  if(notes.join()!==row.detected.join()||accepted.join()!==row.accepted.join()) differences++;
  if(accepted.length||row.accepted.length) console.log(row.endSample/report.rate,"s",row.accepted,"=>",accepted);
}
console.log({frames:report.frames.length,differences,truncated:report.truncated});
