// Terrain renderer: grounds, gear rings, fields, river, gorge, roads,
// plazas, gold route, beacon. Harbour and bridges: shore-render.js.

import { WORLD, DISTRICTS, VILLAGES, ROAD_NODES, ROAD_EDGES, TRAIL_EDGES, RIVER, GORGE, LAKES, SWING_BRIDGES, TRAM, districtAt } from './world-data.js';
import { hash2, visibleIn } from './scatter.js';
import { disc, oval, poly, rect } from './prop-render.js';
import { drawBridges, drawHarbour } from './shore-render.js';

const sx = (view, scale, x) => (x - view.x0) * scale;
const sy = (view, scale, y) => (y - view.y0) * scale;

export function drawTerrain(ctx, state, view, scale) {
  const tile = 150;
  const xStart = Math.floor(view.x0/tile)*tile, yStart = Math.floor(view.y0/tile)*tile;
  for (let y = yStart; y < view.y1+tile; y += tile) {
    for (let x = xStart; x < view.x1+tile; x += tile) {
      const d = districtAt(x + tile/2, y + tile/2);
      const tone = hash2(x / tile, y / tile);
      ctx.fillStyle = tone < 0.33 ? d.groundDark : tone < 0.72 ? d.ground : d.groundLight;
      ctx.globalAlpha = tone < 0.33 || tone >= 0.72 ? 0.36 : 1;
      ctx.fillRect(sx(view, scale, x), sy(view, scale, y), tile*scale + 1, tile*scale + 1);
    }
  }
  ctx.globalAlpha = 0.20; // soft mottled patches over the tiles
  for (const patch of visibleIn(state.scatter.patches, view, 500)) {
    if (patch.x + patch.rx < view.x0 || patch.x - patch.rx > view.x1
      || patch.y + patch.ry < view.y0 || patch.y - patch.ry > view.y1) continue;
    const d = districtAt(patch.x, patch.y);
    oval(ctx, sx(view, scale, patch.x), sy(view, scale, patch.y),
      patch.rx*scale, patch.ry*scale, patch.tone < 0.5 ? d.groundLight : d.groundDark, patch.rot);
  }
  ctx.globalAlpha = 1;
  drawGearRings(ctx, state, view, scale);
  drawFields(ctx, state, view, scale);
  drawWater(ctx, state, view, scale);
  drawGorge(ctx, state, view, scale);
  drawRoads(ctx, state, view, scale);
  drawPlazas(ctx, state, view, scale);
  drawBridges(ctx, state, view, scale);
}

function drawGearRings(ctx, state, view, scale) {
  // Each district sits on a great gear turning slowly beneath the ground.
  for (const d of DISTRICTS) {
    const cx = sx(view, scale, d.cx), cy = sy(view, scale, d.cy), r = 1040*scale;
    if (cx + r < 0 || cy + r < 0 || cx - r > 1280 || cy - r > 720) continue;
    const rot = state.clock.elapsed * 0.008
      * (d.id === 'frost' || d.id === 'salt' || d.id === 'amethyst' ? -1 : 1);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
    ctx.strokeStyle = 'rgba(90,64,32,0.30)'; ctx.lineWidth = 26*scale;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.29); ctx.stroke();
    ctx.strokeStyle = 'rgba(212,164,74,0.38)'; ctx.lineWidth = 5*scale;
    ctx.beginPath(); ctx.arc(0, 0, r-16*scale, 0, 6.29); ctx.stroke();
    ctx.fillStyle = 'rgba(90,64,32,0.34)'; ctx.beginPath(); // teeth, batched + culled
    for (let i = 0; i < 44; i++) {
      const a = i/44 * Math.PI*2, ca = Math.cos(a), sa = Math.sin(a), wa = a + rot;
      const tx = cx + Math.cos(wa)*(r + 18*scale), ty = cy + Math.sin(wa)*(r + 18*scale);
      if (tx < -60 || tx > 1340 || ty < -60 || ty > 780) continue;
      const px = -sa*17*scale, py = ca*17*scale;
      const ix = ca*(r-4*scale), iy = sa*(r-4*scale);
      const ox = ca*(r+40*scale), oy = sa*(r+40*scale);
      ctx.moveTo(ix-px, iy-py); ctx.lineTo(ox-px, oy-py);
      ctx.lineTo(ox+px, oy+py); ctx.lineTo(ix+px, iy+py); ctx.closePath();
    }
    ctx.fill(); ctx.restore();
  }
  // The hub gear carries the tram ring and its rail ties.
  const cx = sx(view, scale, TRAM.cx), cy = sy(view, scale, TRAM.cy), r = TRAM.radius*scale;
  if (cx + r > 0 && cy + r > 0 && cx - r < 1280 && cy - r < 720) {
    ctx.strokeStyle = 'rgba(70,52,34,0.55)'; ctx.lineWidth = 15*scale;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.29); ctx.stroke();
    ctx.strokeStyle = '#8a8f96'; ctx.lineWidth = 3*scale;
    for (const rr of [r-6*scale, r+6*scale]) {
      ctx.beginPath(); ctx.arc(cx, cy, rr, 0, 6.29); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(90,64,40,0.8)'; ctx.lineWidth = 4*scale; ctx.beginPath();
    for (let i = 0; i < 48; i++) {
      const a = i/48*Math.PI*2, ca = Math.cos(a), sa = Math.sin(a);
      const tx = cx+ca*r, ty = cy+sa*r;
      if (tx < -40 || tx > 1320 || ty < -40 || ty > 760) continue;
      ctx.moveTo(cx+ca*(r-11*scale), cy+sa*(r-11*scale));
      ctx.lineTo(cx+ca*(r+11*scale), cy+sa*(r+11*scale));
    }
    ctx.stroke();
  }
}

function drawFields(ctx, state, view, scale) {
  for (const f of visibleIn(state.scatter.fields, view, 520)) {
    ctx.save();
    ctx.translate(sx(view, scale, f.x), sy(view, scale, f.y));
    ctx.rotate(f.rot);
    ctx.globalAlpha = 0.85;
    rect(ctx, -f.w/2*scale, -f.h/2*scale, f.w*scale, f.h*scale,
      f.tone < 0.5 ? '#e6c85e' : '#cfa64a');
    ctx.globalAlpha = 0.35;
    ctx.strokeStyle = '#a8842f'; ctx.lineWidth = 2; ctx.beginPath();
    for (let x = -f.w/2; x < f.w/2; x += 26) {
      ctx.moveTo(x*scale, -f.h/2*scale); ctx.lineTo(x*scale, f.h/2*scale);
    }
    ctx.stroke(); ctx.restore();
  }
  ctx.globalAlpha = 1;
}

function tracePath(ctx, view, scale, points) {
  ctx.beginPath();
  points.forEach((p, i) => {
    const [wx, wy] = Array.isArray(p) ? p : [p.x, p.y];
    if (i === 0) ctx.moveTo(sx(view, scale, wx), sy(view, scale, wy));
    else ctx.lineTo(sx(view, scale, wx), sy(view, scale, wy));
  });
}
function strokeLine(ctx, view, scale, points, width, color, dash = null, offset = 0) {
  ctx.strokeStyle = color; ctx.lineWidth = width*scale;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.setLineDash(dash ? dash.map((d) => d*scale) : []);
  ctx.lineDashOffset = offset;
  // Only segments touching the view enter the path: roads, river and gorge
  // are mostly off-screen on any given frame.
  const pad = width/2 + 30;
  const pt = (p) => Array.isArray(p) ? p : [p.x, p.y];
  ctx.beginPath();
  let pen = false;
  for (let i = 0; i + 1 < points.length; i++) {
    const [ax, ay] = pt(points[i]), [bx, by] = pt(points[i + 1]);
    if (Math.max(ax, bx) < view.x0 - pad || Math.min(ax, bx) > view.x1 + pad
      || Math.max(ay, by) < view.y0 - pad || Math.min(ay, by) > view.y1 + pad) {
      pen = false; continue;
    }
    if (!pen) ctx.moveTo(sx(view, scale, ax), sy(view, scale, ay));
    ctx.lineTo(sx(view, scale, bx), sy(view, scale, by));
    pen = true;
  }
  ctx.stroke(); ctx.setLineDash([]);
}

function drawWater(ctx, state, view, scale) {
  for (const lake of LAKES) {
    const cx = sx(view, scale, lake.x), cy = sy(view, scale, lake.y);
    if (cx + lake.rx*scale < 0 || cy + lake.ry*scale < 0
      || cx - lake.rx*scale > 1280 || cy - lake.ry*scale > 720) continue;
    oval(ctx, cx, cy, (lake.rx + 26)*scale, (lake.ry + 22)*scale, '#e8d9a8');
    const grad = ctx.createRadialGradient(cx - lake.rx*0.3*scale,
      cy - lake.ry*0.4*scale, 10, cx, cy, lake.rx*scale);
    if (lake.frozen) { grad.addColorStop(0, '#eef8fc'); grad.addColorStop(1, '#b9d9ea'); }
    else { grad.addColorStop(0, '#57b6c9'); grad.addColorStop(1, '#24708c'); }
    oval(ctx, cx, cy, lake.rx*scale, lake.ry*scale, grad);
    ctx.strokeStyle = lake.frozen ? 'rgba(255,255,255,0.8)' : 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 5; i++) {
      const yy = cy + (hash2(i, lake.x) - 0.5)*lake.ry*1.3*scale;
      const xx = cx + (hash2(i, lake.y) - 0.5)*lake.rx*1.1*scale;
      ctx.beginPath(); ctx.moveTo(xx - 34*scale, yy);
      ctx.quadraticCurveTo(xx, yy - 7*scale, xx + 34*scale, yy); ctx.stroke();
    }
    if (lake.frozen) continue;
    // Foam rim and wave crests: open water never reads as blank paper.
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 3;
    ctx.setLineDash([16, 11]); ctx.lineDashOffset = -state.clock.elapsed*24;
    ctx.beginPath();
    ctx.ellipse(cx, cy, (lake.rx + 8)*scale, (lake.ry + 6)*scale, 0, 0, 6.29);
    ctx.stroke(); ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.38)'; ctx.lineWidth = 2.4; ctx.beginPath();
    for (let gy = -lake.ry + 60; gy < lake.ry - 30; gy += 105) {
      for (let gx = -lake.rx + 70; gx < lake.rx - 40; gx += 125) {
        const jx = gx + (hash2(gx + lake.x, gy) - 0.5)*56;
        const jy = gy + (hash2(gx, gy + lake.y) - 0.5)*40;
        if ((jx/lake.rx)**2 + (jy/lake.ry)**2 > 0.82) continue;
        const wx = lake.x + jx + Math.sin(state.clock.elapsed*1.1 + jx*0.02 + jy*0.03)*7;
        const wy = lake.y + jy;
        if (wx < view.x0 - 40 || wx > view.x1 + 40 || wy < view.y0 - 40 || wy > view.y1 + 40) continue;
        const px = sx(view, scale, wx), py = sy(view, scale, wy);
        ctx.moveTo(px - 17*scale, py);
        ctx.quadraticCurveTo(px, py - 9*scale, px + 17*scale, py);
      }
    }
    ctx.stroke();
  }
  strokeLine(ctx, view, scale, RIVER, 132, '#e8d9a8'); // river banks + flow
  strokeLine(ctx, view, scale, RIVER, 108, '#2e84a0');
  strokeLine(ctx, view, scale, RIVER, 74, '#45a5bd');
  strokeLine(ctx, view, scale, RIVER, 7, 'rgba(255,255,255,0.5)', [46, 70], -state.clock.elapsed*60);
  strokeLine(ctx, view, scale, RIVER, 4, 'rgba(255,255,255,0.35)', [30, 90], -state.clock.elapsed*42 + 40);
  drawHarbour(ctx, state, view, scale);
}

function drawGorge(ctx, state, view, scale) {
  strokeLine(ctx, view, scale, GORGE, 118, '#8a6a4a');
  strokeLine(ctx, view, scale, GORGE, 92, '#4a3550');
  strokeLine(ctx, view, scale, GORGE, 58, '#241a30');
  strokeLine(ctx, view, scale, GORGE, 5, 'rgba(200,170,255,0.35)', [60, 80], state.clock.elapsed*18);
}

function drawRoads(ctx, state, view, scale) {
  for (const pass of [0, 1, 2]) {
    for (const [a, b] of ROAD_EDGES) {
      const trail = TRAIL_EDGES.has(`${a}-${b}`);
      const seg = [ROAD_NODES[a], ROAD_NODES[b]];
      if (pass === 0) strokeLine(ctx, view, scale, seg, trail ? 34 : 58,
        trail ? 'rgba(120,90,55,0.55)' : 'rgba(110,82,50,0.65)');
      else if (pass === 1) strokeLine(ctx, view, scale, seg, trail ? 24 : 46,
        trail ? '#c9a86a' : '#ecd9ac');
      else if (!trail)
        strokeLine(ctx, view, scale, seg, 4, 'rgba(160,120,70,0.75)', [34, 40]);
    }
  }
  for (const bridge of SWING_BRIDGES) { // approach stubs
    const seg = [[bridge.x-330, bridge.y], [bridge.x+330, bridge.y]];
    strokeLine(ctx, view, scale, seg, 40, 'rgba(110,82,50,0.5)');
    strokeLine(ctx, view, scale, seg, 30, '#e2cc96');
  }
}

function drawPlazas(ctx, state, view, scale) {
  for (const v of VILLAGES) {
    const cx = sx(view, scale, v.x), cy = sy(view, scale, v.y);
    const r = (v.id === 'hub' ? 212 : 168)*scale;
    if (cx + r < 0 || cy + r < 0 || cx - r > 1280 || cy - r > 720) continue;
    oval(ctx, cx, cy, r, r*0.72, 'rgba(238,220,180,0.66)');
    for (const [k, alpha, width] of [[1, 0.6, 4], [0.66, 0.35, 2.5], [0.38, 0.35, 2.5]]) {
      ctx.strokeStyle = `rgba(150,115,70,${alpha})`; ctx.lineWidth = width;
      ctx.beginPath(); ctx.ellipse(cx, cy, r*k, r*0.72*k, 0, 0, 6.29); ctx.stroke();
    }
    if (v.id !== 'hub') { // fountain at the plaza heart (hub has the tower)
      disc(ctx, cx, cy, 30*scale, '#b8c4cc');
      disc(ctx, cx, cy, 23*scale, '#45a5bd');
      disc(ctx, cx, cy - 4*scale, 6*scale, 'rgba(255,255,255,0.85)');
    }
  }
}

export function drawRoute(ctx, state, view, scale) {
  const route = state.route;
  if (!route || route.points.length < 2) return;
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.setLineDash([20, 15]); ctx.lineDashOffset = -state.clock.elapsed*46;
  for (const [color, width] of [['rgba(90,55,0,0.55)', 11], ['#ffd94d', 6.5]]) {
    ctx.strokeStyle = color; ctx.lineWidth = width;
    tracePath(ctx, view, scale, route.points);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawObjectiveBeacon(ctx, state, view, scale) {
  const obj = state.objective;
  if (!obj) return;
  const cx = sx(view, scale, obj.x), cy = sy(view, scale, obj.y);
  const pulse = 1+Math.sin(state.clock.elapsed*3.2)*0.14;
  if (cx < -80 || cx > 1360 || cy < -160 || cy > 800) return;
  const grad = ctx.createLinearGradient(cx, cy-230*scale, cx, cy);
  grad.addColorStop(0, 'rgba(255,217,77,0)');
  grad.addColorStop(1, 'rgba(255,217,77,0.5)');
  ctx.fillStyle = grad;
  ctx.fillRect(cx-15*scale, cy-230*scale, 30*scale, 230*scale);
  ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 46*scale*pulse, 20*scale*pulse, 0, 0, 6.29); ctx.stroke();
  poly(ctx, [cx,cy-86*scale, cx+17*scale,cy-118*scale, cx-17*scale,cy-118*scale],
    '#ffd94d', 'rgba(90,55,0,0.8)', 2.5);
}

export function drawWorldEdge(ctx, view, scale) {
  ctx.strokeStyle = 'rgba(60,44,28,0.7)'; ctx.lineWidth = 10;
  ctx.strokeRect(sx(view, scale, 30), sy(view, scale, 30),
    (WORLD.width-60)*scale, (WORLD.height-60)*scale);
}
