import {test} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync, readFileSync} from 'node:fs'
import {source, sources, scenes, light, reelFor, lead} from './places.js'
import {technique, diagram} from './composition.js'
import {frames} from './frames.js'
import {montages} from './montages.js'

test('Every situation has four shooting ideas, four credited references and a montage',()=>{
  const used=new Set()
  for(const [s,slots] of sources.entries()){
    assert.equal(slots.length,8)
    assert.ok(montages[reelFor(s)])
    assert.ok(source(s,lead(s)))
    slots.forEach((id,i)=>{
      assert.ok(scenes[s][i+1][1] && light[s][i] && technique(s,i))
      assert.doesNotMatch(diagram(s,i),/NaN|undefined|null/)
      if(i>=4)assert.match(source(s,i).url,/youtube.com\/watch\?v=.+&t=\d+s/)
      if(typeof id==='number')used.add(id)
    })
  }
  assert.equal(used.size,frames.length)
})

test('Source frames are distinct and every storyboard has ordered shots and continuous setup numbers',()=>{
  const ids=new Set()
  function record(video,time){
    const key=video+'@'+time
    assert.ok(!ids.has(key),key)
    ids.add(key)
  }
  frames.forEach(([video,time])=>record(video,time))
  for(const [name,,video,lighting,shots] of montages){
    assert.ok(lighting && shots.length>=4,name)
    let last=-1,max=0
    for(const [,time,role,setup,cue] of shots){
      assert.ok(time>last && cue && /^[ABCW]$/.test(role),name)
      assert.ok(setup>0&&setup<=max+1,name)
      record(video,time)
      last=time
      max=Math.max(max,setup)
    }
  }
  assert.ok(ids.size>=250)
})

test('Offline lists cover every sheet',()=>{
  const worker=readFileSync(new URL('../sw.js',import.meta.url),'utf8')
  for(const [dir,count] of Object.entries({daniel:frames.length,reels:montages.length,assets:sources.filter(s=>s[0]==null).length})){
    assert.ok(worker.includes("length:"+count+"},(_,i)=>'guide/"+dir+"/"))
    for(let i=0;i<count;i++)assert.ok(existsSync(new URL('./'+dir+'/'+i+'.webp',import.meta.url)))
  }
})

import {extraStops,mission,scenery,hearts} from '../missions.js'

test('City and day trip maps have independent missions with references and scenery scores',()=>{
  const stops={...JSON.parse(readFileSync(new URL('./spots.json',import.meta.url))),...extraStops}
  const rows=Object.values(stops)
  for(const city of ['Portland','El Paso'])assert.equal(rows.filter(s=>s.city===city).length,city==='Portland'?80:60)
  for(const city of ['Portland trips','El Paso trips'])assert.equal(rows.filter(s=>s.city===city&&s.area).length,24)
  assert.equal(new Set(rows.map(s=>s.name)).size,188)
  assert.equal(new Set(rows.map(s=>s.lat+','+s.lng)).size,188)
  const prompts=new Set()
  for(const [id,s] of Object.entries(stops)){
    const row={sceneId:Number(id)}
    const {tasks,next}=mission(row,{})
    assert.equal(tasks.length,4)
    assert.equal(next,3)
    tasks.forEach((task,i)=>{
      prompts.add(task)
      assert.ok(source(s.reference??row.sceneId,4+i),s.name)
    })
    assert.equal(mission(row,{[id+'-3']:true}).next,1)
    const score=scenery(row.sceneId)
    assert.ok(Number.isInteger(score)&&score>=1&&score<=5)
    assert.equal(hearts(score).length,5)
  }
  assert.equal(prompts.size,752)
  assert.equal(hearts(scenery(null,'Coffee')),'♥♡♡♡♡')
  for(const [id,spot] of Object.entries(stops))if(/book/i.test(spot.name))assert.ok(scenery(id)<=2)
})
