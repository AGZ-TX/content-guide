import L from 'leaflet'
import {VectorTile} from '@mapbox/vector-tile'
import {PbfReader} from 'pbf'
import {getPosition} from 'suncalc'
import tz from 'tz-lookup'
import {DateTime} from 'luxon'
const $=id=>document.getElementById(id), map=L.map('map',{zoomControl:false}), layer=L.layerGroup().addTo(map), rays=L.layerGroup().addTo(map)
L.control.zoom({position:'topright'}).addTo(map)
L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://openstreetmap.org/copyright">OpenStreetMap</a> · <a href="https://carto.com/attributions">CARTO</a> · <a href="https://openfreemap.org">OpenFreeMap</a> · <a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md">Terrain</a>'}).addTo(map)
let origin,zone,run=0,selection=0,places=[],picked
const cache=new Map(), rad=Math.PI/180,deg=a=>Math.round(a+360)%360+'°'
async function fetchData(url){
 const r=await fetch(url,{signal:AbortSignal.timeout(12000)})
 if(!r.ok)throw Error(r.status)
 return r
}
function offset(p,a,d){
 const lat=p.lat*rad,lon=p.lng*rad,t=d/6371000
 const y=Math.asin(Math.sin(lat)*Math.cos(t)+Math.cos(lat)*Math.sin(t)*Math.cos(a*rad))
 return L.latLng(y/rad,(lon+Math.atan2(Math.sin(a*rad)*Math.sin(t)*Math.cos(lat),Math.cos(t)-Math.sin(lat)*Math.sin(y)))/rad)
}
async function height(p){
 const {x,y}=map.project(p,13).floor(),url='https://s3.amazonaws.com/elevation-tiles-prod/terrarium/13/'+(x>>8)+'/'+(y>>8)+'.png'
 if(!cache.has(url)){
  if(cache.size>48)cache.delete(cache.keys().next().value)
  cache.set(url,(async()=>{
   const img=await createImageBitmap(await (await fetchData(url)).blob(),{colorSpaceConversion:'none'})
   const c=document.createElement('canvas').getContext('2d',{willReadFrequently:true})
   c.canvas.width=c.canvas.height=256;c.drawImage(img,0,0);img.close();return c
  })().catch(()=>{cache.delete(url);return null}))
 }
 const ctx=await cache.get(url)
 if(!ctx)return null
 const [r,g,b]=ctx.getImageData(x&255,y&255,1,1).data
 return r*256+g+b/256-32768
}
async function choose(item){
 const id=++selection,p=item.p
 picked=item;rays.clearLayers()
 for(const row of places){
  const on=item===row
  row.btn.setAttribute('aria-pressed',on)
  row.btn.firstChild.classList.toggle('active',on)
  row.marker.getElement()?.classList.toggle('active',on)
  row.marker.setZIndexOffset(on?999:0)
 }
 const date=DateTime.fromISO($('date').value+'T'+$('time').value,{zone})
 if(!date.isValid||date.toFormat('HH:mm')!==$('time').value){$('light').textContent='Choose a valid local date and time.';return}
 const {azimuth:a,altitude:h}=getPosition(date.toJSDate(),p.lat,p.lng)
 const title=document.createElement('b');title.textContent=item.name
 const link=document.createElement('a');link.textContent='Directions ↗';link.target='_blank';link.rel='noreferrer'
 link.href='https://www.google.com/maps/dir/?api=1&destination='+p.lat+','+p.lng
 const info=document.createElement('div');info.textContent='Checking elevation…'
 $('light').replaceChildren(title,'☀ Sun '+deg(a)+' • '+h.toFixed(1)+ '° altitude',document.createElement('br'),info,link)
 const ds=[50,100,200,400,800,1600,3200]
 if(h>0){
  const end=offset(p,a,+$('radius').value*.42)
  L.polyline([p,end],{color:'#e59519',weight:4,interactive:false}).addTo(rays)
  L.circleMarker(end,{radius:8,color:'white',fillColor:'#ffaf23',fillOpacity:1,interactive:false}).addTo(rays)
  $('light').insertBefore(document.createTextNode('Side light • aim toward '+deg(a+90)+' or '+deg(a-90)),info)
 }
 const [base,...samples]=await Promise.all([height(p),...h>0?ds.map(d=>height(offset(p,a,d))):[]])
 if(id!==selection)return
 const blocked=base!==null&&samples.some((v,i)=>v!==null&&v>base+1.6+ds[i]*Math.tan(h*rad))
 info.textContent=(base===null?'Elevation unavailable':Math.round(base)+' m elevation')+' · '+(h<=0?'Sun below horizon':blocked?'Possible terrain shade':base===null||samples.includes(null)?'Terrain incomplete':'No sampled ridge blocks sun')
}
const kinds=new Set('park garden viewpoint peak beach nature_reserve picnic_site marina pier artwork fountain monument memorial waterfall recreation_ground marketplace'.split(' '))
async function scout(p){
 p=p.wrap()
 if(Math.abs(p.lat)>80){$('status').textContent='Choose a point between 80° S and 80° N';return}
 const current=++run,r=+$('radius').value
 origin=p;zone=tz(p.lat,p.lng);places=[];layer.clearLayers()
 $('zone').textContent=zone.replaceAll('_',' ')+' · Tap map to move starting point'
 $('coords').value=p.lat.toFixed(4)+', '+p.lng.toFixed(4)
 if(!$('date').value){$('date').value=DateTime.now().setZone(zone).toISODate();$('time').value='16:30'}
 L.circle(p,{radius:r,color:'#28604c',weight:1,dashArray:'5 5',fillOpacity:.045,interactive:false}).addTo(layer)
 map.setView(p,14,{animate:false});map.fitBounds(p.toBounds(r*2),{padding:[12,12],animate:false})
 L.circleMarker(p,{radius:6,color:'white',fillColor:'#173e31',fillOpacity:1}).addTo(layer)
 $('list').replaceChildren();$('status').textContent='Finding outdoor locations…'
 choose({p,name:'Starting point'})
 const bounds=p.toBounds(r*2),lo=map.project(bounds.getNorthWest(),14).divideBy(256).floor(),hi=map.project(bounds.getSouthEast(),14).divideBy(256).floor()
 const found=new Map(),jobs=[]
 let failed=0,template
 try{template=(await (await fetchData('https://tiles.openfreemap.org/planet')).json()).tiles[0]}catch{if(current===run)$('status').textContent='Location data unavailable. Retry Scout.';return}
 for(let x=lo.x;x<=hi.x;x++)for(let y=lo.y;y<=hi.y;y++)jobs.push([x,y])
 async function worker(){
 while(jobs.length&&current===run){
 const [x,y]=jobs.pop()
 try{
 const res=await fetchData(L.Util.template(template,{z:14,x:(x+16384)%16384,y}))
 const tile=new VectorTile(new PbfReader(new Uint8Array(await res.arrayBuffer())))
 for(const key of ['poi','mountain_peak','water_name','park']){
 const l=tile.layers[key]
 for(let i=0;i<(l?.length||0);i++){
 const f=l.feature(i),props=f.properties,name=props['name:en']||props.name,kind=props.subclass||props.class||key
 if(f.type!==1||!name||['private','no'].includes(props.access)||key==='poi'&&!kinds.has(kind))continue
 const [lng,lat]=f.toGeoJSON(x,y,14).geometry.coordinates
 if(!Number.isFinite(lat))continue
 const q=L.latLng(lat,lng),d=p.distanceTo(q)
 if(d<=r&&d<(found.get(name)?.d??Infinity))found.set(name,{p:q,name,d,kind})
 }
 }
 }catch{failed++}
 }}
 await Promise.all(Array.from({length:6},worker))
 if(current!==run)return
 places=[...found.values()].sort((a,b)=>a.d-b.d).slice(0,12)
 $('status').textContent=(places.length?places.length+' nearby · closest first':'No mapped spots · try a wider radius')+(failed?' · incomplete map data':'')
 places.forEach((row,i)=>{
 const btn=row.btn=document.createElement('button'),num=document.createElement('i'),sub=document.createElement('small')
 num.textContent=i+1;sub.textContent=row.kind.replaceAll('_',' ')+' · '+Math.round(row.d)+' m away'
 btn.append(num,row.name,sub);$('list').append(btn)
 row.marker=L.marker(row.p,{icon:L.divIcon({className:'pin',html:String(i+1),iconSize:[24,24]}),title:row.name,bubblingMouseEvents:false}).addTo(layer)
 btn.onclick=()=>{choose(row);map.panInside(row.p,{padding:[55,55]})}
 row.marker.on('click',()=>{choose(row);$('results').scrollTop=btn.offsetTop-$('list').offsetTop})
 })
 if(places.length)choose(places[0])
}
document.querySelector('form').onsubmit=e=>{
 e.preventDefault()
 const v=$('coords').value.trim().split(/[,\s]+/).map(Number)
 if(v.length!==2||!v.every(Number.isFinite)||Math.abs(v[1])>180){$('status').textContent='Enter latitude, longitude';return}
 scout(L.latLng(v))
}
$('gps').onclick=()=>navigator.geolocation.getCurrentPosition(({coords:c})=>scout(L.latLng(c.latitude,c.longitude)),()=>{$('status').textContent='Location unavailable · tap map or enter coordinates'},{timeout:12000})
$('center').onclick=()=>scout(map.getCenter())
map.on('click',e=>scout(e.latlng))
$('radius').onchange=()=>scout(origin)
$('date').onchange=$('time').onchange=()=>choose(picked)
scout(L.latLng(39.7392,-104.9903))
