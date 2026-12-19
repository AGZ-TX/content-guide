import test from 'node:test';
import assert from 'node:assert/strict';
import { compass, planLight, relativeBearing } from './sunlight.mjs';
import { getPosition } from 'suncalc';

test('morning and evening face opposite directions in both cities',()=>{
  for(const [lat,lng,offset] of [[45.59,-122.76,7],[31.76,-106.48,6]]){
    const sunAt=hour=>getPosition(new Date(Date.UTC(2026,5,15,hour+offset)),lat,lng);
    assert.ok(sunAt(8).azimuth<180);
    assert.ok(sunAt(18).azimuth>180);
    const {azimuth:a,altitude:h}=sunAt(13);
    assert.match(planLight({a,h},'people',1).cue,/shade/);
    assert.match(planLight({a,h},'scenery',1).cue,/highlights/);
  }
});
test('suggested angles rotate, mirror and respect selected backgrounds',()=>{
  assert.equal(compass(359),'N');
  assert.equal(compass(450),'E');
  assert.equal(relativeBearing(233,233),0);
  assert.ok(Math.abs(relativeBearing(0,90)+90)<1e-6);
  const low={a:350,h:5};
  assert.equal(planLight(low,'people',1).camera,40);
  assert.equal(planLight(low,'people',-1).camera,300);
  assert.equal(planLight(low,'scenery',1).camera,80);
  assert.equal(planLight(low,'scenery',1,0).camera,0);
});
test('avoid inventing direct light after sunset or behind a ridge',()=>{
  for(const s of [{a:88,h:3,blocked:true},{a:30,h:-2},{a:0,h:-38}]){
    assert.equal(planLight(s,'people',1).camera,null);
    assert.equal(planLight(s,'scenery',1).camera,null);
  }
});
