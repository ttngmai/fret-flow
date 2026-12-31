import {Score} from "./Score";
import { routes, patterns, presets, roman, progressionName, progressionRoutes, type Step } from "./diatonic";
import {singleListener} from './single';
import {noiseGate, type NoiseMode} from './noise';
import { judge,type Engine,type Decision } from "./basicPitch";
import ortLicense from "../src-tauri/ort/LICENSE.txt?raw";
import thirdPartyLicense from "../src-tauri/model/LICENSE.txt?raw";
import { Trace } from "./trace";
import { TraceDialog } from "./TraceDialog";
import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Layers,
  Route, Music,
  ArrowLeftRight,
  Shuffle,
  ChartNoAxesColumn,
  ChevronDown,
  ArrowRight,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Eye,
  Timer,
  Check,
  Mic,
  MicOff,
} from "lucide-react";
import {
  roots,
  tuning,
  qualities,
  inversions,
  sets,
  title,
  id,
  forms,
  pairs,
  matches,
  closestAnswer,
  type Key,
  type Form,
} from "./engine";
import {
  repository,
  grades,
  caught,
  summary,
  questionPool,
  unrestricted,
  type QuizFilters,
  draw,
  stats,
  type Attempt,
} from "./practice";
import { listen, type Receiver, type MeterReading } from "./microphone";
import { minLevel } from "./pitch";
import { livePositions, strumFrets } from "./strum";
import { nativeAvailable } from "./native";
import { Board, Legend, Pager } from "./Board";
import { MultiSelect } from "./MultiSelect";
import "@fontsource-variable/noto-sans-kr";
import "./style.css";

const modes = ["전위 연결", "구성음 바꾸기", "랜덤 퀴즈", "연습 기록", "다이아토닉 연결", "코드 진행"];
const descriptions = [
  "같은 코드의 세 가지 전위를 순서대로 이어서 연주해 보세요.",
  "Major와 비교하며 어떤 줄에서 음이 바뀌는지 확인하세요.",
  "지판에서 프렛을 클릭하거나 마이크로 한 줄씩 또는 스트로크로 연주하세요.",
  "이 기기에 저장된 퀴즈 결과입니다.",
  "같은 세 줄에서 장조의 일곱 화음을 연결하고 처음 운지로 돌아오세요.",
  "진행과 시작 전위를 선택하고, 같은 세 줄에서 공통음과 이동하는 음을 따라 연주하세요.",
];
const defaults = { r: 0, q: 0, s: 0, i: 0 };
const frets = Array.from({ length: 25 }, (_, i) => String(i));
const store = repository({
  getItem: (k) => localStorage.getItem(k),
  setItem: (k, v) => localStorage.setItem(k, v),
});
function read() {
  try {
    return store.load();
  } catch {
    return [];
  }
}
function Select({
  name,
  list,
  value,
  change,
  skip = false,
}: {
  name: string;
  list: string[];
  value: number;
  change: (v: number) => void;
  skip?: boolean;
}) {
  return (
    <label>
      {name}
      <div className="select">
        <select
          aria-label={name}
          value={value}
          onChange={(e) => change(+e.target.value)}
        >
          {list.map((v, i) =>
            skip && i === 0 ? null : (
              <option key={i} value={i}>
                {v}
              </option>
            ),
          )}
        </select>
        <ChevronDown />
      </div>
    </label>
  );
}
function App() {
  const [mode, setMode] = useState(0),
    [key, setKey] = useState(defaults),
    [target, setTarget] = useState(1),
    [filter, setFilter] = useState(unrestricted);
  const [lo, L] = useState(0),
    [hi, H] = useState(15),
    [rows, R] = useState(read),
    [error, E] = useState(false);
  const [revision, reset] = useState(0);
  const quiz = mode === 2,
    compare = mode === 1;
  const k = compare ? { ...key, q: target } : key;
  function change(field: keyof Key, v: number) {
    if (compare && field === "q") setTarget(v);
    else setKey({ ...key, [field]: v });
  }
  function save(a: Attempt) {
    const next = [...rows, a];
    R(next);
    try {
      store.save(next);
      E(false);
    } catch {
      E(true);
    }
  }
  const range = { lo, hi };
  return (
    <>
      <header>
        <div className="wrap bar">
          <div className="brand">
            <svg width="35" height="38" viewBox="0 0 40 42">
              <path
                fill="var(--accent)"
                d="M2 13C1-2 39-2 38 13Q36 29 23 39Q20 41 17 39Q4 29 2 13"
              />
              <path
                d="M11 19L16 10M16 25L24 10M21 30L30 13"
                stroke="#161718"
                strokeWidth="3.4"
                strokeLinecap="round"
              />
            </svg>
            Triad Lab
          </div>
          <nav>
            {[0, 1, 2, 4, 5, 3].map((j) => {
              const Icon = [Layers, ArrowLeftRight, Shuffle, ChartNoAxesColumn, Route, Music][j];
              return (
                <button
                  className={mode === j ? "chosen" : ""}
                  key={j}
                  onClick={() => setMode(j)}
                >
                  <Icon />
                  {modes[j]}
                </button>
              );
            })}
          </nav>
        </div>
      </header>
      <main className="wrap">
        <div className="heading">
          <div>
            <h1>{modes[mode]}</h1>
            <p>{descriptions[mode]}</p>
          </div>
          {mode !== 3 && (
            <button
              className="reset"
              onClick={() => {
                setKey(defaults);
                setTarget(1);
                setFilter(unrestricted);
                L(0);
                H(15);
                reset(revision + 1);
              }}
            >
              <RotateCcw />
              설정 초기화
            </button>
          )}
        </div>
        {error && (
          <p role="alert">
            연습 기록을 저장하지 못했습니다. 이번 창에서만 기록이 유지됩니다.
          </p>
        )}
        {mode >= 4 ? <Diatonic key={mode+"-"+revision} progressions={mode===5}/> : mode === 3 ? (
          <History rows={rows} />
        ) : (
          <>
            <section className="filters panel">
              {(
                [
                  ["r", "루트", roots],
                  ["q", compare ? "비교 코드" : "코드 종류", qualities],
                  ["s", "줄 세트", sets],
                  ["i", "전위", inversions],
                ] as const
              ).map(([field, name, list]) =>
                quiz ? (
                  <MultiSelect
                    key={field}
                    field={field}
                    name={name}
                    list={list}
                    value={filter[field]}
                    change={(v) =>
                      setFilter((prev) => ({ ...prev, [field]: v }))
                    }
                  />
                ) : (
                  <Select
                    key={field}
                    name={name}
                    list={list}
                    value={k[field]}
                    change={(v) => change(field, v)}
                    skip={compare && field === "q"}
                  />
                ),
              )}
              <Range {...{lo,hi,L,H}}/>
            </section>
            <React.Fragment
              key={quiz ? "quiz" : [revision, mode, id(k), lo, hi].join("/")}
            >
              {quiz ? (
                <QuizSession
                  {...range}
                  filter={filter}
                  rows={rows}
                  save={save}
                  revision={revision}
                />
              ) : compare ? (
                <Compare {...range} k={k} />
              ) : (
                <Connect {...range} k={k} go={(v) => change("i", v)} />
              )}
            </React.Fragment>
          </>
        )}
      </main>
    </>
  );
}
type Settings = { lo: number; hi: number; k: Key };
const empty = (
  <section className="panel empty">
    이 조건에서는 연주할 수 있는 폼이 없습니다. 프렛 구간을 넓히거나 다른 조건을
    선택하세요.
  </section>
);
function Connect({ k, lo, hi, go }: Settings & { go: (v: number) => void }) {
  const groups = inversions.map((_, i) => forms({ ...k, i }, lo, hi));
  const available = [0, 1, 2].filter((i) => groups[i].length);
  const i = available.includes(k.i) ? k.i : available[0];
  const [n, N] = useState(0);
  if (i === undefined) return empty;
  const a = groups[i][n];
  function move(d: number) {
    go(
      available[
        (available.indexOf(i) + d + available.length) % available.length
      ],
    );
  }
  return (
    <>
      {i !== k.i && (
        <p>선택한 전위가 구간에 없어 {inversions[i]}를 표시합니다.</p>
      )}
      <section className="panel feature">
        <div className="between">
          <h2>
            {title(k)} <em>{inversions[i]}</em>
          </h2>
          <div className="actions">
            <button onClick={() => move(-1)} disabled={available.length < 2}>
              <ChevronLeft />
              이전
            </button>
            <button
              className="primary"
              onClick={() => move(1)}
              disabled={available.length < 2}
            >
              다음 전위
              <ChevronRight />
            </button>
          </div>
        </div>
        <Board form={a} lo={lo} hi={hi} s={k.s} />
        <div className="between footer">
          <Legend form={a} />
          <Pager n={groups[i].length} index={n} set={N} />
        </div>
      </section>
      <h3>전위 흐름</h3>
      <div className="flow">
        {groups.map((g, j) => {
          const f = j === i ? a : g[0];
          return (
            <React.Fragment key={j}>
              {j > 0 && <ArrowRight />}
              <button
                disabled={!f}
                className={"panel card " + (i === j ? "current" : "")}
                onClick={() => go(j)}
              >
                <div>
                  <strong>
                    {inversions[j]}
                    {j === i && <Check />}
                  </strong>
                  <p>
                    {f
                      ? "베이스 " +
                        f.find((t) => t.bass)!.name +
                        "  ·  " +
                        f.map((t) => t.fret).join(" – ")
                      : "구간 밖"}
                  </p>
                </div>
                {f && <Board mini form={f} s={k.s} lo={lo} hi={hi} />}
              </button>
            </React.Fragment>
          );
        })}
      </div>
    </>
  );
}
function Compare({ k, lo, hi }: Settings) {
  const [n, N] = useState(0);
  const options = pairs(forms({ ...k, q: 0 }, lo, hi), forms(k, lo, hi));
  if (!options.length) return empty;
  const { x, y } = options[n];
  const positions = [...x, ...y].map((t) => t.fret);
  const bass = (a: Form) => a.find((t) => t.bass)!.name;
  return (
    <section className="panel feature">
      <div className="between">
        <h2>{inversions[k.i]} 비교</h2>
        <Pager n={options.length} index={n} set={N} label="조합" />
      </div>
      <div className="duo">
        {[x, y].map((a, j) => (
          <div key={j}>
            <h3>
              {title({ ...k, q: j ? k.q : 0 })}
              {j === 1 && <small className="origin-key">◌ Major 위치</small>}
            </h3>
            <Board
              form={a}
              major={j === 1 ? x : undefined}
              s={k.s}
              lo={Math.max(lo, Math.min(...positions) - 2)}
              hi={Math.min(hi, Math.max(...positions) + 2)}
            />
          </div>
        ))}
      </div>
      <h3>
        베이스 {bass(x)} {bass(x) === bass(y) ? "유지" : "→ " + bass(y)}
      </h3>
      {x.map((t, j) => {
        const b = y[j],
          d = b.fret - t.fret;
        return (
          <div className="line" key={j}>
            <span>{t.string}번 줄</span>
            <span>
              {t.name} ({t.degree}) → {b.name} ({b.degree})
            </span>
            <span>
              {t.fret} → {b.fret}프렛
            </span>
            <b>{d ? (d > 0 ? "+" : "") + d + "프렛" : "유지"}</b>
          </div>
        );
      })}
    </section>
  );
}
function noteLabel(midi: number) {
  return roots[midi % 12] + (Math.floor(midi / 12) - 1);
}
function MicMeter({ reading }: { reading: MeterReading }) {
  const { level, pitch, device } = reading;
  const db = 20 * Math.log10(Math.max(level, 1e-6));
  return (
    <div className="meter">
      <span title={device}>{device || "마이크"}</span>
      <meter min={-100} max={0} value={db} aria-label="필터 전 입력 레벨" />
      <span>
        {level < 1e-5 ? "입력 미약 (−100 dBFS 이하)" : Math.round(db) + " dBFS"}
      </span>
      <b>
        {level < minLevel
          ? "탄현해도 레벨이 낮으면 입력 장치와 소음 억제 설정을 확인하세요."
          : reading.chord !== undefined
            ? reading.chord?.length === 3
              ? "세 음 확인 중"
              : reading.chord && reading.chord.length > 3
                ? "다른 줄의 울림을 멈춰 주세요"
                : "세 음을 함께 울려 주세요"
            : pitch === null
              ? "다음 탄현을 기다리고 있어요"
              : "감지음 " + noteLabel(pitch)}
      </b>
    </div>
  );
}
type QuizProps = Omit<Settings, "k"> & {
  filter: QuizFilters;
  rows: Attempt[];
  save: (a: Attempt) => void;
};
function useQuizMic() {
  const [noise,setNoise]=useState<NoiseMode>('normal');
  const [engine,setEngine]=useState<Engine>(nativeAvailable?"Hybrid":"DSP");
  const [strum, setStrum] = useState(false);
  const [mic, setMic] = useState<"off" | "waiting" | "listening">("off");
  const [message, setMessage] = useState("");
  const [reading, readLevel] = useState<MeterReading>();
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [device, setDevice] = useState(nativeAvailable ? "wasapi" : "");
  React.useEffect(() => {
    const media = navigator.mediaDevices;
    if (!media) return;
    function refresh() {
      void media
        .enumerateDevices()
        .then((list) =>
          setDevices(
            list.filter(
              (d) =>
                d.kind === "audioinput" &&
                d.deviceId &&
                d.deviceId !== "default",
            ),
          ),
        )
        .catch(() => {});
    }
    refresh();
    media.addEventListener("devicechange", refresh);
    return () => media.removeEventListener("devicechange", refresh);
  }, [mic]);
  const stop = React.useRef<(() => void) | undefined>(undefined);

  const [receiver] = useState<Receiver>(()=>({current:null,trace:new Trace()}));
  const [analyze,setAnalyze] = useState(false);
  React.useEffect(() => () => stop.current?.(), []);
  function stopMic() {
    stop.current?.();
    stop.current = undefined;
    setMic("off");
    setMessage("");
  }
  function startMic(input = device) {
    stop.current?.();
    readLevel(undefined);
    setMic("waiting");
    setMessage(
      input === "wasapi"
        ? "Windows 기본 입력 장치에 연결 중입니다."
        : "마이크 접근을 허용해 주세요.",
    );
    stop.current = listen(
      () => {
        setMic("listening");
        setMessage("");
      },
      receiver,
      (error) => {
        setMic("off");
        setMessage(error);
      },
      readLevel,
      input,
    );
  }

  return {
    strum,
    setStrum,
    mic,
    message,
    setMessage,
    reading,
    readLevel,
    device,
    setDevice,
    devices,
    receiver, analyze, setAnalyze,engine,setEngine,noise,setNoise,
    startMic,
    stopMic,
  };
}
function QuizSession({ revision, ...props }: QuizProps & { revision: number }) {
  const audio = useQuizMic();
  return (
    <Quiz
      {...props}
      audio={audio}
      key={[revision, JSON.stringify(props.filter), props.lo, props.hi].join(
        "/",
      )}
    />
  );
}
function Quiz({
  filter,
  lo,
  hi,
  rows,
  save,
  audio,
  drill,
}: QuizProps & { drill?: {step:Step; advance:()=>void; last:boolean}; audio: ReturnType<typeof useQuizMic> }) {
  const {
    strum,
    setStrum,
    mic,
    message,
    setMessage,
    reading,
    readLevel,
    device,
    setDevice,
    devices,
    receiver,
    startMic,
    stopMic,
  } = audio;
  const {analyze,setAnalyze,engine,setEngine,noise,setNoise}=audio;
  const [decision,report]=useState<Decision>();
  const trace=receiver.trace;
  const [showTrace,show]=useState(false);
  const [traceHint,hint]=useState("");
  const [pool] = useState(() => drill ? [drill.step.key] : questionPool(filter, lo, hi));
  const [q, Q] = useState(() => draw(pool, rows, rows.at(-1)) ?? pool[0]);
  const [start, S] = useState(() => performance.now());
  const [result, setResult] = useState<
    Attempt & { advanceSeconds: number; heard?: number[] }
  >();
  const [picked, P] = useState([-1, -1, -1]);
  const [n, N] = useState(0);
  const saved = React.useRef(false);

  React.useEffect(() => {
    if (showTrace || !result?.advanceSeconds) return;
    const timer = window.setTimeout(next, result.advanceSeconds * 1000);
    return () => window.clearTimeout(timer);
  }, [result,showTrace]);
  const entered = React.useRef(picked);
  React.useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if (
        !q || showTrace ||
        e.isComposing ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.shiftKey ||
        (e.target instanceof HTMLElement &&
          (e.target.isContentEditable ||
            e.target.matches("input,textarea,select") ||
            e.target.closest(".multi")))
      )
        return;
      if (e.key === "Backspace" && !result) {
        e.preventDefault();
        if (!e.repeat) inputFrets([-1, -1, -1]);
      }
      if (e.code === "Space" || e.key === " ") {
        if (result || e.repeat) e.preventDefault();
        if (result && !e.repeat) next();
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, [q, result,showTrace]);
  const micButton = (
    <button className="listening" onClick={stopMic}>
      <MicOff />
      마이크 중지
    </button>
  );
  React.useLayoutEffect(() => {
    if (showTrace) return;
    hint("");
    trace.active=analyze;
    if(!analyze || !result) trace.reset();
    if(!result)report(undefined);
    if (!q || result || mic !== "listening") return;
    saved.current = false;
    receiver.current = (pitch) => {
      if (saved.current) return;
      const frets = entered.current.slice();
      const j = frets.lastIndexOf(-1);
      if (j < 0) return;
      const fret = pitch - tuning[q.s + j];
      if (fret < lo || fret > hi) {
        setMessage(
          noteLabel(pitch) +
            "은 " +
            (q.s + j + 1) +
            "번 줄의 " +
            lo +
            "~" +
            hi +
            "프렛 밖입니다. 해당 줄을 다시 튕기세요.",
        );
        return;
      }
      frets[j] = fret;
      inputFrets(frets);
    };
    if (strum)
      receiver.current.strum = (notes) => {
        if (saved.current) return;
        const frets = strumFrets(notes, a, q.s, lo, hi);
        if (!frets) {
          setMessage(
            "감지음 " +
              notes.map(noteLabel).join(" · ") +
              "이 줄 세트나 프렛 구간에 맞지 않습니다. 다시 연주하세요.",
          );
          return;
        }
        entered.current = frets;
        P(frets);
        submit(false, frets, notes);
      };
    const owner=receiver.current;
    if (strum) owner.gate=noiseGate(noise,true);
    else owner.single=singleListener(noise);
    if(owner.strum)owner.judge=judge(engine,()=>receiver.current===owner,d=>{
      trace.compare(d);
      report(d);
    },owner.strum);
    return () => {
      receiver.current = null;
    };
  }, [q, start, result, mic, strum, analyze, showTrace, engine, noise]);
  React.useLayoutEffect(() => {
    readLevel(undefined);
    setMessage("");
  }, []);
  if (!q)
    return (
      <>
        {empty}
        {mic !== "off" && (
          <div className="mic-pause">입력 대기 중 {micButton}</div>
        )}
      </>
    );
  function inputFrets(frets: number[]) {
    if (receiver.current?.single && frets.every(f => f < 0)) receiver.current.single=singleListener(noise);
    entered.current = frets;
    P(frets);
    setMessage("");
    if (!frets.includes(-1)) submit(false, frets);
  }
  function begin(input = device) {
    inputFrets([-1, -1, -1]);
    startMic(input);
  }
  const a = drill ? [drill.step.form] : forms(q, lo, hi);
  const nextLabel = drill ? (result?.correct ? drill.last ? "결과 보기" : "다음 코드" : "다시 연주") : "다음 문제";
  function submit(revealed: boolean, frets = picked, heard?: number[]) {
    if (saved.current) return;
    saved.current = true;
    receiver.current = null;
    readLevel(undefined);
    setMessage("");
    const found = revealed ? -1 : a.findIndex((f) => matches([f], frets));
    const correct = found >= 0;
    const entry: Attempt = {
      r: q.r,
      q: q.q,
      s: q.s,
      i: q.i,
      grade: correct ? 0 : 2,
      seconds: Math.round((performance.now() - start) / 100) / 10,
      time: Date.now(),
      lo,
      hi,
      correct,
      revealed,
    };
    N(correct ? found : closestAnswer(a, frets));
    setResult({
      ...entry,
      heard,
      advanceSeconds: correct && !analyze ? 2 : 0,
    });
    save(entry);
  }
  function next() {
    if (!saved.current) return;
    if (drill && result?.correct) { saved.current=false; drill.advance(); return; }
    Q(draw(pool, rows, q) ?? q);
    setResult(undefined);
    inputFrets([-1, -1, -1]);
    saved.current = false;
    N(0);
    S(performance.now());
  }
  const missing = picked.lastIndexOf(-1);
  const liveNotes =
    mic === "listening" && strum && !result
      ? (reading?.chord ?? [])
      : undefined;
  const live = liveNotes ? livePositions(liveNotes, q.s, lo, hi) : undefined;
  const review = result && !result.correct && picked.some((f) => f >= 0);
  const fretLabels = [2, 1, 0].map(
    (j) => q.s + j + 1 + "번 줄 " + (picked[j] < 0 ? "—" : picked[j] + "F"),
  );
  return (
    <section className="panel feature quiz">
      <div className="between">
        <h2>
          {drill?.step.symbol ?? title(q)} <em>{inversions[q.i]}</em>
        </h2>
        <strong>
          <small className="pool-size">{drill ? "베이스 "+drill.step.form[2].fret+"F" : pool.length+"개 조합"}</small>
          {sets[q.s]}번 줄
        </strong>
      </div>
      {result ? (
        <>
          {mic !== "off" && (
            <div className="mic-pause">
              마이크 켜짐 · 다음 문제까지 인식 일시 정지 {micButton}
            </div>
          )}
          {result.heard && (
            <div className="heard">
              감지음　{result.heard.map(noteLabel).join(" · ")}　
              {result.correct
                ? "같은 음높이의 대표 폼"
                : "음높이로 추정한 입력 위치"}
            </div>
          )}
          <Board
            s={q.s}
            lo={lo}
            hi={hi}
            form={a[n]}
            attempt={review ? picked : undefined}
          />
          <div className="between footer">
            {review ? (
              <div className="review-key">
                <span>● 정답</span>
                <span>× 내 입력</span>
                <span>✓ 일치</span>
              </div>
            ) : (
              <Legend form={a[n]} />
            )}
            <Pager n={a.length} index={n} set={N} />
          </div>
          {review && (
            <div className="corrections">
              {[2, 1, 0].map((j) => {
                const t = a[n][j],
                  diff = t.fret - picked[j];
                return (
                  <span key={j}>
                    {t.string}번 줄　
                    {picked[j] < 0 ? (
                      "미입력"
                    ) : diff === 0 ? (
                      "✓ " + t.fret + "F"
                    ) : (
                      <>
                        <del>{picked[j]}F</del> → <b>{t.fret}F</b> (
                        {diff > 0 ? "+" : ""}
                        {diff}프렛)
                      </>
                    )}
                  </span>
                );
              })}
            </div>
          )}
          {result.correct ? (
            <div
              className="feedback success"
              role="status"
              style={
                {
                  "--delay": result.advanceSeconds + "s",
                } as React.CSSProperties
              }
            >
              <Check /> <strong>정답입니다!</strong>
              {result.seconds.toFixed(1)}초
              {result.advanceSeconds>0 && <span>
                {result.advanceSeconds}초 후{" "}
                {drill ? drill.last ? "결과를 표시합니다." : "다음 코드로 넘어갑니다." : pool.length === 1
                  ? "다시 연습합니다."
                  : "다음 문제로 넘어갑니다."}
              </span>}
            </div>
          ) : (
            <>
              <p className="feedback miss" role="status">
                <Timer /> {result.seconds.toFixed(1)}초 ·{" "}
                {result.revealed
                  ? "못 잡음 · 정답을 확인했습니다."
                  : "오답입니다. · " +
                    (result.heard ? "추정 프렛 " : "입력한 프렛 ") +
                    fretLabels.join(" → ")}
              </p>
              <div className="actions">
                <button
                  className="primary"
                  aria-label={nextLabel}
                  onClick={next}
                >
                  {nextLabel}
                  <kbd>Space</kbd>
                  <ChevronRight />
                </button>
              </div>
            </>
          )}
          {result.correct && !result.advanceSeconds && <div className="actions">
            <button className="primary" aria-label={nextLabel} onClick={next}>{nextLabel} <kbd>Space</kbd><ChevronRight/></button>
          </div>}
          {result.advanceSeconds > 0 && (
            <div className="shortcut">
              <kbd>Space</kbd> 바로 넘기기
            </div>
          )}
        </>
      ) : (
        <>
          {liveNotes && (
            <div className="live-strip">
              <strong>실시간 감지</strong>
              <div>
                {liveNotes.length ? (
                  liveNotes.map((p) => <b key={p}>{noteLabel(p)}</b>)
                ) : (
                  <span>소리 대기 중</span>
                )}
              </div>
              <small>
                {liveNotes.length}음 ·{" "}
                {live?.compact
                  ? "추정 운지"
                  : liveNotes.length === 3
                    ? "줄 세트·프렛 범위 확인"
                    : "같은 음의 후보 위치"}
              </small>
            </div>
          )}
          <Board
            s={q.s}
            lo={lo}
            hi={hi}
            selected={picked}
            live={live}
            listeningString={
              mic === "listening" && !strum ? q.s + missing + 1 : undefined
            }
            pick={(j, f) => {
              const frets = picked.map((v, l) =>
                j === l ? (v === f ? -1 : f) : v,
              );
              inputFrets(frets);
            }}
          />
          <div className="status" aria-live="polite">
            {strum && mic === "listening" ? (
              <>
                {" "}
                <b>{sets[q.s]}번 줄</b>만 한 번에 쓸고 0.5초 이상 울려 주세요.
                다른 줄은 뮤트하세요.
              </>
            ) : mic === "listening" ? (
              <>
                {[3, 2, 1].map((i) => q.s + i).join(" → ")}번 줄 순서입니다.
                지금 <b>{q.s + missing + 1}번 줄</b>을 튕기세요. 앞줄이 울려도 다음 줄을 차례로 튕겨 주세요.
              </>
            ) : mic === "waiting" ? null : (
              "세 줄에 프렛을 하나씩 선택하면 자동으로 채점합니다."
            )}
            {mic !== "waiting" && !(strum && mic === "listening") && (
              <>
                　<b>{fretLabels.join("　")}</b>
              </>
            )}
            {message && <div className="warning">{message}</div>}
          </div>
          {mic === "listening" && reading && <MicMeter reading={reading} />}
          <div className="mic-style" role="group" aria-label="마이크 연주 방식">
            <span>마이크 연주 방식</span>
            {["한 줄씩", "스트로크"].map((label, index) => (
              <button
                key={label}
                aria-pressed={strum === (index === 1)}
                onClick={() => {
                  if (strum === (index === 1)) return;
                  setStrum(index === 1);
                  readLevel(undefined);
                  if (mic === "listening") inputFrets([-1, -1, -1]);
                }}
              >
                {label}
              </button>
            ))}
          </div>
          {strum && nativeAvailable && <div className="engine-panel">
            <div className="mic-style" role="group" aria-label="스트로크 판정 방식">
              <span>판정 방식</span>
              {(["DSP","Hybrid","AI"] as const).map(e=><button key={e}
                aria-pressed={engine===e} onClick={()=>{
                  if(engine===e)return;
                  readLevel(undefined);setEngine(e);inputFrets([-1,-1,-1]);
                }}>{e}</button>)}
            </div>
            <small>{engine==="DSP"?"기존 주파수 분석으로 채점합니다.":engine==="AI"?
              "Basic Pitch가 연속으로 검출한 세 음으로 채점합니다.":
              "주파수 분석과 Basic Pitch를 함께 사용합니다."} 실시간 지판은 DSP 기준입니다.</small>
            <details><summary>Basic Pitch · ONNX Runtime · 라이선스</summary>
              <pre>{thirdPartyLicense}</pre><pre>ONNX Runtime · MIT{"\n"}{ortLicense}</pre></details>
          </div>}
          <div className="actions">
            <label>소음 차단{" "}
              <select aria-label="소음 차단" value={noise} disabled={!!result}
                onChange={e=>{
                  setNoise(e.target.value as NoiseMode);
                  if(mic==="listening"){readLevel(undefined);inputFrets([-1,-1,-1]);}
                }}>
                <option value="normal">기본</option>
                <option value="strong">강하게</option>
                <option value="off">끄기</option>
              </select>
            </label>
            <select
              className="device"
              aria-label="입력 장치"
              disabled={mic === "waiting"}
              value={device}
              onChange={(e) => {
                const value = e.target.value;
                setDevice(value);
                if (mic === "listening") begin(value);
              }}
            >
              {nativeAvailable && (
                <option value="wasapi">기타용 직접 입력</option>
              )}
              <option value="">기본 마이크</option>
              {devices.map((d, i) => (
                <option key={d.deviceId} value={d.deviceId}>
                  {d.label || "마이크 " + (i + 1)}
                </option>
              ))}
            </select>
            {mic === "off" ? (
              <button onClick={() => begin()}>
                <Mic />
                마이크로 풀기
              </button>
            ) : (
              micButton
            )}
            <button onClick={() => submit(true)}>
              <Eye />
              정답 보기
            </button>
            <button
              onClick={() => inputFrets([-1, -1, -1])}
              disabled={picked.every((f) => f < 0)}
            >
              입력 초기화 <kbd>Backspace</kbd>
            </button>
          </div>
          <div className="status">
            {mic === "listening"
              ? "마이크는 다음 문제에서도 켜져 있습니다. "
              : ""}
            {drill ? "가이드와 같은 위치를 연주하세요. 오답이나 정답 보기 후에는 같은 코드를 다시 연주합니다." : "정답 보기를 누르면 ‘못 잡음’으로 기록됩니다."}
          </div>
        </>
      )}
      {strum && decision && <div className="engine-summary" role="status">
        <b>{decision.engine}</b>
        {decision.reason==="fallback"?"AI 실행 불가 · DSP로 전환":decision.reason==="pending"?"음 확인 중":
          decision.reason==="agree"?"두 엔진 일치":decision.reason==="octave"?"옥타브 보정":
          decision.reason==="recover"?"누락음 보완":decision.reason==="AI"?"AI 판정":"DSP 판정"}
        {decision.scores.length>0 && <small>ONNX Runtime {decision.runtime} · AI 응답 {decision.ms}ms</small>}
        {analyze && <small>DSP {decision.dsp.map(noteLabel).join(" · ")||"—"}　AI {decision.ai.map(noteLabel).join(" · ")||"—"}</small>}
      </div>}
      {(!result || analyze) && <div className="trace-bar">
        <label><input type="checkbox" checked={analyze} disabled={!!result||mic==="waiting"} onChange={e=>setAnalyze(e.target.checked)}/>오인식 분석 모드</label>
        <span>{!analyze?"켜면 최근 6초만 임시 녹음":
          result?"채점 시점에 녹음 정지":mic==="listening"?"● 최근 6초 임시 녹음 중 · 자동 넘김 꺼짐":"마이크로 풀기를 눌러 시작하세요"}</span>
        {analyze && (mic==="listening"||result) && <button onClick={()=>{
          if(!trace.frames.length){hint(result?"이 문제에 녹음된 입력이 없습니다.":"마이크 입력을 잠시 기다린 뒤 눌러 주세요.");return}
          show(true);
        }}>분석 자료 저장</button>}
        {traceHint && <span role="status">{traceHint}</span>}
      </div>}
      {showTrace && <TraceDialog trace={trace} picked={picked} s={q.s} label={noteLabel}
        question={{...q,chord:title(q),inversion:inversions[q.i],lo,hi,mode:strum?"strum":"single",noise,engine:strum?engine:"DSP"}}
        outcome={!result?"미채점":result.revealed?"정답 보기":result.correct?"정답":"오답"}
        close={()=>show(false)}/>}
    </section>
  );
}
function History({ rows }: { rows: Attempt[] }) {
  const { hits, misses, average } = summary(rows);
  return (
    <section className="panel feature">
      <h2>총 {rows.length}회</h2>
      <p>
        잡음 {hits}회 · 못 잡음 {misses}회
      </p>
      <div className="average">
        평균 소요 시간　{average === null ? "—" : average.toFixed(1) + "초"}
      </div>
      <p>
        잡음으로 기록된 문제만 계산합니다. 문제가 나온 뒤 세 번째 입력이 완료될
        때까지의 시간입니다.
      </p>
      <h3>자주 막히는 조건</h3>
      <p>못 잡았거나 15초 이상 걸린 문제를 집계합니다.</p>
      {stats(rows)
        .filter((v) => v.hard)
        .slice(0, 10)
        .map((v) => (
          <div className="line" key={id(v.key)}>
            <strong>{title(v.key)}</strong>
            <span>{inversions[v.key.i]}</span>
            <span>{sets[v.key.s]}번 줄</span>
            <b>
              {v.hard} / {v.total}회
            </b>
          </div>
        ))}
      <h3>최근 연습</h3>
      {rows
        .slice(-20)
        .reverse()
        .map((a) => (
          <div className="line" key={a.time}>
            <span>
              {title(a)} · {inversions[a.i]}
            </span>
            <span>
              {sets[a.s]}번 줄 · {a.lo}~{a.hi}F
            </span>
            <span>
              {grades[caught(a) ? 0 : 1]}
              {a.revealed ? " · 정답 보기" : ""}
            </span>
            <span>{a.seconds}초</span>
          </div>
        ))}
    </section>
  );
}
createRoot(document.getElementById("root")!).render(<App />);


function Range({lo,hi,L,H}:{lo:number;hi:number;L:(n:number)=>void;H:(n:number)=>void}) {
  return (
              <div className="range">
                프렛 구간
                <div>
                  <Select
                    name="시작 프렛"
                    list={frets}
                    value={lo}
                    change={(n) => {
                      L(n);
                      H(Math.max(n, hi));
                    }}
                  />
                  –
                  <Select
                    name="끝 프렛"
                    list={frets}
                    value={hi}
                    change={(n) => {
                      H(n);
                      L(Math.min(n, lo));
                    }}
                  />
                </div>
              </div>
  );
}

function Diatonic({progressions}:{progressions:boolean}) {
  const [root,R] = useState(0), [s,S] = useState(0), [pattern,P] = useState(0);
  const [lo,L] = useState(1), [hi,H] = useState(12);
  const [choice,C] = useState(0);
  const [custom,edit] = useState([1,4,0,5]);
  const order = presets[pattern] ?? custom;
  const options = React.useMemo(()=>progressions
    ? progressionRoutes(root,s,order,lo,hi)
    : routes(root,s,pattern,lo,hi),[root,s,pattern,lo,hi,order,progressions]);
  const selected = Math.min(choice,Math.max(0,options.length-1));
  const labels = options.map(([start])=>inversions[start.key.i]+" · "+start.form[2].fret+"F");
  return <>
    <section className={"panel filters diatonic"+(progressions?" progression":"")}>
      <Select name="장조" list={roots} value={root} change={v=>{R(v);C(0)}}/>
      <Select name="진행" list={progressions?[...presets.map(progressionName),"직접 구성"]:patterns} value={pattern} change={v=>{P(v);C(0)}}/>
      <Select name="줄 세트" list={sets} value={s} change={v=>{S(v);C(0)}}/>
      <Select name="시작 전위 · 베이스" list={labels.length?labels:["없음"]} value={selected} change={C}/>
      <Range {...{lo,hi,L:v=>{L(v);C(0)},H:v=>{H(v);C(0)}}}/>
    </section>
    {progressions&&pattern===presets.length&&<div className="panel order-editor">
      <strong>도수 선택</strong>
      {custom.map((d,i)=><select key={i} aria-label={(i+1)+"번째 도수"} value={d}
        onChange={e=>{const n=+e.target.value;edit(custom.map((old,j)=>i===j?n:old));if(!i)C(0)}}>
        {roman.map((v,j)=><option key={v} value={j}>{v}</option>)}
      </select>)}
      <button disabled={custom.length>=8} onClick={()=>edit([...custom,0])}>+ 추가</button>
      <button disabled={custom.length<=2} onClick={()=>edit(custom.slice(0,-1))}>끝 삭제</button>
    </div>}
    {options.length ? <Sequence root={root} key={[root,s,pattern,lo,hi,selected,...order].join("/")}
      steps={options[selected]} lo={lo} hi={hi}/> :
      <div className="panel empty">선택한 진행의 모든 코드를 잡을 수 없습니다. 프렛 구간을 넓혀 주세요.
        <button onClick={()=>{L(1);H(15);C(0)}}>1~15프렛으로 변경</button></div>}
  </>;
}

function Sequence({root,steps,lo,hi}:{root:number;steps:Step[];lo:number;hi:number}) {
  const [index,I] = useState(0);
  const [test,T] = useState(false);
  const [attempts,A] = useState<Attempt[]>([]);
  const audio = useQuizMic();
  const count = steps.length;
  const done = index === count;
  const step = steps[Math.min(index,steps.length-1)];
  const prev = steps[index-1];
  const s = step.key.s;
  const rounds: {hit:Attempt; retries:number}[] = [];
  let retries = 0;
  for(const hit of attempts){
    if(hit.correct) {
      rounds.push({hit,retries});
      retries=0;
    } else retries++;
  }
  const firstHits = rounds.filter(r=>!r.retries).length;
  function restart(quiz:boolean){
    audio.stopMic(); T(quiz); I(0); A([]);
  }
  return <>
    <section className="panel sequence">
      <div className="between">
        <strong>{done?"연결 완료":(test?"실전 채점":"운지 가이드")+" · "+(index+1)+" / "+count}</strong>
        <button onClick={()=>restart(!test)}>{test?"가이드로 돌아가기":"처음부터 실전 채점"}</button>
      </div>
      <Score root={root} steps={steps} index={index} test={test} choose={I}/>
      {test&&!done&&<p>{prev ? "직전 "+prev.symbol+" · " : "시작 위치 · "}
        {(prev??step).form.slice().reverse().map(t=>t.string+"번 "+t.fret+"F").join("　")}
        {steps[index+1] && "　 /　다음 "+steps[index+1].symbol}</p>}
      {done && <div className="round-summary">
        {rounds.map(({hit:a,retries},j)=><div key={j}>
          <b>{steps[j].symbol}</b>
          <span>{inversions[a.i]}</span>
          <span>{a.seconds.toFixed(1)}초</span>
          <span>{retries}회 재시도</span>
        </div>)}
      </div>}
      {done && <div className="between" role="status">
        <strong>첫 시도 정답 {firstHits} / {count}　·　재시도 {attempts.length-count}회　·　정답 보기 {attempts.filter(a=>a.revealed).length}회</strong>
        <button className="primary" onClick={()=>restart(true)}>한 번 더</button>
      </div>}
    </section>
    {!test ? <section className="panel feature route-guide">
      <div className="between">
        <h2>{step.symbol} <em>{inversions[step.key.i]}</em></h2>
        <div className="pager">
          <button disabled={!index} aria-label="이전 코드" onClick={()=>I(index-1)}><ChevronLeft/></button>
          <span>{prev?prev.symbol+" → "+step.symbol:"시작 코드"}</span>
          <button aria-label={index===count-1?"처음으로":"다음 코드"} onClick={()=>I((index+1)%count)}>{index===count-1?<RotateCcw/>:<ChevronRight/>}</button>
        </div>
      </div>
      <Board s={s} lo={lo} hi={hi} form={step.form} major={prev?.form} originLabel="이전 코드"/>
      <Legend form={step.form}/>
      <div className="voices">
        {step.form.map((t,j)=>{
          const old = prev?.form[j], delta = t.fret-(old?.fret??t.fret);
          return <div key={j}>
            <small>{t.string}번 줄 · {["상성부","중성부","하성부"][j]}</small>
            <strong>{old && old.name+" ("+old.degree+") → "}{t.name} ({t.degree})</strong>
            <span>{old && old.fret+" → "}{t.fret}F　<b>{!old?"시작":delta?(delta>0?"+":"")+delta+"프렛":"유지"}</b></span>
          </div>
        })}
      </div>
      <p className="route-tip">{!prev ? "코드를 선택하거나 오른쪽 화살표로 이동하세요. 각 줄을 따로 연주한 뒤 세 음을 함께 울려 보세요." :
        "옅은 표시는 직전 위치입니다. "+(step.form.some((t,j)=>t.fret===prev.form[j].fret)?"유지하는 음은 그대로 두고 나머지 음을 옮겨 보세요.":"한 줄씩 이동 방향을 확인해 보세요.")}</p>
    </section> : !done && <Quiz key={index} audio={audio} rows={[]} filter={unrestricted}
      lo={lo} hi={hi} save={a=>A(old=>[...old,a])}
      drill={{step,last:index===count-1,advance:()=>{if(index===count-1)audio.stopMic(); I(index+1)}}}/>}
  </>;
}
