import { guitarFrames } from "./pcm";
import type { MeterReading, Receiver } from "./microphone";
import { liveTracker, stableStrum, strumSeconds } from "./strum";
type Invoke = <T>(cmd: string, args: { id: number }) => Promise<T>;
const invoke = (window as Window & { __TAURI__?: { core: { invoke: Invoke } } })
  .__TAURI__?.core.invoke;
export const nativeAvailable = !!invoke;
let serial = 0;
export function nativeListen(
  ready: () => void,
  receiver: Receiver,
  error: (msg: string) => void,
  meter: (reading: MeterReading) => void,
) {
  const id = ++serial;
  let closed = false,
    timer = 0,
    frames: ReturnType<typeof guitarFrames> | undefined;
  let peak = 0,
    tick = 0;
  
  let stable = stableStrum(),
    trackNotes = liveTracker();
  let target: Receiver["current"] = null;
  let opened = false;
  const trace = receiver.trace;
  function stop() {
    if (closed) return;
    closed = true;
    clearTimeout(timer);
    window.removeEventListener("pagehide", stop);
    void invoke!("end_mic", { id }).catch(() => {});
  }
  function fail() {
    if (closed) return;
    stop();
    error(
      "Windows 직접 입력을 열 수 없습니다. 입력 장치에서 기본 마이크를 선택해 보세요.",
    );
  }
  async function read() {
    try {
      if (closed) return;
      const packet = await invoke!<ArrayBuffer>("mic_frame", { id });
      if (closed) return;
      const [rate, raw] = new Uint32Array(packet, 0, 2);
      if (rate && !opened) {
        opened = true;
        ready();
      }
      // Drain the native queue during feedback. Discard the packet spanning
      // the transition and rebuild the overlapping analysis window.
      if (target !== receiver.current) {
        target = receiver.current;
        frames = undefined;
        
        stable = stableStrum();
        trackNotes = liveTracker();
        peak = tick = 0;
      } else if (rate && target) {
        frames ??= guitarFrames(rate, target.strum ? strumSeconds : undefined);
        const deliver = target;
        const device = raw ? "Windows 원음 · RAW" : "Windows 일반 입력";
        const pcm = new Float32Array(packet, 8);
        trace.raw(pcm, rate, device);
        frames(pcm, (windowData, hz, level, remaining) => {
          if (closed || receiver.current !== deliver) return;
          const peaks: import("./trace").Peak[] = [];
          const evidence = new Set<number>();
          const chord = deliver.strum ? trackNotes(windowData, hz, trace.active ? peaks : undefined, evidence) : undefined;
          const single = deliver.single?.(windowData, hz, trace.active ? peaks : undefined);
          const pitch = single?.pitch ?? null;
          const allowed = deliver.gate?.(windowData, hz, evidence, chord, pitch) ?? true;
          peak = Math.max(peak, level);
          if (++tick % (deliver.strum ? 2 : 3) === 0) {
            meter({ level: peak, pitch, chord, device });
            peak = 0;
          }
          if (deliver.strum) {
            const heard = stable(allowed ? chord ?? null : null);
            trace.log(windowData,hz,chord ?? [],heard ?? [],peaks,trace.end-remaining);
            deliver.judge?.(windowData,hz,chord??[],heard,!allowed);
            return;
          }
          const value = single?.hit ?? null;
          trace.log(windowData,hz,pitch===null?[]:[pitch],value===null?[]:[value],peaks,trace.end-remaining);
          if (value !== null) deliver(value);
        });
      }
      if (!closed) timer = window.setTimeout(read, 24);
    } catch {
      fail();
    }
  }
  window.addEventListener("pagehide", stop);
  void invoke!("begin_mic", { id }).then(read, fail);
  return stop;
}
