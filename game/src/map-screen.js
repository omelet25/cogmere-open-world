// Full-screen overlays: map (click sets a waypoint), journal, help, title.

import { WORLD, DISTRICTS, LANDMARKS, VILLAGES, ROAD_NODES, ROAD_EDGES, RIVER, GORGE, LAKES, SWING_BRIDGES } from './world-data.js';
import { drawObjectiveStar, drawPlayerArrow, drawText, panel, strokeMapLine, wrapText } from './hud-render.js';
import { disc, line, oval, rect, roundRect } from './prop-render.js';
import { swingBridgeState } from './route-planner.js';
import { MAIN_TASKS, SIDE_TASKS, currentMain } from './tasks.js';
import { CONTROL_LINES } from './input.js';
import { tramState } from './player.js';

export const MAP_RECT = { x:150, y:84, w:980, h:540 };

function backdrop(ctx, alpha = 0.72) { rect(ctx, 0, 0, 1280, 720, `rgba(24,18,12,${alpha})`); }

export function mapToWorld(mx, my) {
  const r = MAP_RECT;
  return { x:(mx-r.x)/r.w*WORLD.width, y:(my-r.y)/r.h*WORLD.height };
}

// Map labels are placed by priority with a pale halo: district names win,
// mottos yield, and nothing prints on top of anything else.
function placeMapLabels(ctx, labels) {
  const r = MAP_RECT, placed = [];
  labels.sort((a, b) => b.pri - a.pri);
  for (const l of labels) {
    ctx.font = l.font;
    const w = ctx.measureText(l.text).width, h = l.h;
    const cx = Math.max(r.x+w/2+4, Math.min(r.x+r.w-w/2-4, l.x));
    for (const dy of [0,-1,1,-2,2,-3,3]) {
      const y = l.y + dy*(h+3);
      if (y-h < r.y+2 || y > r.y+r.h-4) continue;
      const box = { x:cx-w/2, y:y-h, w, h };
      if (placed.some((p) => box.x < p.x+p.w+5 && box.x+box.w+5 > p.x
        && box.y < p.y+p.h+2 && box.y+box.h+2 > p.y)) continue;
      placed.push(box);
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(255,247,224,0.8)'; ctx.lineWidth = 3.4;
      ctx.strokeText(l.text, cx, y);
      ctx.fillStyle = l.color; ctx.fillText(l.text, cx, y);
      break;
    }
  }
  ctx.textAlign = 'left';
}

export function drawFullMap(ctx, state) {
  backdrop(ctx);
  const r = MAP_RECT;
  panel(ctx, r.x-18, r.y-52, r.w+36, r.h+92, 0.96);
  drawText(ctx, 'MAP OF COGMERE', r.x, r.y-16, '900 30px Georgia, serif', '#ffd94d');
  drawText(ctx, 'Six gear-turned districts · click to set a waypoint · M to close',
    r.x+300, r.y-16, '700 15.5px Georgia, serif', '#ffeec2');
  const mx = (wx) => r.x + wx/WORLD.width*r.w;
  const my = (wy) => r.y + wy/WORLD.height*r.h;
  const labels = [];
  const label = (text, x, y, font, h, pri) =>
    labels.push({ text, x, y, font, h, pri, color:'rgba(38,28,18,0.92)' });
  ctx.save();
  roundRect(ctx, r.x, r.y, r.w, r.h, 12); ctx.clip();
  DISTRICTS.forEach((d, i) => {
    rect(ctx, r.x+(i%3)*r.w/3, r.y+Math.floor(i/3)*r.h/2, r.w/3+1, r.h/2+1, d.ground);
    ctx.strokeStyle = 'rgba(90,64,32,0.4)'; ctx.lineWidth = 7; // district gear ring
    ctx.beginPath(); ctx.arc(mx(d.cx), my(d.cy), 1040/WORLD.width*r.w, 0, 6.29); ctx.stroke();
    label(d.name.toUpperCase(), mx(d.cx), my(d.cy)-76, '900 21px Georgia, serif', 21, 5);
    label(d.motto, mx(d.cx), my(d.cy)-54, 'italic 700 14px Georgia, serif', 14, 1);
  });
  for (const lake of LAKES)
    oval(ctx, mx(lake.x), my(lake.y), lake.rx/WORLD.width*r.w,
      lake.ry/WORLD.height*r.h, lake.frozen ? '#dff2fa' : '#3d9ab5');
  strokeMapLine(ctx, RIVER, mx, my, '#2e84a0', 9);
  strokeMapLine(ctx, GORGE, mx, my, '#4a3550', 8);
  for (const [a, b] of ROAD_EDGES)
    strokeMapLine(ctx, [ROAD_NODES[a], ROAD_NODES[b]], mx, my,
      'rgba(255,247,224,0.95)', 4);
  ctx.strokeStyle = '#2e7d86'; ctx.lineWidth = 3.4; // tram ring
  ctx.beginPath(); ctx.arc(mx(3400), my(2400), 560/WORLD.width*r.w, 0, 6.29); ctx.stroke();
  if (state.route && state.route.points.length > 1)
    strokeMapLine(ctx, state.route.points, mx, my, '#ffd94d', 5,
      [11, 8], -state.clock.elapsed*30);
  for (const bridge of SWING_BRIDGES) {
    const s = swingBridgeState(bridge, state.clock.elapsed);
    const bx = mx(bridge.x), by = my(bridge.y);
    line(ctx, bx-Math.cos(s.angle)*14, by-Math.sin(s.angle)*14,
      bx+Math.cos(s.angle)*14, by+Math.sin(s.angle)*14, 'rgba(60,40,0,0.85)', 4.4);
    disc(ctx, bx, by, 8, s.aligned ? '#7dff9a' : '#ffb04d', 'rgba(60,40,0,0.85)', 2);
    label(s.aligned ? 'swing-bridge open' : `swung away · ${s.wait}s`,
      bx, by-15, '700 12.5px Georgia, serif', 13, 2);
  }
  for (const v of VILLAGES) {
    disc(ctx, mx(v.x), my(v.y), v.id === 'hub' ? 7 : 5.5, '#fff7e0',
      'rgba(90,64,32,0.9)', 2);
    label(v.name, mx(v.x), my(v.y)+24, '900 14px Georgia, serif', 14, 3);
  }
  for (const lm of LANDMARKS) {
    disc(ctx, mx(lm.x), my(lm.y), lm.anchor ? 6 : 4.4,
      state.visited.has(lm.id) ? '#ffd94d' : 'rgba(255,247,224,0.85)',
      'rgba(90,64,32,0.8)', 1.6);
    if (lm.anchor)
      label(lm.name, mx(lm.x), my(lm.y)-13, '700 13px Georgia, serif', 13, 4);
  }
  placeMapLabels(ctx, labels);
  const tram = tramState(state.clock);
  disc(ctx, mx(tram.x), my(tram.y), 7, '#2e7d86', '#fff', 2.2);
  if (state.objective) drawObjectiveStar(ctx, mx(state.objective.x), my(state.objective.y), 16);
  drawPlayerArrow(ctx, mx(state.player.x), my(state.player.y), state.player.angle, 15);
  ctx.restore();
  ctx.strokeStyle = '#d4a44a'; ctx.lineWidth = 2.6;
  roundRect(ctx, r.x, r.y, r.w, r.h, 12); ctx.stroke();
  drawText(ctx, '★ objective   ● landmark   ● swing-bridge (green = open, tick = deck way)   — gold dashes = route',
    r.x, r.y+r.h+30, '700 14.5px Georgia, serif', '#ffeec2');
}

export function drawJournal(ctx, state) {
  backdrop(ctx);
  panel(ctx, 190, 56, 900, 608, 0.96);
  drawText(ctx, 'JOURNAL OF THE GEAR-MENDER', 232, 104, '900 30px Georgia, serif', '#ffd94d');
  drawText(ctx, 'MAIN CHAIN — MEND THE SIX GEARS', 232, 142, '900 17px Georgia, serif', '#ffd94d');
  MAIN_TASKS.forEach((task, i) => {
    const y = 170+i*27;
    const done = state.tasks.mainDone || i < state.tasks.mainIndex;
    const active = !state.tasks.mainDone && i === state.tasks.mainIndex;
    drawText(ctx, `${done ? '✓' : active ? '▶' : '·'} ${i+1}. ${task.title}`, 244, y,
      '600 16px Georgia, serif', done ? '#7dd45c' : active ? '#ffd94d' : '#d8c9a8');
    drawText(ctx, task.giver, 760, y, '600 13.5px Georgia, serif', '#b8a888');
  });
  const main = currentMain(state);
  ctx.fillStyle = '#ffeec2'; ctx.font = 'italic 600 16px Georgia, serif';
  ctx.textAlign = 'left';
  if (main) wrapText(ctx, main.text, 244, 428, 790, 21, 2);
  drawText(ctx, `SIDE TASKS — ${state.tasks.completedSide} / 16 DONE`, 232, 486,
    '900 17px Georgia, serif', '#8fd4ff');
  SIDE_TASKS.forEach((task, i) => {
    const st = state.tasks.side[task.id];
    drawText(ctx, `${st === 'done' ? '✓' : st === 'active' ? '▶' : '·'} ${task.title} (${task.giver})`,
      244+(i < 8 ? 0 : 430), 514+(i%8)*19, '600 14.5px Georgia, serif',
      st === 'done' ? '#7dd45c' : st === 'active' ? '#8fd4ff' : '#d8c9a8');
  });
  drawText(ctx, 'J to close · Talk to townsfolk with ! to accept side tasks',
    232, 646, '700 14px Georgia, serif', '#d8c9a8');
}

export function drawHelp(ctx, state) {
  backdrop(ctx);
  panel(ctx, 290, 76, 700, 568, 0.96);
  drawText(ctx, 'HOW TO PLAY COGMERE', 340, 132, '900 32px Georgia, serif', '#ffd94d');
  ctx.fillStyle = '#ffeec2'; ctx.font = '600 16.5px Georgia, serif'; ctx.textAlign = 'left';
  wrapText(ctx, 'The Gearheart stopped and six district gears fell silent. Cross Cogmere on foot, by sail-cart, skiff, glider and ring tram; mind the swing-bridges, which keep rewiring the roads; mend every gear and restart the heart.', 340, 166, 600, 23, 4);
  let y = 276;
  for (const [key, what] of CONTROL_LINES) {
    drawText(ctx, key, 340, y, '900 16px Georgia, serif', '#ffd94d');
    drawText(ctx, what, 560, y, '600 16px Georgia, serif', '#ffeec2');
    y += 31;
  }
  drawText(ctx, 'H to close', 340, y+12, '700 14px Georgia, serif', '#d8c9a8');
}

export function drawTitle(ctx, state) {
  rect(ctx, 0, 0, 1280, 720, 'rgba(20,16,10,0.45)');
  panel(ctx, 290, 118, 700, 484, 0.92);
  ctx.save(); ctx.translate(640, 216); ctx.rotate(state.clock.elapsed*0.45);
  for (let i = 0; i < 10; i++) { // turning gear crest
    ctx.save(); ctx.rotate(i/10*6.283); rect(ctx, 38, -11, 24, 22, '#d4a44a'); ctx.restore();
  }
  disc(ctx, 0, 0, 46, '#d4a44a');
  disc(ctx, 0, 0, 19, '#3a2c1c');
  ctx.restore();
  const centre = (text, y, font, color) => drawText(ctx, text, 640, y, font, color, 'center');
  centre('COGMERE', 356, '900 76px Georgia, serif', '#ffd94d');
  centre('Six districts turn on great gears — and the swing-bridges', 394,
    'italic 700 22px Georgia, serif', '#ffeec2');
  centre('keep rewiring the roads between them.', 424, 'italic 700 22px Georgia, serif', '#ffeec2');
  centre('18 landmarks · 9 main tasks · 16 side tasks · 20 townsfolk', 466,
    '600 17px Georgia, serif', '#d8c9a8');
  centre('Sail-cart, river skiff, glider and the ring tram', 492,
    '600 17px Georgia, serif', '#d8c9a8');
  ctx.globalAlpha = 0.72 + Math.sin(state.clock.elapsed*3.4)*0.28;
  centre('Press ENTER or click to begin', 552, '900 25px Georgia, serif', '#ffd94d');
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

// Whichever full-screen overlay the current screen calls for, if any.
export function drawOverlay(ctx, state) {
  const overlay = { map:drawFullMap, journal:drawJournal, help:drawHelp,
    pause:drawPause, title:drawTitle }[state.screen];
  if (overlay) overlay(ctx, state);
}

export function drawPause(ctx) {
  backdrop(ctx, 0.6);
  panel(ctx, 470, 286, 340, 148, 0.95);
  drawText(ctx, 'PAUSED', 640, 352, '900 38px Georgia, serif', '#ffd94d', 'center');
  drawText(ctx, 'P or Esc to resume', 640, 390, '700 16px Georgia, serif', '#ffeec2', 'center');
  ctx.textAlign = 'left';
}
