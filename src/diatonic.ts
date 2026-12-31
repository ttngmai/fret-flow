import { forms, roots, distance, type Key, type Form } from "./engine.ts";

const scale = [0,2,4,5,7,9,11];
const quality = [0,1,1,0,0,1,2];
export const roman = ["I","ii","iii","IV","V","vi","vii°"];
export const patterns = ["순차 상행", "순차 하행", "3도 상행", "3도 하행"];
export type Step = { key: Key; form: Form; symbol: string; degree: string };

export function majorNotes(root: number) {
  const letters = "CDEFGAB";
  return scale.map((offset, d) => {
    const i = (letters.indexOf(roots[root][0]) + d) % 7;
    const diff = (root + offset - scale[i] + 12) % 12;
    return letters[i] + (diff === 11 ? "♭" : diff === 1 ? "♯" : "");
  });
}

// Keep each voice on its own string. Engine forms also include crossed voices.
export function routes(root:number, s:number, pattern:number, lo:number, hi:number) {
  const order = Array.from({length:8}, (_,i) => (i * [1,6,2,5][pattern]) % 7);
  return progressionRoutes(root,s,order,lo,hi);
}

export const presets = [
  [0,3,4,0], [0,4,5,3], [1,4,0], [0,5,1,4], [1,4,0,5], [5,1,4,0],
];
export const progressionName = (order:number[]) => order.map(d=>roman[d]).join(" – ");

export function progressionRoutes(root:number,s:number,order:number[],lo:number,hi:number) {
  if(order.length<2 || order.some(d=>!Number.isInteger(d)||d<0||d>6)) return [];
  const names = majorNotes(root);
  const layers = order.map(d => {
    return [0,1,2].flatMap(i => {
      const key = {r:(root+scale[d])%12,q:quality[d],i,s};
      return forms(key,lo,hi)
        .filter(f => f[0].pitch > f[1].pitch && f[1].pitch > f[2].pitch)
        .map(f => ({
          key, degree:roman[d], symbol:names[d]+["","m","dim"][key.q],
          form:f.map(t => ({...t,name:names[(d+2*t.role)%7]}))
        }));
    });
  });
  if (layers.some(layer => !layer.length)) return [];
  // A repeated first degree closes on the initial grip. Other progressions
  // end on the requested chord without adding a hidden return to the tonic.
  // Minimize total motion, then squared jumps, then drift from home.
  return layers[0].map(start => {
    let paths = [{steps:[start], cost:0}];
    for (let i=1; i<layers.length; i++) {
      const layer = i===layers.length-1 && order[i]===order[0] ? [start] : layers[i];
      paths = layer.map(step => paths.map(path => {
        const prev = path.steps.at(-1)!.form;
        const jumps = step.form.reduce((sum,t,j)=>sum+(t.fret-prev[j].fret)**2,0);
        return {steps:[...path.steps,step],cost:path.cost +
          distance(prev,step.form)*1e8 + jumps*1000 + distance(start.form,step.form)};
      }).reduce((a,b)=>a.cost<=b.cost?a:b));
    }
    return paths.reduce((a,b)=>a.cost<=b.cost?a:b).steps;
  }).sort((a,b)=>a[0].form[2].pitch-b[0].form[2].pitch);
}
