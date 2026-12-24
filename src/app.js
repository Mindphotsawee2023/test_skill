(() => {
'use strict';
/* ---------- ค่าที่ปรับได้ ---------- */
const CONFIG = {
  pitch: 60,                       // มุมเอียง (องศา)
  center: [99.9462, 13.1080],      // จุดเปิดแผนที่: ตัวเมืองเพชรบุรี
  zoom: 15.6,
  bearing: -25,
  country: 'TH',                   // ค้นหาเฉพาะประเทศนี้ ใส่ '' เพื่อค้นทั่วโลก
  tiles: 'https://tiles.openfreemap.org/planet',
  glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  geocoder: 'https://photon.komoot.io',
  routers: ['https://router.project-osrm.org/route/v1/driving/',
            'https://routing.openstreetmap.de/routed-car/route/v1/driving/'],
  degPerPx: 0.35                   // ความไวในการลากหมุน
};
const $ = (s, r = document) => r.querySelector(s);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- ข้อความสถานะ ---------- */
const msgEl = $('#msg');
const say = (text = '', err = false) => { msgEl.textContent = text; msgEl.classList.toggle('err', err && !!text); };

/* ---------- สไตล์แผนที่ ---------- */
const w = (...stops) => ['interpolate', ['exponential', 1.5], ['zoom'], ...stops];
const cls = (...c) => ['match', ['get', 'class'], c, true, false];
const isLine = ['match', ['geometry-type'], ['LineString', 'MultiLineString'], true, false];
const notTunnel = ['!=', ['get', 'brunnel'], 'tunnel'];
const V = (id, type, layer, extra) => ({ id, type, source: 'osm', 'source-layer': layer, ...extra });
const road = (id, filter, color, width, minzoom = 5) => V(id, 'line', 'transportation', {
  minzoom, filter: ['all', isLine, notTunnel, filter],
  layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': color, 'line-width': width } });
const MAJOR = cls('motorway', 'trunk', 'primary'), MID = cls('secondary', 'tertiary'), MINOR = cls('minor', 'service');
const name = ['coalesce', ['get', 'name'], ['get', 'name:latin']];
const label = (id, layer, filter, size, extra = {}, minzoom = 0) => V(id, 'symbol', layer, {
  minzoom, filter,
  layout: { 'text-field': name, 'text-font': ['Noto Sans Regular'], 'text-size': size, 'text-max-width': 8, ...extra },
  paint: { 'text-color': '#23302c', 'text-halo-color': '#f6f9f6', 'text-halo-width': 1.6 } });
const LABELS = ['lb-road', 'lb-poi', 'lb-place'];

const style = {
  version: 8, glyphs: CONFIG.glyphs,
  sources: {
    osm: { type: 'vector', url: CONFIG.tiles },
    route: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } }
  },
  light: { anchor: 'map', position: [1.3, 215, 40], color: '#fff', intensity: 0.38 },
  layers: [
    { id: 'bg', type: 'background', paint: { 'background-color': '#e3e9e4' } },
    V('wood', 'fill', 'landcover', { filter: cls('wood', 'grass'), paint: { 'fill-color': '#c6dbc4', 'fill-opacity': 0.75 } }),
    V('farm', 'fill', 'landcover', { filter: cls('farmland', 'wetland'), paint: { 'fill-color': '#d7e4cf', 'fill-opacity': 0.8 } }),
    V('sand', 'fill', 'landcover', { filter: cls('sand'), paint: { 'fill-color': '#ece4c8' } }),
    V('park', 'fill', 'park', { paint: { 'fill-color': '#c0dabd', 'fill-opacity': 0.55 } }),
    V('campus', 'fill', 'landuse', { filter: cls('school', 'university', 'college', 'hospital'), paint: { 'fill-color': '#dadfe6' } }),
    V('water', 'fill', 'water', { filter: notTunnel, paint: { 'fill-color': '#9cc6d6' } }),
    V('stream', 'line', 'waterway', { filter: notTunnel, paint: { 'line-color': '#9cc6d6', 'line-width': w(9, 0.6, 14, 2, 18, 9) } }),
    V('border', 'line', 'boundary', { filter: ['all', ['<=', ['get', 'admin_level'], 4], ['!=', ['get', 'maritime'], 1]],
      paint: { 'line-color': '#8fa09a', 'line-width': 1, 'line-dasharray': [4, 3] } }),
    road('minor-c', MINOR, '#c2ccc6', w(13, 0.5, 15, 5, 18, 17), 13),
    road('mid-c', MID, '#b3bfb8', w(9, 0.8, 14, 7, 18, 25), 9),
    road('major-c', MAJOR, '#98a8a0', w(5, 0.8, 10, 3, 14, 9.5, 18, 33)),
    road('path', cls('path', 'pedestrian', 'track'), '#f4f7f4', w(14, 0.8, 18, 4), 14),
    road('minor', MINOR, '#f8faf8', w(13, 0.3, 15, 3.6, 18, 14), 13),
    road('mid', MID, '#ffffff', w(9, 0.4, 14, 5, 18, 21), 9),
    road('major', MAJOR, '#ffffff', w(5, 0.4, 10, 1.8, 14, 7, 18, 28)),
    road('rail', cls('rail'), '#7f8c86', w(10, 0.6, 14, 1.4, 18, 4), 10),
    V('building', 'fill-extrusion', 'building', {
      minzoom: 13.5, filter: ['!=', ['get', 'hide_3d'], true],
      paint: {
        'fill-extrusion-color': ['interpolate', ['linear'], ['coalesce', ['get', 'render_height'], 5], 0, '#f1efe8', 20, '#e3e0d8', 60, '#c9cfd2', 200, '#a9b8c0'],
        'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'], 13.5, 0, 14.5, ['coalesce', ['get', 'render_height'], 5]],
        'fill-extrusion-base': ['interpolate', ['linear'], ['zoom'], 13.5, 0, 14.5, ['coalesce', ['get', 'render_min_height'], 0]],
        'fill-extrusion-opacity': 0.94
      }
    }),
    // เส้นทางอยู่เหนืออาคาร จึงไม่ถูกตึกบัง
    { id: 'route-walk', type: 'line', source: 'route', filter: ['==', ['get', 'kind'], 'gap'],
      layout: { 'line-cap': 'round' }, paint: { 'line-color': '#23302c', 'line-width': 4, 'line-dasharray': [0.1, 2] } },
    { id: 'route-road', type: 'line', source: 'route', filter: ['==', ['get', 'kind'], 'route'],
      layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#23302c', 'line-width': w(5, 7, 12, 11, 18, 26) } },
    { id: 'route-lane', type: 'line', source: 'route', filter: ['==', ['get', 'kind'], 'route'],
      layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#ffc21a', 'line-width': w(5, 3, 12, 5, 18, 12) } },
    label('lb-road', 'transportation_name', cls('motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'minor'), 13,
      { 'symbol-placement': 'line', 'text-max-width': 30 }, 13),
    label('lb-poi', 'poi', ['<=', ['get', 'rank'], 12], 13, {}, 15),
    label('lb-place', 'place', cls('country', 'state', 'city', 'town', 'village', 'suburb'),
      ['interpolate', ['linear'], ['zoom'], 5, 13, 14, 18], { 'symbol-sort-key': ['get', 'rank'] })
  ]
};

/* ---------- แผนที่ ---------- */
let map;
try {
  map = new maplibregl.Map({
    container: 'map', style, center: CONFIG.center, zoom: CONFIG.zoom, bearing: CONFIG.bearing,
    pitch: CONFIG.pitch, minPitch: CONFIG.pitch, maxPitch: CONFIG.pitch,
    minZoom: 4, maxZoom: 19, boxZoom: false, dragRotate: false, touchPitch: false, doubleClickZoom: false,
    attributionControl: false, canvasContextAttributes: { antialias: true },
    locale: { 'AttributionControl.ToggleAttribution': 'แสดงแหล่งข้อมูล' }
  });
} catch (e) {
  say('เบราว์เซอร์นี้แสดงแผนที่ 3 มิติไม่ได้ เปิด Hardware acceleration ในการตั้งค่าเบราว์เซอร์ แล้วโหลดหน้าใหม่', true);
  return;
}
map.addControl(new maplibregl.AttributionControl({
  compact: innerWidth < 900,
  customAttribution: 'เส้นทาง <a href="https://project-osrm.org" target="_blank" rel="noopener">OSRM</a> ค้นหา <a href="https://photon.komoot.io" target="_blank" rel="noopener">Photon</a> <a href="https://www.openstreetmap.org/fixthemap" target="_blank" rel="noopener">แจ้งแก้แผนที่</a>'
}));
let tileWarned = false;
map.on('error', e => {
  if (tileWarned || !(e.sourceId === 'osm' || /Failed to fetch|NetworkError/i.test(e.error?.message || ''))) return;
  tileWarned = true;
  say('โหลดภาพแผนที่ไม่ได้ ตรวจการเชื่อมต่ออินเทอร์เน็ต แล้วโหลดหน้าใหม่', true);
});

/* ---------- ลากเมาส์: หมุน 360 องศา / เลื่อน ---------- */
let mode = 'rotate', drag = null, justDragged = false;
const box = map.getContainer();
document.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => {
  mode = b.dataset.mode;
  document.querySelectorAll('[data-mode]').forEach(x => x.setAttribute('aria-pressed', x === b));
});
box.addEventListener('mousedown', e => {
  justDragged = false;
  if (e.button > 2 || e.target.closest('.maplibregl-marker,.maplibregl-ctrl')) return;
  e.stopPropagation();                       // ใช้การลากของเราแทนของไลบรารี
  e.preventDefault();
  if (document.activeElement !== document.body) document.activeElement.blur();
  map.stop();
  const alt = e.button !== 0 || e.shiftKey;  // ปุ่มขวาหรือ Shift ทำงานสลับกับโหมดที่เลือก
  drag = { act: (mode === 'rotate') !== alt ? 'rotate' : 'pan', x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, v: 0, t: performance.now() };
}, true);
box.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('mousemove', e => {
  if (!drag) return;
  if (!e.buttons) return endDrag();
  if (!justDragged && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 4) return;
  justDragged = true; box.classList.add('dragging');
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y, now = performance.now();
  if (drag.act === 'rotate') {
    map.setBearing(map.getBearing() + dx * CONFIG.degPerPx);
    drag.v = 0.7 * drag.v + 0.3 * (dx * CONFIG.degPerPx / Math.max(now - drag.t, 1));
  } else map.panBy([-dx, -dy], { duration: 0 });
  drag.x = e.clientX; drag.y = e.clientY; drag.t = now;
});
const endDrag = () => {
  if (!drag) return;
  const d = drag; drag = null; box.classList.remove('dragging');
  if (d.act === 'rotate' && !reduced.matches && performance.now() - d.t < 60 && Math.abs(d.v) > 0.03)
    map.easeTo({ bearing: map.getBearing() + Math.max(-120, Math.min(120, d.v * 220)), duration: 700, easing: t => 1 - (1 - t) ** 3 });
};
addEventListener('mouseup', endDrag);
addEventListener('blur', endDrag);

/* ---------- หน้าปัดทิศ ---------- */
const dial = $('#dial'), ring = $('#ring');
ring.innerHTML = Array.from({ length: 36 }, (_, i) => {
  const big = i % 9 === 0;
  return `<path d="M66 ${big ? 9 : 10}v${big ? 0 : i % 3 ? 5 : 9}" transform="rotate(${i * 10} 66 66)" stroke="#23302c" stroke-width="${i % 3 ? 1.5 : 2.5}"/>`;
}).join('') + ['น', 'ตอ', 'ต', 'ตต'].map((t, i) =>
  `<text x="66" y="24" transform="rotate(${i * 90} 66 66)" text-anchor="middle" font-size="${i ? 13 : 19}" font-weight="${i ? 550 : 700}" fill="${i ? '#23302c' : '#0b5a3e'}">${t}</text>`).join('');
const syncDial = () => {
  const b = ((map.getBearing() % 360) + 360) % 360, n = Math.round(b) % 360;
  ring.setAttribute('transform', `rotate(${-b} 66 66)`);
  $('#deg').textContent = n + '°';
  dial.setAttribute('aria-valuenow', n);
};
map.on('rotate', syncDial); syncDial();
const angleAt = e => { const r = dial.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180 / Math.PI; };
let turn = null;
dial.onpointerdown = e => { map.stop(); dial.setPointerCapture(e.pointerId); turn = angleAt(e); };
dial.onpointermove = e => {
  if (turn === null) return;
  const a = angleAt(e); let d = a - turn;
  if (d > 180) d -= 360; if (d < -180) d += 360;
  map.setBearing(map.getBearing() - d); turn = a;
};
dial.onpointerup = dial.onpointercancel = () => { turn = null; };
const move = o => reduced.matches ? map.jumpTo(o) : map.easeTo({ duration: 600, ...o });
dial.ondblclick = () => move({ bearing: 0 });
dial.onkeydown = e => {
  const d = { ArrowLeft: -10, ArrowDown: -10, ArrowRight: 10, ArrowUp: 10 }[e.key];
  if (d) map.setBearing(map.getBearing() + d); else if (e.key === 'Home') move({ bearing: 0 }); else return;
  e.preventDefault();
};
$('#zin').onclick = () => move({ zoom: map.getZoom() + 1, duration: 300 });
$('#zout').onclick = () => move({ zoom: map.getZoom() - 1, duration: 300 });

/* ---------- เรียกข้อมูล ---------- */
async function getJSON(url, signal, tries = 2) {
  for (let i = 1; ; i++) {
    const timer = AbortSignal.timeout(12000);
    try {
      const r = await fetch(url, { signal: signal ? AbortSignal.any([signal, timer]) : timer });
      const j = await r.json().catch(() => null);
      if (r.ok || j?.code) return j;         // OSRM ส่งรหัส เช่น NoRoute มากับ HTTP 400
      throw new Error('HTTP ' + r.status);
    } catch (e) {
      if (signal?.aborted || i >= tries) throw e;
      await new Promise(f => setTimeout(f, 500));
    }
  }
}
const placeOf = f => {
  const p = f.properties, street = [p.housenumber, p.street].filter(Boolean).join(' ');
  const title = p.name || street || p.district || p.city || p.county || p.state;
  const rest = [p.name && street, p.district, p.city, p.county, p.state].filter((x, i, a) => x && x !== title && a.indexOf(x) === i);
  return { name: title, detail: rest.join(' '), lngLat: f.geometry.coordinates };
};
const coordText = ([lng, lat]) => `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
const parseCoord = t => {
  const m = t.match(/^\s*(-?\d{1,2}(?:\.\d+)?)\s*[, ]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/);
  return m && Math.abs(m[1]) <= 85 && Math.abs(m[2]) <= 180 ? [+m[2], +m[1]] : null;
};

/* ---------- ต้นทาง / ปลายทาง ---------- */
const ends = {};
for (const key of ['start', 'dest']) {
  const row = $(`[data-end=${key}]`);
  ends[key] = { key, title: key === 'start' ? 'ต้นทาง' : 'ปลายทาง', row, input: $('input', row), list: $('.list', row), pick: $('[data-act=pick]', row), place: null, marker: null, token: 0 };
}
const other = e => e === ends.start ? ends.dest : ends.start;

function setPlace(end, place, look = true) {
  end.token++;
  end.place = place;
  end.input.value = place ? place.name : '';
  closeList(end);
  if (!place) { end.marker?.remove(); end.marker = null; }
  else {
    if (!end.marker) {
      const el = document.createElement('div');
      el.className = 'post ' + end.key;
      el.innerHTML = `<div class="plate"><div><b>${end.title}</b><span></span></div></div><i></i><u></u>`;
      end.marker = new maplibregl.Marker({ element: el, anchor: 'bottom', offset: [0, 8], draggable: true });
      end.marker.on('dragend', () => { const p = end.marker.getLngLat(); choosePoint(end, [p.lng, p.lat]); });
      end.marker.setLngLat(place.lngLat).addTo(map);
    }
    end.marker.setLngLat(place.lngLat);
    $('span', end.marker.getElement()).textContent = place.name;
  }
  if (ends.start.place && ends.dest.place) findRoute();
  else {
    dropRoute();
    if (place) {
      if (look) fly({ center: place.lngLat, zoom: Math.max(map.getZoom(), 15.6) });
      say(`เลือก${other(end).title}ต่อ`);
    } else say();
  }
}
async function choosePoint(end, lngLat) {     // จุดที่คลิกหรือลากบนแผนที่
  setPlace(end, { name: coordText(lngLat), lngLat }, false);
  const token = end.token;
  try {
    const j = await getJSON(`${CONFIG.geocoder}/reverse?lon=${lngLat[0]}&lat=${lngLat[1]}&radius=0.3&lang=default`, null, 3);
    if (end.token !== token || !j.features?.[0]) return;
    end.place.name = 'ใกล้ ' + placeOf(j.features[0]).name;
    end.input.value = end.place.name;
    $('span', end.marker.getElement()).textContent = end.place.name;
  } catch { /* ไม่มีชื่อก็ใช้พิกัดแทน */ }
}

/* ค้นหาสถานที่ */
const openList = (end, items, note) => {
  end.items = items; end.sel = -1;
  end.list.replaceChildren(...items.map((p, i) => {
    const li = document.createElement('li');
    li.id = `o-${end.key}-${i}`; li.role = 'option'; li.setAttribute('aria-selected', false);
    li.textContent = p.name;
    if (p.detail) { const s = document.createElement('small'); s.textContent = p.detail; li.append(s); }
    li.onmousedown = e => { e.preventDefault(); setPlace(end, p); end.input.blur(); };
    return li;
  }));
  if (note) { const li = document.createElement('li'); li.className = 'note'; li.textContent = note; end.list.append(li); }
  end.list.hidden = false; end.input.setAttribute('aria-expanded', true);
};
function closeList(end) {
  clearTimeout(end.timer); end.ctl?.abort();
  end.list.hidden = true; end.items = []; end.sel = -1;
  end.input.setAttribute('aria-expanded', false); end.input.removeAttribute('aria-activedescendant');
}
async function search(end, q) {
  end.ctl?.abort(); const ctl = end.ctl = new AbortController();
  const c = map.getCenter();
  const u = new URL(CONFIG.geocoder + '/api');
  u.search = new URLSearchParams({ q, limit: 6, lang: 'default', lat: c.lat.toFixed(3), lon: c.lng.toFixed(3), zoom: 10, ...(CONFIG.country && { countrycode: CONFIG.country }) });
  try {
    const j = await getJSON(u, ctl.signal);
    if (ctl.signal.aborted) return;
    const items = j.features.map(placeOf).filter(p => p.name);
    openList(end, items, items.length ? '' : 'ไม่พบสถานที่นี้ ลองพิมพ์ชื่ออำเภอหรือจังหวัดต่อท้าย หรือกดหมุดเพื่อเลือกบนแผนที่');
  } catch { if (!ctl.signal.aborted) openList(end, [], 'ค้นหาไม่ได้ในตอนนี้ ตรวจอินเทอร์เน็ตแล้วลองใหม่ หรือกดหมุดเพื่อเลือกบนแผนที่'); }
}
for (const end of Object.values(ends)) {
  const { input, row, pick } = end;
  input.oninput = () => {
    closeList(end);
    const q = input.value.trim(), pt = parseCoord(q);
    if (pt) return openList(end, [{ name: coordText(pt), detail: 'ใช้พิกัดนี้', lngLat: pt }]);
    if (q.length >= 2) end.timer = setTimeout(() => search(end, q), 400);
  };
  input.onfocus = () => { arm(null); input.select(); };
  input.onblur = () => { closeList(end); input.value = end.place ? end.place.name : input.value; };
  input.onkeydown = e => {
    if (e.key === 'Escape') { closeList(end); return; }
    if (!end.items?.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      end.sel = (end.sel + (e.key === 'ArrowDown' ? 1 : end.sel < 0 ? 0 : -1) + end.items.length) % end.items.length;
      [...end.list.children].forEach((li, i) => { li.setAttribute('aria-selected', i === end.sel); if (i === end.sel) li.scrollIntoView({ block: 'nearest' }); });
      input.setAttribute('aria-activedescendant', `o-${end.key}-${end.sel}`);
    } else if (e.key === 'Enter') { e.preventDefault(); setPlace(end, end.items[Math.max(end.sel, 0)]); input.blur(); }
  };
  pick.onclick = () => arm(armed === end ? null : end);
}

/* เลือกบนแผนที่ */
let armed = null;
function arm(end) {
  armed = end;
  for (const e of Object.values(ends)) e.pick.setAttribute('aria-pressed', e === end);
  box.classList.toggle('picking', !!end);
  if (end) say(`คลิกบนแผนที่เพื่อวาง${end.title}`);
  else if (msgEl.textContent.startsWith('คลิกบนแผนที่')) say();
}
map.on('click', e => {
  if (justDragged || !armed || e.originalEvent.target.closest('.maplibregl-marker')) return;
  const end = armed; arm(null);
  choosePoint(end, [e.lngLat.lng, e.lngLat.lat]);
});
addEventListener('keydown', e => { if (e.key === 'Escape' && armed) arm(null); });

/* ตำแหน่งปัจจุบัน */
$('[data-act=here]').onclick = () => {
  arm(null);
  if (!navigator.geolocation) return say('เบราว์เซอร์นี้ไม่รองรับการหาตำแหน่ง ค้นหาชื่อสถานที่แทน', true);
  say('กำลังหาตำแหน่งปัจจุบัน');
  const token = ++ends.start.token;
  navigator.geolocation.getCurrentPosition(p => {
    if (token !== ends.start.token) return;
    const { longitude, latitude, accuracy } = p.coords;
    setPlace(ends.start, { name: 'ตำแหน่งปัจจุบัน', lngLat: [longitude, latitude], accuracy });
    if (!ends.dest.place) say(accuracyNote() + 'เลือกปลายทางต่อ');
  }, e => {
    if (token !== ends.start.token) return;
    say(e.code === 1 ? 'เบราว์เซอร์ไม่ได้รับอนุญาตให้ดูตำแหน่ง กดไอคอนหน้าช่องที่อยู่เว็บ แล้วอนุญาต "ตำแหน่ง"'
      : 'หาตำแหน่งปัจจุบันไม่ได้ เปิดบริการตำแหน่งของเครื่อง หรือเลือกต้นทางบนแผนที่', true);
  }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 });
};
const accuracyNote = () => {
  const a = ends.start.place?.accuracy;
  return a > 200 ? `ตำแหน่งปัจจุบันอาจคลาดเคลื่อนราว ${distText(a)} ลากป้ายต้นทางเพื่อแก้ได้ ` : '';
};

$('[data-act=swap]').onclick = () => {
  const a = ends.start.place, b = ends.dest.place;
  if (!a && !b) return;
  dropRoute();
  for (const e of Object.values(ends)) { e.place = null; e.marker?.remove(); e.marker = null; e.input.value = ''; }
  if (b) setPlace(ends.start, b, !a);
  if (a) setPlace(ends.dest, a, !b);
};
$('#clear').onclick = () => { setPlace(ends.start, null); setPlace(ends.dest, null); ends.start.input.focus(); };

/* ---------- เส้นทาง ---------- */
const distText = m => m < 1000 ? `${Math.round(m / 10) * 10} ม.` : `${(m / 1000).toLocaleString('th-TH', { maximumFractionDigits: m < 1e5 ? 1 : 0 })} กม.`;
const timeText = s => { const m = Math.max(1, Math.round(s / 60)), h = Math.floor(m / 60); return (h ? `${h} ชม. ` : '') + (m % 60 || !h ? `${m % 60} นาที` : ''); };
let route = null, routeCtl = null, lastCall = 0;
const ready = new Promise(f => map.once('style.load', f));
const draw = async features => { await ready; map.getSource('route').setData({ type: 'FeatureCollection', features }); };
const showLabels = async on => { await ready; LABELS.forEach(id => map.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none')); };
$('#labels').onchange = e => showLabels(e.target.checked);

function dropRoute() {
  routeCtl?.abort(); route = null;
  $('#result').hidden = true; $('#labels').checked = false;
  draw([]); showLabels(true);
}
async function findRoute() {
  dropRoute(); showLabels(false);
  const ctl = routeCtl = new AbortController();
  const a = ends.start.place.lngLat, b = ends.dest.place.lngLat;
  say('กำลังหาเส้นทาง');
  const wait = lastCall + 1100 - Date.now();   // บริการฟรีให้ขอได้ไม่เกิน 1 ครั้งต่อวินาที
  if (wait > 0) await new Promise(f => setTimeout(f, wait));
  let j = null;
  for (const base of CONFIG.routers) {
    if (ctl.signal.aborted) return;
    lastCall = Date.now();
    try { j = await getJSON(`${base}${a.join()};${b.join()}?overview=full&geometries=geojson`, ctl.signal, 1); break; } catch { /* ลองเซิร์ฟเวอร์ถัดไป */ }
  }
  if (ctl.signal.aborted) return;
  if (!j) return say('หาเส้นทางไม่ได้ในตอนนี้ ตรวจอินเทอร์เน็ตแล้วเลือกปลายทางอีกครั้ง', true);
  if (j.code !== 'Ok' || !j.routes?.length) return say('ไม่มีเส้นทางรถยนต์ระหว่างสองจุดนี้ ลองเลือกจุดที่ใกล้ถนนกว่าเดิม', true);
  route = j.routes[0];
  const line = route.geometry.coordinates;
  const seg = (kind, coordinates) => ({ type: 'Feature', properties: { kind }, geometry: { type: 'LineString', coordinates } });
  await draw([seg('gap', [a, line[0]]), seg('gap', [line[line.length - 1], b]), seg('route', line)]);
  if (ctl.signal.aborted) return;
  $('#r-dist').textContent = distText(route.distance);
  $('#r-time').textContent = timeText(route.duration);
  $('#result').hidden = false;
  const off = j.waypoints.map((p, i) => p.distance > 500 ? `${i ? 'ปลายทาง' : 'ต้นทาง'}อยู่ห่างถนนที่ใกล้ที่สุด ${distText(p.distance)} ` : '').join('');
  say((accuracyNote() + off).trim());
  // หันกล้องตามทิศเดินทาง: ต้นทางอยู่ใกล้ ปลายทางอยู่ไกล
  fitRoute(new maplibregl.LngLat(...a), new maplibregl.LngLat(...b));
}
const headingOf = (a, b) => {
  const r = Math.PI / 180, dl = (b.lng - a.lng) * r;
  return Math.atan2(Math.sin(dl) * Math.cos(b.lat * r), Math.cos(a.lat * r) * Math.sin(b.lat * r) - Math.sin(a.lat * r) * Math.cos(b.lat * r) * Math.cos(dl)) / r;
};
const fly = o => reduced.matches ? map.jumpTo(o) : map.flyTo({ duration: 1800, essential: false, ...o });

/* จัดกล้องให้เห็นทั้งเส้นทางที่มุมเอียง 60 องศา โดยไม่ให้แผงและป้ายบัง */
function fitRoute(from, to) {
  if (!route) return;
  const bearing = from ? headingOf(from, to) : map.getBearing();
  const line = route.geometry.coordinates, step = Math.ceil(line.length / 300);
  const pts = line.filter((_, i) => i % step === 0).concat([line[line.length - 1], ends.start.place.lngLat, ends.dest.place.lngLat]);
  const W = box.clientWidth, H = box.clientHeight, s = $('.sign').getBoundingClientRect(), phone = W <= 640;
  const area = phone ? { l: 96, r: W - 96, t: Math.min(s.bottom + 100, H * 0.7), b: H - 50 } : { l: s.right + 110, r: W - 190, t: 130, b: H - 70 };
  if (area.r - area.l < 120) { area.l = W * 0.3; area.r = W * 0.85; }
  if (area.b - area.t < 80) area.t = area.b - 80;
  const keep = { center: map.getCenter(), zoom: map.getZoom(), bearing: map.getBearing() };
  const bounds = pts.reduce((b, p) => b.extend(p), new maplibregl.LngLatBounds(pts[0], pts[0]));
  map.stop();
  map.jumpTo({ center: bounds.getCenter(), zoom: Math.min(16, map.cameraForBounds(bounds).zoom) - 2, bearing });
  const extent = () => {
    const q = pts.map(p => map.project(p)), xs = q.map(p => p.x), ys = q.map(p => p.y);
    return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
  };
  const recenter = () => {
    const e = extent();
    map.jumpTo({ center: map.unproject([W / 2 + (e.x0 + e.x1 - area.l - area.r) / 2, H / 2 + (e.y0 + e.y1 - area.t - area.b) / 2]) });
  };
  recenter();
  for (let i = 0; i < 16; i++) {              // ปรับซูมกับจุดกลางสลับกันจนพอดีกรอบ
    const e = extent();
    const k = Math.min((area.r - area.l) / Math.max(e.x1 - e.x0, 1), (area.b - area.t) / Math.max(e.y1 - e.y0, 1));
    map.jumpTo({ zoom: Math.min(17, map.getZoom() + Math.max(-0.6, Math.min(0.6, Math.log2(k) * 0.7))) });
    recenter();
  }
  const goal = { center: map.getCenter(), zoom: map.getZoom(), bearing };
  map.jumpTo(keep);
  fly(goal);
}
$('#fit').onclick = () => fitRoute();

window.__map = map;
})();
