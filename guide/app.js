import {rememberShoot,hearts,scenery,readList,extraStops,mission} from '../missions.js'
import {swipeFrames} from '../swipe.js'
import {technique,diagram} from './composition.js'
import {crowd} from './crowds.js'
let day,hour
const $=id=>document.getElementById(id)
import {scenes,light,roles,sources,source,firstRef,paint as picture} from './places.js'
const groups=[
 ['Portland',[16,24,25,26,27,28,29,30]],
 ['El Paso',[1,31,32,33,34,35,36,37]],
 ['Work',[38,39,40,41,42,43,44,2,8]],
 ['Indoors',[4,6,7,0,9,46]],
 ['Cities',[17,18,19,12,3,45,47]],
 ['Gyms',[20,21,22,5,23]],
 ['Terrain',[10,11,13,14,15]],
 ['Portland trips',[]],['El Paso trips',[]]
]
import {montages} from './montages.js'
import {lead,reelFor,paintBeat,credit} from './places.js'
const order=groups.flatMap(g=>g[1])
let scene=16,shot=lead(scene),guides=true,playing=false,timer,lessonTimer
let reel=null,beat=0,done={},match=null
try{
 const saved=JSON.parse(localStorage.getItem('cg-last'))
 if(saved?.edition===3&&order.includes(saved.scene)&&scenes[saved.scene][saved.shot+1]){
  scene=saved.scene;shot=saved.shot
  if(extraStops[saved.stop])match=locationMatch(saved.stop)
  else if(saved.local?.mission===saved.stop && saved.local?.category)match=saved.local
  if(montages[saved.reel]?.[4][saved.beat]){reel=saved.reel;beat=saved.beat}
 }
 done=readList()
}catch{}
function button(parent,text,fn){
 const b=document.createElement('button');b.textContent=text;b.onclick=fn;$(parent).append(b);return b
}
function active(parent,i){
 Array.from($(parent).children).forEach((b,j)=>b.setAttribute('aria-pressed',j===i))
}
const slot=()=>reel==null?shot%4:beat
const base=()=>shot>=firstRef?firstRef:0
const items=()=>reel==null?roles:montages[reel][4]
const prefix=()=>reel==null?(match?.mission??scene)+'-':'cut-'+(match?.mission??scene)+'-'+reel+'-'
window.addEventListener('storage',e=>{
 if(e.key==='vlog-list'||!e.key){done=readList();update()}
})
const roleName={A:'Voice',B:'Action',C:'Detail',W:'Wide'}
function update(save=false){
 const key=prefix(),list=items()
 const count=list.filter((_,i)=>done[key+i]).length+'/'+list.length
 if($('count').textContent!==count)$('count').textContent=count
 Array.from($('roll').children).forEach((btn,i)=>{
  const captured=!!done[key+i]
  btn.classList.toggle('captured',captured)
  btn.setAttribute('aria-description',captured?'Captured':'Still to shoot')
 })
 $('got').setAttribute('aria-pressed',!!done[key+slot()])
 $('got').setAttribute('aria-label',done[key+slot()]?'Mark shot missing':'Mark shot captured')
 if(save&&match?.category&&reel==null)rememberShoot({...match,key:match.mission},done)
 if(save)try{localStorage.setItem('vlog-list',JSON.stringify(done))}catch{}
}
function paintThumb(node,i){
 if(reel==null)picture(node,scene,base()+i)
 else paintBeat(node,reel,i)
}
function show(i){
 if(reel==null)shot=base()+i
 else beat=i
 if(!playing)try{localStorage.setItem('cg-last',JSON.stringify({scene,shot,reel,beat,edition:3,stop:match?.mission,local:match?.category?match:undefined}))}catch{}
 let cue,tip,frame,caption
 if(reel==null){
  cue=scenes[scene][shot+1][1];tip=light[scene][shot]
  frame=source(scene,shot)
  caption=technique(scene,shot)
  if(!frame)caption+=scene===40?' · Gaming adaptation':' · Illustration'
  $('lines').innerHTML=diagram(scene,shot)
 }else{
  const [,,video,lighting,list]=montages[reel]
  const [,time,role,angle,instruction]=list[i]
  cue=instruction;tip=lighting;frame=credit(video,time)
  caption=roleName[role]+' · Angle '+angle
  $('lines').replaceChildren()
 }
 paintThumb($('photo'),i)
 $('photo').setAttribute('aria-label',scenes[scene][0]+' · '+cue)
 $('cue').textContent=cue
 $('locationCue').hidden=reel!=null||!match?.mission
 if(!$('locationCue').hidden)$('locationCue').textContent=(match.category && match.sourceScene==null?'':match.name+' · ')+mission({key:match.mission,sceneId:match.sourceScene,kind:match.kind,category:match.category},done).tasks[i]
 $('tip').textContent=tip
 $('technique').textContent=caption
 $('source').hidden=!frame
 if(frame){
  $('source').href=frame.url
  $('source').textContent='Daniel Dalen · '+frame.stamp+' ↗'
 }
 $('lines').style.display=guides&&!playing?'block':'none'
 $('grid').setAttribute('aria-pressed',guides&&!playing)
 active('roll',i);update()
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){if(playing)stop();clearInterval(lessonTimer)}
})
function stop(){
 if(!playing)return
 clearTimeout(timer);playing=false;$('play').innerHTML='<span>▶</span> Play cut'
 $('progress').getAnimations().forEach(a=>a.cancel())
 show(slot())
}
function render(){
 active('modes',reel!=null?2:base()?0:1)
 $('sequence').hidden=reel==null
 $('grid').hidden=reel!=null
 $('roll').replaceChildren()
 $('roll').classList.toggle('beats',reel!=null)
 $('ideas').textContent=sources[scene][0]!=null?'More shots':'Shot ideas'
 if(reel!=null){
  $('chooseCut').textContent=montages[reel][0]
  $('total').textContent=items().length+' shots · '+new Set(items().map(b=>b[3])).size+' angles'
 }
 items().forEach((item,i)=>{
  const b=button('roll','',()=>{stop();show(i)})
  const label=reel==null?item:(i+1)+' · '+item[2]
  const title=reel==null?scenes[scene][base()+i+1][0]:'∠ '+item[3]
  b.innerHTML='<div class="shot"><div class="photo"></div></div><div><small>'+label+'</small>'+title+'</div>'
  if(reel!=null)b.ariaLabel='Shot '+(i+1)+', '+roleName[item[2]]+', angle '+item[3]+'. '+item[4]
  paintThumb(b.querySelector('.photo'),i)
 })
 show(slot())
}
function select(s,first=lead(s),restore=false){
 if(playing)stop()
 if(!restore){match=null;reel=null;beat=0}
 scene=s;shot=first;placeCard();active('scenes',order.indexOf(s));render()
 const bar=$('scenes'),current=bar.children[order.indexOf(s)]
 const start=current.offsetLeft-bar.offsetLeft
 if(start<bar.scrollLeft || start+current.offsetWidth>bar.scrollLeft+bar.clientWidth-14)
  bar.scrollLeft=start-5
}
order.forEach(s=>button('scenes',scenes[s][0],()=>select(s)))
function mode(offset){
 stop();reel=null;shot=shot%4+offset;render()
}
$('refMode').onclick=()=>mode(firstRef)
$('ideas').onclick=()=>mode(0)
function chooseCut(m){
 stop();reel=m;beat=0;render()
}
$('montage').onclick=()=>{if(reel==null)chooseCut(reelFor(scene))}
const reelPicker=$('reelPicker')
$('chooseCut').onclick=()=>{
 stop()
 const grid=$('reelGrid')
 grid.replaceChildren()
 const local=reelFor(scene)
 const categories=[montages[local][1],...montages.map(m=>m[1])]
 for(const name of new Set(categories)){
  const title=document.createElement('h3')
  title.textContent=name;grid.append(title)
  montages.forEach(([label,category,,,list],m)=>{
   if(category!==name)return
   const b=button('reelGrid','',()=>{reelPicker.close();chooseCut(m)})
   b.setAttribute('aria-pressed',reel===m)
   b.innerHTML='<div class="photo"></div><span>'+label+'<small>'+list.length+' shots · '+new Set(list.map(beat=>beat[3])).size+' angles</small></span>'
   paintBeat(b.firstChild,m,Math.floor(list.length/2))
  })
 }
 reelPicker.showModal()
 reelPicker.scrollTop=0
}
reelPicker.querySelector('button').onclick=()=>reelPicker.close()
swipeFrames($('photo'),delta=>{
 stop()
 show((slot()+items().length+delta)%items().length)
})
$('play').onclick=()=>{
 if(playing)return stop()
 playing=true;$('play').innerHTML='<span class="stop">■</span> Stop'
 const seq=reel==null?[3,0,1,2,0]:items().map((_,i)=>i)
 function cut(j){
  if(j===seq.length)return stop()
  const i=seq[j],ms=reel==null?[1750,2300,1650,1250,1900][j]:({A:1550,B:950,C:650,W:1200})[items()[i][2]]
  show(i)
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
   $('progress').animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],ms)
  timer=setTimeout(()=>cut(j+1),ms)
 }
 cut(0)
}
$('grid').onclick=()=>{if(playing){stop();guides=true}else guides=!guides;show(slot())}
$('got').onclick=()=>{const k=prefix()+slot();done[k]=!done[k];update(true)}
function list(){
 stop();$('list').replaceChildren()
 function group(title,entries,shots=false){
  const h=document.createElement('h3');h.textContent=title;$('list').append(h)
  entries.forEach((item,i)=>{
   const k=prefix()+(shots?i:'setup'+(title==='Before leaving'?3+i:i))
   const label=document.createElement('label');label.className='entry'
   label.innerHTML='<input type="checkbox">'
   if(shots){
    const thumb=document.createElement('div')
    thumb.className='shot';thumb.innerHTML='<div class="photo"></div>'
    paintThumb(thumb.firstChild,i);label.append(thumb)
    label.append(reel==null?item+' · '+scenes[scene][base()+i+1][0]:(i+1)+'. '+roleName[item[2]]+' · Angle '+item[3]+' — '+item[4])
   }else label.append(item)
   const input=label.querySelector('input');input.checked=!!done[k];input.onchange=()=>{done[k]=input.checked;update(true)}
   $('list').append(label)
  })
 }
 group(reel==null?scenes[scene][0]:montages[reel][0],items(),true)
 group('Before recording',['Wipe the lens. Brace the phone.','Check the edges. Lock focus and exposure.','Play back a mic test with headphones.'])
 group('Before leaving',['Hold still before and after each action.','Capture room tone and a clean exit.'])
}
const dialog=$('list').closest('dialog')
$('check').onclick=()=>{list();dialog.showModal();dialog.scrollTop=0}
$('close').onclick=()=>dialog.close()
$('reset').onclick=()=>{for(const k in done)if(k.startsWith(prefix()))delete done[k];update(true);list()}
const lessons=[
 ['Framing',16,1,'Symmetry · walk toward the lens','Lead room · cross the frame',{alternative:24}],
 ['Desk',38,1,'Daniel · directly above','Adaptation · typing',{sourceShot:5}],
 ['Screen',40,0,'Daniel · desk height','Adaptation · gaming',{sourceShot:4}],
 ['Window',39,0,'Daniel · laptop profile','Adaptation · night edit',{sourceShot:4}],
 ['Stability',1,1,'Loose wrist','Brace both elbows',{motion:true}],
 ['Look room',0,0,'Facing the edge','Space to look into',{transform:'scale(1.65) translateX(22%)'}],
 ['Horizon',1,3,'Tilted skyline','Level the phone',{transform:'rotate(10deg) scale(1.34)'}],
 ['Depth',2,3,'Tight on the desk','Include the doorway',{transform:'scale(2.35) translate(-9%,-7%)'}],
 ['Highlights',1,0,'Sky washed out','Protect the sunset',{filter:'brightness(1.85) contrast(1.25)'}],
 ['Coverage',2,0,'Talking throughout','Cut to the work',{cut:true}],
 ['Headroom',2,0,'Eyes at the top edge','Eyes near the upper third',{transform:'scale(1.62) translateY(-18%)'}],
 ['Action',3,1,'Feet cut off','Leave floor in frame',{transform:'scale(1.54) translateY(15%)'}]
]
function compare(n){
 const [name,s,i,bad,good,opts]=lessons[n]
 const group=document.createElement('section'),heading=document.createElement('h3'),pair=document.createElement('div')
 heading.textContent=name
 pair.className='pair'
 group.append(heading,pair)
 $('pair').append(group)
 for(const side of [0,1]){
  const fig=document.createElement('figure')
  fig.innerHTML='<div class="sample"><div class="photo"></div></div><figcaption><b>'+(side?'✓':'×')+'</b>'+(side?good:bad)+'</figcaption>'
  pair.append(fig)
  const p=fig.querySelector('.photo');picture(p,s,i);enlarge(p.parentElement);p.parentElement.setAttribute('aria-label','Enlarge '+(side?good:bad))
  if(opts.sourceShot){
   picture(p,s,side?i:opts.sourceShot)
   fig.querySelector('b').remove()
   fig.querySelector('.sample').onclick=()=>{select(s,side?i:opts.sourceShot);window.scrollTo(0,0)}
  }else if(opts.alternative){
   const ref=side?opts.alternative:s
   picture(p,ref,i)
   fig.querySelector('b').remove()
   fig.querySelector('.sample').onclick=()=>{select(ref,i);window.scrollTo(0,0)}
  }else if(!side){
   if(opts.motion)p.classList.add('shake')
   if(opts.transform)p.style.transform=opts.transform
   if(opts.filter)p.style.filter=opts.filter
  }else if(opts.cut){
   let j=1;picture(p,s,j)
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches)lessonTimer=setInterval(()=>{
    picture(p,s,++j%3)
    if(j>=7)clearInterval(lessonTimer)
   },1800)
  }
 }
}
$('comparisons').ontoggle=()=>{
 clearInterval(lessonTimer)
 $('pair').replaceChildren()
 if($('comparisons').open)lessons.forEach((_,i)=>compare(i))
}
if($('comparisons').open)$('comparisons').ontoggle()
const zoom=document.createElement('dialog')
zoom.id='zoom'
zoom.setAttribute('aria-label','Enlarged shot')
zoom.innerHTML='<div class="top"><span></span><button aria-label="Close enlarged shot">×</button></div><div class="sample" tabindex="0" role="button" aria-label="Close enlarged shot"></div>'
document.body.append(zoom)
zoom.querySelector('button').onclick=()=>zoom.close()
zoom.querySelector('.sample').onclick=()=>zoom.close()
function enlarge(node){
 node.tabIndex=0;node.setAttribute('role','button')
 node.onclick=()=>{
  stop()
  const main=node===$('photo')
  const img=(main?node:node.firstElementChild).cloneNode()
  img.removeAttribute('id');img.removeAttribute('tabindex');img.removeAttribute('role')
  zoom.querySelector('span').textContent=main?$('cue').textContent:node.nextElementSibling.textContent
  zoom.querySelector('.sample').replaceChildren(img)
  zoom.showModal()
 }
}
document.addEventListener('keydown',e=>{
 if((e.key==='Enter'||e.key===' ')&&e.target.matches('[role=button]')){e.preventDefault();e.target.click()}
})
enlarge($('photo'))

const picker=$('picker')

const filters=document.createElement('div')
filters.id='filters'
picker.querySelector('.top').append(filters)
const lens=$('byTechnique')
const techniques=new Set(order.flatMap(s=>sources[s].map((_,i)=>technique(s,i))))
for(const t of [...techniques].sort())lens.add(new Option(t,t))
function locationMatch(id){
 return {...extraStops[id],mission:Number(id),sourceScene:Number(id)}
}
function chooseLocation(id,index){
 const {reference}=extraStops[id]
 select(reference,index??lead(reference))
 match=locationMatch(id)
 placeCard()
 show(slot())
}
function tileFor(s,i,byTechnique){
 const tile=button('groups','',()=>{picker.close();select(s,i)})
 tile.innerHTML='<div class="photo"></div><span>'+scenes[s][0]+(byTechnique?' · '+roles[i%4].split(' · ')[0]:'')+'</span>'
 picture(tile.firstChild,s,i)
}
lens.onchange=()=>{
 if(!lens.value)return browse(groups.findIndex(g=>g[1].includes(scene)))
 $('groups').replaceChildren()
 filters.hidden=true
 const seen=new Set()
 for(const refs of [true,false])for(const s of order)sources[s].forEach((id,i)=>{
   if((id!=null)!==refs||technique(s,i)!==lens.value||seen.has(id))return
   if(id!=null)seen.add(id)
   tileFor(s,i,true)
 })
 picker.scrollTop=0
}
function browse(n){
 lens.value=''
 filters.hidden=false
 active('filters',n)
 const group=$('groups')
 group.replaceChildren()
 group.className='tiles'
 for(const s of groups[n][1])tileFor(s,lead(s),false)
 for(const [key,spot] of Object.entries(extraStops)){
  if(spot.city!==groups[n][0])continue
  const tile=button('groups','',()=>{picker.close();chooseLocation(key)})
  tile.innerHTML='<div class="photo"></div><span></span>'
  tile.lastChild.textContent=spot.name
  picture(tile.firstChild,spot.reference,lead(spot.reference))
 }
 picker.scrollTop=0
}
groups.forEach(([title],i)=>button('filters',title,()=>browse(i)))
$('places').onclick=()=>{stop();browse(groups.findIndex(g=>match?.city?g[0]===match.city:g[1].includes(scene)));picker.showModal()}
picker.querySelector('button').onclick=()=>picker.close()

let spots={},mapFailed=false
function placeCard(){
 const local=match?.category && match.sourceScene==null
 $('localPlace').hidden=!local
 $('localPlace').textContent=local?match.name:''
 $('scenes').hidden=!!local
 const p=match||spots[scene]
 $('mapTop').disabled=!navigator.onLine
 $('mapTop').textContent=!navigator.onLine?'Offline':mapFailed?'Retry 3D':'Map'
 $('placeCard').hidden=!p
 if(!p)return
 $('destination').textContent=p.area?p.name+' · '+p.area:p.name
 const timeZone=p.zone||(p.city?.startsWith('Portland')?'America/Los_Angeles':'America/Denver')
 const now=new Date()
 const localDate=new Intl.DateTimeFormat('en-CA',{timeZone,year:'numeric',month:'2-digit',day:'2-digit'}).format(now)
 const weekday=new Date((day||localDate)+'T12:00').getDay()||7
 const h=hour?parseInt(hour,10):Number(new Intl.DateTimeFormat('en-GB',{timeZone,hour:'2-digit',hourCycle:'h23'}).format(now))
 const id=match?p.sourceScene:scene
 const rating=crowd(id,p.category,weekday,h)
 const value=scenery(id,p.category)
 $('scenic').textContent=(id==null?'Est. scenery ':'Scenery ')+hearts(value)
 $('scenic').setAttribute('role','img')
 $('scenic').ariaLabel=(id==null?'Estimated scenery ':'Scenery ')+value+' out of 5'
 $('expected').textContent='Est. crowd '+rating.stars+' · '+(h%12||12)+(h>=12?' PM':' AM')
 $('onMap').textContent=!navigator.onLine?'Copy coordinates':mapFailed?'Retry 3D':'View map'
 $('pano').hidden=!navigator.onLine
 $('pano').href='https://www.google.com/maps/@?api=1&map_action=pano&viewpoint='+p.lat+','+p.lng
 $('real').hidden=!p.photo||!navigator.onLine
 if(p.photo){
  $('real').href=p.credit
  $('actual').alt=p.name+' area'
  $('actual').onerror=()=>$('real').hidden=true
  $('actual').src=p.photo
 }
}
async function openMap(){
 stop()
 if(!navigator.onLine){
  const pt=match||spots[scene]
  if(pt){
   const label=pt.lat+', '+pt.lng
   try{await navigator.clipboard.writeText(label);$('onMap').textContent='Copied'}catch{$('onMap').textContent=label}
  }
  return
 }
 if(parent===window){location.href='../';return}
 parent.postMessage({type:'map',id:match?.sourceScene??(!match&&spots[scene]?scene:null)},location.origin)
}
$('mapTop').onclick=$('onMap').onclick=openMap
window.addEventListener('message',e=>{
 if(e.source!==parent||e.origin!==location.origin||e.data?.type!=='select')return
 mapFailed=false
 const {id,shot:index}=e.data
 if(extraStops[id])chooseLocation(id)
 else if(Number.isInteger(id)&&scenes[id]){
  select(id,Number.isInteger(index)&&index>=0&&scenes[id][index+1]?index:lead(id))
  if(e.data.mode==='montage')chooseCut(reelFor(id))
 }
 day=e.data.day;hour=e.data.hour
 match=e.data.match||(extraStops[id]?locationMatch(id):null)
 show(slot())
 placeCard()
 window.scrollTo(0,0)
})
select(scene,shot,true)
$('places').disabled=false
fetch('spots.json').then(r=>r.json()).then(data=>{spots=data;placeCard()})

window.addEventListener('offline',placeCard)
window.addEventListener('online',placeCard)
window.addEventListener('message',e=>{
 if(e.source!==parent||e.origin!==location.origin)return
 switch(e.data?.type){
  case 'cached': $('storage').textContent='Shots saved offline';break
  case 'uncached': $('storage').textContent='Offline download unavailable';break
  case 'installable': $('install').hidden=false;break
  case 'installed': $('install').hidden=true;break
  case 'failed':
   mapFailed=true
   $('mapTop').textContent='Retry 3D'
   $('onMap').textContent='Retry 3D'
   $('storage').textContent='3D map unavailable'
   break
 }
})
$('install').onclick=()=>parent.postMessage({type:'install'},location.origin)
parent.postMessage({type:'ready'},location.origin)
$('real').onclick=e=>{
 e.preventDefault()
 const p=match||spots[scene],d=$('locationPhoto')
 $('credit').href=p.credit
 d.querySelector('img').src=p.photo
 d.querySelector('img').alt=p.name
 d.showModal()
}
$('locationPhoto').querySelector('button').onclick=()=>$('locationPhoto').close()
requestAnimationFrame(()=>requestAnimationFrame(()=>$('modes').classList.add('ready')))
