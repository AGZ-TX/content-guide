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
const initial = L.latLng(39.7392, -104.9903);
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
  rad = Math.PI / 180,
  deg = (a) => (Math.round(a + 360) % 360) + "°";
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
    end = offset(p, a, +$("radius").value * 0.42);
  if (flat) {
    flat.sun.clearLayers();
    if (aim)
      L.polyline([p, aim.p], { color: "#48dacc", interactive: false }).addTo(
        flat.sun,
      );
    if (h > 0)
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
  add(
    Array.from({ length: 121 }, (_, i) =>
      offset(origin, i * 3, +$("radius").value),
    ),
    "radius",
  );
  if (aim) add([p, aim.p], "aim");
  if (h > 0) add([p, end], "ray");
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
  const selected = places.indexOf(picked) + 1;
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
    if (e.originalEvent.target.closest(".pin")) return;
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
} catch (err) {
  console.warn("2D map", err);
  $("map").replaceChildren();
  map = L.map("map", { zoomControl: false }).setView(initial, 14);
  flat = { sun: L.layerGroup().addTo(map), base: L.layerGroup().addTo(map) };
  L.tileLayer("https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png", {
    attribution: "© OpenStreetMap · CARTO · OpenFreeMap · Mapzen",
  }).addTo(map);
  for (const id of ["north", "tilt", "theme"]) $(id).hidden = true;
  map.on("click", (e) => scout(e.latlng));
  map.on("moveend", () => {
    $("center").hidden = false;
  });
}
function focusOn(p, opts = {}) {
  if (flat) map.panTo(p);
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
    $("preview").textContent = "Photos & angles ↗";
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
  $("sun").textContent = deg(a);
  $("angle").textContent = h.toFixed(1) + "°";
  $("place").textContent = item.name;
  $("directions").href =
    "https://www.google.com/maps/dir/?api=1&destination=" + p.lat + "," + p.lng;
  $("side").replaceChildren();
  if (h > 0) {
    $("side").append("Side light", document.createElement("br"));
    for (const bearing of [a - 90, a + 90]) {
      const b = document.createElement(flat ? "span" : "button");
      b.textContent = deg(bearing);
      b.onclick = () => focusOn(p, { bearing });
      $("side").append(b, " ");
    }
  }
  renderLight();
  $("elev").textContent = "…";
  $("shade").textContent = "Checking terrain…";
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
  $("elev").textContent = base === null ? "—" : Math.round(base) + " m";
  $("shade").textContent =
    h <= 0
      ? "Sun below horizon"
      : blocked
        ? "Possible ridge shade"
        : base === null || samples.includes(null)
          ? "Terrain incomplete"
          : "No ridge detected";
}
const kinds = new Set(
  "park garden viewpoint peak beach nature_reserve picnic_site marina pier artwork fountain monument memorial waterfall recreation_ground marketplace".split(
    " ",
  ),
);
async function scout(p) {
  p = p.wrap();
  if (Math.abs(p.lat) > 80) {
    $("status").textContent = "Choose a point between 80° S and 80° N";
    return;
  }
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
  const start = { p, name: "Starting point" };
  here.onclick = (e) => {
    e.stopPropagation();
    choose(start);
    focusOn(p);
  };
  pin(p, here);
  $("list").replaceChildren();
  $("status").textContent = "Finding outdoor locations…";
  choose({ p, name: "Starting point" });
  const bounds = p.toBounds(r * 2),
    lo = project(bounds.getNorthWest(), 14).divideBy(256).floor(),
    hi = project(bounds.getSouthEast(), 14).divideBy(256).floor();
  const targets = (landmarks = []);
  const found = new Map(),
    jobs = [];
  let failed = 0,
    template;
  try {
    template = (
      await (await fetchData("https://tiles.openfreemap.org/planet")).json()
    ).tiles[0];
  } catch {
    if (current === run)
      $("status").textContent = "Location data unavailable. Retry Scout.";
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
  places = [...found.values()].sort((a, b) => a.d - b.d).slice(0, 12);
  $("status").textContent =
    (places.length ? places.length + " nearby" : "No locations") +
    (failed ? " · partial results" : "");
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
    btn.append(aerial(row.p, 17), num, name, sub);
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
      choose(row);
      focusOn(row.p);
      inspect(row);
      $("list").scrollTo({
        left: btn.offsetLeft - 16,
        behavior: duration ? "smooth" : "instant",
      });
    };
  });
  if (places.length && current === run) choose(places[0]);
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
detail.onclose = () => inspection++;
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
        if (id !== inspection) return;
        const count = $("gallery").querySelectorAll("a img").length;
        $("title").textContent = picked.name + " · " + (count + 2) + " views";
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
const distance = (d) =>
  d >= 1000 ? (d / 1000).toFixed(1) + " km" : Math.round(d) + " m";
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
function showProfile(t) {
  const box = $("profile"),
    s = t.s;
  box.replaceChildren(
    el("strong", t.name),
    el("p", deg(t.a) + " · " + distance(t.d) + " · " + lighting(t.a)),
  );
  if (s.h) {
    const min = Math.min(...s.h) - 3,
      max = Math.max(...s.h, s.target, s.eye) + 3,
      y = (v) => Math.round(92 - (84 * (v - min)) / (max - min));
    const points = s.h
      .map((v, i) => [(i * 320) / (s.h.length - 1), y(v)].join(","))
      .join(" ");
    const graph = el("div");
    graph.innerHTML =
      '<svg viewBox="0 0 320 96" aria-label="Terrain profile"><polygon fill="#729a89" points="0,96 ' +
      points +
      ' 320,96"/><line stroke="#f6c544" stroke-width="2" x1="0" y1="' +
      y(s.eye) +
      '" x2="320" y2="' +
      y(s.target) +
      '"/></svg>';
    box.append(
      graph,
      el(
        "p",
        Math.round(s.eye) +
          " m eye → " +
          Math.round(s.target) +
          " m target · " +
          s.pitch.toFixed(1) +
          "° sightline",
      ),
    );
  }
  box.append(el("p", s.status + " · Trees and structures unchecked"));
  const framing = {
    Terrain:
      "Step back and zoom in. Keep the crest above one shoulder with clear sky around the face.",
    Peak: "Frame the summit opposite the subject. Step sideways until the peak clears the head.",
    Water:
      "Keep the horizon level and away from the eyes. Use the shoreline as a diagonal into the frame.",
    Architecture:
      "Back up to keep verticals straight. Leave room above the roof and separate the subject from the facade.",
    Art: "Frame the artwork on the opposite third. Keep the outline and any lettering clear of the subject.",
    Bridge:
      "Use the span as a leading line. Frame the subject against an opening between supports.",
    Greenery:
      "Look for an opening between trees. Frame through the leaves and keep trunks clear of the face.",
  };
  box.append(
    el(
      "p",
      s.status === "Terrain may block"
        ? "Try higher ground or a different bearing before committing to this shot."
        : framing[t.type],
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
    Math.round(s.pitch || 0);
  const button = el(
    "button",
    flat ? "Show sightline" : "Aim 3D map · " + deg(t.a),
  );
  button.onclick = () => {
    aim = t;
    detail.close();
    renderLight();
    $("preview").textContent = deg(t.a) + " · " + t.name + " ↗";
    if (flat) map.fitBounds([picked.p, t.p]);
    else
      focusOn(picked.p, {
        pitch: 60,
        bearing: t.a,
        zoom: Math.max(10, Math.min(17, 15 - Math.log2(t.d / 450))),
      });
  };
  box.append(button);
}
async function inspect(row) {
  const id = ++inspection,
    p = row.p;
  $("title").textContent = row.name;
  $("gallery").replaceChildren(aerial(p, 17), aerial(p, 15));
  $("gallery").scrollLeft = 0;
  $("street").href =
    "https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=" +
    ll(p).reverse().join(",");
  $("photos").href =
    "https://www.google.com/maps/search/?api=1&query=" +
    encodeURIComponent(row.name + " " + p.lat + "," + p.lng);
  $("options").textContent = "Checking sightlines…";
  $("profile").replaceChildren();
  detail.showModal();
  detail.scrollTop = 0;
  nearbyImages(p, id);
  const candidates = landmarks
    .map((t) => ({ ...t, d: p.distanceTo(t.p), a: bearing(p, t.p) }))
    .filter((t) => t.d > 35 && t.d < 3500);
  const rank = (t) =>
    ((t.type === "Architecture" && !t.name.endsWith(" m building") ? 2 : 1) *
      (1 + t.top / 20)) /
    Math.sqrt(t.d);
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
  if (id !== inspection) return;
  const all = [...mountains, ...list];
  if (!all.length) {
    $("options").textContent = "No mapped backgrounds";
    return;
  }
  await Promise.all(all.map(async (t) => (t.s = await sight(p, t))));
  if (id !== inspection) return;
  all.sort(
    (a, b) =>
      Number(b.s.status === "Above sampled terrain") -
      Number(a.s.status === "Above sampled terrain"),
  );
  $("options").replaceChildren();
  for (const t of all) {
    const b = el("button");
    b.append(
      el("small", t.type + " · " + deg(t.a)),
      el("b", t.name),
      el("small", distance(t.d)),
    );
    b.onclick = () => {
      for (const child of $("options").children)
        child.setAttribute("aria-pressed", child === b);
      showProfile(t);
    };
    $("options").append(b);
  }
  $("options").firstChild.click();
}
scout(initial);
