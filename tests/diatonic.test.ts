import test from "node:test";
import assert from "node:assert/strict";
import {routes, majorNotes} from "../src/diatonic.ts";
import {forms,intervals,tuning,distance} from "../src/engine.ts";
import {strumFrets} from "../src/strum.ts";
test("Diatonic routes across all keys, patterns and string sets",()=>{
  for(let r=0;r<12;r++) for(let s=0;s<4;s++) for(let p=0;p<4;p++) {
    const paths=routes(r,s,p,1,12);
    assert.ok(paths.length);
    for(const path of paths){
      assert.equal(path.length,8);
      assert.equal(path[0],path[7]);
      assert.equal(new Set(path.map(x=>x.key.r)).size,7);
      path.forEach(({key,form},i)=>{
        const degree=i*[1,6,2,5][p]%7;
        assert.equal(key.r,(r+[0,2,4,5,7,9,11][degree])%12);
        assert.equal(key.q,[0,1,1,0,0,1,2][degree]);
        assert.equal(form[2].role,key.i);
        form.forEach((t,j)=>{
          assert.equal(t.string,s+j+1);
          assert.equal(t.pitch,tuning[s+j]+t.fret);
          assert.ok(j===0||form[j-1].pitch>t.pitch);
          assert.ok(t.fret>=1&&t.fret<=12);
          assert.equal(t.pitch%12,(key.r+intervals[key.q][t.role])%12);
          assert.equal(t.name,majorNotes(r)[(degree+2*t.role)%7]);
        });
        assert.deepEqual(strumFrets(form.map(t=>t.pitch),[form],s,1,12),form.map(t=>t.fret));
      });
    }
  }
});
test("Spelling, no complete path, common tones",()=>{
  assert.deepEqual(majorNotes(6),["F♯","G♯","A♯","B","C♯","D♯","E♯"]);
  assert.deepEqual(majorNotes(1),["D♭","E♭","F","G♭","A♭","B♭","C"]);
  assert.deepEqual(routes(0,0,0,3,4),[]);
  const [a,b]=routes(0,0,2,1,12)[0];
  assert.equal(b.symbol,"Em");
  assert.equal(distance(a.form,b.form),1);
});
test("Closed route has the lowest total motion across every C major alternative",()=>{
  const paths=routes(0,0,0,1,12);
  const chosen=paths[0];
  const travel=chosen.slice(1).reduce((sum,v,j)=>sum+distance(chosen[j].form,v.form),0);
  function brute(j:number, prev:typeof chosen[number]):number {
    if(j===7)return distance(prev.form,chosen[0].form);
    return Math.min(...candidates[j].map(v=>distance(prev.form,v.form)+brute(j+1,v)));
  }
  const candidates=chosen.map(({key})=>[0,1,2].flatMap(i=>
    forms({...key,i},1,12).filter(f=>f[0].pitch>f[1].pitch&&f[1].pitch>f[2].pitch)
      .map(form=>({...chosen[0],form}))));
  assert.equal(travel,brute(1,chosen[0]));
});
