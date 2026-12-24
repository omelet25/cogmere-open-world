// Seeded world dressing: buildings, trees, rocks, crops, crystals and
// patches, kept clear of roads, water, the gorge and landmark clearings.

import { WORLD, DISTRICTS, VILLAGES, LANDMARKS, ROAD_NODES, ROAD_EDGES, RIVER, GORGE, LAKES, districtAt, dist2 } from './world-data.js';

export function makeRng(seed) {
  let s = seed >>> 0;
  return function rng() {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash2(x, y) {
  let h = Math.imul(x|0, 374761393) + Math.imul(y|0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function segDist(px, py, ax, ay, bx, by) {
  const dx = bx-ax, dy = by-ay, len2 = dx*dx + dy*dy || 1;
  let t = ((px-ax)*dx + (py-ay)*dy) / len2;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  return Math.hypot(ax+dx*t-px, ay+dy*t-py);
}

export function polylineDist(px, py, line) {
  let best = Infinity;
  for (let i = 0; i+1 < line.length; i++)
    best = Math.min(best, segDist(px, py, line[i][0], line[i][1], line[i+1][0], line[i+1][1]));
  return best;
}

export function roadDist(px, py) {
  let best = Infinity;
  for (const [a, b] of ROAD_EDGES)
    best = Math.min(best, segDist(px, py,
      ROAD_NODES[a][0], ROAD_NODES[a][1], ROAD_NODES[b][0], ROAD_NODES[b][1]));
  return best;
}

function inLake(px, py, pad = 0) {
  for (const lake of LAKES) {
    const nx = (px-lake.x)/(lake.rx+pad), ny = (py-lake.y)/(lake.ry+pad);
    if (nx*nx + ny*ny < 1) return lake;
  }
  return null;
}

export function isWater(px, py) {
  const lake = inLake(px, py);
  return (lake && !lake.frozen) || polylineDist(px, py, RIVER) < 52;
}

export function isGorge(px, py) { return polylineDist(px, py, GORGE) < 44; }

function clearOfRoutes(x, y, margin) {
  if (roadDist(x, y) < margin) return false;
  if (polylineDist(x, y, RIVER) < 95 || polylineDist(x, y, GORGE) < 85) return false;
  if (inLake(x, y, 30)) return false;
  for (const lm of LANDMARKS)
    if (dist2(x, y, lm.x, lm.y) < (lm.r+60)**2) return false;
  return true;
}

const PROP_KINDS = {
  bramble:['pine','pine','oak','oak','bush','mushroom','rock','flowers'],
  frost:['pine','pine','rock','iceShard','bush','standingStone'],
  mesa:['cactus','rock','rock','mesaButte','bush','rock'],
  salt:['palm','palm','bush','rock','flowers','bush'],
  wheat:['oak','bush','flowers','flowers','bush','rock'],
  amethyst:['crystal','crystal','rock','pine','mushroom','flowers'],
};

export function buildScatter(seed = WORLD.seed) {
  const rng = makeRng(seed);
  const props = [], patches = [], fields = [];
  for (let i = 0; i < 340; i++) { // soft ground patches, hand-painted feel
    patches.push({ x:rng()*WORLD.width, y:rng()*WORLD.height,
      rx:180+rng()*420, ry:120+rng()*280, tone:rng(), rot:rng()*Math.PI });
  }
  for (let i = 0; i < 90 && fields.length < 34; i++) { // Wheatmere crop fields
    const x = 2450+rng()*2000, y = 2620+rng()*1900;
    if (!clearOfRoutes(x, y, 150)) continue;
    fields.push({ x, y, w:260+rng()*340, h:170+rng()*240,
      rot:(rng()-0.5)*0.5, tone:rng() });
  }
  // Dense dressing, denser in forest and hollow, sparser on mesa and ice.
  const density = { bramble:1.25, frost:0.7, mesa:0.75, salt:0.95, wheat:0.8, amethyst:1.05 };
  let guard = 0;
  while (props.length < 2650 && guard++ < 26000) {
    const x = 90+rng()*(WORLD.width-180), y = 90+rng()*(WORLD.height-180);
    const d = districtAt(x, y);
    if (rng() > density[d.id] || !clearOfRoutes(x, y, 58)) continue;
    const kinds = PROP_KINDS[d.id];
    props.push({ kind:kinds[Math.floor(rng()*kinds.length)], x, y,
      s:0.75+rng()*0.7, rot:rng()*Math.PI*2, tone:rng(), district:d.id, d });
  }
  const buildings = [];
  for (const v of VILLAGES) { // houses ring each plaza, with collision circles
    const d = DISTRICTS.find((dd) => dd.id === v.district);
    for (let i = 0; i < v.houses; i++) {
      const ang = i/v.houses*Math.PI*2 + rng()*0.5;
      const rad = (v.id === 'hub' ? 240 : 185) + rng()*130;
      const x = v.x + Math.cos(ang)*rad*1.25;
      const y = v.y + Math.sin(ang)*rad*0.82;
      if (isWater(x, y) || isGorge(x, y)) continue;
      buildings.push({ x, y, w:72+rng()*42, h:54+rng()*32, tall:26+rng()*34,
        roof:rng() < 0.55 ? d.roof : d.roofAlt,
        wall:['#f3e5cf','#ecd9bd','#f7efe0','#e6d3b3'][Math.floor(rng()*4)],
        awning:rng() < 0.4, chimney:rng() < 0.6, village:v.id, tone:rng() });
    }
    for (let i = 0; i < 5; i++) { // market stalls and lamps round the plaza
      const ang = rng()*Math.PI*2, rad = 95+rng()*70;
      props.push({ kind:i < 3 ? 'stall' : 'lamp',
        x:v.x+Math.cos(ang)*rad*1.3, y:v.y+Math.sin(ang)*rad*0.8,
        s:1, rot:rng()*6.28, tone:rng(), district:v.district, d });
    }
  }
  for (const [x, y] of ROAD_NODES) { // signpost and lamp at every node
    const d = districtAt(x, y);
    props.push({ kind:'signpost', x:x+52, y:y-40, s:1, rot:0, tone:rng(), district:d.id, d });
    props.push({ kind:'lamp', x:x-52, y:y+42, s:1, rot:0, tone:rng(), district:d.id, d });
  }
  props.sort((a, b) => a.y-b.y);
  buildings.sort((a, b) => a.y-b.y);
  return { props, patches, fields, buildings };
}

export function visibleIn(list, view, pad = 160) {
  const out = [];
  for (const item of list)
    if (item.x > view.x0-pad && item.x < view.x1+pad
      && item.y > view.y0-pad && item.y < view.y1+pad) out.push(item);
  return out;
}
