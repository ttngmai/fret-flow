import test from "node:test";
import assert from "node:assert/strict";
import {presets,progressionRoutes,majorNotes,roman} from "../src/diatonic.ts";
import {staffStep,ledger,signature} from "../src/notation.ts";
import {distance} from "../src/engine.ts";

test("Guitar written pitch, accidentals and ledger lines",()=>{
  for(const [pitch,name,n] of [[40,"E",-7],[52,"E",0],[60,"C",5],[65,"E♯",7],[65,"F",8],[88,"E",21]] as const)
    assert.equal(staffStep({pitch,name}),n);
  assert.deepEqual(ledger([-7,-5,-3]),[-2,-4,-6]);
  assert.deepEqual(ledger([5,7,9]),[]);
  assert.deepEqual(ledger([11,13,16]),[10,12,14,16]);
  assert.deepEqual(signature(1).positions,[4,7,3,6,2]);
  assert.deepEqual(signature(6).positions,[8,5,9,6,3,7]);
  assert.deepEqual(signature(0).positions,[]);
});
test("All 288 combinations preserve degrees, voices and actual number of chords",()=>{
  for(let r=0;r<12;r++) for(let s=0;s<4;s++) for(const order of presets){
    const paths=progressionRoutes(r,s,order,1,12);
    assert.ok(paths.length);
    for(const path of paths){
      assert.deepEqual(path.map(v=>v.degree), order.map(d=>roman[d]));
      if(order[0]===order.at(-1))assert.equal(path[0],path.at(-1));
      for(const [i,step] of path.entries()){
        assert.equal(step.key.s,s);
        assert.equal(step.form[2].role,step.key.i);
        const positions=step.form.map(staffStep);
        assert.ok(positions[0]>positions[1]&&positions[1]>positions[2]);
        step.form.forEach(t=>{
          assert.ok(Number.isInteger(staffStep(t)));
          assert.equal(t.name,majorNotes(r)[(order[i]+2*t.role)%7]);
        });
      }
    }
  }
});
test("Custom progressions, repeated chords, restricted range, and three starting inversions",()=>{
  const paths=progressionRoutes(0,0,[1,1,4,0,5],0,24);
  assert.equal(new Set(paths.map(p=>p[0].key.i)).size,3);
  paths.forEach(p=>assert.equal(distance(p[0].form,p[1].form),0));
  assert.deepEqual(progressionRoutes(0,0,[0,3,4],2,2),[]);
  assert.deepEqual(progressionRoutes(0,0,[0,7],0,24),[]);
});
