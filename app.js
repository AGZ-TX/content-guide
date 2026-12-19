import spots from "./guide/spots.json";
import { createElement } from "lucide";
import L from "leaflet";
import { VectorTile } from "@mapbox/vector-tile";
import { PbfReader } from "pbf";
import { getPosition } from "suncalc";
import tz from "tz-lookup";
import { DateTime } from "luxon";
import GL from "maplibre-gl";
import { styleFor, peakImage, seasonal, THEMES, landColor } from "./terrain.js";
import {
  createIcons,
  Aperture,
  ChevronLeft,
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
  LocateFixed,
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
    Aperture,
    ChevronLeft,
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
    LocateFixed,
    Maximize,
    Minimize,
    Scan,
    Navigation,
    X,
  },
});
const project = (p, z) => L.CRS.EPSG3857.latLngToPoint(p, z);
let map,
  flat,
  theme = "dark",
  three = true,
  markers = [],
  solar,
  ready = false;
let framing = false,
  skyView = true;
const initial = L.latLng(spots[16]);
const ll = (p) => [p.lng, p.lat];
const duration = matchMedia("(prefers-reduced-motion: reduce)").matches
  ? 0
  : 480;
const padding = () => ({
  top: innerHeight < 640 ? 70 : 116,
  bottom: document.body.classList.contains("full")
    ? 40
    : Math.min(270, innerHeight * 0.35),
  left: 0,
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
  const r = await fetch(url, { signal: AbortSignal.timeout(12000) });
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
  return L.latLng(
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
  const { x, y } = project(p, z).floor(),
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
function renderLight() {
  if (!solar) return;
  const { p, a, h, date } = solar,
    end = offset(
      p,
      a,
      framing && aim ? aim.d * 0.52 : +$("radius").value * 0.42,
    );
  if (flat) {
    flat.sun.clearLayers();
    if (!framing && aim)
      L.polyline([p, aim.p], { color: "#48dacc", interactive: false }).addTo(
        flat.sun,
      );
    if (!framing && h > 0)
      L.polyline([p, end], { color: "#f6c544", interactive: false }).addTo(
        flat.sun,
      );
    return;
  }
  if (!ready) return;
  const data = { type: "FeatureCollection", features: [] };
  function add(points, kind) {
    data.features.push({
      type: "Feature",
      properties: { kind },
      geometry: { type: "LineString", coordinates: points.map(ll) },
    });
  }
  if (!framing)
    add(
      Array.from({ length: 121 }, (_, i) =>
        offset(origin, i * 3, +$("radius").value),
      ),
      "radius",
    );
  if (!framing && aim) add([p, aim.p], "aim");
  if (!framing && h > 0) add([p, end], "ray");
  map.getSource("scout").setData(data);
  const colors = seasonal(THEMES[theme], { date, lat: p.lat, theme });
  map.setPaintProperty("land", "fill-color", landColor(colors));
  map.setPaintProperty("park", "fill-color", colors.green);
  map.setPaintProperty("water", "fill-color", colors.water);
  map.setPaintProperty("hills", "hillshade-illumination-direction", a);
  map.setPaintProperty("hills", "hillshade-illumination-anchor", "map");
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
  if (flat || !markers.length) return;
  const visible = [];
  const selected = Math.max(0,places.indexOf(picked) + (guideId==null?1:0));
  const ordered = [
    markers[selected],
    ...markers.filter((m, i) => i !== selected),
  ];
  for (const marker of ordered) {
    if (!marker) continue;
    const pt = map.project(marker.getLngLat());
    const collision =
      marker !== ordered[0] && visible.some((q) => q.dist(pt) < 37);
    marker.getElement().hidden = collision;
    if (!collision) visible.push(pt);
  }
}
function foldCredits() {
  const credits = document.querySelector(".maplibregl-ctrl-attrib");
  credits?.classList.remove("maplibregl-compact-show");
  credits?.removeAttribute("open");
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
    for (const kind of ["radius", "ray", "aim"])
      map.addLayer({
        id: kind,
        type: "line",
        source: "scout",
        filter: ["==", ["get", "kind"], kind],
        paint:
          kind === "aim"
            ? { "line-width": 4, "line-color": "#48dacc" }
            : kind === "ray"
              ? { "line-width": 4, "line-color": "#f6c544" }
              : {
                  "line-dasharray": [5, 5],
                  "line-width": 1.5,
                  "line-color": THEMES[theme].label,
                },
      });
    ready = true;
    if (framing) applyStyle();
    renderLight();
  });
  map.on("move", spacePins);
  map.on("rotate", () => {
    $("north").firstElementChild.style.transform =
      "rotate(" + -map.getBearing() + "deg)";
  });
  map.on("moveend", () => {
    $("center").hidden =
      L.latLng(map.getCenter()).distanceTo(origin) < 60 ||
      L.latLng(map.getCenter()).distanceTo(picked?.p || origin) < 20;
  });
  map.on("click", (e) => {
    if (framing || e.originalEvent.target.closest(".pin")) return;
    if (map.getZoom() < 12) {
      map.easeTo({
        center: e.lngLat,
        zoom: Math.max(13.4, map.getZoom() + 3),
        duration,
      });
      return;
    }
    scout(L.latLng(e.lngLat));
  });
  map.on("pitchend", () => {
    three = map.getPitch() > 1;
    $("tilt").textContent = three ? "2D" : "3D";
    if (ready)
      map.setLayoutProperty("bldg", "visibility", three ? "visible" : "none");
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
        '<a href="https://openfreemap.org">OpenFreeMap</a> · <a href="https://www.openstreetmap.org/copyright">OSM</a>',
    }),
  );
  foldCredits();
  setup();
  $("north").firstElementChild.style.transform =
    "rotate(" + -map.getBearing() + "deg)";
} catch (err) {
  console.warn("2D map", err);
  $("map").replaceChildren();
  map = L.map("map", { zoomControl: false }).setView(initial, 14);
  flat = { sun: L.layerGroup().addTo(map), base: L.layerGroup().addTo(map) };
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: '<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a> · OpenFreeMap · Mapzen',
  }).addTo(map);
  for (const id of ["north", "tilt", "theme"]) $(id).hidden = true;
  map.on("click", (e) => {
    if (!framing) scout(e.latlng);
  });
  map.on("moveend", () => {
    $("center").hidden = false;
  });
}
function focusOn(p, opts = {}) {
  if (flat) map.setView(p,opts.zoom || map.getZoom(),{animate:false});
  else map.easeTo({ center: ll(p), padding: padding(), duration, ...opts });
}
function pin(p, el) {
  const marker = flat
    ? L.marker(p, {
        icon: L.divIcon({ html: el, className: "marker", iconSize: [30, 30] }),
      }).addTo(map)
    : new GL.Marker({ element: el, opacityWhenCovered: "1" })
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
    $("shade").textContent = "Invalid local time";
    return;
  }
  $("scrub").value = date.hour * 60 + date.minute;
  const { azimuth: a, altitude: h } = getPosition(
    date.toJSDate(),
    p.lat,
    p.lng,
  );
  solar = { p, a, h, date: date.toJSDate() };

  $("place").textContent = item.name;
  $("directions").href =
    "https://www.google.com/maps/dir/?api=1&destination=" + p.lat + "," + p.lng;
  $("side").replaceChildren();
  if (h > 0 && !flat) {
    const side = el("button", "Side light");
    side.prepend(symbol("sun"));
    let turn = 1;
    side.onclick = () => {
      aim = null;
      setPreview();
      renderLight();
      focusOn(p, { bearing: a + 90 * turn });
      turn *= -1;
    };
    $("side").append(side);
  }
  renderLight();
  if (framing) syncTime();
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
  if (framing) syncTime(blocked);
}
const kinds = new Set(
  "park garden viewpoint peak beach nature_reserve picnic_site marina pier artwork fountain monument memorial waterfall recreation_ground marketplace".split(
    " ",
  ),
);
let guideId = null;
async function scout(p, sceneId = null) {
  guideId = sceneId;
  $("radius").hidden = sceneId != null;
  const spot = spots[sceneId];
  p = p.wrap();
  if (Math.abs(p.lat) > 80) {
    $("status").textContent = "Choose a point between 80° S and 80° N";
    return;
  }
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
  if (!$("date").value) {
    $("date").value = DateTime.now().setZone(zone).toISODate();
    $("time").value = "16:00";
  }
  if (flat) {
    flat.base.clearLayers();
    L.circle(p, { radius: r, interactive: false }).addTo(flat.base);
    map.fitBounds(p.toBounds(r * 2));
  } else
    focusOn(p, {
      zoom: 15.1 + Math.log2(1500 / r),
      duration:
        current === 1 || L.latLng(map.getCenter()).distanceTo(p) > 10000
          ? 0
          : duration,
    });
  $("center").hidden = true;
  const here = document.createElement("button");
  here.className = "pin";
  here.style.setProperty("--accent", "#fff");
  here.textContent = "◎";
  here.ariaLabel = "Starting point";
  const start = { p, name: spot?.name || "Starting point", sceneId };
  here.onclick = (e) => {
    e.stopPropagation();
    choose(start);
    focusOn(p);
  };
  if (!spot) pin(p, here);
  $("list").replaceChildren();
  $("status").textContent = "Searching…";
  choose(start);
  const bounds = p.toBounds(r * 2),
    lo = project(bounds.getNorthWest(), 14).divideBy(256).floor(),
    hi = project(bounds.getSouthEast(), 14).divideBy(256).floor();
  const targets = (landmarks = []);
  if (spot) {
    const rows = Object.entries(spots).filter(([,v])=>v.city===spot.city)
      .map(([key,v])=>({p:L.latLng(v),name:v.name,kind:"shot",sceneId:Number(key),d:p.distanceTo(L.latLng(v))}))
      .sort((a,b)=>a.d-b.d);
    renderPlaces(rows, false, current, true);
  }
  const found = new Map(),
    jobs = [];
  let failed = 0,
    template;
  try {
    template = (
      await (await fetchData("https://tiles.openfreemap.org/planet")).json()
    ).tiles[0];
  } catch {
    if (current === run && !spot) $("status").textContent = "Map unavailable";
    return;
  }
  for (let x = lo.x; x <= hi.x; x++)
    for (let y = lo.y; y <= hi.y; y++) jobs.push([x, y]);
  async function worker() {
    while (jobs.length && current === run) {
      const [x, y] = jobs.pop();
      try {
        const res = await fetchData(
          L.Util.template(template, { z: 14, x: (x + 16384) % 16384, y }),
        );
        const tile = new VectorTile(
          new PbfReader(new Uint8Array(await res.arrayBuffer())),
        );
        collect(tile, x, y, targets);
        for (const key of ["poi", "mountain_peak", "water_name", "park"]) {
          const l = tile.layers[key];
          for (let i = 0; i < (l?.length || 0); i++) {
            const f = l.feature(i),
              props = f.properties,
              name = props["name:en"] || props.name,
              kind = props.subclass || props.class || key;
            if (
              f.type !== 1 ||
              !name ||
              ["private", "no"].includes(props.access) ||
              (key === "poi" && !kinds.has(kind))
            )
              continue;
            const [lng, lat] = f.toGeoJSON(x, y, 14).geometry.coordinates;
            if (!Number.isFinite(lat)) continue;
            const q = L.latLng(lat, lng),
              d = p.distanceTo(q);
            if (d <= r && d < (found.get(name)?.d ?? Infinity))
              found.set(name, { p: q, name, d, kind });
          }
        }
      } catch {
        failed++;
      }
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker));
  if (current !== run) return;
  if (spot) return;
  renderPlaces([...found.values()].sort((a, b) => a.d - b.d).slice(0, 12),failed,current,false);
}
function renderPlaces(rows,failed,current,curated) {
  places = rows;
  $("status").textContent =
    (places.length ? places.length + " nearby" : "No locations") +
    (failed ? " · partial results" : "");
  if(curated) $("status").textContent=spots[guideId].city+" · 8 spots";
  places.forEach((row, i) => {
    const btn = (row.btn = document.createElement("button")),
      num = document.createElement("i"),
      sub = document.createElement("small"),
      name = document.createElement("b");
    const color = /park|garden|nature/.test(row.kind)
      ? "#4fd18b"
      : /water|lake|pier|beach/.test(row.kind)
        ? "#65c8ff"
        : /artwork|monument/.test(row.kind)
          ? "#ad9aff"
          : "#ff965e";
    name.textContent = row.name;
    num.textContent = i + 1;
    sub.textContent =
      row.kind.replaceAll("_", " ") + " · " + Math.round(row.d) + " m";
    const background = curated ? el("div","","aerial") : aerial(row.p,17);
    if(curated){
      background.replaceChildren();
      background.style.background = "url(guide/assets/"+row.sceneId+".webp?grade=2) 99% 99% / 202% 202%";
      sub.textContent = "Shot guide";
    }
    btn.append(background, num, name, sub);
    $("list").append(btn);
    const el = (row.pin = document.createElement("button"));
    el.className = "pin";
    el.textContent = i + 1;
    el.ariaLabel = row.name;
    for (const node of [btn, el]) node.style.setProperty("--accent", color);
    pin(row.p, el);
    btn.onclick = el.onclick = (e) => {
      e.stopPropagation();
      panels(false);
      if(curated) {
        if (picked===row) { openGuide(row.sceneId); return; }
        scout(row.p,row.sceneId);
        return;
      }
      choose(row);
      if(!curated) inspect(row);
      $("list").scrollTo({
        left: btn.offsetLeft - 16,
        behavior: duration ? "smooth" : "instant",
      });
    };
  });
  if (places.length && current === run && !framing) choose(places[0]);
}
$("search").onclick = () => {
  dialog.showModal();
  $("coords").select();
};
$("close").onclick = () => dialog.close();
document.querySelector("form").onsubmit = async (e) => {
  e.preventDefault();
  const query = $("coords").value.trim(),
    v = query.split(/[,\s]+/).map(Number);
  $("submit").disabled = true;
  try {
    let p;
    if (v.length === 2 && v.every(Number.isFinite)) p = L.latLng(v);
    else {
      const { results } = await (
        await fetchData(
          "https://geocoding-api.open-meteo.com/v1/search?count=1&name=" +
            encodeURIComponent(query),
        )
      ).json();
      if (!results?.length) throw Error();
      p = L.latLng(results[0].latitude, results[0].longitude);
    }
    if (Math.abs(p.lat) > 80 || Math.abs(p.lng) > 180) throw Error();
    if (dialog.open) {
      dialog.close();
      scout(p);
    }
  } catch {
    $("zone").textContent = "Location unavailable";
  } finally {
    $("submit").disabled = false;
  }
};
$("gps").onclick = () => {
  panels(false);
  navigator.geolocation.getCurrentPosition(
    ({ coords: c }) => scout(L.latLng(c.latitude, c.longitude)),
    () => {
      $("status").textContent = "Location unavailable";
    },
    { timeout: 12000 },
  );
};
$("center").onclick = () => {
  panels(false);
  scout(L.latLng(map.getCenter()));
};
$("radius").onchange = () => scout(origin);
$("date").onchange = $("time").onchange = () => choose(picked);
$("scrub").oninput = (e) => {
  const n = +e.target.value;
  $("time").value = [Math.floor(n / 60), n % 60]
    .map((x) => String(x).padStart(2, "0"))
    .join(":");
  choose(picked);
};
$("plus").onclick = () => map.zoomIn();
$("minus").onclick = () => map.zoomOut();
$("north").onclick = () => map.easeTo({ bearing: 0, duration });
$("tilt").onclick = () => {
  three = map.getPitch() <= 1;
  map.stop();
  map.setLayoutProperty("bldg", "visibility", three ? "visible" : "none");
  map.easeTo({ center: map.getCenter(), pitch: three ? 50 : 0, duration });
};
$("theme").onclick = () => {
  theme = theme === "dark" ? "light" : "dark";
  document.body.classList.toggle("day", theme === "light");
  const style = styleFor(theme, origin.lat, solar.date);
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
  $("full").ariaLabel = full ? "Show panels" : "Full map";
  $("full").innerHTML = full
    ? '<svg viewBox="0 0 24 24" stroke="currentColor" fill="none"><path d="M3 9h6V3m6 0v6h6M3 15h6v6m6 0v-6h6"/></svg>'
    : '<svg viewBox="0 0 24 24" stroke="currentColor" fill="none"><path d="M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6"/></svg>';
  if (!flat)
    map.easeTo({ center: map.getCenter(), padding: padding(), duration });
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
tray.onpointerdown = (e) => {
  if (e.target.closest("select,a,#side")) return;
  const x = e.clientX,
    y = e.clientY,
    base = document.body.classList.contains("full")
      ? tray.offsetHeight - 26
      : 0;
  let active = false;
  tray.onpointermove = (v) => {
    const dy = v.clientY - y;
    if (
      !active &&
      Math.abs(dy) > 10 &&
      Math.abs(dy) > Math.abs(v.clientX - x)
    ) {
      active = true;
      tray.setPointerCapture(e.pointerId);
      tray.style.transition = "none";
    }
    if (active)
      tray.style.transform = "translateY(" + Math.max(0, base + dy) + "px)";
  };
  tray.onpointerup = tray.onpointercancel = (v) => {
    tray.onpointermove = tray.onpointerup = tray.onpointercancel = null;
    if (active) {
      tray.style.transition = tray.style.transform = "";
      panels(base + v.clientY - y > (base ? base - 45 : 45));
    }
  };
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
    pt = project(p, z).divideBy(256);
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
      out.push({ name: label, type, top, p: L.latLng(lat, lon) });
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
    symbol(aim ? iconFor[aim.type] : Aperture),
    el("span", label(aim)),
  );
}
function applyStyle() {
  if (flat || !ready) return;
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
  for (const key of ["road-name", "hood", "water-name", "peak"])
    map.setLayoutProperty(key, "visibility", aerialOn ? "none" : "visible");
  $("layers").setAttribute("aria-pressed", String(aerialOn));
}
function marker(cls, icon) {
  const node = el("div", "", cls);
  node.append(symbol(icon));
  if (flat) {
    const m = L.marker(picked.p, {
      icon: L.divIcon({
        html: node,
        className: "studio-pin",
        iconSize: [0, 0],
      }),
      interactive: false,
    }).addTo(map);
    return { node, at: (p) => m.setLatLng(p), remove: () => m.remove() };
  }
  const m = new GL.Marker({ element: node, opacityWhenCovered: "1" })
    .setLngLat(ll(picked.p))
    .addTo(map);
  return { node, at: (p) => m.setLngLat(ll(p)), remove: () => m.remove() };
}
// Draw above the buildings so a hidden section never looks like a blocked shot.
function drawBeam() {
  if (!framing || !locationDot || !solar) return;
  const projectPoint = (q) =>
    flat ? map.latLngToContainerPoint(q) : map.project(ll(q));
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
  const bearing = (solar.a - (flat ? 0 : map.getBearing())) * rad;
  const dx = Math.sin(bearing),
    dy = -Math.cos(bearing) * Math.cos((flat ? 0 : map.getPitch()) * rad);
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
map.on(flat ? "move" : "render", drawBeam);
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
  $("timeline").value = $("scrub").value;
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
  $("scrub").value = Math.max(0, Math.min(1439, mins));
  $("scrub").dispatchEvent(new Event("input"));
}
$("timeline").oninput = (e) => setTime(+e.target.value);
$("earlier").onclick = () => setTime(+$("timeline").value - 60);
$("later").onclick = () => setTime(+$("timeline").value + 60);
$("layers").hidden = !!flat;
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
      behavior: duration ? "smooth" : "instant",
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
    if (!flat) focusOn(p, { padding: pad, zoom: 15.5, pitch: 48 });
    else map.panTo(p);
    return;
  }
  if (flat) {
    map.fitBounds([p, t.p], {
      paddingTopLeft: [50, top + 24],
      paddingBottomRight: [60, bottom + 34],
      maxZoom: 19,
    });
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
      behavior: duration ? "smooth" : "instant",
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
  if (!commit) setTime(previous.time);
  setPreview();
  renderLight();
  if (flat) {
    if (commit && aim)
      map.fitBounds([picked.p, aim.p], { paddingBottomRight: [30, 240] });
    else map.setView(previous.center, previous.zoom);
  } else if (commit && aim) {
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
  previous = {
    aim,
    pitch: flat ? 0 : map.getPitch(),
    bearing: flat ? 0 : map.getBearing(),
    zoom: map.getZoom(),
    center: map.getCenter(),
    time: +$("scrub").value,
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
const guide=$("guide");
function openGuide(id) {
  guide.hidden=false;
  if(history.state?.map)history.back();
  document.querySelector('main').inert=true;
  guide.contentWindow.postMessage({type:'select',id},location.origin);
  guide.focus();
}
$("guideButton").onclick=()=>openGuide(guideId);
document.querySelector('main').inert=true;
window.addEventListener('message',e=>{
  if(e.origin!==location.origin || e.source!==guide.contentWindow || e.data?.type!=='map')return;
  window.showMap(e.data.id);
});
window.showMap=(id)=>{
  if(!history.state?.map)history.pushState({map:true},'','#map');
  guide.hidden=true;
  document.querySelector('main').inert=false;
  panels(false);
  if(spots[id] && guideId!==id) scout(L.latLng(spots[id]),id);
  else if(!origin) scout(initial,16);
  else if (spots[id]) focusOn(L.latLng(spots[id]),{zoom:15.1});
  map.resize?.(); map.invalidateSize?.();
  $("guideButton").focus({preventScroll:true});
};

window.addEventListener('popstate',()=>{
 if(history.state?.map)window.showMap(guideId)
 else if(guide.hidden){
  if(framing)exitShot(false);
  openGuide(guideId)
 }
})
