import { useEffect, useRef, useState } from "react";
import { ChevronDown, Check } from "lucide-react";

type Props = {
  name: string;
  field: string;
  list: string[];
  value: number[];
  change: (v: number[]) => void;
};
export function MultiSelect({ name, field, list, value, change }: Props) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    function outside(e: Event) {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [open]);
  const summary =
    value.length && value.length !== list.length
      ? value.map((i) => list[i].replaceAll(" ", "")).join(", ")
      : "전체";
  function finish() {
    setOpen(false);
    trigger.current?.focus();
  }
  function toggle(i: number) {
    const next = value.includes(i)
      ? value.filter((x) => x !== i)
      : [...value, i].sort((a, b) => a - b);
    change(next);
  }
  return (
    <div
      className={"multi field-" + field}
      ref={box}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) finish();
      }}
    >
      <span>{name}</span>
      <div className="select">
        <button
          ref={trigger}
          className="multi-trigger"
          aria-expanded={open}
          aria-label={name}
          title={summary}
          onClick={() => setOpen(!open)}
        >
          <span>{summary}</span>
          {value.length > 1 && <b>{value.length}</b>}
          <ChevronDown />
        </button>
      </div>
      {open && (
        <div className="choices" role="group" aria-label={name + " 복수 선택"}>
          <div className="choice-top">
            <button
              className={!value.length ? "any active" : "any"}
              onClick={() => change([])}
            >
              전체
            </button>
            <span>복수 선택</span>
          </div>
          <div className="options">
            {list.map((text, i) => (
              <label key={i}>
                <input
                  type="checkbox"
                  checked={value.includes(i)}
                  onChange={() => toggle(i)}
                />
                <span>{text}</span>
              </label>
            ))}
          </div>
          <button className="finish" onClick={finish}>
            <Check />
            완료
          </button>
        </div>
      )}
    </div>
  );
}
