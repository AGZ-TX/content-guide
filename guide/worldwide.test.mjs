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

import {spread,mapFeature} from '../worldwide.js'
test('Wide views mix cities across the screen and keep one pin per cluster',()=>{
  const rows=Array.from({length:100},(_,i)=>({name:'City '+i,x:60+i/2,y:60,priority:10,region:true}))
  rows.push({name:'Across the river',x:310,y:390,priority:11,region:true},
    {name:'Offscreen',x:460,y:50,priority:10,region:true})
  assert.deepEqual(spread(rows,390,500).map(r=>r.name).slice(1),['Across the river'])
  const pair=[{x:60,y:60,priority:2,name:'shop'},{x:66,y:66,priority:0,name:'featured'}]
  assert.equal(spread(pair,390,500)[0].name,'featured')
})
test('City labels drill down, named public venues become missions',()=>{
  const lookup=kind=>kind==='cafe'?'Coffee':undefined
  const city=mapFeature('place',{class:'city',name:'東京','name:en':'Tokyo'},lookup)
  assert.equal(city.name,'Tokyo')
  assert.ok(city.region)
  assert.equal(mapFeature('place',{class:'state',name:'Oregon'},lookup),undefined)
  assert.equal(mapFeature('poi',{class:'cafe',name:'Cafe',access:'private'},lookup),undefined)
  assert.equal(mapFeature('poi',{class:'cafe',name:'Cafe'},lookup).category,'Coffee')
  assert.equal(mapFeature('mountain_peak',{name:'Tabor'},lookup).category,'Views')
})

test('A dense featured district cannot consume the budget before distant stops',()=>{
  const rows=[]
  for(let x=460;x<=840;x+=60)for(let y=100;y<=460;y+=60)
    rows.push({x,y,priority:0,category:'Design'})
  const corners=[{x:45,y:45},{x:1240,y:45},{x:45,y:495},{x:1240,y:495}]
  for(const point of corners)rows.push({...point,region:true,priority:15})
  const visible=spread(rows,1300,540)
  assert.equal(visible.filter(row=>row.region).length,4)
  assert.ok(visible.length<rows.length)
  for(const [i,a] of visible.entries())
    for(const b of visible.slice(i+1))assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>=57)
})
