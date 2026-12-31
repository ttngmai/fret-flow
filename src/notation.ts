import {majorNotes} from "./diatonic.ts";
import type {Tone} from "./engine.ts";

// Staff steps counted from the bottom E4 line. Guitar sounds one octave lower.
// Resolve the octave from the spelled pitch, including E-sharp and C-flat.
export function staffStep({name,pitch}:Pick<Tone,"name"|"pitch">) {
  const letter="CDEFGAB".indexOf(name[0]);
  const accidental=name.includes("♯") ? 1 : name.includes("♭") ? -1 : 0;
  const octave=(pitch-accidental-[0,2,4,5,7,9,11][letter])/12-1;
  return (octave-3)*7+letter-2;
}
export function signature(root:number) {
  const names=majorNotes(root);
  const sharp=names.some(n=>n.includes("♯"));
  const count=names.filter(n=>n.length>1).length;
  return {glyph:sharp?"\uE262":"\uE260",positions:
    (sharp?[8,5,9,6,3,7,4]:[4,7,3,6,2,5,1]).slice(0,count)};
}
export function ledger(positions:number[]) {
  const lines:number[]=[];
  for(let i=-2;i>=Math.min(...positions);i-=2) lines.push(i);
  for(let i=10;i<=Math.max(...positions);i+=2) lines.push(i);
  return lines;
}
