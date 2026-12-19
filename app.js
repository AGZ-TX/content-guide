import {coordinates,surveyTiles,spread,mapFeature} from './worldwide.js'
import {activeShoots,rememberShoot,hearts,scenery,mission,missionId,readList,extraStops} from './missions.js'
import {swipeFrames} from './swipe.js'
import {technique,diagram} from './guide/composition.js';
import {scenes,light as lightingTips,roles,paint,source,firstRef} from './guide/places.js';
import { crowd } from "./guide/crowds.js";
import baseSpots from "./guide/spots.json";
const spots={...baseSpots,...extraStops};
import { createElement } from "lucide";

import { VectorTile } from "@mapbox/vector-tile";
import { PbfReader } from "pbf";
import {compass,planLight,relativeBearing} from "./sunlight.mjs";
import { getTimes,getPosition } from "suncalc";
import tz from "tz-lookup";
import { DateTime } from "luxon";
import GL from "maplibre-gl";
import { styleFor, peakImage, seasonal, THEMES, landColor } from "./terrain.js";
import {
  createIcons,
  ChevronLeft, ChevronDown, SlidersHorizontal,
  ChevronRight,
  Images,
  Layers,
  PersonStanding,
  ArrowUpRight,
  Check,
  Camera,
  Building2,
  Trees,
  Waves,
  Palette,
  Landmark,
  MapPin,
  EyeOff,
  CloudSun,
  Sunset,
  Search,
  Sun,
  Moon,
  SunMoon,
  Sunrise,
  Mountain,
  Locate,
  Maximize,
  Minimize,
  Scan,
  Navigation,
  X,
} from "lucide";
const $ = (id) => document.getElementById(id),
  dialog = document.querySelector("dialog");
createIcons({
  icons: {
    ChevronLeft, ChevronDown, SlidersHorizontal,
    ChevronRight,
    Images,
    Layers,
    PersonStanding,
    ArrowUpRight,
    Check,
    Camera,
    Building2,
    Trees,
    Waves,
    Palette,
    Landmark,
    MapPin,
    EyeOff,
    CloudSun,
    Sunset,
    Search,
    Sun,
    Moon,
    SunMoon,
    Sunrise,
    Mountain,
    Locate,
    Maximize,
    Minimize,
    Scan,
    Navigation,
    X,
  },
});
function latLng(lat,lng) {
  return typeof lat==="object" ? GL.LngLat.convert(lat) : new GL.LngLat(lng,lat);
}
function project(p,z) {
  const m=GL.MercatorCoordinate.fromLngLat(p),scale=2**z;
  return {x:m.x*scale,y:m.y*scale};
}
function tile(p,z) {
  const {x,y}=project(p,z);
  return {x:Math.floor(x),y:Math.floor(y)};
}
let map,
  theme = "light",
  markers = [],
  solar,
  ready = false;
let framing = false,
  skyView = false;
try { if(localStorage.getItem("cg-map-theme")==="dark") theme="dark"; }catch{}
const initial = latLng(spots[16]);
const ll = (p) => [p.lng, p.lat];
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const cameraTime = () => reduced.matches || document.documentElement.hasAttribute("data-keyboard") ? 0 : 280;
const padding = () => ({
  top: innerHeight < 640 ? 70 : 116,
  bottom: document.body.classList.contains("full")
    ? 40
    : Math.min(240, innerHeight * 0.33),
  left: innerHeight <= 500 && innerWidth >= 540 ? 285 : 0,
  right: 0,
});
let origin,
  zone,
  run = 0,
  selection = 0,
  places = [],
  picked;
const cache = new Map(),
  rad = Math.PI / 180;
async function fetchData(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(12000),credentials:"omit",referrerPolicy:"no-referrer" });
  if (!r.ok) throw Error(r.status);
  return r;
}
function offset(p, a, d) {
  const lat = p.lat * rad,
    lon = p.lng * rad,
    t = d / 6371000;
  const y = Math.asin(
    Math.sin(lat) * Math.cos(t) +
      Math.cos(lat) * Math.sin(t) * Math.cos(a * rad),
  );
  return latLng(
    y / rad,
    (lon +
      Math.atan2(
        Math.sin(a * rad) * Math.sin(t) * Math.cos(lat),
        Math.cos(t) - Math.sin(lat) * Math.sin(y),
      )) /
      rad,
  );
}
async function height(p, z = 13) {
  const { x, y } = tile(p, z+8),
    url =
      "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/" +
      z +
      "/" +
      (x >> 8) +
      "/" +
      (y >> 8) +
      ".png";
  if (!cache.has(url)) {
    if (cache.size > 48) cache.delete(cache.keys().next().value);
    cache.set(
      url,
      (async () => {
        const img = await createImageBitmap(
          await (await fetchData(url)).blob(),
          { colorSpaceConversion: "none" },
        );
        const c = document
          .createElement("canvas")
          .getContext("2d", { willReadFrequently: true });
        c.canvas.width = c.canvas.height = 256;
        c.drawImage(img, 0, 0);
        img.close();
        return c;
      })().catch(() => {
        cache.delete(url);
        return null;
      }),
    );
  }
  const ctx = await cache.get(url);
  if (!ctx) return null;
  const [r, g, b] = ctx.getImageData(x & 255, y & 255, 1, 1).data;
  return r * 256 + g + b / 256 - 32768;
}
let liveTime=true, sceneMode="people", sunSide=1, lightPlan, minutes;
function setNow(){
  const here=DateTime.now().setZone(zone);
  $("date").value=here.toISODate();
  $("time").value=here.toFormat("HH:mm");
}
function closeClock(){
  $("clock").hidden=true;
  $("lightTile").setAttribute("aria-expanded","false");
}
$("lightTile").onclick=()=>{
  if(!$("clock").hidden)return closeClock();
  $("clock").hidden=false;
  $("lightTile").setAttribute("aria-expanded","true");
};
document.addEventListener('pointerdown',e=>{
  if(!e.target.closest("header"))closeClock();
},true);
document.addEventListener("keydown",e=>{
  if(e.key==="Escape"&&!$("clock").hidden){closeClock();$("lightTile").focus()}
});
function updateNow(){
  if(!picked||framing||!liveTime||document.hidden||$("guide").hidden===false)return;
  setNow();
  choose(picked);
}
setInterval(updateNow,60000);
document.addEventListener("visibilitychange",updateNow);
$("now").onclick=()=>{liveTime=true;updateNow();closeClock()};
for(const id of ["people","scenery"])$(id).onclick=()=>{
  sceneMode=id;
  aim=null;setPreview();renderLight();
};
$("reverse").onclick=()=>{
  sunSide*=-1;aim=null;setPreview();renderLight();closeClock();
};
$("cameraCompass").onclick=()=>{
  if(!solar)return;
  const camera=lightPlan.camera;
  const aligned=camera!=null&&Math.abs(relativeBearing(camera,map.getBearing()))<2;
  focusOn(solar.p,{bearing:aligned?0:camera??0});
};
function refreshSun(){
  if(!solar||framing)return;
  const {a,h,p,blocked}=solar;
  const date=DateTime.fromJSDate(solar.date,{zone});
  const plan=lightPlan=planLight(solar,sceneMode,sunSide,aim?.a);
  const today=date.hasSame(DateTime.now().setZone(zone),"day");
  $("localTime").textContent=date.toFormat(today?"h:mm a":"MMM d · h:mm a");
  $("tip").textContent=plan.cue;
  $("lightIcon").replaceChildren(symbol(h<=0?Moon:blocked?CloudSun:h<15?Sunset:Sun));
  const times=getTimes(date.set({hour:12}).toJSDate(),p.lat,p.lng,0,date.set({hour:12}).offset);
  for(const [id,start,end] of [["early",times.sunrise,times.goldenHourEnd],["late",times.goldenHour,times.sunset]]){
    const b=$(id);
    b.hidden=!(start&&end);
    if(b.hidden)continue;
    const t=DateTime.fromMillis((+start + +end)/2,{zone});
    b.querySelector("span").textContent=t.toFormat("h:mm a");
    b.ariaLabel=(id==="early"?"Morning":"Evening")+" golden hour "+t.toFormat("h:mm a");
    b.onclick=()=>{liveTime=false;$("date").value=t.toISODate();$("time").value=t.toFormat("HH:mm");choose(picked);closeClock()};
  }
  for(const id of ["people","scenery"])$(id).setAttribute("aria-pressed",id===sceneMode);
  $("now").setAttribute("aria-pressed",liveTime);
  $("reverse").hidden=h<=0||blocked;
  const detail=[plan.title];
  if(h>0)detail.push("Sun "+compass(a));
  if(sceneMode==="people"&&plan.camera!=null&&h>0&&!blocked)
    detail.push(h>=45?"Face the bright edge of shade":"Subject faces "+compass(plan.camera+180));
  $("lightDetail").textContent=detail.join(" · ");
  $("cameraCompass").hidden=false;
  $("compassLabel").hidden=false;
  $("compassLabel").querySelector("span").textContent=plan.camera==null?"North":compass(plan.camera);
  $("sunMark").hidden=h<=0;
  $("sunMark").classList.toggle("muted",!!blocked);
  drawCompass();
}
// The dial is map-relative. Turning the map never changes the selected bearing.
function drawCompass(){
  if(!solar||framing||!lightPlan)return;
  const rotation=map.getBearing(), camera=lightPlan.camera;
  const angle=relativeBearing(camera??0,rotation);
  const aligned=camera!=null&&Math.abs(angle)<2;
  $("cameraCompass").ariaLabel=camera==null?"Reset north":
    "Camera "+compass(camera)+(aligned?", reset north":", align map");
  $("needle").style.transform="rotate("+angle+"deg)";
  $("needle").classList.toggle("neutral",camera==null);
  $("cameraCompass").classList.toggle("unlit",camera==null);
  for(const [id,bearing] of [["northMark",0],["sunMark",solar.a]]){
    const turn=relativeBearing(bearing,rotation);
    $(id).style.transform="translate(-50%,-50%) rotate("+turn+"deg) translateY(-28px) rotate("+(-turn)+"deg)";
  }
  $("northMark").hidden=camera!=null||solar.h<=0||Math.abs(relativeBearing(solar.a,0))<32;
}

function renderLight() {
  if (!solar) return;
  const { p, a, h, date } = solar;
  refreshSun();
  if (!ready) return;
  const data = { type: "FeatureCollection", features: [] };
  function add(points, kind) {
    data.features.push({
      type: "Feature",
      properties: { kind },
      geometry: { type: "LineString", coordinates: points.map(ll) },
    });
  }
  if (!framing && !browsing && filter!=="Shots")
    add(
      Array.from({ length: 121 }, (_, i) =>
        offset(origin, i * 3, +$("radius").value),
      ),
      "radius",
    );
  if (!framing && aim) add([p, aim.p], "aim");

  map.getSource("scout").setData(data);
  const colors = seasonal(THEMES[theme], { date, lat: p.lat, theme });
  map.setPaintProperty("land", "fill-color", landColor(colors));
  map.setPaintProperty("park", "fill-color", colors.green);
  map.setPaintProperty("water", "fill-color", colors.water);
  map.setPaintProperty("hills", "hillshade-illumination-direction", a);
  map.setPaintProperty("hills", "hillshade-illumination-anchor", "map");
  map.setPaintProperty("radius", "line-color", THEMES[theme].label);
  map.setLight({
    anchor: "map",
    position: [
      1.3,
      h > 0 ? a : 200,
      h > 0 ? Math.max(25, Math.min(80, 90 - h)) : 40,
    ],
    color: h > 0 ? "#fff6e8" : "#c8d4ff",
    intensity: h > 0 ? 0.5 : 0.25,
  });
}
function spacePins() {
  if (!markers.length) return;
  const visible = [];
  const compass=$("cameraCompass").getBoundingClientRect()
  const tray=$("tray").getBoundingClientRect()
  const underUI=pt=>[compass,tray].some(rect=>rect.width && pt.x>rect.left-20 &&
    pt.x<rect.right+20 && pt.y>rect.top-20 && pt.y<rect.bottom+20)
  const selected = Math.max(0,markers.findIndex(m=>m.getElement()===picked?.pin));
  const ordered = [
    markers[selected],
    ...markers.filter((m, i) => i !== selected),
  ];
  for (const marker of ordered) {
    if (!marker) continue;
    const pt = map.project(marker.getLngLat());
    const collision =
      marker !== ordered[0] && (underUI(pt) || visible.some((q) => q.dist(pt) < 46));
    marker.getElement().hidden = collision;
    if (!collision) visible.push(pt);
  }
}
function foldCredits() {
  const credits = document.querySelector(".maplibregl-ctrl-attrib");
  credits?.classList.remove("maplibregl-compact-show");
  credits?.removeAttribute("open");
}
// City overviews and gestures both draw from the entire visible map.
// Camera moves for a checklist, the compass or shot preview leave that mode alone.
let browsing=false,gesture=false,pendingView=false,viewTimer,wideCities,overviewId=null,detailTimer
function cancelView(){
  clearTimeout(viewTimer)
  clearTimeout(detailTimer)
  gesture=pendingView=false
  overviewId=null
}
function queueView(delay){
  clearTimeout(viewTimer)
  viewTimer=setTimeout(readView,delay)
}
function watchView(){
  // Scroll zoom can arrive without originalEvent. Mark the moves we own instead.
  map.on('movestart',e=>{
    if(framing||!origin||e.keepSelection||e.originalEvent?.type==='resize')return
    overviewId=null
    gesture=true
    pendingView=false
    ++run
  })
  map.on('moveend',()=>{
    if(!origin||framing||!gesture)return
    gesture=false
    pendingView=true
    queueView(150)
  })
  map.on('resize',()=>{
    if(!browsing||framing||!$('guide').hidden)return
    pendingView=true
    queueView(120)
  })
  map.on('sourcedata',e=>{
    if(pendingView&&e.sourceId==='omt'&&e.isSourceLoaded&&!map.isMoving())queueView(60)
  })
  map.on('idle',()=>{if(pendingView)queueView(0)})
}
function featured(p){
  return stops.map(([key,v])=>({p:latLng(v),name:v.name,kind:'shot',sceneId:Number(key),
    d:p.distanceTo(latLng(v)),priority:0}))
}
function rowGroup(row){return spots[row.sceneId]?.category??row.category}
async function readView(){
  if(!pendingView||map.isMoving()||framing||!$('guide').hidden)return
  const current=run,zoom=map.getZoom()
  const center=map.getCenter(),p=center.wrap()
  const wide=zoom<8 && overviewId==null
  let cities=[]
  if(zoom<11){
    wideCities??=loadCities().catch(()=>[])
    cities=await wideCities
    if(current!==run||!pendingView||map.isMoving()||framing||!$('guide').hidden)return
  }
  // Do not wait for imagery, fonts or elevation once the vector data is ready.
  const sourceReady=ready&&map.getSource('omt')
  pendingView=!sourceReady||!map.isSourceLoaded('omt')
  const points=new Map()
  const bounds=map.getBounds()
  function add(row){
    const q=row.p
    if(Math.abs(q.lat)>85)return
    const lng=q.lng+360*Math.round((center.lng-q.lng)/360)
    if(lng<bounds.getWest()||lng>bounds.getEast()||q.lat<bounds.getSouth()||q.lat>bounds.getNorth())return
    const pt=map.project([lng,q.lat])
    if(pt.x<22||pt.x>innerWidth-22||pt.y<25||pt.y>innerHeight-22)return
    const key=row.name.toLowerCase()+'|'+q.lng.toFixed(3)+'|'+q.lat.toFixed(3)
    if(points.has(key))return
    points.set(key,{...row,x:pt.x,y:pt.y,d:p.distanceTo(q)})
  }
  if(!wide)for(const row of featured(p)){
    if(row.sceneId===overviewId)row.priority=-1
    add(row)
  }
  if(sourceReady)for(const layer of wide?['place']:['poi','mountain_peak','park','water_name','place']){
    for(const f of map.querySourceFeatures('omt',{sourceLayer:layer})){
      const row=mapFeature(layer,f.properties,groupOf)
      if(!row)continue
      const geometry=f.geometry
      if(geometry.type!=='Point')continue
      const [lng,lat]=geometry.coordinates
      add({...row,p:latLng(lat,lng).wrap()})
    }
  }
  for(const city of cities){
    if(city.lat>=bounds.getSouth()&&city.lat<=bounds.getNorth())
      add({p:latLng(city),name:city.name,kind:'city',region:true,priority:17})
  }
  browsing=true
  anchor=guideId=null
  areaName=wide?'Cities':'On map'
  origin=p
  cityRows=[]
  pool=[...points.values()]
  landmarks=[]
  loaded=true
  partial=false
  $('center').hidden=true
  displayCategory(filter!=='Shots'&&pool.some(r=>rowGroup(r)===filter)?filter:'Mix')

  // Lower zoom tiles often omit venues. Sample one detailed tile in each
  // of a few separated towns, rather than downloading the entire metro.
  clearTimeout(detailTimer)
  if(wide||zoom>=14||pendingView||!navigator.onLine)return
  const snapshot=pool
  const areas=screenRows('Mix',pool.filter(r=>r.region))
  const jobs=new Map()
  for(const row of areas){
    const {x,y}=tile(row.p,14)
    jobs.set(x+','+y,[x,y])
    if(jobs.size>=(innerWidth<600?5:9))break
  }
  if(!jobs.size)return
  const active=()=>run===current&&pool===snapshot&&browsing&&!map.isMoving()&&
    !framing&&$('guide').hidden&&!document.querySelector('dialog[open]')&&
    filter==='Mix'&&!$('list').scrollLeft&&!$('list').contains(document.activeElement)
  detailTimer=setTimeout(async()=>{
    if(!active())return
    const {found}=await survey(p,Infinity,current,null,[...jobs.values()])
    if(!active()||!found.size)return
    for(const row of found.values())add({...row,priority:row.priority-.65})
    if(points.size===pool.length)return
    pool=[...points.values()]
    displayCategory('Mix')
  },350)
}
function screenRows(category,points=pool){
  const panel=$('tray').getBoundingClientRect()
  const side=innerHeight<=500&&innerWidth>=540
  const full=document.body.classList.contains('full')
  const left=side&&!full?panel.right:0
  const top=full?0:18
  const cityOnly=!points.some(r=>!r.region)
  const bottom=full||side?innerHeight:innerHeight-(cityOnly?160:Math.min(300,innerHeight*.37))
  const margins=!full&&!side&&panel.left>60
  const rows=[]
  for(const row of points){
    if(category!=='Mix'&&rowGroup(row)!==category)continue
    if(!full&&row.x<258&&row.y<(cityOnly?78:138))continue
    if(!full&&row.x>innerWidth-78&&row.y<322)continue
    if(!full&&row.x>innerWidth-112&&row.y>bottom-130&&row.y<bottom+25)continue
    if(margins&&row.y>bottom-22&&row.x>=panel.left-20&&row.x<=panel.right+20)continue
    rows.push({...row,x:row.x-left,y:row.y-top})
  }
  return spread(rows,innerWidth-left,(margins?innerHeight:bottom)-top)
}
function addRegion(row){
  const button=el('button','','regionLink'),marker=el('button','+','pin regionPin')
  button.append(el('b',row.name),el('small','Explore area →'))
  marker.title=marker.ariaLabel=button.ariaLabel='Explore '+row.name
  marker.onclick=button.onclick=e=>{
    e.stopPropagation()
    panels(false)
    useCity({name:row.name,lat:row.p.lat,lng:row.p.lng})
  }
  pin(row.p,marker)
  $('list').append(button)
}
async function loadCities(){
  const text=await (await fetchData('towns.txt')).text()
  return text.split('\n').map(line=>line.split('|')).filter(f=>f.length===5)
    .map(([name,,,lat,lng])=>({name,lat:+lat,lng:+lng}))
}
function setup() {
  map.once("load", foldCredits);
  map.on("style.load", () => {
    foldCredits();
    map.addImage("mc-peak", peakImage(theme), { pixelRatio: 2 });
    map.addSource("scout", {
      type: "geojson",
      data: { type: "FeatureCollection", features: [] },
    });
    for (const kind of ["radius", "aim"])
      map.addLayer({
        id: kind,
        type: "line",
        source: "scout",
        filter: ["==", ["get", "kind"], kind],
        paint:
          kind === "aim"
            ? { "line-width": 4, "line-color": "#48dacc" }

              : {
                  "line-dasharray": [5, 5],
                  "line-width": 1.5,
                  "line-color": THEMES[theme].label,
                },
      });
    ready = true;
    if(pendingView)queueView(0)
    if (framing) applyStyle();
    renderLight();
  });
  map.on("move", spacePins);
  map.on("rotate",drawCompass);
  watchView()
  map.on("click", (e) => {
    if (framing || e.originalEvent.target.closest(".pin")) return;
    if (map.getZoom() < 12) {
      map.easeTo({
        center: e.lngLat,
        zoom: Math.min(14.5, map.getZoom() + 3),
        duration: cameraTime(),
      });
      return;
    }
    scout(latLng(e.lngLat));
  });
}
try {
  map = new GL.Map({
    container: "map",
    style: styleFor(theme, initial.lat, new Date()),
    center: ll(initial),
    zoom: 14.1,
    bearing: -18,
    pitch: 50,
    minPitch: 10,
    maxPitch: 60,
    minZoom: 1,
    maxZoom: 19,
    dragRotate: true,
    touchPitch: true,
    touchZoomRotate: true,
    attributionControl: false,
  });
  map.addControl(
    new GL.AttributionControl({
      compact: true,
      customAttribution:
        '<a href="https://openfreemap.org">OpenFreeMap</a> · <a href="https://www.openstreetmap.org/copyright">OSM</a> · <a href="https://www.geonames.org/">GeoNames</a>',
    }),
  );
  foldCredits();
  setup();
} catch (err) {
  $("map").replaceChildren();
  throw err;
}
function focusOn(p, opts = {}) {
  map.easeTo({ center: ll(p), padding: padding(), duration: cameraTime(), ...opts },{keepSelection:true});
}
function pin(p, el) {
  const marker = new GL.Marker({ element: el, opacityWhenCovered: "1", offset:el.classList.contains('regionPin')?[0,-16]:[0,0] })
        .setLngLat(ll(p))
        .addTo(map);
  markers.push(marker);
}
async function choose(item) {
  const id = ++selection,
    p = item.p;
  if (item !== picked) {
    aim = null;
    setPreview();
  }
  if(browsing){
    zone=tz(p.lat,p.lng)
    if(liveTime)setNow()
  }
  picked = item;
  spacePins();
  for (const row of places) {
    row.btn.setAttribute("aria-pressed", item === row);
    row.pin.classList.toggle("active", item === row);
  }
  const date = DateTime.fromISO($("date").value + "T" + $("time").value, {
    zone,
  });
  if (!date.isValid || date.toFormat("HH:mm") !== $("time").value) {
    if(framing){$("when").textContent="Invalid time";$("use").disabled=true;return;}
    $("tip").textContent = "Invalid local time";
    $("cameraCompass").hidden=true;
    $("lightDetail").textContent="Choose another time";
    $("localTime").textContent="";
    $("early").hidden=$("late").hidden=$("reverse").hidden=true;
    solar=null;
    return;
  }
  for(const row of places){
    const rating=crowd(row.sceneId,spots[row.sceneId]?.category??row.category,date.weekday,date.hour)
    row.rating.textContent=rating.stars
    row.level.textContent="Crowd · "+rating.label
    row.rating.ariaLabel='Estimated foot traffic '+rating.n+' out of 5'
  }
  const score=crowd(item.sceneId,spots[item.sceneId]?.category??item.category,date.weekday,date.hour)
  $("forecast").textContent='Estimated foot traffic · '+score.label+' '+score.stars
  const view=scenery(item.sceneId,item.category)
  $('scenicForecast').hidden=item.sceneId==null&&!item.category
  $('scenicForecast').replaceChildren(el('span',item.sceneId!=null?'Scenery · ':'Est. scenery by place type · '),el('span',hearts(view),'hearts'))
  minutes = date.hour * 60 + date.minute;
  const { azimuth: a, altitude: h } = getPosition(
    date.toJSDate(),
    p.lat,
    p.lng,
  );
  solar = { p, a, h, date: date.toJSDate() };

  $("place").textContent = item.name;
  $("directions").href =
    "https://www.google.com/maps/dir/?api=1&destination=" + p.lat + "," + p.lng;
  renderLight();
  if (framing) {syncTime();if(aim)$("use").disabled=false;}
  $("shade").textContent = h <= 0 ? "Night" : h < 10 ? "Low sun" : "Daylight";
  const ds = [50, 100, 200, 400, 800, 1600, 3200];
  const [base, ...samples] = await Promise.all([
    height(p),
    ...(h > 0 ? ds.map((d) => height(offset(p, a, d))) : []),
  ]);
  if (id !== selection) return;
  const blocked =
    base !== null &&
    samples.some(
      (v, i) => v !== null && v > base + 1.6 + ds[i] * Math.tan(h * rad),
    );
  if (blocked && h > 0) $("shade").textContent = "Possible shade";
  solar.blocked=blocked;
  refreshSun();
  if (framing) syncTime(blocked);
}
const categories = {
  'Coffee': 'cafe coffee coffee_shop bakery tea ice_cream',
  'Culture': 'museum theatre cinema gallery arts_centre arts_center library performing_arts music_venue concert_hall planetarium aquarium',
  'Art': 'artwork fountain monument memorial mural sculpture statue installation public_art',
  'Design': 'bridge footbridge attraction tower lighthouse castle church cathedral chapel historic ruins university college town_hall townhall courthouse place_of_worship temple synagogue mosque hotel conference_centre',
  'Shopping': 'marketplace mall books bookshop music records department_store shopping_centre shopping_mall vintage clothes',
  'Fitness': 'fitness_centre fitness_station gym climbing sports_centre stadium swimming_pool pitch track skatepark running tennis basketball soccer',
  'Food': 'restaurant pub bar food_court fast_food brewery winery biergarten deli',
  'Transit': 'station tram_stop railway train_station ferry_terminal subway_entrance bus_station aerialway halt funicular',
  'Water': 'beach marina pier waterfall waterfront harbour dock lake',
  'Views': 'viewpoint peak mountain_peak observation_tower',
  'Parks': 'park garden picnic_site nature_reserve recreation_ground national_park botanical_garden'
};
const lookup=new Map(Object.entries(categories).flatMap(([label,kinds])=>kinds.split(' ').map(k=>[k,label])));
function groupOf(kind,base){
  return lookup.get(kind)||lookup.get(base);
}
function variety(rows){
  const pools=new Map()
  for(const row of rows){
    const group=rowGroup(row)
    if(!pools.has(group))pools.set(group,[])
    pools.get(group).push(row)
  }
  const result=[]
  for(let n=0;n<4;n++){
    for(const [category,items] of pools){
      if(items[n] && (category!=='Parks'||n===0))result.push(items[n])
    }
  }
  return result.slice(0,14)
}
let anchor=null,areaName="",pool=[],cityRows=[],filter='Mix',loaded=false,partial=false;
function displayCategory(category){
  filter=category;

  $('filterLabel').textContent=filter==='Shots'?spots[guideId].city.replace('Portland trips','PDX trips').replace('El Paso trips','EP trips'):filter==='Mix'?(areaName && areaName.length<=13?areaName:'Nearby'):filter
  const curated=filter==='Shots';
  for(const button of $("cities").children){
    button.setAttribute('aria-pressed',String(curated && spots[button.dataset.city].city===spots[guideId].city))
  }
  const visible=browsing?screenRows(filter):[]
  const regions=visible.filter(r=>r.region)
  let rows
  if(browsing)rows=visible.filter(r=>!r.region).sort((a,b)=>
    Number(b.sceneId===overviewId)-Number(a.sceneId===overviewId)||a.d-b.d)
  else if(curated)rows=cityRows
  else if(filter==='Mix')rows=variety(pool)
  else rows=pool.filter(r=>rowGroup(r)===filter).slice(0,20)
  if(!browsing&&!curated&&filter==='Mix'&&pool.length){
    const local=pool.find(row=>row.sceneId!=null)??rows[0]
    const projected=pool.map(row=>{
      const {x,y}=map.project(row.p)
      return {...row,x,y,priority:row===local?-1:row.priority??2}
    })
    const distributed=screenRows(filter,projected)
    rows=[...new Map([local,...distributed,...rows].map(row=>[missionId(row),row])).values()].slice(0,24)
  }
  if(!curated&&filter==='Mix'&&anchor)rows=[anchor,...rows.filter(row=>missionId(row)!==missionId(anchor))]
  if(!browsing&&!curated&&loaded&&!rows.length&&filter==='Mix')rows=[{p:origin,d:0,name:areaName||'Map pin',category:'Street',kind:'street'}]
  markers.forEach(m=>m.remove());markers=[];
  $('list').replaceChildren();
  const controls=$('categories')
  controls.replaceChildren();
  const labels=[...(cityRows.length&&!curated?['Shots']:[]),'Mix',...Object.keys(categories).filter(k=>pool.some(r=>rowGroup(r)===k))]
  for(const key of labels){
    const b=el('button',key,'glass')
    b.setAttribute('aria-pressed',String(key===filter))
    b.onclick=()=>{$('filtersPanel').close();displayCategory(key)}
    controls.append(b)
  }
  const on=controls.querySelector('[aria-pressed=true]')
  if(on)controls.scrollLeft+=on.getBoundingClientRect().left-controls.getBoundingClientRect().left-controls.clientWidth/2+on.offsetWidth/2
  $('radius').hidden=false
  if(!browsing&&!curated&&!rows.some(r=>r.p.distanceTo(origin)<1)){
    const here=el('button','◎','pin')
    here.style.setProperty('--accent','#fff')
    here.ariaLabel='Starting point'
    here.onclick=e=>{e.stopPropagation();choose({p:origin,name:'Starting point'});focusOn(origin)}
    pin(origin,here)
  }
  document.body.classList.toggle('regions',browsing&&!rows.length)
  renderPlaces(rows,partial,run,curated)
  for(const row of regions)addRegion(row)
  if(browsing)spacePins()
  if(!rows.length){
    choose({p:origin,name:'Starting point'})
    $('status').hidden=regions.length>0
    $('status').textContent=!loaded||pendingView?'Searching…':partial?'Map unavailable':
      browsing?'Zoom in or tap the map to scout':'Try a wider area'
  }
  if(!browsing&&rows.length&&!curated)focusOn(rows[0].p,{duration:0})
  if(curated&&picked?.p)focusOn(picked.p,{duration:0})
  $('list').scrollLeft=0
}
let guideId = null;
function cityOverview(){
  if(!cityRows.length)return
  const bounds=new GL.LngLatBounds()
  for(const row of cityRows)bounds.extend(ll(row.p))
  const pad=padding()
  const inset=Math.min(52,innerWidth*.12,innerHeight*.08)
  if(innerHeight>500)pad.bottom=Math.max(pad.bottom,innerHeight-$("tray").getBoundingClientRect().top)
  // Fit the stops in the usable area between the clock and mission cards.
  map.stop()
  map.jumpTo({bearing:0,pitch:28,padding:pad},{keepSelection:true})
  map.fitBounds(bounds,{duration:0,padding:inset,maxZoom:13},{keepSelection:true})
  $("center").hidden=true
  overviewId=guideId
  pendingView=true
  queueView(0)
}
for(const button of $("cities").children)button.onclick=()=>{
  $("filtersPanel").close()
  const id=Number(button.dataset.city)
  scout(latLng(spots[id]),id,true)
}
async function survey(p,r,current,targets,jobs=surveyTiles(p,r)){
  const found = new Map();
  let failed = 0,
    template;
  try {
    template = (
      await (await fetchData("https://tiles.openfreemap.org/planet")).json()
    ).tiles[0];
  } catch {
    return {found,failed:1}
  }
  async function worker() {
    while (jobs.length && current === run) {
      const [x, y] = jobs.shift();
      try {
        const res = await fetchData(
          template.replace("{z}","14").replace("{x}",(x+16384)%16384).replace("{y}",y),
        );
        const tile = new VectorTile(
          new PbfReader(new Uint8Array(await res.arrayBuffer())),
        );
        if(targets)collect(tile, x, y, targets);
        for (const key of ["poi", "mountain_peak", "water_name", "park"]) {
          const l = tile.layers[key];
          for (let i = 0; i < (l?.length || 0); i++) {
            const f = l.feature(i)
            if(f.type!==1)continue
            const match=mapFeature(key,f.properties,groupOf)
            if(!match)continue
            const {name}=match
            const [lng, lat] = f.toGeoJSON(x, y, 14).geometry.coordinates;
            if (!Number.isFinite(lat)) continue;
            const q = latLng(lat, lng),
              d = p.distanceTo(q);
            if (d <= r && d < (found.get(name)?.d ?? Infinity))
              found.set(name, { ...match, p: q, d });
          }
        }
      } catch {
        failed++;
      }
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker));
  return {found,failed}
}
async function scout(p, sceneId = null, overview = false, focus=null, area="") {
  cancelView()
  browsing=false
  areaName=area
  anchor=focus?{...focus,p,d:0,kind:focus.kind||'street',category:focus.category||'Street'}:null
  guideId = sceneId;
  pool=[];cityRows=[];loaded=false;partial=false;filter=sceneId==null?'Mix':'Shots';

  const spot = spots[sceneId];
  if(spot)try{localStorage.removeItem('cg-city');localStorage.setItem('cg-map-stop',String(sceneId))}catch{}
  p = p.wrap();
  if (Math.abs(p.lat) > 85) {
    $("status").hidden=false;
    $("status").textContent = "Choose a point between 85° S and 85° N";
    return;
  }
  closeClock();
  if (framing) exitShot(false);
  const current = ++run,
    r = +$("radius").value;
  origin = p;
  zone = tz(p.lat, p.lng);
  places = [];
  markers.forEach((m) => m.remove());
  markers = [];
  $("zone").textContent = zone.replaceAll("_", " ");
  $("coords").value = p.lat.toFixed(4) + ", " + p.lng.toFixed(4);
  if (liveTime) setNow();
  const zoom=spot ? 14.7 : 15.1 + Math.log2(1500 / r)
  const far=current===1 || map.getCenter().distanceTo(p)>10000
  if(far&&!overview) {
    map.stop()
    map.jumpTo({center:ll(p),zoom,padding:padding(),pitch:50},{keepSelection:true})
    height(p).then(h=>{
      if(run!==current||h==null||framing||map.isMoving()||map.getCenter().distanceTo(p)>50)return
      map.jumpTo({center:ll(p),zoom,padding:padding(),pitch:50,elevation:h*1.3},{keepSelection:true})
    })
  } else if(!overview)focusOn(p,{zoom,pitch:50})
  $("center").hidden = true;
  const targets = (landmarks = []);
  if (spot) {
    cityRows = Object.entries(spots).filter(([,v])=>v.city===spot.city)
      .map(([key,v],i)=>({number:i+1,p:latLng(v),name:v.name,kind:"shot",sceneId:Number(key),d:p.distanceTo(latLng(v))}))
      .sort((a,b)=>a.d-b.d);
  }
  if(overview&&spot){cityOverview();return}
  if(!spot)pool=featured(p).filter(row=>row.d<=r).sort((a,b)=>a.d-b.d)
  displayCategory(filter)
  const {found,failed}=await survey(p,r,current,targets)
  if (current !== run) return;
  pool=[...pool,...[...found.values()].filter(row=>!pool.some(local=>
    local.name===row.name||local.p.distanceTo(row.p)<20))].sort((a,b)=>a.d-b.d);
  loaded=true;partial=failed>0;
  if(!framing && filter!=="Shots")displayCategory(filter);
  else if(filter==="Shots"){
    const bar=$("categories")
    for(const key of Object.keys(categories).filter(k=>pool.some(r=>rowGroup(r)===k))){
      const b=el("button",key,"glass")
      b.onclick=()=>{$('filtersPanel').close();displayCategory(key)}
      bar.append(b)
    }
  }
}
let done=readList()
const stops=Object.entries(spots)
const browser=$('missionBrowser')
function showResults(){
  const query=$('missionSearch').value.trim().toLowerCase()
  const city=spots[guideId]?.city
  const top=$('topViews').checked
  const results=$('missionResults')
  results.replaceChildren()
  for(const [key,spot] of [...stops].sort(([,a],[,b])=>
    Number(b.city===city)-Number(a.city===city)||
    Number(b.city.split(' trips')[0]===city?.split(' trips')[0])-Number(a.city.split(' trips')[0]===city?.split(' trips')[0])||
    a.name.localeCompare(b.name))){
    const id=Number(key)
    if(top&&scenery(id)<4)continue
    const {tasks,count}=mission({sceneId:id},done)
    if(![spot.name,spot.city,spot.area,spot.category,...tasks].join(' ').toLowerCase().includes(query))continue
    const button=el('button','','missionResult')
    const label=el('span',spot.name)
    label.append(el('small',spot.area||spot.city))
    button.append(label,el('span',hearts(scenery(id)),'hearts'),el('span',count+'/4'))
    button.onclick=()=>{
      $('filtersPanel').close()
      browser.open=false
      $('missionSearch').value=''
      scout(latLng(spot),id)
    }
    results.append(button)
  }
  if(!results.childElementCount)results.append(el('p','No matching missions'))
  results.scrollTop=0
}
browser.ontoggle=()=>{if(browser.open)showResults()}
$('missionSearch').oninput=showResults
$('topViews').onchange=showResults
function refreshMissions(){
  const finished=stops.filter(([sceneId])=>mission({sceneId},done).count===4).length
  $('missionSummary').textContent='Featured missions · '+finished+'/'+stops.length+' complete'
  if(browser.open&&$('filtersPanel').open)showResults()
  for(const row of places){
    const {tasks,captured,next,count}=mission(row,done)
    const complete=count===4
    const number=row.number??places.indexOf(row)+1
    row.pin.classList.toggle('complete',complete)
    row.pin.style.setProperty('--progress',count*25+'%')
    row.pin.textContent=complete?'✓':number
    row.pin.ariaLabel=row.name+' · '+count+' of 4 shots'
    row.pin.title=row.pin.ariaLabel
    row.counter.textContent=count+'/4'
    row.counter.ariaLabel=count+' of 4 shots captured'
    row.tile.classList.toggle('finished',complete)
    Array.from(row.strip.children).forEach((thumb,i)=>{
      thumb.classList.toggle('captured',captured[i])
      thumb.classList.toggle('objective',next===i)
      thumb.setAttribute('aria-description',captured[i]?'Captured':tasks[i])
    })
    row.task.textContent=complete?'Mission complete':tasks[next]
    row.action.ariaLabel=complete?'Find next unfinished mission':'Mark captured · '+tasks[next]
    row.action.replaceChildren(symbol(complete?ChevronRight:Check))
    row.action.hidden=complete&&!places.some(r=>mission(r,done).count<4)
    row.taskButton.ariaLabel=complete?'Review shots at '+row.name:'Preview · '+tasks[next]
  }
}
window.addEventListener('storage',e=>{
  if(e.key==='vlog-list'||!e.key){done=readList();refreshMissions()}
})
function mark(row,i){
  const key=missionId(row)+'-'+i
  done[key]=!done[key]
  rememberShoot({...row,key:missionId(row),lat:row.p.lat,lng:row.p.lng},done)
  try{localStorage.setItem('vlog-list',JSON.stringify(done))}catch{}
  refreshMissions()
  $('announcement').textContent=row.name+' · '+(done[key]?'Captured':'Unmarked')+' · '+row.counter.textContent+' · '+row.task.textContent
}
function renderPlaces(rows,failed,current,curated) {
  places = rows;
  $("status").hidden=places.length>0;
  $("status").textContent =
    (places.length ? places.length + " nearby" : "No locations") +
    (failed ? " · partial results" : "");
  if(curated) $("status").textContent=spots[guideId].city+" · "+places.length+" missions";
  places.forEach((row, i) => {
    const btn = (row.btn = document.createElement("button")),
      num = document.createElement("i"),
      sub = document.createElement("small"),
      name = document.createElement("b");
    const color = ({Coffee:"#f2c493",Fitness:"#ff9c96",Transit:"#83c1ff",Culture:"#ccb4ff",Shopping:"#ffadd6",Design:"#ffc25c",Art:"#ce9eff",Food:"#ff9866"})[row.category] || (/park|garden|nature/.test(row.kind)
      ? "#4fd18b"
      : /water|lake|pier|beach/.test(row.kind)
        ? "#65c8ff"
        : /artwork|monument/.test(row.kind)
          ? "#ad9aff"
          : "#ff965e");
    name.textContent = row.name;
    num.textContent = row.number??i + 1;
    sub.textContent =
      row.category + " · " + (row.d<1000?Math.round(row.d)+" m":(row.d/1000).toFixed(1)+" km");
    const featuredStop = row.sceneId!=null
    const background = featuredStop && spots[row.sceneId]?.photo ? el("div","","aerial") : aerial(row.p,17);
    if(featuredStop){
      const spot=spots[row.sceneId];
      if(spot.photo){
        const img=el("img");
        img.alt=spot.name+" area";
        img.style.cssText="width:100%;height:100%;object-fit:cover;inset:0";
        img.onerror=()=>background.replaceWith(aerial(row.p,17));
        img.src=spot.photo;
        background.append(img,el("span","Area"));
      }
      sub.hidden = !spot.area;
      sub.textContent = spot.area || '';
    }
    const info=el("div","","info"),foot=el("div","","traffic")
    row.rating=el("span","","stars")
    row.level=el("span","","level")
    foot.append(row.rating,row.level)
    const scenic=el('div','','scenic'), value=scenery(row.sceneId,row.category)
    const icons=el('span',hearts(value),'hearts')
    icons.setAttribute('aria-hidden','true')
    scenic.append(icons,el('span',featuredStop?'Scenery':'Est. scenery'))
    scenic.ariaLabel=(featuredStop?'Scenery':'Estimated scenery')+' '+value+' out of 5'
    scenic.setAttribute('role','img')
    info.append(name,sub,foot,scenic)
    btn.append(background,num,info);
    const tile=row.tile=el("article","","placeTile");
    row.counter=el('span','','counter')
    btn.append(row.counter)
    const strip=row.strip=el("div","","shotStrip");
    const scene=spots[row.sceneId]?.reference??row.sceneId??matchScene(row);
    btn.className="placeSelect";
    for(const i of [4,5,6,7]){
      const thumb=el("button");
      thumb.ariaLabel=roles[i-firstRef]+" reference for "+row.name;
      thumb.append(el("span",["A","B","C","Wide"][i-firstRef]));
      shotImage(thumb,scene,i);
      thumb.onclick=()=>{
        if(picked!==row)btn.click();
        showReference(row,scene,i);
      };
      strip.append(thumb);
    }
    const taskBar=el('div','','taskBar')
    row.taskButton=el('button','','taskPreview')
    row.task=el('span')
    row.taskButton.append(row.task)
    row.taskButton.onclick=()=>{
      const next=mission(row,done).next
      if(next==null){if(picked!==row)btn.click();openGuide(scene,firstRef)}
      else strip.children[next].click()
    }
    row.action=el('button','','capture')
    row.action.onclick=()=>{
      const {next}=mission(row,done)
      if(next==null){
        const nextPlace=places.filter(r=>mission(r,done).count<4).sort((a,b)=>row.p.distanceTo(a.p)-row.p.distanceTo(b.p))[0]
        nextPlace?.btn.click()
      }else mark(row,next)
    }
    taskBar.append(row.taskButton,row.action)
    tile.append(btn,strip,taskBar);
    $("list").append(tile);
    const pinNode = (row.pin = document.createElement("button"));
    pinNode.className = "pin";
    pinNode.textContent = i + 1;
    pinNode.ariaLabel = row.name;
    for (const node of [btn, pinNode]) node.style.setProperty("--accent", color);
    pin(row.p, pinNode);
    btn.onclick = pinNode.onclick = (e) => {
      e.stopPropagation();
      panels(false);
      cancelView()
      if(browsing&&map.getZoom()<14){
        if(row.sceneId!=null)scout(row.p,row.sceneId)
        else scout(row.p,null,false,row)
        return
      }
      if(curated) {
        if (picked===row) {
          if(map.getZoom()<13)focusOn(row.p,{zoom:14.7,pitch:50})
          else openGuide(row.sceneId)
          return
        }
        scout(row.p,row.sceneId);
        return;
      }
      if(picked===row){inspect(row);return}
      choose(row);
      focusOn(row.p);
      $("list").scrollTo({
        left: tile.offsetLeft - 14,
        behavior: cameraTime() ? "smooth" : "instant",
      });
    };
  });
  refreshMissions()
  if (places.length && current === run && !framing) choose(places[0]);
}
let queryId=0,searchRequest
function cancelSearch(){
  queryId++
  searchRequest?.abort()
  $('submit').disabled=false
}
$("search").onclick = () => {
  cancelSearch()
  $('matches').replaceChildren()
  $('zone').textContent=''
  $('coords').value=''
  dialog.showModal()
  $("coords").focus()
}
$('cityFinder').onclick=()=>{$('filtersPanel').close();$('search').click()}
$("close").onclick=()=>dialog.close()
dialog.onclose=()=>{if(!dialog.open)cancelSearch()}
$('coords').oninput=()=>{cancelSearch();$('matches').replaceChildren();$('zone').textContent=''}
function haydenIsland(){
  const {lat,lng}=spots[152]
  useCity({name:'Hayden Island',lat,lng})
}
function useCity(city){
  dialog.close()
  try{localStorage.setItem('cg-city',JSON.stringify(city))}catch{}
  scout(latLng(city),null,false,null,city.name)
}
async function findCities(query,signal){
  const url='https://geocoding-api.open-meteo.com/v1/search?count=8&name='+encodeURIComponent(query)
  const res=await fetch(url,{signal,credentials:'omit',referrerPolicy:'no-referrer'})
  if(!res.ok)throw Error(res.status)
  const {results=[]}=await res.json()
  return results.filter(c=>Math.abs(c.latitude)<=85).map(c=>({
    name:c.name,region:c.admin1,country:c.country,lat:c.latitude,lng:c.longitude
  }))
}
document.querySelector('form').onsubmit=async e=>{
  e.preventDefault()
  cancelSearch()
  const query=$('coords').value.trim(),id=queryId
  if(/^(hayden island|jantzen beach)(,? (or|portland))?$/i.test(query)){
    return haydenIsland()
  }
  const point=coordinates(query)
  if(point){dialog.close();scout(latLng(point),null,false,{...point,name:'Map pin'});return}
  if(!query||/^[\d+.,\s-]+$/.test(query)){$('zone').textContent='Check coordinates';return}
  $('submit').disabled=true
  $('zone').textContent='Searching…'
  $('matches').replaceChildren()
  const controller=searchRequest=new AbortController()
  const timer=setTimeout(()=>controller.abort(),12000)
  try {
    const cities=await findCities(query,controller.signal)
    if(id!==queryId||!dialog.open)return
    if(cities.length===1)return useCity(cities[0])
    $('zone').textContent=cities.length?'Choose a city':'City not found'
    for(const city of cities){
      const button=el('button')
      const area=[...new Set([city.region,city.country].filter(v=>v&&v!==city.name))]
      button.append(el('strong',city.name),el('small',area.join(', ')))
      button.type='button'
      button.onclick=()=>useCity(city)
      $('matches').append(button)
    }
  }catch{if(id===queryId)$('zone').textContent='Search unavailable'}
  finally{clearTimeout(timer);if(id===queryId)$('submit').disabled=false}
}
$("gps").onclick = () => {
  panels(false);
  if(!navigator.geolocation){$('status').hidden=false;$('status').textContent='Location unavailable';return}
  navigator.geolocation.getCurrentPosition(
    ({ coords: c }) => scout(latLng(c.latitude, c.longitude)),
    () => {
      $("status").hidden=false;
      $("status").textContent = "Location unavailable";
    },
    { timeout: 12000 },
  );
};
$("center").onclick = () => {
  panels(false);
  scout(latLng(map.getCenter()));
};
$("radius").onchange = () => { $("filtersPanel").close(); scout(origin,null,false,anchor,areaName); };
function listShoots(){
  const list=$('openShoots')
  list.replaceChildren()
  const pending=activeShoots().concat(stops.map(([key,p])=>({...p,sceneId:Number(key)})).filter(p=>{
    const n=mission(p,done).count
    return n>0 && n<4
  }))
  $('shoots').hidden=!pending.length
  for(const spot of pending){
    const button=el('button',spot.name)
    button.append(el('small',mission(spot,done).count+'/4'))
    button.onclick=()=>{
      $('filtersPanel').close()
      if(spot.sceneId!=null)scout(latLng(spot),spot.sceneId)
      else scout(latLng(spot),null,false,spot)
    }
    list.append(button)
  }
}
$("filterButton").onclick=()=>{
  listShoots()
  if(browser.open)showResults()
  $("filtersPanel").showModal()
};
$("filterClose").onclick=()=>$("filtersPanel").close();
$("date").onchange = $("time").onchange = () => {
  liveTime=false;
  choose(picked);
};
$("plus").onclick = () => map.zoomIn({duration:cameraTime()});
$("minus").onclick = () => map.zoomOut({duration:cameraTime()});
$("tilt").onclick = () => {
  map.stop()
  map.easeTo({pitch:50,duration: cameraTime()},{keepSelection:true})
};
$("theme").onclick = () => {
  theme = theme === "dark" ? "light" : "dark";
  try { localStorage.setItem("cg-map-theme",theme); } catch {}
  const style = styleFor(theme, origin.lat, solar?.date||new Date());
  if (!ready) return;
  for (const layer of style.layers) {
    for (const [key, value] of Object.entries(layer.paint || {})) {
      if (key.includes("color") || key === "hillshade-exaggeration")
        map.setPaintProperty(layer.id, key, value);
    }
  }
  map.setSky(style.sky);
  map.updateImage("mc-peak", peakImage(theme));
  renderLight();
};
function panels(full) {
  if (document.body.classList.contains("full") === full) return;
  foldCredits();
  document.body.classList.toggle("full", full);
  $("tray").inert=full;
  $("full").ariaLabel = full ? "Show panels" : "Full map";
  $("full").innerHTML = full
    ? '<svg viewBox="0 0 24 24" stroke="currentColor" fill="none"><path d="M3 9h6V3m6 0v6h6M3 15h6v6m6 0v-6h6"/></svg>'
    : '<svg viewBox="0 0 24 24" stroke="currentColor" fill="none"><path d="M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6"/></svg>';
  map.easeTo({ center: map.getCenter(), padding: padding(), duration: cameraTime() },{keepSelection:true});
}
$("list").addEventListener(
  "wheel",
  (e) => {
    if (e.deltaX || !e.deltaY || e.ctrlKey) return;
    e.preventDefault();
    $("list").scrollLeft += e.deltaY;
  },
  { passive: false },
);
const toggle = () => panels(!document.body.classList.contains("full"));
$("full").onclick = toggle;
$("handle").onclick = toggle;
const tray = $("tray");
let drag;
tray.onpointerdown = e => {
  if (drag || !e.isPrimary || e.button || e.target.closest("select,a,#side")) return;
  const y = new DOMMatrixReadOnly(getComputedStyle(tray).transform === "none" ? undefined : getComputedStyle(tray).transform).m42;
  drag = {id:e.pointerId, x:e.clientX, y:e.clientY, base:y, last:e.clientY, time:e.timeStamp, speed:0, height:tray.offsetHeight};
};
tray.onpointermove = e => {
  if (drag?.id !== e.pointerId) return;
  const dy=e.clientY-drag.y;
  if (!drag.active) {
    const dx=Math.abs(e.clientX-drag.x);
    if (Math.max(dx,Math.abs(dy))<10) return;
    if (dx>=Math.abs(dy)) {drag=null;return}
    drag.active=true;
    tray.setPointerCapture(e.pointerId);
    tray.style.transition="none";
  }
  const dt=e.timeStamp-drag.time;
  if (dt>0) drag.speed=(e.clientY-drag.last)/dt;
  drag.time=e.timeStamp;
  drag.last=e.clientY;
  const offset=drag.base+dy;
  const y=offset<0 ? -Math.sqrt(-offset)*1.7 : offset;
  tray.style.transform="translateY("+y+"px)";
};
tray.onpointerup = tray.onpointercancel = tray.onlostpointercapture = e => {
  if (drag?.id !== e.pointerId) return;
  const d=drag;
  drag=null;
  if (!d.active) return;
  const speed=e.timeStamp-d.time<80 ? d.speed : 0;
  tray.style.transition=tray.style.transform="";
  if(e.type==="pointerup") panels(Math.abs(speed)>.45 ? speed>0 : d.base+e.clientY-d.y>d.height*.4);
};
let landmarks = [],
  aim = null,
  inspection = 0;
const detail = $("detail");
$("preview").onclick = () => inspect(picked);
$("dismiss").onclick = () => detail.close();

function el(tag, text, cls) {
  const e = document.createElement(tag);
  if (text) e.textContent = text;
  if (cls) e.className = cls;
  return e;
}
function aerial(p, z) {
  const box = el("div", "", "aerial"),
    pt = project(p,z);
  const x = Math.floor(pt.x - 0.5),
    y = Math.floor(pt.y - 0.5);
  for (let i = 0; i < 2; i++)
    for (let j = 0; j < 2; j++) {
      const img = el("img");
      img.alt = "";
      img.loading = "lazy";
      img.src =
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/" +
        z +
        "/" +
        (y + j) +
        "/" +
        (x + i);
      img.style.left = 50 + 100 * (x + i - pt.x) + "%";
      img.style.top = 50 + 140 * (y + j - pt.y) + "%";
      img.onerror = () => {
        img.remove();
        box.classList.add("missing");
      };
      box.append(img);
    }
  box.append(el("span", "Aerial · Esri"));
  return box;
}
function rowWords(name) {
  return name
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length >= 5);
}
async function nearbyImages(p, id) {
  const params = new URLSearchParams({
    action: "query",
    format: "json",
    origin: "*",
    generator: "geosearch",
    ggsnamespace: 6,
    ggscoord: p.lat.toFixed(6) + "|" + p.lng.toFixed(6),
    ggsradius: 350,
    ggslimit: 40,
    prop: "imageinfo",
    iiprop: "url",
    iiurlwidth: 640,
  });
  try {
    const data = await (
      await fetchData("https://commons.wikimedia.org/w/api.php?" + params)
    ).json();
    if (id !== inspection) return;
    for (const page of Object.values(data.query?.pages || {}).sort(
      (a, b) => a.index - b.index,
    )) {
      const words = rowWords(picked.name);
      if (
        !words.some((w) => page.title.toLowerCase().includes(w)) &&
        !/park|skyline|pier|beach|mountain|landscape|plaza|monument|sculpture|cathedral|promenade|downtown|mural|capitol|museum|architecture/i.test(
          page.title,
        )
      )
        continue;
      const info = page.imageinfo?.[0];
      if (
        !/^https:\/\/(upload|thumb)\.wikimedia\.org\//.test(info?.thumburl) ||
        !info.descriptionurl?.startsWith("https://commons.wikimedia.org/") ||
        !/[.](jpe?g|png|webp)$/i.test(page.title)
      )
        continue;
      const link = el("a"),
        img = el("img");
      link.href = info.descriptionurl;
      link.target = "_blank";
      link.rel = "noreferrer";
      img.alt = page.title.slice(5);
      img.onload = () => {
        if (id === inspection) $("showPhotos").classList.add("hasPhotos");
      };
      img.src = info.thumburl;
      img.onerror = () => link.remove();
      link.append(img, el("span", "Nearby · Commons ↗"));
      $("gallery").append(link);
      if ($("gallery").children.length >= 7) break;
    }
  } catch {}
}
function collect(tile, x, y, out) {
  for (const key of [
    "poi",
    "building",
    "water",
    "mountain_peak",
    "water_name",
    "transportation",
  ]) {
    const layer = tile.layers[key];
    for (let i = 0; i < (layer?.length || 0); i++) {
      const f = layer.feature(i),
        v = f.properties,
        name = v["name:en"] || v.name,
        kind = v.subclass || v.class || key;
      let type,
        top = 0,
        label = name;
      if (key === "building") {
        top = Number(v.render_height) || 0;
        if (top < 24) continue;
        type = "Architecture";
        label = name || Math.round(top) + " m building";
      } else if (key === "water" || key === "water_name") {
        type = "Water";
        label = name || (kind === "ocean" ? "Open ocean" : "Waterfront");
      } else if (key === "transportation") {
        if (v.brunnel !== "bridge" || !name) continue;
        type = "Bridge";
      } else if (key === "mountain_peak") {
        type = "Peak";
      } else if (
        /artwork|sculpture|monument|memorial|fountain|mural|statue/.test(kind)
      )
        type = "Art";
      else if (
        /museum|theatre|stadium|tower|lighthouse|castle|worship|church|university|attraction|cathedral|historic|hotel/.test(
          kind,
        )
      )
        type = "Architecture";
      else if (/beach|pier|marina|waterfall/.test(kind)) type = "Water";
      else if (/^(garden|wood|park|vineyard|nature_reserve)$/.test(kind))
        type = "Greenery";
      else continue;
      if (!label) continue;
      let c = f.toGeoJSON(x, y, 14).geometry.coordinates;
      while (Array.isArray(c[0]?.[0])) c = c[0];
      if (!Array.isArray(c[0])) c = [c];
      if (!c.length || !Number.isFinite(c[0][0])) continue;
      let [lon, lat] = c.reduce(
        ([a, b], [u, w]) => [a + u / c.length, b + w / c.length],
        [0, 0],
      );
      if (type === "Water" && c.length > 2) {
        let inside = false;
        for (let i = 0, j = c.length - 1; i < c.length; j = i++) {
          const [x1, y1] = c[i],
            [x2, y2] = c[j];
          if (
            y1 > lat !== y2 > lat &&
            lon < ((x2 - x1) * (lat - y1)) / (y2 - y1) + x1
          )
            inside = !inside;
        }
        if (!inside) [lon, lat] = c[Math.floor(c.length / 2)];
      }
      out.push({ name: label, type, top, p: latLng(lat, lon) });
    }
  }
}
function bearing(p, q) {
  const dl = (q.lng - p.lng) * rad,
    x = p.lat * rad,
    y = q.lat * rad;
  return (
    (360 +
      Math.atan2(
        Math.sin(dl) * Math.cos(y),
        Math.cos(x) * Math.sin(y) - Math.sin(x) * Math.cos(y) * Math.cos(dl),
      ) /
        rad) %
    360
  );
}

const angle = (rise, d) => Math.atan2(rise - (d * d) / 12742000, d) / rad;
async function ridges(p) {
  const base = await height(p);
  if (base == null) return [];
  const rays = await Promise.all(
    Array.from({ length: 48 }, async (_, i) => {
      const a = i * 7.5;
      const pts = await Promise.all(
        Array.from({ length: 64 }, async (_, j) => {
          const d = 500 + 300 * j,
            q = offset(p, a, d),
            h = await height(q, 10);
          return {
            name: "Ridgeline",
            type: "Terrain",
            top: 0,
            p: q,
            d,
            a,
            score:
              h == null || h - base < 90 ? -Infinity : angle(h - base - 1.6, d),
          };
        }),
      );
      return pts.sort((a, b) => b.score - a.score)[0];
    }),
  );
  const result = [];
  for (const r of rays.sort((a, b) => b.score - a.score)) {
    if (
      r.score < 0.5 ||
      result.some((v) => Math.abs(((v.a - r.a + 540) % 360) - 180) < 42)
    )
      continue;
    r.name =
      [
        "North",
        "Northeast",
        "East",
        "Southeast",
        "South",
        "Southwest",
        "West",
        "Northwest",
      ][Math.round(r.a / 45) % 8] + " ridge";
    result.push(r);
    if (result.length === 3) break;
  }
  return result;
}
function lighting(a) {
  const diff = Math.abs(((solar.a - a + 540) % 360) - 180);
  return solar.h <= 0
    ? "Night"
    : diff < 55
      ? "Backlight"
      : diff > 125
        ? "Front light"
        : "Side light";
}
async function sight(p, t) {
  const d = t.d,
    n = Math.max(4, Math.min(96, Math.ceil(d / 30)));
  const h = await Promise.all(
    Array.from({ length: n + 1 }, (_, i) =>
      height(i === n ? t.p : i === 0 ? p : offset(p, t.a, (d * i) / n)),
    ),
  );
  if (h.some((v) => v == null)) return { status: "Terrain incomplete" };
  const eye = h[0] + 1.6,
    target = h[n] + t.top;
  const pitch = angle(target - eye, d);
  const slopes = h
    .slice(1, -1)
    .map((z, i) => angle(z - eye, (d * (i + 1)) / n));
  const margin = pitch - Math.max(...slopes);
  return {
    h,
    eye,
    target,
    pitch,
    status:
      margin < -0.2
        ? "Terrain may block"
        : margin < 0.2
          ? "Low clearance"
          : "Above sampled terrain",
  };
}
let previous,
  choices = [],
  locationDot,
  destinationDot,
  lightDot;
const iconFor = {
  Architecture: Building2,
  Terrain: Mountain,
  Peak: Mountain,
  Water: Waves,
  Art: Palette,
  Greenery: Trees,
  Bridge: Landmark,
};
const symbol = (icon) => createElement(icon === "sun" ? Sun : icon);
function label(t) {
  if (!t) return "Frame shot";
  if (/^\d+ m building$/.test(t.name))
    return (
      [
        "North",
        "Northeast",
        "East",
        "Southeast",
        "South",
        "Southwest",
        "West",
        "Northwest",
      ][Math.round(t.a / 45) % 8] + " skyline"
    );
  return t.name;
}
function setPreview() {
  $("preview").replaceChildren(
    symbol(aim ? iconFor[aim.type] : Camera),
    el("span", label(aim)),
  );
}
function applyStyle() {
  if (!ready) return;
  const aerialOn = framing && skyView;
  if (aerialOn && !map.getSource("imagery")) {
    map.addSource("imagery", {
      type: "raster",
      tileSize: 256,
      maxzoom: 18,
      tiles: [
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      ],
      attribution:
        "Esri, Vantor, Earthstar Geographics and the GIS User Community",
    });
    map.addLayer(
      {
        id: "imagery",
        source: "imagery",
        type: "raster",
        paint: { "raster-saturation": -0.08, "raster-contrast": 0.05 },
      },
      "bldg",
    );
  }
  if (map.getLayer("imagery"))
    map.setLayoutProperty(
      "imagery",
      "visibility",
      aerialOn ? "visible" : "none",
    );
  map.setPaintProperty(
    "bldg",
    "fill-extrusion-opacity",
    aerialOn ? 0.18 : 0.92,
  );
  for (const key of ["road-name", "hood", "water-name", "peak", "landmarks", "parks"])
    map.setLayoutProperty(key, "visibility", aerialOn ? "none" : "visible");
  $("layers").setAttribute("aria-pressed", String(aerialOn));
}
function marker(cls, icon) {
  const node = el("div", "", cls);
  node.append(symbol(icon));
  const m = new GL.Marker({ element: node, opacityWhenCovered: "1" })
    .setLngLat(ll(picked.p))
    .addTo(map);
  return { node, at: (p) => m.setLngLat(ll(p)), remove: () => m.remove() };
}
// Draw above the buildings so a hidden section never looks like a blocked shot.
function drawBeam() {
  if (!framing || !locationDot || !solar) return;
  const projectPoint = (q) =>
    map.project(ll(q));
  const { x, y } = projectPoint(picked.p);

  if (aim && !destinationDot.node.hidden) {
    const end = projectPoint(aim.p);

    const dx = (end.y - y) * 0.32,
      dy = (x - end.x) * 0.32;
    const left = [end.x + dx, end.y + dy],
      right = [end.x - dx, end.y - dy];
    const span = Math.max(1, Math.hypot(end.x - x, end.y - y));
    const vx = ((end.x - x) * 21) / span,
      vy = ((end.y - y) * 21) / span;
    $("cone").setAttribute(
      "d",
      "M" +
        [x + vx, y + vy] +
        " L" +
        left +
        " Q" +
        [end.x + (end.x - x) * 0.12, end.y + (end.y - y) * 0.12] +
        " " +
        right +
        " Z",
    );
    $("sight").setAttribute(
      "d",
      span > 42 ? "M" + [x + vx, y + vy] + " L" + [end.x - vx, end.y - vy] : "",
    );
  } else {
    $("cone").removeAttribute("d");
    $("sight").removeAttribute("d");
  }
  const night = solar.h <= 0;
  lightDot.hidden = night;
  if (night) {
    $("sunRay").removeAttribute("d");
    return;
  }
  const bearing = (solar.a - (map.getBearing())) * rad;
  const dx = Math.sin(bearing),
    dy = -Math.cos(bearing) * Math.cos((map.getPitch()) * rad);
  const size = Math.hypot(dx, dy);
  const length = Math.min(104, innerWidth * 0.235, innerHeight * 0.093);
  const u = x + (dx / size) * length,
    v = y + (dy / size) * length;
  lightDot.style.transform =
    "translate(" + u + "px," + v + "px) translate(-50%,-50%)";
  $("sunRay").setAttribute(
    "d",
    "M" + [x + (dx / size) * 21, y + (dy / size) * 21] + " L" + [u, v],
  );
}
map.on("render", drawBeam);
// Colour the scrubber from local solar altitude, including seasonal daylight changes.
function daylightTrack(p) {
  const day = DateTime.fromJSDate(solar.date, { zone }).startOf("day");
  const colors = Array.from({ length: 97 }, (_, i) => {
    const local = day.set({
      hour: Math.min(23, Math.floor(i / 4)),
      minute: i === 96 ? 59 : (i % 4) * 15,
    });
    const h = getPosition(local.toJSDate(), p.lat, p.lng).altitude;
    return h < -12
      ? "#333e67"
      : h < -6
        ? "#786595"
        : h < 0
          ? "#ec8d71"
          : h < 7
            ? "#ffb15e"
            : "#ffda74";
  });
  $("timeline").style.backgroundImage =
    "linear-gradient(90deg," + colors.join(",") + ")";
}
function syncTime(shade = false) {
  if (!framing || !solar) return;
  $("timeline").value = minutes;
  $("when").textContent = DateTime.fromJSDate(solar.date, { zone }).toFormat(
    "h:mm a",
  );
  const night = solar.h <= 0;
  const light = night
    ? "Night"
    : shade
      ? "Possible shade"
      : aim
        ? lighting(aim.a)
        : solar.h < 10
          ? "Low sun"
          : "Daylight";
  $("lightMode").replaceChildren(
    symbol(night ? Moon : shade ? CloudSun : solar.h < 10 ? Sunset : Sun),
    el("span", light),
  );
  drawBeam();
  $("studio").classList.toggle("night", night);
}
function setTime(mins) {
  liveTime=false;
  const n=Math.max(0,Math.min(1439,mins));
  $("time").value=[Math.floor(n/60),n%60].map(x=>String(x).padStart(2,"0")).join(":");
  choose(picked);
}
$("timeline").oninput = (e) => setTime(+e.target.value);
$("earlier").onclick = () => setTime(+$("timeline").value - 60);
$("later").onclick = () => setTime(+$("timeline").value + 60);

$("layers").onclick = () => {
  skyView = !skyView;
  applyStyle();
};
$("showPhotos").onclick = () => {
  detail.showModal();
  $("gallery").scrollLeft = 0;
};
for (const [id, dir] of [
  ["prevPhoto", -1],
  ["nextPhoto", 1],
])
  $(id).onclick = () => {
    const strip = $("gallery"),
      step = strip.children[1].offsetLeft - strip.firstChild.offsetLeft;
    strip.scrollTo({
      left:
        ((Math.round(strip.scrollLeft / step) + dir + strip.children.length) %
          strip.children.length) *
        step,
      behavior: cameraTime() ? "smooth" : "instant",
    });
  };
function frame() {
  if (!framing) return;
  const t = aim,
    p = picked.p;
  const wide = innerHeight <= 640 && innerWidth >= 540;
  const bottom = wide
    ? 40
    : innerHeight - $("dock").getBoundingClientRect().top + 34;
  const top = $("title").getBoundingClientRect().bottom + 24;
  const pad = { top, bottom, left: 0, right: wide ? 295 : 0 };
  if (!t) {
    focusOn(p, { padding: pad, zoom: 15.5, pitch: 48 });

    return;
  }
  const len = Math.max(70, (innerHeight - top - bottom) * 0.44);
  const zoom = Math.log2(
    (len * 40075017 * Math.cos(p.lat * rad)) / (512 * t.d * Math.cos(48 * rad)),
  );
  focusOn(offset(p, t.a, t.d * 0.445), {
    pitch: 48,
    bearing: t.a,
    zoom: Math.min(19, zoom),
    padding: pad,
  });
}
$("reset").onclick = frame;
function activate(t, scroll = true) {
  aim = t;
  for (const other of choices)
    other.btn.setAttribute("aria-pressed", String(t === other));
  const list = $("options");
  if (scroll)
    list.scrollTo({
      left: t.btn.offsetLeft - (list.clientWidth - t.btn.offsetWidth) / 2,
      behavior: cameraTime() ? "smooth" : "instant",
    });
  destinationDot.node.hidden = false;
  destinationDot.at(t.p);
  destinationDot.node.replaceChildren(symbol(iconFor[t.type]));
  const obscured = t.s.status === "Terrain may block";
  const unknown = t.s.status === "Terrain incomplete";
  $("visibility").replaceChildren(
    symbol(obscured ? EyeOff : iconFor[t.type]),
    el(
      "span",
      obscured
        ? "Possible obstruction"
        : unknown
          ? "View unknown"
          : t.s.status === "Low clearance"
            ? "Check sightline"
            : label(t),
    ),
  );
  $("street").href =
    "https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=" +
    picked.p.lat +
    "," +
    picked.p.lng +
    "&heading=" +
    Math.round(t.a) +
    "&pitch=" +
    Math.round(t.s.pitch || 0);
  $("use").disabled = false;
  choose(picked);
  frame();
}
function exitShot(commit) {
  if (!framing) return;
  inspection++;
  framing = false;
  document.body.classList.remove("framing");
  $("studio").hidden = true;
  $("tray").inert = false;
  if (!commit) aim = previous.aim;
  for (const dot of [locationDot, destinationDot, lightDot]) dot.remove();
  applyStyle();
  if (!commit) {setTime(previous.time);liveTime=previous.liveTime;}
  setPreview();
  renderLight();
  if (commit && aim) {
    focusOn(picked.p, {
      pitch: 60,
      bearing: aim.a,
      zoom: Math.max(10, Math.min(17, 15 - Math.log2(aim.d / 450))),
    });
  } else
    focusOn(picked.p, {
      pitch: previous.pitch,
      bearing: previous.bearing,
      zoom: previous.zoom,
    });
  $("preview").focus({ preventScroll: true });
}
$("use").onclick = () => exitShot(true);
$("back").onclick = () => exitShot(false);
document.addEventListener("keydown", (e) => {
  if (!framing || detail.open) return;
  if (e.key === "Escape") exitShot(false);
  else if (
    e.target !== $("timeline") &&
    choices.length &&
    ["ArrowLeft", "ArrowRight"].includes(e.key)
  ) {
    e.preventDefault();
    activate(
      choices[
        (choices.indexOf(aim) +
          (e.key === "ArrowLeft" ? -1 : 1) +
          choices.length) %
          choices.length
      ],
    );
  }
});
let resizeTimer;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(frame, 150);
});
$("options").onwheel = (e) => {
  const list = $("options");
  if (e.ctrlKey || e.deltaX || list.scrollWidth <= list.clientWidth) return;
  e.preventDefault();
  list.scrollLeft += e.deltaY;
};
async function inspect(row) {
  if (framing || !row || !solar) return;
  cancelView()
  previous = {
    aim,
    pitch: map.getPitch(),
    bearing: map.getBearing(),
    zoom: map.getZoom(),
    center: map.getCenter(),
    liveTime, time: minutes,
  };
  const id = ++inspection,
    p = row.p;
  framing = true;
  choices = [];
  document.body.classList.add("framing");
  $("studio").hidden = false;
  $("tray").inert = true;
  $("title").textContent = $("photoTitle").textContent = row.name;
  $("showPhotos").classList.remove("hasPhotos");
  $("gallery").replaceChildren(aerial(p, 17), aerial(p, 15));
  const ref=spots[row.sceneId];
  if(ref?.photo){
    const link=el('a'), img=el('img');
    link.href=ref.credit; link.target='_blank';link.rel='noreferrer';
    img.alt=ref.name; img.onerror=()=>link.remove();
    img.onload=()=>$("showPhotos").classList.add("hasPhotos");
    img.src=ref.photo;link.append(img,el('span','Area · Commons ↗'));
    $("gallery").prepend(link);
  }
  $("street").href =
    "https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=" +
    p.lat +
    "," +
    p.lng;
  $("photos").href =
    "https://www.google.com/maps/search/?api=1&query=" +
    encodeURIComponent(row.name + " " + p.lat + "," + p.lng);
  $("visibility").textContent = "Finding angles…";
  $("options").replaceChildren(
    ...Array.from({ length: 5 }, () => el("div", "", "placeholder")),
  );
  $("options").scrollLeft = 0;
  $("use").disabled = true;
  $("use").replaceChildren(symbol(Check), "Use this angle");
  locationDot = marker("camera-dot", Camera);
  destinationDot = marker("target-dot", MapPin);
  destinationDot.node.hidden = true;
  lightDot = el("div", "", "sun-dot");
  lightDot.append(symbol(Sun));
  $("studio").prepend(lightDot);
  applyStyle();
  daylightTrack(p);
  syncTime();
  frame();
  renderLight();
  $("back").focus({ preventScroll: true });
  nearbyImages(p, id);

  if(browsing){
    const targets=[]
    await survey(p,1500,run,targets)
    if(id!==inspection||!framing)return
    landmarks=targets
  }
  const candidates = landmarks
    .map((t) => ({ ...t, d: p.distanceTo(t.p), a: bearing(p, t.p) }))
    .filter((t) => t.d > 35 && t.d < 3500);
  const rank = (t) =>
    ((t.type === "Architecture" && !t.name.endsWith(" m building") ? 2 : 1) *
      (1 + t.top / 20)) /
    Math.sqrt(t.d);
  // A named pool or lake is more useful than a duplicate polygon centroid.
  for (const t of candidates)
    if (t.name === "Waterfront") {
      const water = candidates.find(
        (other) =>
          other.type === "Water" &&
          other.name !== t.name &&
          other.p.distanceTo(t.p) < 25,
      );
      if (water) t.name = water.name;
    }
  candidates.sort((a, b) => rank(b) - rank(a));
  const list = [];
  for (const t of candidates) {
    if (
      list.some(
        (x) =>
          x.name === t.name || (x.type === t.type && x.p.distanceTo(t.p) < 30),
      ) ||
      list.filter((x) => x.type === t.type).length >= 2
    )
      continue;
    list.push(t);
  }
  const mountains = await ridges(p);
  if (!framing || id !== inspection) return;
  const all = [...mountains, ...list];
  if (!all.length) {
    $("visibility").textContent = "No mapped backgrounds";
    $("options").replaceChildren();
    $("use").disabled = false;
    $("use").replaceChildren(symbol(ChevronLeft), "Back to map");
    return;
  }
  await Promise.all(all.map(async (t) => (t.s = await sight(p, t))));
  if (id !== inspection) return;
  // Prefer an unobstructed terrain sample and a range of subjects in the first few choices.
  const scores = {
    "Above sampled terrain": 3,
    "Low clearance": 2,
    "Terrain incomplete": 1,
    "Terrain may block": 0,
  };
  all.sort((a, b) => scores[b.s.status] - scores[a.s.status]);
  const seen = new Set();
  const first = all.filter((t) => !seen.has(t.type) && seen.add(t.type));
  choices = [...first, ...all.filter((t) => !first.includes(t))];
  $("options").replaceChildren();
  for (const t of choices) {
    const btn = (t.btn = el("button"));
    const thumb = aerial(
      t.p,
      t.type === "Terrain" || t.type === "Peak"
        ? 14
        : t.type === "Water"
          ? 16
          : 17,
    );
    thumb.querySelector("span").remove();
    const icon = symbol(iconFor[t.type]);
    const caption = el("span", label(t));
    btn.append(thumb, icon, caption);
    btn.onclick = () => activate(t);
    $("options").append(btn);
  }
  const prior = choices.find(
    (t) => previous.aim && previous.aim.p.distanceTo(t.p) < 1,
  );
  activate(prior || choices[0], !!prior);
}

function matchScene(row) {
  if (row.kind==='bridge'||row.kind==='footbridge')return 16
  if (row.kind==='fitness_station') return 20;
  if (row.kind==='books'||row.kind==='bookshop') return 41;
  if (row.kind==='beach') return 10;
  if (['museum','gallery','arts_centre','arts_center'].includes(row.kind)) return 28;
  if (['artwork','mural'].includes(row.kind)) return 28;
  if (['church','cathedral','place_of_worship','chapel'].includes(row.kind)) return 35;
  if (row.kind==='library') return 41;
  if (row.kind==='pier'||row.kind==='marina') return 24;
  if (row.kind==='garden'||row.kind==='nature_reserve') return row.p.lat>40?25:36;
  if (row.kind==='hotel') return 7;
  if (row.kind==='tram_stop') return 33;
  if (row.kind==='marketplace') return 9;
  if (row.kind==='fountain') return 32;
  if (row.kind==='mountain_peak'||row.kind==='peak') return 1;
  if (row.kind==='track'||row.kind==='pitch') return 24;
  if (row.kind==='bar'||row.kind==='pub') return 12;
  if (row.category==='Views') return row.p.lat>40 ? 29 : 31;
  return {Coffee:0,Shopping:9,Fitness:5,Transit:3,Food:46,Art:28,Culture:19,
    Design:34,Water:15,Parks:36}[row.category]??45;
}
function shotImage(node,scene,i){
  paint(node,scene,i,'guide/')
}
$("refClose").onclick=()=>$("references").close();
// Adjacent visual studies offer another composition without moving the map pin.
const related={
  0:[26,30,39,46],1:[31,13,47],3:[44,33,27],5:[23,22,20],7:[39,44,30],9:[45,26,28],10:[15,24],
  12:[19,31,45],15:[24,16],16:[24,34,36],17:[47,24],19:[45,12],20:[17,5],
  24:[47,16],25:[11,36],26:[0,41,30],27:[33,3,24],28:[45,19,9],29:[31,13],30:[39,38,0],
  31:[1,29],32:[36,19],33:[3,27,19],34:[8,35,42],35:[28,34],36:[25,13],37:[26,0,46],
  41:[30,38],45:[19,28],46:[0,37]
};
let changeReference
swipeFrames($("shotPhoto"),delta=>changeReference?.(delta))
function showReference(row,scene,index){
  const ideas=[scene,...(related[scene]||[])];
  let current=0;
  function step(delta){
    current=(current+delta+ideas.length)%ideas.length;
    scene=ideas[current];
    display(index);
  }
  $("otherAngle").hidden=ideas.length<2;
  $("otherAngle").onclick=()=>step(1);
  changeReference=step;
  $("shotPhoto").onclick=()=>{
    const on=$("shotPhoto").getAttribute("aria-pressed")==="true";
    $("shotPhoto").setAttribute("aria-pressed",!on);
  };
  const tabs=$("shotTabs");
  tabs.replaceChildren();
  function display(i){
    index=i;
    $("refTitle").textContent="Style reference · "+scenes[scene][0];
    $("ideaNumber").textContent=(current+1)+" / "+ideas.length;
    const [name,cue]=scenes[scene][i+1];
    shotImage($("shotPhoto"),scene,i);
    const placement=roles[i-firstRef];
    const frame=source(scene,i)
    $("placement").textContent=technique(scene,i)+" · Daniel Dalen "+frame.stamp
    $("refLines").innerHTML=diagram(scene,i);
    $("shotPhoto").ariaLabel="Toggle guides · "+placement+" · "+name+" · "+cue;
    $("angleCue").textContent=cue;
    $("angleLight").textContent=lightingTips[scene][i];
    const capture=$("captureRef")
    const slot=i-firstRef
    const {captured,tasks}=mission(row,done)
    capture.textContent=captured[slot]?'✓ Captured · Undo':'Mark captured'
    capture.setAttribute('aria-pressed',captured[slot])
    capture.onclick=()=>{
      mark(row,slot)
      display(i)
    }
    $("localTask").textContent=row.name+" · "+tasks[slot]
    Array.from(tabs.children).forEach(btn=>btn.setAttribute("aria-pressed",i===Number(btn.dataset.slot)));
    $("seeGuide").onclick=()=>{
      $("references").close();
      openGuide(scene,i);
    };
  }
  [4,5,6,7].forEach(i=>{
    const b=el("button",roles[i-firstRef]);
    b.dataset.slot=i;
    b.onclick=()=>display(i);
    tabs.append(b);
  });
  display(index);
  $("references").showModal();
}
function openGuide(id,shot) {
  cancelView()
  id=spots[id]?.reference??id
  const match=picked?.category ? {name:picked.name,lat:picked.p.lat,lng:picked.p.lng,category:picked.category,kind:picked.kind,zone,mission:missionId(picked)}
    : picked?.sceneId!=null&&picked.sceneId!==id ? {...spots[picked.sceneId],sourceScene:picked.sceneId,zone,mission:picked.sceneId}:null;
  window.openShots({type:'select',id:shot==null&&picked?.category?matchScene(picked):id,shot,match,day:liveTime?null:$('date').value,hour:liveTime?null:$('time').value});
}
window.openCurrentShots=()=>{
  if(framing)exitShot(false)
  openGuide(picked?.sceneId??guideId)
}
$("guideButton").onclick=window.openCurrentShots
window.showMap=(id)=>{
  if(framing)exitShot(false)
  panels(false)
  refreshMissions()
  if(liveTime&&picked){setNow();choose(picked)}
  map.resize()
  if(spots[id] && (guideId!==id||filter!=="Shots"))scout(latLng(spots[id]),id)
  else if(!origin){
    const params=new URL(location.href).searchParams
    if(params.get('area')==='hayden')return haydenIsland()
    let home=Number(params.get('city'))
    if(!spots[home])try{
      const city=JSON.parse(localStorage.getItem('cg-city'))
      if(city?.name&&Number.isFinite(city.lat)&&Number.isFinite(city.lng))return scout(latLng(city),null,false,null,city.name)
    }catch{}
    if(!spots[home])try{home=Number(localStorage.getItem('cg-map-stop'))}catch{}
    if(!spots[home])home=16
    scout(latLng(spots[home]),home,true)
  }else if(spots[id])focusOn(latLng(spots[id]),{zoom:14.7,pitch:50})
  $("guideButton").focus({preventScroll:true})
}
