import React, { useState } from "react";
import { Download, X } from "lucide-react";
import { tuning } from "./engine";
import type { Trace } from "./trace";

type Props = {
  trace: Trace; s:number; question:object; picked:number[]; outcome:string;
  close:()=>void; label:(n:number)=>string;
};
export function TraceDialog({ trace,s,question,picked,outcome,close,label }:Props) {
  const [frets,setFrets]=useState(["","",""]);
  const [memo,setMemo]=useState("");
  const [busy,setBusy]=useState(false);
  const [path,setPath]=useState("");
  const [error,setError]=useState("");
  const ref=React.useRef<HTMLDialogElement>(null);
  React.useEffect(()=>{
    const dialog=ref.current!;
    dialog.showModal();
    return ()=>dialog.close();
  },[]);
  const indexes=[2,1,0];
  const heard=trace.comparisons.length?trace.comparisons.filter(d=>d.end>=trace.start).flatMap(d=>d.final):trace.frames.flatMap(f=>f.accepted);
  const last=trace.frames.slice().reverse().find(f=>f.detected.length)?.detected ?? [];
  const actual=indexes.map(j=>({
    string:s+j+1, fret:frets[j]===""?null:frets[j]==="x"?"x":Number(frets[j]),
    midi:frets[j]===""||frets[j]==="x"?null:tuning[s+j]+Number(frets[j])
  }));
  async function save(){
    setBusy(true);setError("");
    try {
      const bytes=trace.export({savedAt:new Date().toISOString(),question,outcome,
        estimated:indexes.map(j=>({string:s+j+1,fret:picked[j]<0?null:picked[j]})),
        actual,memo,acceptedMidi:heard});
      const api=(window as Window & {__TAURI__?:{core:{invoke:(name:string,body:Uint8Array)=>Promise<string>}}}).__TAURI__;
      if(api) setPath(await api.core.invoke("save_trace",bytes));
      else {
        const a=document.createElement("a");
        a.href=URL.createObjectURL(new Blob([bytes],{type:"application/zip"}));
        a.download="Triad-Trace-"+Date.now()+".zip";
        a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
        setPath("브라우저 다운로드 요청 완료");
      }
    }catch(e){setError("저장 실패 · "+String(e))}
    finally{setBusy(false)}
  }
  return <dialog ref={ref} className="trace-dialog" aria-label="오인식 분석" onCancel={e=>{e.preventDefault();if(!busy)close()}}>
    <div className="between"><h2>오인식 분석</h2><button aria-label="닫기" disabled={busy} onClick={close}><X/></button></div>
    <div className="trace-summary">
      <small>{((trace.end-trace.start)/trace.rate).toFixed(2)}초 · {trace.rate} Hz · {outcome}</small>
      <strong>{heard.length?"확정한 음":"최근 감지음"}　{(heard.length?heard:last).map(label).join(" · ")||"없음"}</strong>
      <span>입력 위치　{indexes.map(j=>(s+j+1)+"번 "+(picked[j]<0?"—":picked[j]+"F")).join("　")}</span>
    </div>
    <b>실제로 연주한 프렛</b> <small>선택 사항</small>
    <div className="trace-strings">{indexes.map(j=><label key={j}>{s+j+1}번 줄
      <select disabled={busy||!!path} value={frets[j]} onChange={e=>setFrets(frets.map((f,k)=>j===k?e.target.value:f))}>
        <option value="">모름</option><option value="x">뮤트</option>
        {Array.from({length:25},(_,n)=><option key={n} value={n}>{n}F · {label(tuning[s+j]+n)}</option>)}
      </select>
    </label>)}</div>
    <textarea aria-label="분석 메모" disabled={busy||!!path} maxLength={600} rows={2} value={memo} onChange={e=>setMemo(e.target.value)} placeholder="예) 3번 줄 12프렛을 9프렛으로 감지"/>
    <small>주변 소리도 녹음될 수 있어요. WAV, 분석 파형, 장치명과 감지 기록을 내 PC에만 저장합니다.</small>
    {error&&<div role="alert">{error}</div>}
    {path?<div role="status">저장 완료<br/>{path}</div>:null}
    <div className="trace-actions">
      <button disabled={busy} onClick={close}>{path?"완료":"취소"}</button>
      {!path&&<button disabled={busy} className="primary" onClick={save}><Download/>{busy?"저장 중…":"ZIP 저장"}</button>}
    </div>
  </dialog>
}

