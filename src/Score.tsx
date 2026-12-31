import {useLayoutEffect,useRef,useState} from "react";
import type {Step} from "./diatonic";
import {staffStep,signature,ledger} from "./notation";
import license from "./fonts/Bravura-LICENSE.txt?raw";

export function Score({root,steps,index,test,choose}:{
  root:number; steps:Step[]; index:number; test:boolean; choose:(n:number)=>void
}) {
  const box=useRef<HTMLDivElement>(null);
  const [width,setWidth]=useState(740);
  const [visible,show]=useState(true);
  const [voice,focus]=useState(-1);
  const [links,link]=useState(true);
  const {glyph,positions}=signature(root);
  const notes=steps.map(step=>step.form.map(staffStep));
  const left=44+positions.length*12;
  const spacing=Math.min(164,Math.max(72,(width-left-4)/steps.length));
  const x=(i:number)=>left+(i+.5)*spacing;
  const bottom=12+Math.max(11,...notes.flat())*5;
  const y=(k:number)=>bottom-5*k;
  const height=bottom+Math.max(5,-Math.min(...notes.flat()))*5+10;
  const w=left+spacing*steps.length;
  const colors=["#ffb370","#70dfcf","#baa7ff"];
  const active=Math.min(index,steps.length-1);
  useLayoutEffect(()=>{
    const obs=new ResizeObserver(([e])=>setWidth(e.contentRect.width));
    obs.observe(box.current!);
    return ()=>obs.disconnect();
  },[]);
  useLayoutEffect(()=>{
    const el=box.current!;
    if(el.clientWidth>=el.scrollWidth) return;
    el.scrollLeft=index===0 ? 0 : (visible?x(active):(active+.5)*el.scrollWidth/steps.length)-el.clientWidth/2;
  },[index,width,visible]);
  return <div className="score">
    <div className="score-tools">
      <button onClick={()=>show(!visible)} aria-expanded={visible}>{visible?"오선보 접기":"오선보 펼치기"}</button>
      {visible&&<>
        <div role="group" aria-label="성부 강조">
          {["전체","상성부","중성부","하성부"].map((v,i)=>
            <button key={v} aria-pressed={voice===i-1} onClick={()=>focus(i-1)}
              style={{color:i?colors[i-1]:undefined}}>{v}</button>)}
        </div>
        <label><input type="checkbox" checked={links} onChange={e=>link(e.target.checked)}/> 성부 연결선</label>
        <span>기타 기보 · 실음보다 1옥타브 위</span>
      </>}
    </div>
    <div className="score-scroll" ref={box}>
      <div style={{width:visible?w:"100%",margin:"auto",minWidth:visible?w:steps.length*68}}>
        <div className="score-chords" style={{paddingLeft:visible?left:0,gridTemplateColumns:"repeat("+steps.length+",1fr)"}}>
          {steps.map((v,i)=><button key={i} disabled={test}
            aria-current={index===i?"step":undefined} className={test&&index>i?"passed":""}
            onClick={()=>choose(i)}>
            <small>{test&&index>i?"✓ ":""}{v.degree}</small>
            <strong>{v.symbol}{v.key.i ? "/"+v.form[2].name:""}</strong>
          </button>)}
        </div>
        {visible&&<svg className="staff" style={{width:w,height}} width={w} height={height} role="img"
          aria-label={steps.map((v,i)=>(index===i?"현재 ":"")+v.symbol+" "+v.form.slice().reverse().map(t=>t.name).join(" ")).join(", ")}>
          {index<steps.length&&<rect x={x(index)-spacing/2+3} y={2} width={spacing-6} height={height-4} rx={7} fill="#ffa363" opacity=".095"/>}
          {[0,2,4,6,8].map(k=><line key={k} x1="0" x2={w} y1={y(k)} y2={y(k)} stroke="#737884"/>)}
          <text x="5" y={y(2)}>{"\uE052"}</text>
          {positions.map((k,i)=><text key={i} x={36+i*12} y={y(k)}>{glyph}</text>)}
          {notes.map((ns,i)=><g key={i}>
            {ledger(ns).map(k=><line key={k} x1={x(i)-13} x2={x(i)+13} y1={y(k)} y2={y(k)} stroke="#bbc1cc"/>)}
            {ns.map((n,j)=>{
              const dim=voice!==-1&&voice!==j;
              const prev=notes[i-1]?.[j];
              return <g key={j} opacity={dim?.19:1}>
                {links&&i>0&&<line x1={x(i-1)+9} y1={y(prev)} x2={x(i)-9} y2={y(n)}
                  stroke={colors[j]} strokeWidth={index===i?2.3:1.4} opacity={index===i||voice===j?1:.55}/>}
                <text x={x(i)} y={y(n)} textAnchor="middle" fill={colors[j]}>
                  <title>{steps[i].form[j].string}번 줄 · {steps[i].form[j].name}</title>{"\uE0A2"}
                </text>
              </g>;
            })}
            {!test&&<rect x={x(i)-spacing/2} y="0" width={spacing} height={height} fill="transparent" cursor="pointer" onClick={()=>choose(i)}/>}
          </g>)}
          <path d={`M${w-5},${y(8)}v40 M${w-2},${y(8)}v40`} stroke="#bbc1cc"/>
        </svg>}
      </div>
    </div>
    {visible&&<details><summary>오선보 읽기</summary>
      세로로 쌓인 음표는 동시에 울리는 세 음입니다. 같은 색을 가로로 따라가면 한 줄의 움직임이 보입니다.
      빗금 뒤는 베이스 음입니다. 음표 간격은 코드 순서를 나타내며 박자와 길이는 지정하지 않습니다.
      <details><summary>Bravura · 글꼴 라이선스</summary><pre>{license}</pre></details>
    </details>}
  </div>;
}
