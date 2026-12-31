import { ChevronLeft, ChevronRight } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { tuning, roots, type Form } from "./engine";
export function Pager({
  n,
  index,
  set,
  label = "폼",
}: {
  n: number;
  index: number;
  set: (n: number) => void;
  label?: string;
}) {
  return (
    <div className="pager">
      <button
        aria-label={"이전 " + label}
        disabled={n < 2}
        onClick={() => set((index + n - 1) % n)}
      >
        <ChevronLeft />
      </button>
      <span>
        {label} {index + 1} / {n}
      </span>
      <button
        aria-label={"다음 " + label}
        disabled={n < 2}
        onClick={() => set((index + 1) % n)}
      >
        <ChevronRight />
      </button>
    </div>
  );
}
export function Board(props: Parameters<typeof Neck>[0]) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    if (!box.current) return;
    const observer = new ResizeObserver(([entry]) =>
      setWidth(entry.contentRect.width),
    );
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);
  const { lo, hi, mini } = props;
  if (mini) return <Neck {...props} />;
  const mid = Math.floor((lo + hi) / 2);
  return (
    <div
      ref={box}
      className={
        width > 0 && width < 42 + 21 * (hi - lo + 1)
          ? "neck-wrap split"
          : "neck-wrap"
      }
    >
      {width > 0 && width < 42 + 21 * (hi - lo + 1) ? (
        <>
          <Neck {...props} hi={mid} />
          <Neck {...props} lo={mid + 1} />
        </>
      ) : (
        <Neck {...props} />
      )}
    </div>
  );
}
function Neck({
  form = [],
  lo,
  hi,
  s,
  pick,
  selected = [],
  mini = false,
  listeningString,
  major,
  originLabel = "Major 위치",
  attempt,
  live,
}: {
  form?: Form;
  lo: number;
  hi: number;
  s: number;
  pick?: (j: number, f: number) => void;
  selected?: number[];
  mini?: boolean;
  listeningString?: number;
  major?: Form;
  originLabel?: string;
  attempt?: number[];
  live?: { positions: number[][]; compact: boolean };
}) {
  const start = mini
    ? Math.max(lo, Math.min(...form.map((t) => t.fret)) - 1)
    : lo;
  const end = mini
    ? Math.min(hi, Math.max(start + 4, ...form.map((t) => t.fret + 1)))
    : hi;
  const fs = Array.from({ length: end - start + 1 }, (_, j) => start + j);
  return (
    <div className={"scroll " + (mini ? "mini" : "")}>
      <div
        className="board"
        style={{
          gridTemplateColumns:
            (mini ? "" : "var(--label-width,54px) ") +
            "repeat(" +
            fs.length +
            ",minmax(0,1fr))",
        }}
      >
        {!mini && (
          <>
            <div className="string" />
            {fs.map((f) => (
              <div className="num" key={f}>
                {f}
              </div>
            ))}
          </>
        )}
        {tuning.map((p, j) => {
          const k = j - s,
            active = k >= 0 && k < 3;
          if (mini && !active) return null;
          const from = major?.[k]?.fret ?? attempt?.[k] ?? -1;
          const to = form[k]?.fret;
          const move = active && from >= 0 && to !== undefined && from !== to;
          const left = move ? Math.min(from, to) : 0;
          const right = move ? Math.max(from, to) : 0;
          const show = !attempt && move && right >= start && left <= end;
          const pos = (f: number) =>
            Math.min(100, Math.max(0, (100 * (f - start + 0.5)) / fs.length));
          return (
            <div
              className={
                "row" +
                (listeningString === j + 1 ? " listening-row" : "") +
                (show ? " moving" : "") +
                (attempt && active ? " reviewing" : "")
              }
              key={j}
            >
              {!mini && (
                <div className={"string " + (active ? "active" : "")}>
                  {j + 1} <span>{roots[p % 12]}</span>
                </div>
              )}
              {fs.map((f) => {
                const t = form[k]?.fret === f ? form[k] : null;
                const marker =
                  (j === 2 && [3, 5, 7, 9].includes(f % 12)) ||
                  (f !== 0 && f % 12 === 0 && (j === 1 || j === 3));
                return (
                  <div
                    className={
                      "cell " + (active ? "on " : "") + (f === 0 ? "open" : "")
                    }
                    key={f}
                  >
                    <i
                      style={{
                        height: mini ? 1 : 1 + Math.floor(j / 2) * 0.65,
                      }}
                    />
                    {marker && !mini && <b />}
                    {active && live?.positions[k]?.includes(f) && (
                      <span
                        className={
                          "tone live-note" + (live.compact ? " solid" : "")
                        }
                        title={"감지 위치 · " + (j + 1) + "번 줄 " + f + "프렛"}
                      >
                        {roots[(p + f) % 12]}
                        {Math.floor((p + f) / 12) - 1}
                        <small>{f}F</small>
                      </span>
                    )}
                    {move && from === f && (
                      <span
                        className={major ? "origin" : "wrong-fret"}
                        title={
                          (major ? originLabel : "내 입력") +
                          " · " +
                          (j + 1) +
                          "번 줄 " +
                          f +
                          "프렛"
                        }
                      >
                        {major ? major[k].name : "×"}
                      </span>
                    )}
                    {t && (
                      <span
                        className={
                          "tone c" +
                          t.role +
                          (t.bass ? " bass" : "") +
                          (attempt && from === to ? " matched" : "")
                        }
                        title={t.string + "번 줄 " + f + "프렛 " + t.name}
                      >
                        {!mini && (
                          <>
                            {t.name}
                            <small>{t.degree}</small>
                          </>
                        )}
                      </span>
                    )}
                    {pick && active && (
                      <button
                        aria-label={j + 1 + "번 줄 " + f + "프렛"}
                        aria-pressed={selected[k] === f}
                        onClick={() => pick(k, f)}
                      >
                        {selected[k] === f ? "●" : ""}
                      </button>
                    )}
                  </div>
                );
              })}
              {show && (
                <div className="arrow-track">
                  <span
                    role="img"
                    aria-label={
                      j +
                      1 +
                      "번 줄 " +
                      from +
                      "프렛에서 " +
                      to +
                      "프렛으로 이동"
                    }
                    className={"shift " + (to < from ? "left" : "right")}
                    style={{
                      left: pos(left) + "%",
                      width: pos(right) - pos(left) + "%",
                    }}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
export function Legend({ form }: { form: Form }) {
  return (
    <div className="legend">
      {[0, 1, 2].map((role) => {
        const t = form.find((v) => v.role === role)!;
        return (
          <span key={role}>
            <i className={"c" + role} />
            {t.name} <small>{role === 0 ? "루트" : t.degree + "도"}</small>
          </span>
        );
      })}
      <span>
        <i className="ring" />
        베이스
      </span>
    </div>
  );
}
