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
async function height(p) {
  const { x, y } = project(p, 13).floor(),
    url =
      "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/13/" +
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
    for (const kind of ["radius", "ray"])
      map.addLayer({
        id: kind,
        type: "line",
        source: "scout",
        filter: ["==", ["get", "kind"], kind],
        paint:
          kind === "ray"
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
      duration: current === 1 ? 0 : duration,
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
    btn.append(num, name, sub);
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
scout(initial);
