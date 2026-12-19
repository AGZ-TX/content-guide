import test from 'node:test'
import assert from 'node:assert/strict'
import {coordinates,surveyTiles} from '../worldwide.js'
import {mission,missionId} from '../missions.js'

test('southern hemisphere, prime meridian, poles and date line',()=>{
  assert.deepEqual(coordinates(' -33.86, 151.2 '),{lat:-33.86,lng:151.2})
  assert.deepEqual(coordinates('0 0'),{lat:0,lng:0})
  for(const value of ['Port Louis','90 1','1 181','','2 Infinity','-31'])assert.equal(coordinates(value),null)
  for(const lat of [-85,0,85]){
    const tiles=surveyTiles({lat,lng:179.999},5000)
    assert.ok(tiles.length<=64 && tiles.length>1)
    assert.ok(tiles.some(([x])=>x===0)&&tiles.some(([x])=>x===16383))
    assert.ok(tiles.flat().every(n=>n>=0&&n<16384))
  }
})
test('local prompts and checklist follow the venue, independent of its reference photo',()=>{
  const row={name:'Quay',category:'Water',kind:'beach',p:{lat:-33.9,lng:151.2}}
  const key=missionId(row)
  const done={[key+'-3']:true}
  const m=mission(row,done)
  assert.deepEqual(m,mission({key,category:row.category,kind:row.kind},done))
  assert.equal(m.tasks.length,4)
  assert.match(m.tasks[2],/foam/)
  assert.equal(m.count,1)
  assert.equal(mission({...row,p:{lat:40,lng:5}},done).count,0)
  assert.match(mission({...row,kind:'library',category:'Culture'},{}).tasks[2],/page/)
})
