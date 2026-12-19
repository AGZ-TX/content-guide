import {crowd} from './crowds.js'
let day,hour
const $=id=>document.getElementById(id)
const scenes=[
 ['Café',
  ['Listen','Leave space toward the other person.',359,151,615,136],
  ['Test','Frame the phone over a shoulder.',581,368,516,155],
  ['Tap','Cut to the thumb as it pauses.',424,273],
  ['Outside','Shoot through glass. Keep both faces clear.',424,278]],
 ['Outdoors',
  ['Reflect','Leave the ridge open beside your face.',522,125,670,80],
  ['Walk','Leave open trail ahead of the walker.',459,294,181,301],
  ['Footstep','Get low. Catch the heel lifting.',369,312,509,239],
  ['Ridge','Layer cactus, valley and distant peaks.',189,315,514,131]],
 ['Studio',
  ['Update','Face the window. Let one cheek fall into shade.',389,117,734,99],
  ['Build','Look down over the bench. Keep both hands in.',402,354],
  ['Screw','Fill the frame with the turning point.',364,320],
  ['Doorway','Use the doorway to frame the desk.',473,240]],
 ['Transit',
  ['Depart','Keep the platform visible past your face.',362,119,158,127],
  ['Cross','Lock the frame. Walk through the light.',429,230,178,243],
  ['Ticket','Cut in just before the card touches.',526,285],
  ['Tracks','Center the tracks where the lines meet.',397,257]]
]
scenes[1][0]='Mountains'
scenes.push(...more)
scenes[5][0]='Weights gym'
scenes[16][0]='Cathedral Park'
scenes[1][0]='Franklin Mountains'
const roles=['A · Voice','B · Action','C · Detail','Wide']
const groups=[
 ['Portland',[16,24,25,26,27,28,29,30]],
 ['El Paso',[1,31,32,33,34,35,36,37]],
 ['Cities',[17,18,19,12,3]],
 ['Gyms',[20,21,22,5,23]],
 ['Indoors',[4,2,6,7,8,0,9]],
 ['Terrain',[10,11,13,14,15]]
]
const order=groups.flatMap(g=>g[1]), seq=[3,0,1,2,0], times=[1750,2300,1650,1250,1900]
let scene=16, shot=0, guides=true, playing=false, timer, lessonTimer
let done={}
try{
 const saved=JSON.parse(localStorage.getItem('cg-last'))
 if(saved&&order.includes(saved.scene)&&roles[saved.shot]){scene=saved.scene;shot=saved.shot}
}catch{}
try{done=JSON.parse(localStorage.getItem('vlog-list'))||{}}catch{}
function picture(el,s,i){
 el.style.backgroundImage='url(assets/'+s+'.webp?grade=2)'
 el.style.backgroundPosition=(i%2?'99.5%':'0.5%')+' '+(i>1?'99.5%':'0.5%')
}
function button(parent,text,fn){
 const b=document.createElement('button');b.textContent=text;b.onclick=fn;$(parent).append(b);return b
}
function active(parent,i){
 Array.from($(parent).children).forEach((b,j)=>b.setAttribute('aria-pressed',j===i))
}
function update(){
 $('count').textContent=roles.filter((_,i)=>done[scene+'-'+i]).length+'/4'
 $('got').setAttribute('aria-pressed',!!done[scene+'-'+shot])
 $('got').setAttribute('aria-label',done[scene+'-'+shot]?'Mark shot missing':'Mark shot captured')
 try{localStorage.setItem('vlog-list',JSON.stringify(done))}catch{}
}
function show(i){
 shot=i
 if(!playing)try{localStorage.setItem('cg-last',JSON.stringify({scene,shot}))}catch{}
 const [name,cue,x,y,X,Y]=scenes[scene][i+1]
 picture($('photo'),scene,i)
 $('photo').setAttribute('role','button')
 $('photo').setAttribute('aria-label',scenes[scene][0]+' · '+name+'. '+cue)
 $('cue').textContent=cue
 $('tip').textContent=light[scene][i]
 $('lines').innerHTML='<path stroke="#fff" opacity=".52" fill="none" stroke-width="1.5" d="M267 0V450M533 0V450M0 150H800M0 300H800"/>'+
 '<g stroke="#ffda62" stroke-width="3" fill="none"><circle cx="'+x+'" cy="'+y+'" r="27"/>'+
 (X?'<path stroke-dasharray="8 7" d="M'+x+' '+y+'L'+X+' '+Y+'"/><circle cx="'+X+'" cy="'+Y+'" r="5" fill="#ffda62"/>':'')+'</g>'
 $('lines').style.display=guides&&!playing?'block':'none'
 $('grid').setAttribute('aria-pressed',guides&&!playing)
 active('roll',i);update()
}
function stop(){
 clearTimeout(timer);playing=false;$('play').innerHTML='<span>▶</span> Play cut'
 $('progress').getAnimations().forEach(a=>a.cancel());show(shot)
}
function select(s,first=0){
 stop();match=null;scene=s;placeCard();active('scenes',order.indexOf(s));$('roll').replaceChildren()
 roles.forEach((role,i)=>{
  const b=button('roll','',()=>{stop();show(i)})
  b.innerHTML='<div class="shot"><div class="photo"></div></div><div><small>'+role+'</small>'+scenes[s][i+1][0]+'</div>'
  picture(b.querySelector('.photo'),s,i)
 })
 show(first)
 const bar=$('scenes'),current=bar.children[order.indexOf(s)]
 bar.scrollLeft+=current.getBoundingClientRect().left-bar.getBoundingClientRect().left-5
}
order.forEach(s=>button('scenes',scenes[s][0],()=>select(s)))
$('play').onclick=()=>{
 if(playing)return stop()
 playing=true;$('play').innerHTML='<span>■</span> Stop'
 function cut(j){
  if(j===seq.length)return stop()
  show(seq[j]);$('progress').animate([{width:'0%'},{width:'100%'}],times[j])
  timer=setTimeout(()=>cut(j+1),times[j])
 }
 cut(0)
}
$('grid').onclick=()=>{if(playing){stop();guides=true}else guides=!guides;show(shot)}
$('got').onclick=()=>{const k=scene+'-'+shot;done[k]=!done[k];update()}
function list(){
 stop();$('list').replaceChildren()
 function group(title,items){
  const h=document.createElement('h3');h.textContent=title;$('list').append(h)
  items.forEach((item,i)=>{
   const k=scene+'-'+(items===roles?i:'setup'+i)
   const label=document.createElement('label');label.className='entry'
   label.innerHTML='<input type="checkbox">'+(items===roles?'<div class="shot"><div class="photo"></div></div>'+item+' · '+scenes[scene][i+1][0]:item)
   if(items===roles)picture(label.querySelector('.photo'),scene,i)
   const input=label.querySelector('input');input.checked=!!done[k];input.onchange=()=>{done[k]=input.checked;update()}
   $('list').append(label)
  })
 }
 group(scenes[scene][0],roles)
 group('Before recording',['Wipe the lens. Brace the phone.','Check the edges. Lock focus and exposure.','Play back a mic test with headphones.'])
 group('Before leaving',['Hold still before and after each action.','Capture room tone and a clean exit.'])
}
const dialog=document.querySelector('dialog')
$('check').onclick=()=>{list();dialog.showModal()}
$('close').onclick=()=>dialog.close()
$('reset').onclick=()=>{for(const k in done)if(k.startsWith(scene+'-'))delete done[k];update();list()}
const lessons=[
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
 clearInterval(lessonTimer);active('lessons',n);$('pair').replaceChildren()
 const [,s,i,bad,good,opts]=lessons[n]
 for(const side of [0,1]){
  const fig=document.createElement('figure')
  fig.innerHTML='<div class="sample"><div class="photo"></div></div><figcaption><b>'+(side?'✓':'×')+'</b>'+(side?good:bad)+'</figcaption>'
  $('pair').append(fig)
  const p=fig.querySelector('.photo');picture(p,s,i);enlarge(p.parentElement);p.parentElement.setAttribute('aria-label','Enlarge '+(side?good:bad))
  if(!side){
   if(opts.motion)p.classList.add('shake')
   if(opts.transform)p.style.transform=opts.transform
   if(opts.filter)p.style.filter=opts.filter
  }else if(opts.cut){
   let j=1;picture(p,s,j)
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches)lessonTimer=setInterval(()=>picture(p,s,++j%3),1800)
  }
 }
}
lessons.forEach(([name],i)=>button('lessons',name,()=>compare(i)))
compare(0)
const zoom=document.createElement('dialog')
zoom.id='zoom'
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
function browse(n){
 active('filters',n)
 const group=$('groups')
 group.replaceChildren()
 group.className='tiles'
 for(const s of groups[n][1]){
  const tile=document.createElement('button')
  tile.innerHTML='<div class="photo"></div><span>'+scenes[s][0]+'</span>'
  picture(tile.firstChild,s,[1,5,10,11,12,14,20,21,22,23].includes(s)?1:3)
  tile.onclick=()=>{picker.close();select(s)}
  group.append(tile)
 }
 picker.scrollTop=0
}
groups.forEach(([title],i)=>button('filters',title,()=>browse(i)))
$('places').onclick=()=>{stop();browse(groups.findIndex(g=>g[1].includes(scene)));picker.showModal()}
picker.querySelector('button').onclick=()=>picker.close()

let spots={},match=null
function placeCard(){
 const p=match||spots[scene]
 $('mapTop').disabled=!navigator.onLine
 $('mapTop').textContent=navigator.onLine?'Map':'Offline'
 $('placeCard').hidden=!p
 if(!p)return
 $('destination').textContent=p.name
 const local=new Intl.DateTimeFormat('en-CA',{timeZone:p.city==='Portland'?'America/Los_Angeles':'America/Denver',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())
 const weekday=new Date((day||local)+'T12:00').getDay()||7
 const h=hour?parseInt(hour,10):16
 const rating=crowd(scene,p.category,weekday,h)
 $('expected').textContent='Est. crowd '+rating.stars+' · '+(h%12||12)+(h>=12?' PM':' AM')
 $('onMap').textContent=navigator.onLine?'View map':'Copy coordinates'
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
 parent.postMessage({type:'map',id:!match&&spots[scene]?scene:null},location.origin)
}
$('mapTop').onclick=$('onMap').onclick=openMap
window.addEventListener('message',e=>{
 if(e.source!==parent||e.origin!==location.origin||e.data?.type!=='select')return
 if(Number.isInteger(e.data.id)&&scenes[e.data.id]&&scene!==e.data.id)select(e.data.id)
 day=e.data.day;hour=e.data.hour
 match=e.data.match||null
 placeCard()
 window.scrollTo(0,0)
})
select(scene,shot)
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
