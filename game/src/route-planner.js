// Route planner: Dijkstra over the road graph, so the gold route follows
// real roads, bridges and trails instead of cutting through river and gorge.

import { ROAD_NODES, ROAD_EDGES, SWING_BRIDGES, dist2 } from './world-data.js';

const adjacency = ROAD_NODES.map(() => []);
for (const [a, b] of ROAD_EDGES) {
  const w = Math.sqrt(dist2(ROAD_NODES[a][0], ROAD_NODES[a][1],
    ROAD_NODES[b][0], ROAD_NODES[b][1]));
  adjacency[a].push({ to:b, w });
  adjacency[b].push({ to:a, w });
}

export function easeInOut(k) {
  return k < 0.5 ? 2*k*k : 1-((-2*k+2)**2)/2;
}

function nearestNode(x, y) {
  let best = 0, bestD = Infinity;
  for (let i = 0; i < ROAD_NODES.length; i++) {
    const d = dist2(x, y, ROAD_NODES[i][0], ROAD_NODES[i][1]);
    if (d < bestD) { bestD = d; best = i; }
  }
  return best;
}

export function planRoute(fromX, fromY, toX, toY) {
  const start = nearestNode(fromX, fromY), goal = nearestNode(toX, toY);
  const dist = new Array(ROAD_NODES.length).fill(Infinity);
  const prev = new Array(ROAD_NODES.length).fill(-1);
  const done = new Array(ROAD_NODES.length).fill(false);
  dist[start] = Math.sqrt(dist2(fromX, fromY, ROAD_NODES[start][0], ROAD_NODES[start][1]));
  for (;;) {
    let u = -1, best = Infinity;
    for (let i = 0; i < dist.length; i++)
      if (!done[i] && dist[i] < best) { best = dist[i]; u = i; }
    if (u < 0 || u === goal) break;
    done[u] = true;
    for (const edge of adjacency[u]) {
      const nd = dist[u] + edge.w;
      if (nd < dist[edge.to]) { dist[edge.to] = nd; prev[edge.to] = u; }
    }
  }
  const nodes = [];
  for (let cur = goal; cur >= 0; cur = prev[cur]) {
    nodes.push(cur);
    if (cur === start) break;
  }
  nodes.reverse();
  const points = [{ x:fromX, y:fromY }];
  for (const n of nodes) points.push({ x:ROAD_NODES[n][0], y:ROAD_NODES[n][1] });
  points.push({ x:toX, y:toY });
  const clean = points.filter((p, i) =>
    i === 0 || dist2(p.x, p.y, points[i-1].x, points[i-1].y) > 900);
  let length = 0;
  for (let i = 1; i < clean.length; i++)
    length += Math.sqrt(dist2(clean[i].x, clean[i].y, clean[i-1].x, clean[i-1].y));
  return { points:clean, length, nodes };
}

// Bridge state from the shared cycle clock: aligned, swinging away, swung,
// swinging back. Returns deck angle, passability, wait and seconds to change.
export function swingBridgeState(bridge, clock) {
  const cycle = 56, swing = 0.11, dwell = 0.39;
  const t = ((clock/cycle + bridge.phase) % 1 + 1) % 1;
  let angle = 0, aligned = true, wait = 0;
  if (t < dwell) { angle = 0; aligned = true; }
  else if (t < dwell+swing) {
    const k = (t-dwell)/swing;
    angle = easeInOut(k)*0.95; aligned = k < 0.25; wait = (1-t+dwell)*cycle;
  } else if (t < dwell+swing+dwell) {
    angle = 0.95; aligned = false; wait = (dwell+swing+dwell-t+swing)*cycle;
  } else {
    const k = (t-dwell-swing-dwell)/swing;
    angle = (1-easeInOut(k))*0.95; aligned = k > 0.75; wait = (1-k)*swing*cycle;
  }
  const change = t < dwell ? (dwell-t)*cycle : wait;
  return { angle:bridge.angle+angle, aligned, wait:Math.ceil(wait),
    change:Math.ceil(change), phase:t };
}

export function nearestSwingBridge(x, y) {
  let best = null, bestD = Infinity;
  for (const b of SWING_BRIDGES) {
    const d = dist2(x, y, b.x, b.y);
    if (d < bestD) { bestD = d; best = b; }
  }
  return { bridge:best, distance:Math.sqrt(bestD) };
}

export function formatDistance(units) {
  return units < 1000 ? `${Math.round(units)} paces`
    : `${(units/1000).toFixed(1)} leagues`;
}

export function formatEta(units, speed) {
  const sec = Math.round(units/Math.max(1, speed));
  return sec < 60 ? `${sec}s` : `${Math.floor(sec/60)}m ${String(sec%60).padStart(2, '0')}s`;
}
