// Convert variable-size WASAPI packets to overlapping windows. The meter
// sees the original samples, before the guitar-band filter.
export function guitarFrames(rate: number, seconds = 0.085) {
  const step = Math.max(1, Math.floor(rate / 16000));
  const sampleRate = rate / step;
  const frame = new Float32Array(Math.round(sampleRate * seconds));
  const high = Math.exp((-2 * Math.PI * 67) / rate);
  const low = 1 - Math.exp((-2 * Math.PI * 1600) / rate);
  let dc = 0,
    smooth = 0,
    sum = 0,
    count = 0,
    at = 0,
    hop = 0,
    power = 0,
    n = 0;
  return (
    data: Float32Array,
    emit: (samples: Float32Array, rate: number, level: number, remaining: number) => void,
  ) => {
    let remaining = data.length;
    for (const x of data) {
      remaining--;
      power += x * x;
      n++;
      dc = high * dc + (1 - high) * x;
      smooth += low * (x - dc - smooth);
      sum += smooth;
      if (++count < step) continue;
      frame[at++] = sum / step;
      count = 0;
      sum = 0;
      if (at < frame.length) continue;
      emit(frame, sampleRate, Math.sqrt(power / n), remaining);
      power = 0;
      n = 0;
      hop = Math.round(0.032 * sampleRate);
      frame.copyWithin(0, hop);
      at -= hop;
    }
  };
}
