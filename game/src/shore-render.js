// Shore and bridge renderer: piers, skiffs, buoys and reef rocks dress the
// harbour; swing-bridges show ghost decks, arrows, gate lamps, state plates.

import { DOCKS, FIXED_BRIDGES, SWING_BRIDGES } from './world-data.js';
import { swingBridgeState } from './route-planner.js';
import { disc, line, namePlate, oval, poly, rect } from './prop-render.js';

const BUOYS = [[900,4180],[1240,4340],[1720,4280]];
const REEF = [[760,4260],[1560,4260],[1630,4310]];
const ANCHORED = [[820,4240,-0.5],[1930,4200,0.7]]; // moored skiffs

const sx = (view, scale, x) => (x-view.x0)*scale;
const sy = (view, scale, y) => (y-view.y0)*scale;
function near(view, x, y, pad = 240) {
  return x > view.x0-pad && x < view.x1+pad && y > view.y0-pad && y < view.y1+pad;
}

export function drawHarbour(ctx, state, view, scale) {
  const t = state.clock.elapsed, s = scale;
  for (const dock of DOCKS) { // plank pier on posts, crates, end lamp
    if (!near(view, dock.x, dock.y, 340)) continue;
    ctx.save();
    ctx.translate(sx(view, s, dock.x), sy(view, s, dock.y));
    ctx.rotate(dock.angle);
    rect(ctx, -34*s, -24*s, 230*s, 60*s, 'rgba(40,26,16,0.35)');
    rect(ctx, -40*s, -30*s, 230*s, 60*s, '#a8763e');
    ctx.strokeStyle = 'rgba(90,58,32,0.8)'; ctx.lineWidth = 3; ctx.beginPath();
    for (let i = 0; i <= 8; i++) {
      ctx.moveTo((-40+i*28)*s, -30*s); ctx.lineTo((-40+i*28)*s, 30*s);
    }
    ctx.stroke();
    for (const px of [-20,70,160]) for (const py of [-38,38])
      disc(ctx, px*s, py*s, 8*s, '#6d4a2e');
    rect(ctx, 128*s, -24*s, 32*s, 28*s, '#c98f52'); // crates awaiting a boat
    rect(ctx, 96*s, 4*s, 26*s, 24*s, '#8a643c');
    line(ctx, 178*s, 0, 178*s, -64*s, '#4a4038', 5*s);
    disc(ctx, 178*s, -70*s, 10*s, state.lampGlow > 0.15 ? '#ffd97a' : '#cfd8dc', '#4a4038');
    ctx.restore();
  }
  for (const [bx, by, ang] of ANCHORED) { // skiffs bobbing, sails furled
    if (!near(view, bx, by)) continue;
    ctx.save();
    ctx.translate(sx(view, s, bx), sy(view, s, by)+Math.sin(t*1.3+bx)*4*s);
    ctx.rotate(ang);
    oval(ctx, 4*s, 14*s, 64*s, 20*s, 'rgba(20,50,60,0.35)');
    poly(ctx, [-58*s,-20*s, 34*s,-22*s, 66*s,0, 34*s,22*s, -58*s,20*s, -70*s,0],
      '#7d4a2e', '#4a2e1a', 3*s);
    poly(ctx, [-46*s,-13*s, 30*s,-14*s, 50*s,0, 30*s,13*s, -46*s,12*s], '#c98f52');
    line(ctx, 0, 0, 0, -86*s, '#6d4a2e', 5*s);
    poly(ctx, [0,-86*s, 30*s,-16*s, 0,-14*s], 'rgba(240,230,210,0.92)');
    ctx.restore();
  }
  for (const [bx, by] of BUOYS) {
    if (!near(view, bx, by, 120)) continue;
    const x = sx(view, s, bx), y = sy(view, s, by)+Math.sin(t*1.6+bx*0.1)*3*s;
    oval(ctx, x, y+8*s, 20*s, 7*s, 'rgba(255,255,255,0.4)');
    poly(ctx, [x-13*s,y+8*s, x,y-24*s, x+13*s,y+8*s], '#c9553e', '#7d2e1e', 2);
    rect(ctx, x-8*s, y-8*s, 16*s, 7*s, '#fff7e0');
    disc(ctx, x, y-27*s, 5*s, state.lampGlow > 0.15 ? '#ffd97a' : '#8a6428');
  }
  for (const [rx, ry] of REEF) {
    if (!near(view, rx, ry, 160)) continue;
    const x = sx(view, s, rx), y = sy(view, s, ry);
    oval(ctx, x, y+6*s, 44*s, 14*s, 'rgba(255,255,255,0.45)');
    poly(ctx, [x-36*s,y+8*s, x-18*s,y-22*s, x+6*s,y-32*s, x+34*s,y-8*s, x+30*s,y+8*s], '#7d7468');
    disc(ctx, x+20*s, y-14*s, 7*s, '#ff9a8a'); // coral nub
  }
}

function drawBridgeDeck(ctx, view, scale, x1, y1, x2, y2, swing) {
  const ax = sx(view, scale, x1), ay = sy(view, scale, y1);
  const bx = sx(view, scale, x2), by = sy(view, scale, y2);
  line(ctx, ax, ay+10*scale, bx, by+10*scale, 'rgba(40,26,16,0.45)', 52*scale);
  line(ctx, ax, ay, bx, by, swing ? '#a86a3a' : '#8a5a34', 46*scale);
  line(ctx, ax, ay, bx, by, '#c98f52', 36*scale);
  const len = Math.hypot(bx-ax, by-ay), steps = Math.floor(len/(26*scale));
  const nx = -(by-ay)/(len || 1), ny = (bx-ax)/(len || 1);
  ctx.strokeStyle = 'rgba(90,58,32,0.75)'; ctx.lineWidth = 3; ctx.beginPath();
  for (let i = 0; i <= steps; i++) { // planks, batched into one path
    const k = i/Math.max(1, steps);
    const px = ax+(bx-ax)*k, py = ay+(by-ay)*k;
    ctx.moveTo(px+nx*19*scale, py+ny*19*scale);
    ctx.lineTo(px-nx*19*scale, py-ny*19*scale);
  }
  ctx.stroke();
  for (const side of [-1, 1])
    line(ctx, ax+nx*21*scale*side, ay+ny*21*scale*side,
      bx+nx*21*scale*side, by+ny*21*scale*side, '#6d4426', 5*scale);
}

export function drawBridges(ctx, state, view, scale) {
  for (const b of FIXED_BRIDGES)
    if (near(view, (b.x1+b.x2)/2, (b.y1+b.y2)/2, 300))
      drawBridgeDeck(ctx, view, scale, b.x1, b.y1, b.x2, b.y2, false);
  for (const bridge of SWING_BRIDGES) {
    if (!near(view, bridge.x, bridge.y, 340)) continue;
    const s = swingBridgeState(bridge, state.clock.elapsed);
    const cx = sx(view, scale, bridge.x), cy = sy(view, scale, bridge.y);
    const half = bridge.span/2;
    // Ghost of the deck's other position: the road gap when swung away,
    // the coming swing when aligned. This is the rewiring, made visible.
    const ghost = s.phase < 0.5 ? bridge.angle+0.95 : bridge.angle;
    const gx = Math.cos(ghost)*half, gy = Math.sin(ghost)*half;
    ctx.save();
    ctx.strokeStyle = 'rgba(255,247,224,0.55)'; ctx.lineWidth = 40*scale;
    ctx.setLineDash([16*scale, 13*scale]); ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx(view, scale, bridge.x-gx), sy(view, scale, bridge.y-gy));
    ctx.lineTo(sx(view, scale, bridge.x+gx), sy(view, scale, bridge.y+gy));
    ctx.stroke();
    const dir = s.phase < 0.5 ? 1 : -1; // arrow: which way it turns next
    ctx.strokeStyle = s.aligned ? 'rgba(120,255,170,0.8)' : 'rgba(255,190,90,0.9)';
    ctx.lineWidth = 3.4; ctx.setLineDash([8, 7]);
    for (const base of [0, Math.PI]) {
      ctx.beginPath();
      ctx.arc(cx, cy, half*scale, base-0.05, base+0.95); ctx.stroke();
      const tipA = dir > 0 ? base+0.95 : base-0.05;
      const tx = cx+Math.cos(tipA)*half*scale, ty = cy+Math.sin(tipA)*half*scale;
      const tang = tipA+dir*Math.PI/2;
      ctx.setLineDash([]);
      poly(ctx, [tx+Math.cos(tang)*17*scale, ty+Math.sin(tang)*17*scale,
        tx+Math.cos(tipA)*10*scale, ty+Math.sin(tipA)*10*scale,
        tx-Math.cos(tipA)*10*scale, ty-Math.sin(tipA)*10*scale],
        s.aligned ? '#7dff9a' : '#ffb04d');
      ctx.setLineDash([8, 7]);
    }
    ctx.restore();
    for (const side of [-1, 1]) { // bank gates: green open, amber swung
      const px = sx(view, scale, bridge.x+side*(half+26));
      line(ctx, px, cy+26*scale, px, cy-44*scale, '#6d4426', 7*scale);
      disc(ctx, px, cy-52*scale, 11*scale, s.aligned ? '#7dff9a' : '#ffb04d',
        'rgba(60,40,0,0.85)', 2.4);
    }
    const hx = Math.cos(s.angle)*half, hy = Math.sin(s.angle)*half;
    drawBridgeDeck(ctx, view, scale, bridge.x-hx, bridge.y-hy,
      bridge.x+hx, bridge.y+hy, true);
    disc(ctx, cx, cy, 34*scale, '#7d7468'); // centre pier and gear housing
    disc(ctx, cx, cy, 20*scale, '#d4a44a');
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(s.angle*3);
    for (let i = 0; i < 8; i++) {
      ctx.save(); ctx.rotate(i/8*6.283);
      rect(ctx, 14*scale, -5*scale, 12*scale, 10*scale, '#8a6428');
      ctx.restore();
    }
    ctx.restore();
    disc(ctx, cx, cy, 7*scale, '#fff7e0');
    if (Math.hypot(state.player.x-bridge.x, state.player.y-bridge.y) < 1150) {
      const word = s.phase < 0.39 ? `OPEN · swings in ${s.change}s`
        : s.phase < 0.5 ? `SWINGING AWAY · back in ${s.wait}s`
        : s.phase < 0.89 ? `SWUNG AWAY · back in ${s.wait}s`
        : `SWINGING BACK · open in ${s.wait}s`;
      namePlate(ctx, `⟳ ${bridge.name} · ${word}`, cx, cy-162*scale, scale,
        s.aligned ? 'rgba(20,70,40,0.88)' : 'rgba(90,45,10,0.9)', '#fff7e0', 16);
    }
  }
}
