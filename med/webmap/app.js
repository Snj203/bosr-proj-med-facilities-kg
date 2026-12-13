/* Healthcare access in Kyrgyzstan — interactive map.
 * Data (built by section 11 of kg_health_access.ipynb):
 *   data/kg_grids.js   -> window.KG_GRIDS   (~1 km Web Mercator grid, gzip + base64 layers)
 *   data/kg_vectors.js -> window.KG_VECTORS (borders, roads, facilities, cases, suggested sites)
 *   data/kg_relief.js  -> window.KG_RELIEF  (offline shaded relief, JPEG data URL)
 * Placing a facility runs a Dijkstra search on the same road-and-terrain grid the notebook used for the
 * baseline, so changes are consistent with the numbers shown before.
 */
'use strict';

(async function main() {
  const G = window.KG_GRIDS, V = window.KG_VECTORS;
  const NX = G.grid.nx, NY = G.grid.ny, N = NX * NY;
  const X0 = G.grid.x0, Y1 = G.grid.y1, CELL = G.grid.cell;
  const ROW_KM = Float64Array.from(G.grid.rowKm);
  const LIMIT = 254.5;                       // minutes; same cap as the exported grids
  const BOUNDS = L.latLngBounds(G.grid.bounds);
  const GROUP_KEYS = ['hospital', 'primary', 'any'];
  const MODES = ['summer', 'winter', 'line'];

  // ---------------------------------------------------------------- decode grids
  async function decode(layer) {
    const bin = atob(layer.data);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    const buf = await new Response(stream).arrayBuffer();
    if (layer.dtype === 'u1') return new Uint8Array(buf);
    if (layer.dtype === 'u2') return new Uint16Array(buf);
    return new Float32Array(buf);
  }
  const R = {};
  await Promise.all(Object.entries(G.layers).map(async ([k, v]) => { R[k] = await decode(v); }));

  const POP = R.pop, ADM2 = R.adm2, INSIDE = R.inside;
  const POP_IDX = (() => { const a = []; for (let i = 0; i < N; i++) if (POP[i] > 0) a.push(i); return Int32Array.from(a); })();
  const POP_TOTAL = POP_IDX.reduce((s, i) => s + POP[i], 0);

  const MPK = {};                            // minutes per km of every cell (Infinity = impassable)
  for (const m of ['summer', 'winter']) {
    const sp = R['speed_' + m], a = new Float32Array(N);
    for (let i = 0; i < N; i++) a[i] = sp[i] > 0 ? 6000 / sp[i] : Infinity;   // speed stored as km/h x 100
    MPK[m] = a;
  }
  const BASE = {}, CUR = {};
  for (const m of MODES) {
    BASE[m] = {}; CUR[m] = {};
    for (const g of GROUP_KEYS) {
      const src = m === 'line' ? R['line_' + g] : R[`time_${m}_${g}`];
      const a = new Float32Array(N);
      for (let i = 0; i < N; i++) a[i] = src[i] === 255 ? Infinity : src[i];
      BASE[m][g] = a; CUR[m][g] = a.slice();
    }
  }
  const ACC_BASE = { summer: R.access_summer, winter: R.access_winter };
  const ACC = { summer: ACC_BASE.summer.slice(), winter: ACC_BASE.winter.slice() };
  const NAT_AVG = G.natAvgAccess;

  // ---------------------------------------------------------------- Dijkstra (binary heap, typed arrays)
  const dist = new Float64Array(N).fill(Infinity);
  const visited = new Int32Array(N);
  let nVisited = 0;
  let hk = new Float64Array(1 << 16), hv = new Int32Array(1 << 16), hn = 0, popKey = 0;
  function hpush(k, v) {
    if (hn >= hk.length) {
      const nk = new Float64Array(hk.length * 2); nk.set(hk); hk = nk;
      const nv = new Int32Array(hv.length * 2); nv.set(hv); hv = nv;
    }
    let i = hn++;
    while (i > 0) { const p = (i - 1) >> 1; if (hk[p] <= k) break; hk[i] = hk[p]; hv[i] = hv[p]; i = p; }
    hk[i] = k; hv[i] = v;
  }
  function hpop() {
    const v = hv[0]; popKey = hk[0];
    const lk = hk[--hn], lv = hv[hn];
    let i = 0;
    for (;;) {
      const l = 2 * i + 1; if (l >= hn) break;
      const r = l + 1, m = (r < hn && hk[r] < hk[l]) ? r : l;
      if (hk[m] >= lk) break;
      hk[i] = hk[m]; hv[i] = hv[m]; i = m;
    }
    hk[i] = lk; hv[i] = lv;
    return v;
  }
  const NB = [[0, 1, 1], [0, -1, 1], [1, 0, 1], [-1, 0, 1],
              [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]];
  function dijkstra(mpk, src, limit) {
    for (let k = 0; k < nVisited; k++) dist[visited[k]] = Infinity;
    nVisited = 0; hn = 0;
    dist[src] = 0; visited[nVisited++] = src; hpush(0, src);
    while (hn > 0) {
      const i = hpop(), d = popKey;
      if (d > dist[i]) continue;
      const r = (i / NX) | 0, c = i - r * NX, mi = mpk[i];
      for (let q = 0; q < 8; q++) {
        const rr = r + NB[q][0], cc = c + NB[q][1];
        if (rr < 0 || rr >= NY || cc < 0 || cc >= NX) continue;
        const j = rr * NX + cc, mj = mpk[j];
        if (mj === Infinity) continue;
        // edge = mean minutes-per-km of both cells x ground length (row of the upper cell), as in the notebook
        const nd = d + (mi + mj) * 0.5 * ROW_KM[rr < r ? rr : r] * NB[q][2];
        if (nd < dist[j] && nd <= limit) {
          if (dist[j] === Infinity) visited[nVisited++] = j;
          dist[j] = nd; hpush(nd, j);
        }
      }
    }
    return nVisited;
  }
  const gauss = (t, d0) => (Math.exp(-0.5 * (t / d0) ** 2) - Math.exp(-0.5)) / (1 - Math.exp(-0.5));

  // ---------------------------------------------------------------- placements
  const TYPE_TO_GROUPS = t => GROUP_KEYS.filter(k => G.groups[k].types.includes(t));
  const placements = [];
  const applied = { summer: 0, winter: 0, line: 0 };
  let nextId = 1;

  function cellOf(latlng) {
    const p = L.CRS.EPSG3857.project(latlng);
    return [Math.floor((Y1 - p.y) / CELL), Math.floor((p.x - X0) / CELL)];
  }
  function snap(mpk, r, c, radius = 4) {
    let best = -1, bd = Infinity;
    for (let dr = -radius; dr <= radius; dr++) for (let dc = -radius; dc <= radius; dc++) {
      const rr = r + dr, cc = c + dc;
      if (rr < 0 || rr >= NY || cc < 0 || cc >= NX) continue;
      const j = rr * NX + cc;
      if (mpk[j] !== Infinity && dr * dr + dc * dc < bd) { bd = dr * dr + dc * dc; best = j; }
    }
    return best;
  }
  function applyToMode(m, p) {
    const groups = TYPE_TO_GROUPS(p.type);
    if (m === 'line') {
      const kmRow = ROW_KM[p.r], span = Math.ceil(255 / kmRow);
      for (let r = Math.max(0, p.r - span); r < Math.min(NY, p.r + span + 1); r++) {
        const dy = (r - p.r) * kmRow, kmR = ROW_KM[r];
        for (let c = Math.max(0, p.c - span); c < Math.min(NX, p.c + span + 1); c++) {
          const d = Math.hypot(dy, (c - p.c) * kmR), i = r * NX + c;
          for (const g of groups) if (d < CUR.line[g][i]) CUR.line[g][i] = d;
        }
      }
      return;
    }
    const src = snap(MPK[m], p.r, p.c);
    if (src < 0) return;
    const nv = dijkstra(MPK[m], src, LIMIT);
    for (const g of groups) {
      const a = CUR[m][g];
      for (let k = 0; k < nv; k++) { const i = visited[k]; if (dist[i] < a[i]) a[i] = dist[i]; }
    }
    // weighted access: the new facility's weight is shared among people within the catchment
    const d0 = G.catchment;
    let demand = 0;
    for (let k = 0; k < nv; k++) { const i = visited[k]; if (dist[i] <= d0 && POP[i] > 0) demand += POP[i] * gauss(dist[i], d0); }
    if (demand > 0) {
      const rj = G.typeWeight[p.type] / demand;
      for (let k = 0; k < nv; k++) { const i = visited[k]; if (dist[i] <= d0 && POP[i] > 0) ACC[m][i] += rj * gauss(dist[i], d0) * 1e4; }
    }
  }
  function ensureMode(m) {
    while (applied[m] < placements.length) applyToMode(m, placements[applied[m]++]);
  }
  function resetModes() {
    for (const m of MODES) { for (const g of GROUP_KEYS) CUR[m][g].set(BASE[m][g]); applied[m] = 0; }
    for (const m of ['summer', 'winter']) ACC[m].set(ACC_BASE[m]);
  }

  // ---------------------------------------------------------------- map
  const map = L.map('map', { preferCanvas: true, zoomSnap: 0.25, attributionControl: true }).fitBounds(BOUNDS);
  map.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
  map.createPane('gridPane').style.zIndex = 350;
  map.createPane('reliefPane').style.zIndex = 150;
  const SRC = 'Facilities, roads, settlements © OpenStreetMap contributors (ODbL); borders OCHA COD-AB (CC BY-IGO); ' +
              'population WorldPop 2025 (CC BY 4.0); elevation USGS GMTED2010';
  const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/{s}/MapServer/tile/{z}/{y}/{x}';
  const bases = {
    topo: L.tileLayer(ESRI.replace('{s}', 'World_Topo_Map'), { attribution: 'Tiles © Esri | ' + SRC, maxZoom: 16 }),
    gray: L.tileLayer(ESRI.replace('{s}', 'Canvas/World_Light_Gray_Base'), { attribution: 'Tiles © Esri | ' + SRC, maxZoom: 16 }),
    relief: L.imageOverlay(window.KG_RELIEF, BOUNDS, { pane: 'reliefPane', attribution: SRC }),
  };
  let base = bases.topo.addTo(map);

  const canvas = document.createElement('canvas'); canvas.width = NX; canvas.height = NY;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(NX, NY);
  const gridLayer = L.imageOverlay(canvas.toDataURL(), BOUNDS, { pane: 'gridPane', opacity: 0.75, className: 'kg-grid' }).addTo(map);

  // ---------------------------------------------------------------- colour schemes
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const SCHEMES = {
    time: { breaks: [15, 30, 60, 90, 120, 180, Infinity],
            colors: ['#1a9850', '#91cf60', '#d9ef8b', '#fee08b', '#fc8d59', '#d73027', '#7f0000'],
            labels: ['< 15', '15–30', '30–60', '60–90', '90–120', '120–180', '> 180'] },
    access: { breaks: [0.001, 25, 50, 75, 125, 200, Infinity],
              colors: ['#3d3d3d', '#a50026', '#f46d43', '#fdae61', '#ffffbf', '#abd9e9', '#4575b4'],
              labels: ['nothing within 60 min', '< 25% of national average', '25–50%', '50–75%', '75–125% (about average)', '125–200%', '> 200%'] },
    pop: { breaks: [10, 50, 200, 1000, 5000, Infinity],
           colors: ['#ffffcc', '#fed976', '#fd8d3c', '#e31a1c', '#b10026', '#67000d'],
           labels: ['< 10', '10–50', '50–200', '200–1,000', '1,000–5,000', '> 5,000'] },
    change: { breaks: [5, 15, 30, 60, Infinity],
              colors: ['#c7e9c0', '#74c476', '#31a354', '#006d2c', '#00441b'],
              labels: ['< 5 min', '5–15 min', '15–30 min', '30–60 min', '> 1 hour'] },
    pct: { breaks: [50, 75, 90, 97, 99.5, Infinity],
           colors: ['#a50026', '#f46d43', '#fdae61', '#d9ef8b', '#66bd63', '#1a9850'],
           labels: ['< 50%', '50–75%', '75–90%', '90–97%', '97–99.5%', '≥ 99.5%'] },
    rank: { breaks: [6, 15, 28, 41, 50, Infinity],
            colors: ['#1a9850', '#91cf60', '#d9ef8b', '#fee08b', '#fc8d59', '#d73027'],
            labels: ['1–5 (best)', '6–14', '15–27', '28–40', '41–49', '50+ (worst)'] },
  };
  for (const s of Object.values(SCHEMES)) s.rgb = s.colors.map(hex);
  const classOf = (v, breaks) => { for (let k = 0; k < breaks.length; k++) if (v < breaks[k]) return k; return breaks.length - 1; };

  // ---------------------------------------------------------------- state + rendering
  const state = { mode: 'summer', view: 'time', group: 'hospital', metric: null, placing: false };

  function render() {
    const d = img.data;
    d.fill(0);
    const v = state.view, m = state.mode;
    if (v === 'districts') { ctx.putImageData(img, 0, 0); gridLayer.setUrl(canvas.toDataURL()); return; }
    if (v === 'time' || v === 'change') {
      const cur = CUR[m][state.group], base_ = BASE[m][state.group], s = SCHEMES[v];
      const mpk = MPK[m === 'line' ? 'summer' : m];
      for (let i = 0; i < N; i++) {
        if (!INSIDE[i] || mpk[i] === Infinity) continue;          // outside, lakes and other impassable cells
        let k;
        if (v === 'time') k = classOf(cur[i], s.breaks);
        else { const gain = base_[i] - cur[i]; if (!(gain > 0.5)) continue; k = classOf(gain, s.breaks); }
        const [r, g, b] = s.rgb[k]; const o = i * 4; d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = 255;
      }
    } else if (v === 'access') {
      if (m === 'line') { ctx.putImageData(img, 0, 0); gridLayer.setUrl(canvas.toDataURL()); return; }
      const a = ACC[m], s = SCHEMES.access;
      for (const i of POP_IDX) {
        const k = classOf(a[i] / NAT_AVG * 100, s.breaks);
        const [r, g, b] = s.rgb[k]; const o = i * 4; d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = 255;
      }
    } else if (v === 'pop') {
      const s = SCHEMES.pop;
      for (const i of POP_IDX) {
        const r_ = (i / NX) | 0, dens = POP[i] / (ROW_KM[r_] * ROW_KM[r_]);
        const k = classOf(dens, s.breaks);
        const [r, g, b] = s.rgb[k]; const o = i * 4; d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    gridLayer.setUrl(canvas.toDataURL());
  }

  // ---------------------------------------------------------------- legend
  function legendHTML() {
    const v = state.view, unitLine = state.mode === 'line';
    let title, s;
    if (v === 'time') {
      s = SCHEMES.time;
      title = unitLine ? `Straight-line distance to the nearest ${G.groups[state.group].label.toLowerCase()}, km`
                       : `${state.mode === 'winter' ? 'Winter d' : 'D'}riving time to the nearest ${G.groups[state.group].label.toLowerCase()}, min`;
    } else if (v === 'change') {
      s = SCHEMES.change; title = `${unitLine ? 'Distance' : 'Time'} saved by placed facilities (${G.groups[state.group].label.toLowerCase()})`;
    } else if (v === 'access') {
      if (unitLine) return '<p class="hint">Weighted access needs travel times — choose summer or winter driving.</p>';
      s = SCHEMES.access; title = `Weighted access, % of the national average (${NAT_AVG.toFixed(1)} units per 10,000 people)`;
    } else if (v === 'pop') {
      s = SCHEMES.pop; title = 'People per km² (WorldPop 2025)';
    } else {
      s = state.metric === 'rank' ? SCHEMES.rank : state.metric.startsWith('weighted') ? SCHEMES.access : SCHEMES.pct;
      title = `Districts — ${state.metric} (notebook values; not updated by placed facilities)`;
    }
    return `<div class="title">${title}</div>` + s.colors.map((c, k) =>
      `<div class="item"><span class="sw" style="background:${c}"></span>${s.labels[k]}</div>`).join('');
  }

  // ---------------------------------------------------------------- statistics
  const fmt = n => Math.round(n).toLocaleString('en-US');
  function within(a, thr) { let s = 0; for (const i of POP_IDX) if (a[i] <= thr) s += POP[i]; return s; }
  function statsHTML() {
    const m = state.mode, unit = m === 'line' ? 'km' : 'min';
    let rows = '';
    for (const g of GROUP_KEYS) for (const thr of G.groups[g].thresholds) {
      const b = within(BASE[m][g], thr), c = within(CUR[m][g], thr);
      rows += `<tr><td>${G.groups[g].label} ≤ ${thr} ${unit}</td><td>${(c / POP_TOTAL * 100).toFixed(1)}%</td>` +
              `<td>${fmt(POP_TOTAL - c)}</td><td class="gain">${c > b ? '+' + fmt(c - b) : ''}</td></tr>`;
    }
    let html = `<table class="stats"><tr><th>Within</th><th>people</th><th>beyond</th><th>gained</th></tr>${rows}</table>`;
    if (m !== 'line') {
      const below = a => { let s = 0; for (const i of POP_IDX) if (a[i] / NAT_AVG * 100 < 50) s += POP[i]; return s; };
      const b = below(ACC_BASE[m]), c = below(ACC[m]);
      html += `<p class="hint">People getting less than half the national average share of care: <b>${fmt(c)}</b>` +
              (c < b ? ` <span class="gain">(−${fmt(b - c)})</span>` : '') + '</p>';
    }
    return html;
  }
  function districtGainsHTML() {
    if (!placements.length) return '';
    const m = state.mode, gain = new Float64Array(V.adm2 ? G.districts.length + 1 : 1);
    const parts = [['hospital', G.groups.hospital.thresholds[0]], ['primary', G.groups.primary.thresholds[0]]];
    for (const [g, thr] of parts) {
      const b = BASE[m][g], c = CUR[m][g];
      for (const i of POP_IDX) if (c[i] <= thr && b[i] > thr) gain[ADM2[i]] += POP[i];
    }
    const top = Array.from(gain).map((v, k) => [k, v]).filter(([k, v]) => k > 0 && v >= 1).sort((a, b) => b[1] - a[1]).slice(0, 5);
    if (!top.length) return '<p class="hint">No district gains people within the hospital / primary-care standard yet.</p>';
    return '<b>Districts gaining most</b> (people newly within the hospital or primary-care standard):<br>' +
      top.map(([k, v]) => `${G.districts[k - 1]}: <span class="gain">+${fmt(v)}</span>`).join('<br>');
  }
  function refreshStats(ms) {
    document.getElementById('stats-mode').textContent = { summer: '(summer)', winter: '(winter)', line: '(straight line)' }[state.mode];
    document.getElementById('stats').innerHTML = statsHTML();
    document.getElementById('district-gains').innerHTML = districtGainsHTML();
    if (ms !== undefined) document.getElementById('timing').textContent = `Recomputed in ${Math.round(ms)} ms.`;
  }

  // ---------------------------------------------------------------- vector layers
  const typeSel = document.getElementById('place-type');
  const typeColor = t => G.typeColor[t] || '#7f7f7f';
  const facLayer = L.geoJSON(V.facilities, {
    pointToLayer: (f, ll) => L.circleMarker(ll, {
      radius: 2 + Math.sqrt(G.typeWeight[f.properties.t] || 1) * 1.6, color: '#ffffff', weight: 0.8, bubblingMouseEvents: false,
      fillColor: typeColor(f.properties.t), fillOpacity: 0.95 }),
    onEachFeature: (f, l) => l.bindPopup(`<div class="popup"><h4>${f.properties.n || f.properties.t}</h4>` +
      `${f.properties.t} · weight ${G.typeWeight[f.properties.t]}<br>${f.properties.d || ''}</div>`),
  }).addTo(map);
  const adm1Layer = L.geoJSON(V.adm1, { style: { color: '#111', weight: 1.6, fill: false }, interactive: false }).addTo(map);
  function districtStyle(f) {
    if (state.view !== 'districts') return { color: '#555', weight: 0.8, dashArray: '4 3', fill: false };
    const v = f.properties[state.metric];
    const s = state.metric === 'rank' ? SCHEMES.rank : state.metric.startsWith('weighted') ? SCHEMES.access : SCHEMES.pct;
    const k = v === null || v === undefined ? -1 : classOf(v, s.breaks);
    return { color: '#333', weight: 0.8, fill: true, fillOpacity: k < 0 ? 0.1 : 0.8, fillColor: k < 0 ? '#ccc' : s.colors[k] };
  }
  const CARD = [['population', 'Population', 0], ['rank', 'Overall rank', 0], ['hospitals', 'Hospitals', 0],
    ['primary care', 'Primary care', 0], ['weighted access, % of avg', 'Weighted access, % of avg', 0],
    ['median min to hospital', 'Median min to hospital', 0], ['hospital ≤1 h, %', 'Within 1 h of a hospital, %', 1],
    ['primary ≤30 min, %', 'Within 30 min of primary care, %', 1], ['hospital ≤1 h in winter, %', 'Within 1 h in winter, %', 1],
    ['terrain penalty, min/km', 'Terrain penalty, min per straight km', 1]];
  // SVG renderer: an unfilled district only reacts on its border, so clicks inside reach the map
  const cardHTML = f => `<div class="popup"><h4>${f.properties.n}</h4>${f.properties.oblast}` +
      '<table>' + CARD.filter(([k]) => f.properties[k] !== null && f.properties[k] !== undefined)
        .map(([k, lab, dp]) => `<tr><td>${lab}</td><td><b>${Number(f.properties[k]).toLocaleString('en-US', { maximumFractionDigits: dp })}</b></td></tr>`).join('') +
      '</table></div>';
  const adm2Layer = L.geoJSON(V.adm2, {
    renderer: L.svg({ padding: 0.5 }),
    style: districtStyle,
    bubblingMouseEvents: false,
    onEachFeature: (f, l) => l.on('click', e => {
      if (state.placing) addPlacement(e.latlng, typeSel.value);
      else L.popup().setLatLng(e.latlng).setContent(cardHTML(f)).openOn(map);
    }),
  }).addTo(map);
  const adm3Layer = L.geoJSON(V.adm3, { style: { color: '#777', weight: 0.5, dashArray: '1 3', fill: false }, interactive: false });
  const roadColor = { trunk: '#b0281a', primary: '#d35400', secondary: '#e08e0b' };
  const roadLayer = L.geoJSON(V.roads, { style: f => ({ color: roadColor[f.properties.cls], weight: f.properties.cls === 'trunk' ? 2 : 1.4 }), interactive: false });
  const ROLE_STYLE = {
    'fastest route': { color: '#1a9850', weight: 4 }, 'route to the straight-line-nearest hospital': { color: '#d73027', weight: 4, dashArray: '8 6' },
    'summer route': { color: '#1a9850', weight: 4 }, 'winter route': { color: '#3f007d', weight: 4, dashArray: '8 6' },
  };
  const KIND = { good: 'Good access', bad: 'Bad access', terrain: 'Terrain', border: 'Border', winter: 'Winter' };
  const caseLayer = L.geoJSON(V.cases, {
    style: f => ({ ...(ROLE_STYLE[f.properties.role] || { color: '#333' }), bubblingMouseEvents: false }),
    pointToLayer: (f, ll) => L.circleMarker(ll, { radius: 8, color: '#000', weight: 1, fillColor: '#ffd23f', fillOpacity: 1, bubblingMouseEvents: false }),
    onEachFeature: (f, l) => {
      const p = f.properties;
      let body = `${KIND[p.kind]} — ${p.settlement} (${p.district}), ~${fmt(p.people)} people<br>`;
      if (p.role === 'settlement') {
        body += `nearest hospital by road: <b>${Math.round(p.min)} min</b>`;
        if (p.line_min !== undefined && p.line_min !== null) body += `<br>straight-line-nearest hospital (${p.line_km.toFixed(0)} km): ${Math.round(p.line_min)} min by road`;
        if (p.winter_min !== undefined && p.winter_min !== null) body += `<br>in winter: ${Math.round(p.winter_min)} min`;
      } else body += `${p.role}: <b>${Math.round(p.min)} min</b>, ${p.km.toFixed(0)} km`;
      l.bindPopup(`<div class="popup">${body}</div>`);
    },
  });
  const siteLayer = L.geoJSON(V.sites, {
    pointToLayer: (f, ll) => L.marker(ll, { icon: L.divIcon({ className: 'site-icon', iconSize: [22, 22],
      html: `<b style="color:${f.properties.t === 'Hospital' ? '#d62728' : '#1f77b4'}">★</b>` +
            `<span class="${f.properties.t === 'Hospital' ? 'lab-h' : 'lab-p'}">${f.properties.t === 'Hospital' ? 'H' : 'P'}${f.properties.rank}</span>` }) }),
    onEachFeature: (f, l) => {
      const p = f.properties, type = p.t === 'Hospital' ? 'Hospital' : 'Clinic';
      const std = p.t === 'Hospital' ? '1 hour' : '30 minutes';
      const div = L.DomUtil.create('div', 'popup');
      div.innerHTML = `<h4>Suggested ${p.t.toLowerCase()} site #${p.rank}</h4>${p.settlement} (${p.district})<br>` +
        `brings ~${fmt(p.gain)} people within ${std} (notebook estimate)<br>`;
      const btn = L.DomUtil.create('button', 'primary', div);
      btn.textContent = `Place a ${type.toLowerCase()} here`;
      L.DomEvent.on(btn, 'click', () => { map.closePopup(); addPlacement(l.getLatLng(), type, `${p.settlement} (site ${p.t === 'Hospital' ? 'H' : 'P'}${p.rank})`); });
      l.bindPopup(div);
    },
  }).addTo(map);
  map.on('zoomend', () => {
    const show = document.getElementById('lyr-adm3').checked && map.getZoom() >= 9;
    if (show && !map.hasLayer(adm3Layer)) adm3Layer.addTo(map);
    if (!show && map.hasLayer(adm3Layer)) map.removeLayer(adm3Layer);
  });

  // ---------------------------------------------------------------- placing facilities
  const placedLayer = L.layerGroup().addTo(map);
  function addPlacement(latlng, type, label) {
    const [r, c] = cellOf(latlng);
    if (r < 0 || r >= NY || c < 0 || c >= NX || !INSIDE[r * NX + c]) {
      document.getElementById('timing').textContent = 'That point is outside Kyrgyzstan — place the facility inside the country.';
      return;
    }
    const p = { id: nextId++, type, r, c, latlng, label: label || `${latlng.lat.toFixed(3)}, ${latlng.lng.toFixed(3)}` };
    placements.push(p);
    const t0 = performance.now();
    ensureMode(state.mode);
    const ms = performance.now() - t0;
    p.marker = L.marker(latlng, { icon: L.divIcon({ className: 'placed-icon', iconSize: [26, 26], html: '✚' }) })
      .bindPopup(`<div class="popup"><h4>Placed: ${type}</h4>${p.label}</div>`).addTo(placedLayer);
    afterChange(ms);
  }
  function removePlacement(id) {
    const k = placements.findIndex(p => p.id === id);
    if (k < 0) return;
    placedLayer.removeLayer(placements[k].marker);
    placements.splice(k, 1);
    resetModes();
    const t0 = performance.now();
    ensureMode(state.mode);
    afterChange(performance.now() - t0);
  }
  function afterChange(ms) {
    const ul = document.getElementById('placed');
    ul.innerHTML = '';
    for (const p of placements) {
      const li = document.createElement('li');
      li.innerHTML = `<span><b style="color:${typeColor(p.type)}">●</b> ${p.type} — ${p.label}</span>`;
      const b = document.createElement('button'); b.textContent = '×'; b.title = 'Remove';
      b.onclick = () => removePlacement(p.id);
      li.appendChild(b); ul.appendChild(li);
    }
    document.getElementById('place-actions').style.display = placements.length ? 'flex' : 'none';
    render(); refreshStats(ms);
  }
  for (const t of G.types.filter(t => t !== 'Other')) {
    const o = document.createElement('option'); o.value = t; o.textContent = `${t} (weight ${G.typeWeight[t]})`; typeSel.appendChild(o);
  }
  const placeBtn = document.getElementById('place-btn');
  function setPlacing(on) {
    state.placing = on;
    placeBtn.classList.toggle('active', on);
    placeBtn.textContent = on ? 'Click on the map… (Esc to stop)' : 'Click the map to place';
    document.body.classList.toggle('placing', on);
  }
  placeBtn.onclick = () => setPlacing(!state.placing);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setPlacing(false); });
  document.getElementById('undo-btn').onclick = () => { if (placements.length) removePlacement(placements[placements.length - 1].id); };
  document.getElementById('reset-btn').onclick = () => {
    placedLayer.clearLayers(); placements.length = 0; resetModes(); afterChange();
  };

  // ---------------------------------------------------------------- clicking the map
  map.on('click', e => {
    if (state.placing) { addPlacement(e.latlng, typeSel.value); return; }
    const [r, c] = cellOf(e.latlng);
    if (r < 0 || r >= NY || c < 0 || c >= NX || !INSIDE[r * NX + c]) return;
    const i = r * NX + c, m = state.mode;
    const t = a => (a[i] === Infinity ? '> 4 h' : Math.round(a[i]) + (m === 'line' ? ' km' : ' min'));
    let html = `<div class="popup"><h4>${ADM2[i] ? G.districts[ADM2[i] - 1] : ''}</h4><table>` +
      GROUP_KEYS.map(g => `<tr><td>${G.groups[g].label}</td><td><b>${t(CUR[m][g])}</b></td></tr>`).join('');
    if (m !== 'line') html += `<tr><td>Weighted access</td><td><b>${POP[i] > 0 ? Math.round(ACC[m][i] / NAT_AVG * 100) + '% of avg' : 'no residents'}</b></td></tr>`;
    html += `<tr><td>People in this ~1 km² cell</td><td>${fmt(POP[i])}</td></tr></table>` +
            `<span class="hint">${{ summer: 'summer driving', winter: 'winter driving', line: 'straight-line distance' }[m]}</span></div>`;
    L.popup().setLatLng(e.latlng).setContent(html).openOn(map);
  });

  // ---------------------------------------------------------------- controls
  const MODE_HINT = {
    summer: 'Fastest road route; walking speed off-road.',
    winter: 'Unpaved roads above 2,500 m closed, paved ones at half speed, slow off-road in snow.',
    line: 'Distance as the crow flies, ignoring roads and mountains — for comparison only.',
  };
  function onModeOrView() {
    const t0 = performance.now();
    ensureMode(state.mode);
    const ms = placements.length ? performance.now() - t0 : undefined;
    document.getElementById('mode-hint').textContent = MODE_HINT[state.mode];
    document.getElementById('legend').innerHTML = legendHTML();
    adm2Layer.setStyle(districtStyle);
    if (state.view === 'districts') adm2Layer.bringToFront();
    render(); refreshStats(ms);
  }
  document.querySelectorAll('input[name=mode]').forEach(el => el.onchange = () => { state.mode = el.value; onModeOrView(); });
  document.getElementById('view').onchange = e => {
    const [v, arg] = e.target.value.split(':');
    state.view = v;
    if (v === 'time' || v === 'change') state.group = arg || state.group;
    if (v === 'districts') { state.metric = e.target.value.slice('districts:'.length); if (!map.hasLayer(adm2Layer)) adm2Layer.addTo(map); }
    onModeOrView();
  };
  document.getElementById('opacity').oninput = e => gridLayer.setOpacity(+e.target.value);
  document.querySelectorAll('input[name=base]').forEach(el => el.onchange = () => {
    map.removeLayer(base); base = bases[el.value].addTo(map);
  });
  const toggles = { 'lyr-fac': facLayer, 'lyr-sites': siteLayer, 'lyr-cases': caseLayer, 'lyr-adm2': adm2Layer, 'lyr-roads': roadLayer };
  for (const [id, layer] of Object.entries(toggles)) {
    document.getElementById(id).onchange = e => { if (e.target.checked) layer.addTo(map); else map.removeLayer(layer); };
  }
  document.getElementById('lyr-adm3').onchange = () => map.fire('zoomend');
  document.getElementById('panel-toggle').onclick = () => document.getElementById('panel').classList.toggle('collapsed');
  document.getElementById('meta').textContent =
    `Data generated ${G.generated}. Grid ${NX} × ${NY} cells (~1 km). Population ${fmt(POP_TOTAL)}.`;

  onModeOrView();
  document.getElementById('loading').remove();
  window.KG_APP = { map, addPlacement, state, placements, within, CUR, BASE, ACC, POP_TOTAL };   // for testing
})().catch(err => {
  console.error(err);
  const el = document.getElementById('loading');
  if (el) el.textContent = 'Could not load the map: ' + err.message;
});
