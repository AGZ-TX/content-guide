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

import { terrainView } from './sunlight.mjs';

test('a summit must clear the foreground by enough to appear in frame', () => {
  for (const type of ['Terrain','Peak']) {
    const view = h => terrainView(h,10000,type).clear;
    assert.ok(view([20,40,90,130,420]));
    assert.ok(!view([20,40,260,130,420])); // intervening crest
    assert.ok(!view([20,40,210,130,420])); // only the tip
    assert.ok(!view([20,20,20,20,120])); // distant low rise
    assert.ok(!view([20,20,20,20,360,420])); // blocked near summit
    assert.ok(!view([20,20,20,20,196])); // curvature puts it below 1 degree
  }
});

test('ground targets, mapped buildings and missing elevations', () => {
  assert.ok(terrainView([0,0,0,0,0],300,'Water').clear);
  assert.ok(terrainView([80,40,20,10,0],700,'Water').clear);
  assert.ok(!terrainView([80,80,70,20,0],700,'Water').clear);
  assert.ok(!terrainView([0,0,8,0,0],300,'Architecture',24).clear);
  assert.ok(terrainView([0,0,8,0,0],300,'Architecture',60).clear);
  for (const type of ['Bridge','Greenery','Art','Water','Peak','Architecture']) {
    for (const index of [0,2,4]) {
      const h = [0,0,0,0,200];
      h[index] = null;
      assert.deepEqual(terrainView(h,500,type),{clear:false,missing:true});
    }
    assert.ok(!terrainView([0,0,35,0,0],400,type).clear);
  }
});
