// HUD renderer: district plate, task panel, minimap, compass, readouts,
// prompt, dialogue, banners and toasts.

import { WORLD, DISTRICTS, LANDMARKS, ROAD_NODES, ROAD_EDGES, RIVER, GORGE, SWING_BRIDGES, districtAt } from './world-data.js';
import { disc, line, poly, rect, roundRect } from './prop-render.js';
import { formatHour, skyTint, windName } from './clock-weather.js';
import { swingBridgeState, formatDistance, formatEta } from './route-planner.js';
import { currentMain, taskProgressText, sideProgressText } from './tasks.js';
import { tramState } from './player.js';

const INK = '#ffeec2', GOLD = '#d4a44a';

export function panel(ctx, x, y, w, h, alpha = 0.82) {
  ctx.fillStyle = `rgba(34,26,18,${alpha})`;
  roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,238,194,0.35)'; ctx.lineWidth = 1.2;
  roundRect(ctx, x+5, y+5, w-10, h-10, 10); ctx.stroke();
}

export function drawText(ctx, text, x, y, font, color, align = 'left') {
  ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align;
  ctx.fillText(text, x, y);
}

export function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 4) {
  const words = text.split(' ');
  let line = '', lines = 0;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y+lines*lineHeight);
      lines++; line = word;
      if (lines >= maxLines) return lines;
    } else line = test;
  }
  if (line && lines < maxLines) { ctx.fillText(line, x, y+lines*lineHeight); lines++; }
  return lines;
}

export function drawHud(ctx, state) {
  drawTitlePlate(ctx, state, districtAt(state.player.x, state.player.y));
  drawTaskPanel(ctx, state);
  drawMinimap(ctx, state, 1002, 14, 264, 196);
  drawCompass(ctx, state);
  drawBottomBar(ctx, state);
  if (state.prompt) drawPrompt(ctx, state.prompt);
  if (state.dialogue) drawDialogue(ctx, state.dialogue);
  if (state.bannerTimer > 0) drawBanner(ctx, state);
  if (state.toastTimer > 0) drawToast(ctx, state);
}

function drawTitlePlate(ctx, state, district) {
  panel(ctx, 16, 14, 352, 92);
  drawText(ctx, 'COGMERE', 34, 50, '900 30px Georgia, serif', GOLD);
  drawText(ctx, `${district.name} — ${district.motto}`, 34, 76,
    '700 17px Georgia, serif', INK);
  const sky = skyTint(state.clock.hour);
  drawText(ctx, `${formatHour(state.clock.hour)} ${sky.label} · ${state.clock.weather} · wind ${windName(state.clock.windAngle)}`,
    34, 97, '600 14.5px Georgia, serif', '#d8c9a8');
  ctx.save(); ctx.translate(330, 52); ctx.rotate(state.clock.elapsed*0.5);
  for (let i = 0; i < 8; i++) {
    ctx.save(); ctx.rotate(i/8*6.283); rect(ctx, 13, -4.5, 9, 9, GOLD); ctx.restore();
  }
  disc(ctx, 0, 0, 15, GOLD);
  disc(ctx, 0, 0, 6, '#3a2c1c');
  ctx.restore();
}

function drawTaskPanel(ctx, state) {
  const main = currentMain(state);
  const side = sideProgressText(state);
  panel(ctx, 16, 118, 352, side ? 168 : 132);
  drawText(ctx, main ? `MAIN TASK ${state.tasks.mainIndex+1} / 9` : 'MAIN TASK COMPLETE',
    34, 144, '900 15px Georgia, serif', GOLD);
  drawText(ctx, main ? main.title : 'The Gearheart Turns', 34, 170,
    '900 20px Georgia, serif', '#ffd94d');
  ctx.fillStyle = INK; ctx.font = '600 15.5px Georgia, serif'; ctx.textAlign = 'left';
  wrapText(ctx, taskProgressText(state), 34, 194, 316, 20, 2);
  let y = 238;
  if (state.objective && state.route) {
    const speed = Math.max(58, state.player.speed || 58);
    drawText(ctx, `Route ${formatDistance(state.route.length)} · about ${formatEta(state.route.length, speed)}`,
      34, y, '700 14.5px Georgia, serif', '#a8e6ff');
    y += 22;
  }
  if (side) {
    drawText(ctx, 'SIDE TASK', 34, y, '900 13.5px Georgia, serif', '#8fd4ff');
    ctx.fillStyle = INK; ctx.font = '600 14.5px Georgia, serif';
    wrapText(ctx, side, 34, y+20, 316, 18, 2);
  }
}

// Stroke a world-space polyline through a map projection (minimap and map).
export function strokeMapLine(ctx, points, mx, my, color, width, dash = null, offset = 0) {
  ctx.strokeStyle = color; ctx.lineWidth = width;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.setLineDash(dash || []); ctx.lineDashOffset = offset;
  ctx.beginPath();
  points.forEach((p, i) => {
    const [wx, wy] = Array.isArray(p) ? p : [p.x, p.y];
    if (i === 0) ctx.moveTo(mx(wx), my(wy)); else ctx.lineTo(mx(wx), my(wy));
  });
  ctx.stroke(); ctx.setLineDash([]);
}

export function drawObjectiveStar(ctx, ox, oy, r) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = i/10*Math.PI*2 - Math.PI/2, rad = i%2 ? r*0.45 : r;
    pts.push(ox+Math.cos(a)*rad, oy+Math.sin(a)*rad);
  }
  poly(ctx, pts, '#ffd94d', 'rgba(90,55,0,0.9)', 1.6);
}
export function drawPlayerArrow(ctx, px, py, angle, r) {
  ctx.save(); ctx.translate(px, py); ctx.rotate(angle);
  poly(ctx, [r,0, -r*0.64,-r*0.64, -r*0.27,0, -r*0.64,r*0.64],
    '#ffffff', '#1d5258', 2);
  ctx.restore();
}

export function drawMinimap(ctx, state, x, y, w, h) {
  panel(ctx, x-8, y-8, w+16, h+34);
  ctx.save();
  roundRect(ctx, x, y, w, h, 10); ctx.clip();
  const mx = (wx) => x + wx/WORLD.width*w;
  const my = (wy) => y + wy/WORLD.height*h;
  DISTRICTS.forEach((d, i) =>
    rect(ctx, x+(i%3)*w/3, y+Math.floor(i/3)*h/2, w/3+1, h/2+1, d.ground));
  strokeMapLine(ctx, RIVER, mx, my, '#2e84a0', 5);
  strokeMapLine(ctx, GORGE, mx, my, '#4a3550', 4.5);
  for (const [a, b] of ROAD_EDGES)
    strokeMapLine(ctx, [ROAD_NODES[a], ROAD_NODES[b]], mx, my,
      'rgba(255,247,224,0.9)', 2.4);
  if (state.route && state.route.points.length > 1)
    strokeMapLine(ctx, state.route.points, mx, my, '#ffd94d', 3.6,
      [7, 5], -state.clock.elapsed*22);
  for (const bridge of SWING_BRIDGES) {
    // Dot colour says open or swung; the tick shows the deck's direction.
    const s = swingBridgeState(bridge, state.clock.elapsed);
    const bx = mx(bridge.x), by = my(bridge.y);
    line(ctx, bx-Math.cos(s.angle)*9, by-Math.sin(s.angle)*9,
      bx+Math.cos(s.angle)*9, by+Math.sin(s.angle)*9, 'rgba(60,40,0,0.85)', 3.4);
    disc(ctx, bx, by, 5, s.aligned ? '#7dff9a' : '#ffb04d', 'rgba(60,40,0,0.8)', 1.4);
  }
  for (const lm of LANDMARKS)
    disc(ctx, mx(lm.x), my(lm.y), lm.anchor ? 4.4 : 3, '#fff7e0');
  const tram = tramState(state.clock);
  disc(ctx, mx(tram.x), my(tram.y), 4.6, '#2e7d86', '#fff', 1.6);
  if (state.objective) drawObjectiveStar(ctx, mx(state.objective.x), my(state.objective.y), 11);
  drawPlayerArrow(ctx, mx(state.player.x), my(state.player.y), state.player.angle, 11);
  ctx.restore();
  drawText(ctx, 'MAP OF COGMERE', x+2, y+h+22, '900 14.5px Georgia, serif', INK);
  drawText(ctx, 'N ↑', x+w-16, y+h+22, '900 15px Georgia, serif', GOLD, 'right');
  ctx.textAlign = 'left';
}

function drawCompass(ctx, state) {
  const cx = 640, y = 16, w = 360;
  panel(ctx, cx-w/2, y, w, 40, 0.72);
  const heading = state.player.angle;
  const rel = (ang) => Math.atan2(Math.sin(ang-heading), Math.cos(ang-heading));
  const dirs = [['N',-Math.PI/2],['NE',-Math.PI/4],['E',0],['SE',Math.PI/4],
    ['S',Math.PI/2],['SW',Math.PI*0.75],['W',Math.PI],['NW',-Math.PI*0.75]];
  for (const [label, ang] of dirs) {
    const diff = rel(ang);
    if (Math.abs(diff) > 1.25) continue;
    drawText(ctx, label, cx+(diff/1.25)*(w/2-26), y+28,
      label.length === 1 ? '900 19px Georgia, serif' : '700 14px Georgia, serif',
      label === 'N' ? '#ffd94d' : INK, 'center');
  }
  if (state.objective) {
    const target = Math.atan2(state.objective.y-state.player.y,
      state.objective.x-state.player.x);
    const x = cx + Math.max(-1, Math.min(1, rel(target)/1.25))*(w/2-26);
    poly(ctx, [x,y+34, x-7,y+44, x+7,y+44], '#ffd94d');
  }
  poly(ctx, [cx,y+4, cx-6,y+14, cx+6,y+14], GOLD);
}

function drawBottomBar(ctx, state) {
  panel(ctx, 16, 646, 470, 60, 0.76);
  drawText(ctx, 'WASD move · Shift sprint · E talk / board · Space glide',
    32, 672, '700 15px Georgia, serif', INK);
  drawText(ctx, 'M map · J journal · Click waypoint · H help',
    32, 694, '600 14px Georgia, serif', '#d8c9a8');
  panel(ctx, 806, 646, 458, 60, 0.76);
  const modeNames = { foot:'On foot', cart:'Sail-Cart', boat:'River Skiff',
    glider:'Gliding', tram:'Ring Tram' };
  drawText(ctx, modeNames[state.player.mode] || 'On foot', 824, 672,
    '900 18px Georgia, serif', '#ffd94d');
  ctx.font = '700 15px Georgia, serif'; ctx.fillStyle = INK; ctx.textAlign = 'left';
  ctx.fillText(`${Math.round(state.player.speed)} paces/s`, 940, 672);
  ctx.fillText(`⚙ ${state.cogs} cogs`, 1064, 672);
  ctx.fillText(`★ ${state.visited.size}/18`, 1160, 672);
  ctx.fillStyle = 'rgba(255,255,255,0.22)'; // stamina bar
  roundRect(ctx, 824, 682, 240, 11, 5); ctx.fill();
  ctx.fillStyle = state.player.stamina > 28 ? '#7dd45c' : '#ffb04d';
  roundRect(ctx, 824, 682, 240*state.player.stamina/100, 11, 5); ctx.fill();
  drawText(ctx, `Side tasks ${state.tasks.completedSide}/16`, 1080, 692,
    '600 13px Georgia, serif', '#d8c9a8');
}

function drawPrompt(ctx, prompt) {
  ctx.font = '900 19px Georgia, serif';
  const w = ctx.measureText(prompt).width + 44;
  panel(ctx, 640-w/2, 592, w, 44, 0.88);
  drawText(ctx, prompt, 640, 621, '900 19px Georgia, serif', '#ffd94d', 'center');
}

function drawDialogue(ctx, dialogue) {
  panel(ctx, 240, 516, 800, 118, 0.92);
  drawText(ctx, dialogue.name, 268, 550, '900 20px Georgia, serif', '#ffd94d');
  ctx.font = '900 20px Georgia, serif';
  drawText(ctx, dialogue.role || '', 294+ctx.measureText(dialogue.name).width, 550,
    '700 14.5px Georgia, serif', '#a8e6ff');
  ctx.fillStyle = INK; ctx.font = '600 18px Georgia, serif'; ctx.textAlign = 'left';
  wrapText(ctx, dialogue.text, 268, 580, 744, 24, 2);
  drawText(ctx, 'E to continue', 1012, 622, '700 13.5px Georgia, serif', '#d8c9a8', 'right');
  ctx.textAlign = 'left';
}

function drawBanner(ctx, state) {
  ctx.save(); ctx.globalAlpha = Math.min(1, state.bannerTimer);
  ctx.textAlign = 'center';
  for (const [text, y, font, color, width] of [
    [state.bannerTitle, 150, '900 46px Georgia, serif', '#ffeec2', 7],
    [state.bannerSub, 184, 'italic 700 21px Georgia, serif', '#ffd94d', 5]]) {
    ctx.font = font;
    ctx.strokeStyle = 'rgba(40,28,14,0.85)'; ctx.lineWidth = width;
    ctx.strokeText(text, 640, y);
    ctx.fillStyle = color; ctx.fillText(text, 640, y);
  }
  ctx.restore();
}

function drawToast(ctx, state) {
  ctx.save(); ctx.globalAlpha = Math.min(1, state.toastTimer);
  ctx.font = '900 20px Georgia, serif';
  const w = Math.min(900, ctx.measureText(state.toast).width + 52);
  panel(ctx, 640-w/2, 206, w, 50, 0.9);
  drawText(ctx, state.toast, 640, 238, '900 20px Georgia, serif', '#ffd94d', 'center');
  ctx.restore();
}
