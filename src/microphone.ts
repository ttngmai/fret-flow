import { rms } from "./pitch";
import { nativeListen } from "./native";
import { liveTracker, stableStrum, strumSeconds } from "./strum";
export type MeterReading = {
  level: number;
  pitch: number | null;
  device: string;
  chord?: number[] | null;
};
// A new round owns a fresh receiver. Null means the device stays open but
// samples must not enter either the pitch detector or the next round.
export type Receiver = {
  trace: import("./trace").Trace;
  current:
    (((pitch: number) => void) & { strum?: (notes: number[]) => void; single?: ReturnType<typeof import('./single').singleListener>; gate?: ReturnType<typeof import('./noise').noiseGate>; judge?: import("./basicPitch").Judge }) | null;
};
export function listen(
  onReady: () => void,
  receiver: Receiver,
  onError: (message: string) => void,
  onMeter: (value: MeterReading) => void,
  deviceId: string,
) {
  if (deviceId === "wasapi")
    return nativeListen(onReady, receiver, onError, onMeter);
  let stopped = false,
    stream: MediaStream | undefined,
    context: AudioContext | undefined,
    timer: number | undefined;
  function stop() {
    stopped = true;
    window.clearInterval(timer);
    stream?.getTracks().forEach((track) => track.stop());
    if (context && context.state !== "closed") void context.close();
  }
  async function open() {
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error();
      context = new AudioContext();
      await context.resume();
      if (stopped) return;
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          ...(deviceId ? { deviceId: { exact: deviceId } } : {}),
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
          channelCount: 1,
        },
      });
      if (stopped) {
        stop();
        return;
      }
      const track = stream.getAudioTracks()[0];
      track.onended = () => {
        if (!stopped) {
          stop();
          onError("마이크 연결이 끊어졌습니다. 다시 연결하고 시도하세요.");
        }
      };
      const analyser = context.createAnalyser(),
        rate = context.sampleRate;
      analyser.fftSize = rate > 96000 ? 16384 : rate > 48000 ? 8192 : 4096;
      const high = context.createBiquadFilter(),
        low = context.createBiquadFilter();
      high.type = "highpass";
      high.frequency.value = 70;
      low.type = "lowpass";
      low.frequency.value = 1600;
      const source = context.createMediaStreamSource(stream);
      const input = context.createAnalyser();
      input.fftSize = analyser.fftSize;
      source.connect(input);
      source.connect(high).connect(low).connect(analyser);
      const singleSize = analyser.fftSize;
      let buffer = new Float32Array(singleSize);
      const levels = new Float32Array(singleSize);
      let stable = stableStrum(),
        trackNotes = liveTracker();
      
      let target: Receiver["current"] = null;
      let freshAfter = 0;
      const trace=receiver.trace;
      let origin=0;
      let original=new Float32Array(singleSize);
      let tick = 0;
      onReady();
      timer = window.setInterval(() => {
        if (target !== receiver.current) {
          target = receiver.current;
          
          stable = stableStrum();
          trackNotes = liveTracker();
          analyser.fftSize = target?.strum
            ? Math.min(32768, 2 ** Math.ceil(Math.log2(rate * strumSeconds)))
            : singleSize;
          buffer = new Float32Array(analyser.fftSize);
          input.fftSize = trace.active ? analyser.fftSize : singleSize;
          original = new Float32Array(input.fftSize);
          origin = Math.round(context!.currentTime*rate);
          tick = 0;
          freshAfter =
            context!.currentTime +
            (target?.strum ? strumSeconds : singleSize / rate);
        }
        if (!target || context!.currentTime < freshAfter) return;
        analyser.getFloatTimeDomainData(buffer);
        const frame = target.strum
          ? buffer.subarray(-Math.round(rate * strumSeconds))
          : buffer;
        const peaks: import("./trace").Peak[] = [];
        if(trace.active){
          input.getFloatTimeDomainData(original);
          const end = Math.round(context!.currentTime*rate)-origin;
          trace.raw(original,rate,track.label,end-original.length);
        }
        const evidence = new Set<number>();
        const chord = target.strum ? trackNotes(frame, rate, trace.active ? peaks : undefined, evidence) : undefined;
        const single = target.single?.(frame, rate, trace.active ? peaks : undefined);
        const pitch = single?.pitch ?? null;
        const allowed = target.gate?.(frame, rate, evidence, chord, pitch) ?? true;
        if (tick++ % (target.strum ? 2 : 3) === 0) {
          if(trace.active) levels.set(original.subarray(-singleSize));
          else input.getFloatTimeDomainData(levels);
          onMeter({ level: rms(levels), pitch, chord, device: track.label });
        }
        if (target.strum) {
          const heard = stable(allowed ? chord ?? null : null);
          trace.log(frame,rate,chord ?? [],heard ?? [],peaks);
          target.judge?.(frame,rate,chord??[],heard,!allowed);
          return;
        }
        const note = single?.hit ?? null;
        trace.log(frame,rate,pitch===null?[]:[pitch],note===null?[]:[note],peaks);
        if (note !== null) target(note);
      }, 32);
    } catch (e) {
      if (stopped) return;
      stop();
      onError(
        e instanceof DOMException && e.name === "NotAllowedError"
          ? "마이크 권한이 필요합니다. Windows 설정과 앱의 마이크 접근 권한을 확인하세요."
          : e instanceof DOMException &&
              ["NotFoundError", "OverconstrainedError"].includes(e.name)
            ? "선택한 장치가 없습니다. 기본 마이크를 선택하거나 연결을 확인하세요."
            : "마이크를 열 수 없습니다. 입력 장치와 다른 앱의 마이크 사용 여부를 확인하세요.",
      );
    }
  }
  void open();
  return stop;
}

