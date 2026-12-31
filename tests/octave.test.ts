import test from "node:test";
import assert from "node:assert/strict";
import { guitarFrames } from "../src/pcm.ts";
import { detectPitch, pluckDetector } from "../src/pitch.ts";
import { livePitches, liveTracker, stableStrum, strumSeconds } from "../src/strum.ts";

function sample(rate: number, midi: number, fundamental: number, chord = false) {
  let seed = 42;
  return Float32Array.from({length: Math.round(rate * 0.65)}, (_, j) => {
    const t = j / rate;
    seed = seed * 16807 % 2147483647;
    const x = 2*Math.PI*t*440*2**((midi-69+0.08)/12);
    const extra = chord ? 0.64*Math.sin(x*2**(4/12)) + 0.54*Math.sin(x*2**(7/12)) : 0;
    return 0.09*Math.exp(-2.7*t)*(fundamental*Math.sin(x+0.4) +
      Math.sin(2.001*x) + 0.09*Math.sin(3.004*x) + 0.24*Math.sin(4.01*x) + extra)
      + 0.002*(seed/2147483647-0.5);
  });
}

test("single picks: D string frets 3 and 15, plus other octaves", () => {
  const errors: string[] = [];
  for (const rate of [44100,48000,96000]) {
    for (const midi of [40,45,50,53,55,59,64,65,72,76]) {
      for (const gain of [0.06,0.1,0.25,1]) {
        const pcm = sample(rate,midi,gain);
        const detect = pluckDetector();
        const hits: number[] = [];
        guitarFrames(rate)(pcm,(frame,hz)=>{
          const hit = detect(frame,hz,detectPitch(frame,hz));
          if (hit !== null) hits.push(hit);
        });
        if (hits.join() !== String(midi)) errors.push([rate,midi,gain,hits].join("/"));
      }
    }
  }
  console.log("single failures",errors.length,errors.slice(0,4));
  assert.equal(errors.length,0);
});

test("no octave folding for pure F4, or F4 with faint F3 bleed",()=>{
  for (const rate of [16000,44100,48000,96000]) {
    for (const bleed of [0,0.02]) {
      const pcm = Float32Array.from({length:Math.round(rate*0.34)},(_,i)=>{
        const x = 2*Math.PI*174.614*i/rate;
        return 0.1*(Math.sin(2*x) + bleed*Math.sin(x));
      });
      assert.equal(detectPitch(pcm.slice(0,Math.round(rate*0.085)),rate),65);
      assert.deepEqual(livePitches(pcm,rate),[65]);
    }
  }
});

test("strum: one F3 yields one marker and F major yields three notes",()=>{
  const errors: string[] = [];
  for (const rate of [44100,48000,96000]) {
    for (const gain of [0.06,0.1,0.15,1]) {
      for (const chord of [false,true]) {
        const track = liveTracker(), grade = stableStrum();
        const hits: number[][] = [];
        let last: number[] = [];
        guitarFrames(rate,strumSeconds)(sample(rate,53,gain,chord),(frame,hz)=>{
          last = track(frame,hz);
          const hit = grade(last);
          if (hit) hits.push(hit);
        });
        if (last.join() !== (chord ? "53,57,60" : "53") ||
            JSON.stringify(hits) !== (chord ? "[[53,57,60]]" : "[]"))
          errors.push([rate,gain,chord,last,hits].join("/"));
      }
    }
  }
  console.log("strum failures",errors.length,errors.slice(0,4));
  assert.equal(errors.length,0);
});
