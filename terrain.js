const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const RAD = Math.PI / 180;

// ---------- colour ----------
const hex2rgb = (h) => {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const rgb2hex = (c) =>
  "#" +
  c
    .map((v) =>
      Math.round(clamp(v, 0, 255))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");
export const mix = (a, b, t) => {
  const x = hex2rgb(a),
    y = hex2rgb(b);
  return rgb2hex(x.map((v, i) => v + (y[i] - v) * clamp(t)));
};
function rgb2hsl([r, g, b]) {
  r /= 255;
  g /= 255;
  b /= 255;
  const mx = Math.max(r, g, b),
    mn = Math.min(r, g, b),
    l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn,
    s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  const h =
    mx === r
      ? (g - b) / d + (g < b ? 6 : 0)
      : mx === g
        ? (b - r) / d + 2
        : (r - g) / d + 4;
  return [h * 60, s, l];
}
function hsl2rgb([h, s, l]) {
  const k = (n) => (n + h / 30) % 12,
    a = s * Math.min(l, 1 - l);
  return [0, 8, 4].map(
    (n) => 255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1))),
  );
}
// Move a colour toward a hue, scale its saturation and nudge its lightness.
function shift(hex, { h, s = 1, l = 0 }) {
  const [h0, s0, l0] = rgb2hsl(hex2rgb(hex));
  return rgb2hex(hsl2rgb([h ?? h0, clamp(s0 * s), clamp(l0 + l)]));
}
function blend(colors, weights) {
  const acc = [0, 0, 0];
  let sum = 0;
  colors.forEach((c, i) => {
    const w = weights[i];
    if (!w) return;
    hex2rgb(c).forEach((v, j) => {
      acc[j] += v * w;
    });
    sum += w;
  });
  return sum ? rgb2hex(acc.map((v) => v / sum)) : colors[0];
}

// ---------- the time of year at a place ----------
// Weights of winter, spring, summer, autumn (summing to 1), flipped south of the equator, and how strong seasons are there:
// nothing near the equator, full by about 32 degrees.
export function season(lat, date = new Date()) {
  const start = Date.UTC(date.getUTCFullYear(), 0, 1);
  let d = (date.getTime() - start) / 864e5;
  if (lat < 0) d = (d + 182.6) % 365.25;
  const centers = [20, 110, 201, 293]; // mid-January, April, July, October
  const w = centers.map((c) => {
    const x = Math.abs(d - c),
      cyc = Math.min(x, 365.25 - x);
    return clamp(1 - cyc / 91.3);
  });
  const sum = w.reduce((a, b) => a + b, 0) || 1;
  const [winter, spring, summer, autumn] = w.map((v) => v / sum);
  const strength = clamp((Math.abs(lat) - 12) / 20);
  const name =
    strength < 0.15
      ? "none"
      : ["winter", "spring", "summer", "autumn"][w.indexOf(Math.max(...w))];
  return { winter, spring, summer, autumn, strength, name };
}
export function seasonal(
  base,
  { lat, date = new Date(), wx = null, theme = "dark" },
) {
  const s = season(lat, date);
  const dark = theme === "dark";
  const k = s.strength;
  const veg = (hex, autumnHue) => {
    const forms = [
      shift(hex, { s: 0.4, l: dark ? 0.004 : 0.025 }), // winter: drained
      shift(hex, { h: 92, s: 1.25, l: dark ? 0.006 : 0.02 }), // spring: fresh
      shift(hex, { h: 112, s: 1.15, l: dark ? 0 : -0.012 }), // summer: full
      shift(hex, { h: autumnHue, s: 1.3, l: dark ? 0.004 : 0 }), // autumn: warm
    ];
    return mix(hex, blend(forms, [s.winter, s.spring, s.summer, s.autumn]), k);
  };
  const out = { ...base };
  out.wood = veg(base.wood, 34);
  out.green = veg(base.green, 44);
  out.grass = veg(base.grass, 48);
  out.farm = veg(base.farm, 46);
  out.water = mix(
    base.water,
    blend(
      [
        shift(base.water, { s: 0.7 }),
        base.water,
        shift(base.water, { s: 1.15 }),
        base.water,
      ],
      [s.winter, s.spring, s.summer, s.autumn],
    ),
    k,
  );

  // Snow lying on the ground: what the weather reports, or what the climate there plausibly has in winter.
  const fromWx = wx
    ? Math.max(clamp(wx.snowDepth / 0.08), wx.kind === "snow" ? 0.55 : 0)
    : 0;
  const climate = s.winter * k * clamp((Math.abs(lat) - 44) / 12) * 0.85;
  const snow = Math.max(fromWx, climate);
  // Snow on high ground: winter anywhere with real seasons, shown on bare rock, ice and the lit side of the hills.
  const high = Math.max(snow, s.winter * k * 0.85);
  const S = base.snow;
  for (const key of ["grass", "farm", "green"])
    out[key] = mix(out[key], S, snow * 0.85);
  out.wood = mix(out.wood, S, snow * 0.45);
  out.bg = mix(base.bg, S, snow * (dark ? 0.35 : 0.5));
  out.rock = mix(base.rock, S, high * 0.8);
  out.sand = mix(base.sand, S, snow * 0.6);
  out.hillHigh = mix(base.hillHigh, S, high * 0.6);
  out.snow = snow;
  out.high = high;
  out.season = s.name;
  out.strength = k;
  return out;
}
export const THEMES = {
  dark: {
    bg: "#0e0f11",
    green: "#131c16",
    wood: "#12201a",
    grass: "#141c16",
    farm: "#121513",
    sand: "#1d1b16",
    ice: "#1e252b",
    rock: "#1a1a1d",
    wet: "#101b1c",
    snow: "#2c3138",
    water: "#0c2435",
    river: "#153b55",
    waterLabel: "#4f7a90",
    minor: "#25272c",
    mid: "#383b43",
    main: "#585d69",
    fast: "#d9d9d6",
    rail: "#26282d",
    bldg: "#191b1f",
    label: "#8b8d94",
    street: "#5f626a",
    halo: "#0e0f11",
    peak: "#9a9ca3",
    path: "#7d8089",
    footway: "#2c2f35",
    hillShadow: "#000000",
    hillHigh: "#4a505a",
    hillAccent: "#000000",
    sky: "#10151c",
    horizon: "#1b222c",
    fog: "#151a21",
  },
  light: {
    bg: "#efece5",
    green: "#dde5d0",
    wood: "#cfdcbf",
    grass: "#e0e7d2",
    farm: "#ebe9dc",
    sand: "#efe6cd",
    ice: "#f6f8fa",
    rock: "#e3ded4",
    wet: "#d8e5dc",
    snow: "#fbfcfd",
    water: "#b3cfdc",
    river: "#a4c6d6",
    waterLabel: "#577f93",
    minor: "#f8f6f1",
    mid: "#ffffff",
    main: "#ffffff",
    fast: "#1c1c1c",
    rail: "#d6d1c6",
    bldg: "#e3ded4",
    label: "#6f6a60",
    street: "#9a958a",
    halo: "#efece5",
    peak: "#6f6a60",
    path: "#9b8d74",
    footway: "#ddd7cb",
    hillShadow: "#4a3f2e",
    hillHigh: "#ffffff",
    hillAccent: "#5b4f3c",
    sky: "#dfe7ee",
    horizon: "#f1efe9",
    fog: "#ebeae5",
  },
};

// Elevation: Terrain Tiles on the AWS open data registry (from Mapzen; SRTM, GMTED2010, ETOPO1, USGS NED and others). No key, open to browsers.
const DEM =
  "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png";
const EXAGGERATE = 1.3;
const NAME = ["coalesce", ["get", "name:latin"], ["get", "name"]];
const TRAIL = [
    "match",
    ["get", "subclass"],
    ["path", "bridleway", "steps", "via_ferrata"],
    true,
    false,
  ],
  TRAIL_NOT = ["!", TRAIL];
const road = (id, classes, color, stops, minzoom) => ({
  id,
  type: "line",
  source: "omt",
  "source-layer": "transportation",
  ...(minzoom ? { minzoom } : {}),
  filter: ["match", ["get", "class"], classes, true, false],
  layout: { "line-cap": "round", "line-join": "round" },
  paint: {
    "line-color": color,
    "line-width": ["interpolate", ["exponential", 1.6], ["zoom"], ...stops],
  },
});
export const landColor = (P) => [
  "match",
  ["get", "class"],
  "wood",
  P.wood,
  "grass",
  P.grass,
  "farmland",
  P.farm,
  "sand",
  P.sand,
  "ice",
  P.ice,
  "rock",
  P.rock,
  "wetland",
  P.wet,
  P.grass,
];
export function styleFor(t, lat, date, lite = false, shade = true) {
  const P = seasonal(THEMES[t], { lat, date, theme: t }),
    T = THEMES[t] || THEMES.dark;
  const ele = ["concat", ["to-string", ["get", "ele"]], " m"];
  const dem = (maxzoom) => ({
    type: "raster-dem",
    tiles: [DEM],
    encoding: "terrarium",
    tileSize: 256,
    maxzoom,
    attribution:
      "Terrain Tiles: Mapzen, AWS Open Data (SRTM, GMTED2010, ETOPO1, USGS)",
  });
  return {
    version: 8,
    glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
    sources: {
      omt: {
        type: "vector",
        url: "https://tiles.openfreemap.org/planet",
        attribution: "© OpenStreetMap",
      },
      dem: dem(14),
      demT: dem(12),
    },
    ...(lite ? {} : { terrain: { source: "demT", exaggeration: EXAGGERATE } }),
    sky: {
      "sky-color": T.sky,
      "horizon-color": T.horizon,
      "fog-color": T.fog,
      "sky-horizon-blend": 0.6,
      "horizon-fog-blend": 0.7,
      "fog-ground-blend": 0.75,
      "atmosphere-blend": 0,
    },
    layers: [
      { id: "bg", type: "background", paint: { "background-color": P.bg } },
      {
        id: "land",
        type: "fill",
        source: "omt",
        "source-layer": "landcover",
        paint: { "fill-color": landColor(P), "fill-antialias": false },
      },
      {
        id: "park",
        type: "fill",
        source: "omt",
        "source-layer": "park",
        paint: { "fill-color": P.green, "fill-opacity": 0.85 },
      },
      {
        id: "hills",
        type: "hillshade",
        source: "dem",
        layout: { visibility: shade ? "visible" : "none" },
        paint: {
          // still strong at walking zooms: on the 3D ground the shading is what makes a slope read as a slope
          "hillshade-exaggeration": [
            "interpolate",
            ["linear"],
            ["zoom"],
            5,
            t === "dark" ? 0.6 : 0.5,
            12,
            t === "dark" ? 0.5 : 0.4,
            16,
            t === "dark" ? 0.6 : 0.38,
          ],
          "hillshade-shadow-color": T.hillShadow,
          "hillshade-highlight-color": P.hillHigh,
          "hillshade-accent-color": T.hillAccent,
          "hillshade-illumination-direction": 315,
          "hillshade-illumination-anchor": "viewport",
        },
      },
      {
        id: "water",
        type: "fill",
        source: "omt",
        "source-layer": "water",
        paint: { "fill-color": P.water },
      },
      {
        id: "river",
        type: "line",
        source: "omt",
        "source-layer": "waterway",
        filter: ["==", ["get", "class"], "river"],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": T.river,
          "line-width": [
            "interpolate",
            ["exponential", 1.5],
            ["zoom"],
            7,
            0.7,
            12,
            1.8,
            16,
            6,
            18,
            12,
          ],
        },
      },
      {
        id: "stream",
        type: "line",
        source: "omt",
        "source-layer": "waterway",
        minzoom: 12,
        filter: ["!=", ["get", "class"], "river"],
        layout: { "line-cap": "round" },
        paint: {
          "line-color": T.river,
          "line-width": ["interpolate", ["linear"], ["zoom"], 12, 0.5, 16, 1.8],
        },
      },
      road(
        "road-minor",
        ["minor", "service", "track"],
        T.minor,
        [12, 0.5, 16, 5, 18, 16],
        12,
      ),
      // What a walk or a hike follows, so a trail is never an empty hillside with a line on it: trails, steps and bridleways dashed,
      // sidewalks and other footways a quiet hairline (downtown every street has two).
      {
        id: "footway",
        type: "line",
        source: "omt",
        "source-layer": "transportation",
        minzoom: 15,
        filter: ["all", ["==", ["get", "class"], "path"], TRAIL_NOT],
        paint: {
          "line-color": T.footway,
          "line-width": ["interpolate", ["linear"], ["zoom"], 15, 0.5, 18, 1.6],
        },
      },
      {
        id: "path",
        type: "line",
        source: "omt",
        "source-layer": "transportation",
        minzoom: 13,
        filter: ["all", ["==", ["get", "class"], "path"], TRAIL],
        paint: {
          "line-color": T.path,
          "line-width": [
            "interpolate",
            ["linear"],
            ["zoom"],
            13,
            0.6,
            16,
            1.6,
            18,
            3.2,
          ],
          "line-dasharray": [3, 1.5],
        },
      },
      road(
        "road-mid",
        ["secondary", "tertiary"],
        T.mid,
        [9, 0.5, 13, 2, 16, 8, 18, 22],
      ),
      road(
        "road-main",
        ["primary", "trunk"],
        T.main,
        [8, 0.7, 13, 2.8, 16, 10, 18, 26],
      ),
      road("road-fast", ["motorway"], T.fast, [6, 0.6, 13, 2.2, 16, 7, 18, 18]),
      {
        id: "rail",
        type: "line",
        source: "omt",
        "source-layer": "transportation",
        minzoom: 12,
        filter: ["==", ["get", "class"], "rail"],
        paint: {
          "line-color": T.rail,
          "line-width": 1,
          "line-dasharray": [3, 3],
        },
      },
      {
        id: "bldg",
        type: "fill-extrusion",
        source: "omt",
        "source-layer": "building",
        minzoom: 13.5,
        paint: {
          "fill-extrusion-color": T.bldg,
          "fill-extrusion-height": ["coalesce", ["get", "render_height"], 6],
          "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0],
          "fill-extrusion-opacity": 0.92,
        },
      },
      {
        id: "poi",
        type: "circle",
        source: "omt",
        "source-layer": "poi",
        minzoom: 12,
        paint: { "circle-radius": 1, "circle-opacity": 0 },
      },
      {
        id: "water-name",
        type: "symbol",
        source: "omt",
        "source-layer": "water_name",
        minzoom: 5,
        layout: {
          "text-field": NAME,
          "text-font": ["Noto Sans Regular"],
          "text-size": ["interpolate", ["linear"], ["zoom"], 6, 10, 14, 12],
          "text-letter-spacing": 0.1,
          "text-max-width": 6,
        },
        paint: {
          "text-color": T.waterLabel,
          "text-halo-color": P.water,
          "text-halo-width": 1,
        },
      },
      {
        id: "peak",
        type: "symbol",
        source: "omt",
        "source-layer": "mountain_peak",
        minzoom: 9,
        filter: ["has", "name"],
        layout: {
          "icon-image": "mc-peak",
          "icon-size": 1,
          "text-field": [
            "format",
            NAME,
            {},
            "\n",
            {},
            ["case", ["has", "ele"], ele, ""],
            { "font-scale": 0.85 },
          ],
          "text-font": ["Noto Sans Regular"],
          "text-size": 10.5,
          "text-anchor": "top",
          "text-offset": [0, 0.55],
          "text-max-width": 8,
          "symbol-sort-key": ["get", "rank"],
          "text-optional": true,
        },
        paint: {
          "text-color": T.peak,
          "text-halo-color": T.halo,
          "text-halo-width": 1.3,
          "icon-opacity": 0.9,
        },
      },
      {
        id: "road-name",
        type: "symbol",
        source: "omt",
        "source-layer": "transportation_name",
        minzoom: 14.5,
        layout: {
          "symbol-placement": "line",
          "text-field": NAME,
          "text-font": ["Noto Sans Regular"],
          "text-size": 10,
          "text-letter-spacing": 0.04,
        },
        paint: {
          "text-color": T.street,
          "text-halo-color": T.halo,
          "text-halo-width": 1.2,
        },
      },
      {
        id: "hood",
        type: "symbol",
        source: "omt",
        "source-layer": "place",
        minzoom: 11,
        filter: [
          "match",
          ["get", "class"],
          ["suburb", "neighbourhood", "quarter"],
          true,
          false,
        ],
        layout: {
          "text-field": NAME,
          "text-font": ["Noto Sans Regular"],
          "text-size": 11.5,
          "text-letter-spacing": 0.06,
          "text-max-width": 7,
        },
        paint: {
          "text-color": T.label,
          "text-halo-color": T.halo,
          "text-halo-width": 1.4,
        },
      },
      // Zoomed out, towns are where there is something to do: a dot and a name to tap.
      {
        id: "town-dot",
        type: "circle",
        source: "omt",
        "source-layer": "place",
        maxzoom: 11.5,
        filter: ["match", ["get", "class"], ["city", "town"], true, false],
        paint: {
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 4, 2, 10, 3.5],
          "circle-color": T.label,
          "circle-stroke-color": T.halo,
          "circle-stroke-width": 1.5,
          "circle-pitch-alignment": "viewport",
        },
      },
      {
        id: "city",
        type: "symbol",
        source: "omt",
        "source-layer": "place",
        maxzoom: 12,
        filter: [
          "match",
          ["get", "class"],
          ["city", "town", "village"],
          true,
          false,
        ],
        layout: {
          "text-field": NAME,
          "text-font": ["Noto Sans Bold"],
          "text-size": [
            "match",
            ["get", "class"],
            "city",
            14,
            "town",
            12.5,
            11,
          ],
          "text-anchor": "top",
          "text-offset": [0, 0.5],
          "symbol-sort-key": ["get", "rank"],
        },
        paint: {
          "text-color": T.label,
          "text-halo-color": T.halo,
          "text-halo-width": 1.6,
        },
      },
    ],
  };
}

// A small mountain mark, drawn once per style in the theme's colour.
export function peakImage(t) {
  const s = 2,
    w = 12 * s,
    h = 10 * s,
    cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const c = cv.getContext("2d");
  c.fillStyle = (THEMES[t] || THEMES.dark).peak;
  c.beginPath();
  c.moveTo(w / 2, 1 * s);
  c.lineTo(w - 1 * s, h - 1 * s);
  c.lineTo(1 * s, h - 1 * s);
  c.closePath();
  c.fill();
  return {
    width: w,
    height: h,
    data: new Uint8Array(c.getImageData(0, 0, w, h).data.buffer),
    pixelRatio: s,
  };
}
