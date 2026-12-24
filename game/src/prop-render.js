// Building and prop renderer: houses, pines, palms, cacti, crystals,
// mushrooms, stalls, lamps and signposts.

import { districtById } from './world-data.js';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x+r, y);
  ctx.arcTo(x+w, y, x+w, y+h, r);
  ctx.arcTo(x+w, y+h, x, y+h, r);
  ctx.arcTo(x, y+h, x, y, r);
  ctx.arcTo(x, y, x+w, y, r);
  ctx.closePath();
}

export function softShadow(ctx, x, y, rx, ry) {
  oval(ctx, x+rx*0.35, y+ry*0.3, rx, ry, 'rgba(30,40,30,0.28)');
}

// Shared canvas primitives, so every renderer states shapes, not boilerplate.
export function disc(ctx, x, y, r, fill, stroke, width = 2.4) {
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29); ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
}
export function oval(ctx, x, y, rx, ry, fill, rot = 0, a0 = 0, a1 = 6.29) {
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, a0, a1); ctx.fill();
}
export function rect(ctx, x, y, w, h, fill) { ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); }
export function line(ctx, x1, y1, x2, y2, color, width) {
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}
export function poly(ctx, pts, fill, stroke, width = 2.4) {
  ctx.fillStyle = fill; ctx.beginPath(); ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i+1]);
  ctx.closePath(); ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
}

// Name plates queue up and flush on top of the world, so a house south of a
// landmark can never hide its label. Plates clamp to the screen, shift to
// dodge each other, and small plates yield when the spot is crowded.
const labelQueue = [];
export function namePlate(ctx, text, cx, top, s, bg = 'rgba(38,28,18,0.72)',
  fg = '#ffeec2', size = 15, badge = null) {
  ctx.font = `700 ${Math.round(size*s)}px Georgia, serif`;
  const w = ctx.measureText(text).width + 20;
  labelQueue.push({ text, cx, top, s, bg, fg, size, w, h: 26*s, badge });
  return w;
}
export function flushLabels(ctx) {
  const placed = [];
  labelQueue.sort((a, b) => b.size - a.size); // landmarks first, townsfolk yield
  for (const l of labelQueue) {
    if (l.cx < -10 || l.cx > 1290 || l.top < -40 || l.top > 726) continue;
    const cx = Math.max(l.w/2+6, Math.min(1274-l.w/2, l.cx));
    const top = Math.max(6, Math.min(714-l.h, l.top));
    for (const dy of [0,-1,1,-2,2,-3,3]) {
      const y = top + dy*(l.h+5);
      if (y < 6 || y+l.h > 714) continue;
      const box = { x: cx-l.w/2, y, w: l.w, h: l.h };
      if (placed.some((p) => box.x < p.x+p.w+4 && box.x+box.w+4 > p.x
        && box.y < p.y+p.h+3 && box.y+box.h+3 > p.y)) continue;
      placed.push(box);
      ctx.font = `700 ${Math.round(l.size*l.s)}px Georgia, serif`;
      ctx.textAlign = 'center'; ctx.fillStyle = l.bg;
      roundRect(ctx, box.x, y, l.w, l.h, 8*l.s); ctx.fill();
      ctx.strokeStyle = 'rgba(255,238,194,0.45)'; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.fillStyle = l.fg; ctx.fillText(l.text, cx, y+18*l.s);
      if (l.badge) { // quest marker rides the placed plate, not the raw spot
        const bx = box.x+box.w+4*l.s, by = y+13*l.s+l.badge.dy;
        disc(ctx, bx, by, 11*l.s, l.badge.color, 'rgba(80,55,0,0.8)', 2);
        ctx.fillStyle = '#4a3620';
        ctx.font = `900 ${Math.round(16*l.s)}px Georgia, serif`;
        ctx.fillText('!', bx, by+6*l.s);
      }
      break;
    }
  }
  labelQueue.length = 0;
}

export function drawBuilding(ctx, state, view, scale, b) {
  const x = (b.x-view.x0)*scale, y = (b.y-view.y0)*scale;
  const w = b.w*scale, h = b.h*scale, tall = b.tall*scale, s = scale;
  softShadow(ctx, x, y+h*0.3, w*0.62, h*0.4);
  rect(ctx, x-w/2, y-tall, w, h+tall*0.4, b.wall);
  rect(ctx, x+w*0.18, y-tall, w*0.32, h+tall*0.4, 'rgba(120,90,60,0.22)');
  ctx.strokeStyle = 'rgba(90,64,40,0.55)'; ctx.lineWidth = 2;
  ctx.strokeRect(x-w/2, y-tall, w, h+tall*0.4);
  poly(ctx, [x-w*0.62,y-tall, x,y-tall-h*0.72, x+w*0.62,y-tall,
    x+w*0.46,y-tall+h*0.2, x-w*0.46,y-tall+h*0.2], b.roof, 'rgba(60,36,22,0.6)');
  poly(ctx, [x-w*0.62,y-tall, x,y-tall-h*0.72, x,y-tall+h*0.2,
    x-w*0.46,y-tall+h*0.2], 'rgba(255,255,255,0.18)');
  rect(ctx, x-9*s, y+h*0.4-30*s, 18*s, 30*s, '#6d4a2e');
  for (const side of [-1, 1]) {
    const wx = x+side*w*0.3-8*s;
    rect(ctx, wx, y-tall*0.45, 16*s, 18*s, state.lampGlow > 0.3 ? '#ffd97a' : '#9fc4d4');
    ctx.strokeStyle = 'rgba(90,64,40,0.7)'; ctx.lineWidth = 1.6;
    ctx.strokeRect(wx, y-tall*0.45, 16*s, 18*s);
  }
  if (b.chimney) {
    rect(ctx, x+w*0.26, y-tall-h*0.78, 13*s, 24*s, '#9a8a7a');
    for (let i = 0; i < 3; i++) {
      const puff = (state.clock.elapsed*0.35 + b.tone + i/3) % 1;
      disc(ctx, x+w*0.26+(7+puff*16)*s, y-tall-h*0.82-puff*34*s,
        (5+puff*8)*s, 'rgba(255,255,255,0.55)');
    }
  }
  if (b.awning) {
    poly(ctx, [x-w*0.42,y+h*0.08, x+w*0.42,y+h*0.08,
      x+w*0.34,y+h*0.3, x-w*0.34,y+h*0.3], b.tone < 0.5 ? '#c9553e' : '#2e7d86');
    for (let i = -2; i <= 2; i++)
      rect(ctx, x+i*w*0.17-3*s, y+h*0.08, 6*s, h*0.2, 'rgba(255,255,255,0.75)');
  }
}

export function drawProp(ctx, state, view, scale, prop) {
  const x = (prop.x-view.x0)*scale, y = (prop.y-view.y0)*scale;
  const s = prop.s*scale;
  const d = prop.d || districtById(prop.district);
  const sway = Math.sin(state.clock.elapsed*1.4 + prop.x*0.01)*2.2*scale*state.clock.windStrength;
  switch (prop.kind) {
    case 'pine': {
      softShadow(ctx, x, y, 26*s, 10*s);
      rect(ctx, x-4*s, y-18*s, 8*s, 20*s, '#6d4a2e');
      for (let i = 0; i < 3; i++) {
        const w = (44-i*10)*s, top = y-(34+i*26)*s;
        poly(ctx, [x-w/2+sway*i*0.4,top+34*s, x+sway*(i+1)*0.5,top,
          x+w/2+sway*i*0.4,top+34*s], i%2 ? d.treeAlt : d.tree);
      }
      break;
    }
    case 'oak': case 'palm': {
      softShadow(ctx, x, y, 34*s, 12*s);
      ctx.strokeStyle = '#6d4a2e'; ctx.lineWidth = 9*s; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x+sway, y-34*s, x+sway*1.6, y-56*s); ctx.stroke();
      if (prop.kind === 'palm') {
        ctx.strokeStyle = d.tree; ctx.lineWidth = 6*s;
        for (let i = 0; i < 6; i++) {
          const a = i/6*6.283 + prop.rot, tx = x+sway*1.6, ty = y-56*s;
          ctx.beginPath(); ctx.moveTo(tx, ty);
          ctx.quadraticCurveTo(tx+Math.cos(a)*34*s, ty+Math.sin(a)*16*s-14*s,
            tx+Math.cos(a)*52*s, ty+Math.sin(a)*30*s+8*s);
          ctx.stroke();
        }
      } else {
        for (const [ox, oy, r] of [[-26,-62,30],[24,-66,32],[0,-88,36],[-8,-48,28]])
          disc(ctx, x+ox*s+sway, y+oy*s, r*s, (ox+oy)%3 ? d.tree : d.treeAlt);
        disc(ctx, x-12*s+sway, y-92*s, 18*s, 'rgba(255,255,220,0.22)');
      }
      break;
    }
    case 'bush': case 'flowers': {
      oval(ctx, x, y-10*s, 24*s, 15*s, d.treeAlt);
      oval(ctx, x-12*s, y-16*s, 15*s, 11*s, d.tree);
      if (prop.kind === 'flowers') {
        const cols = ['#ff8fb2','#ffd94d','#ffffff','#c39aff'];
        for (let i = 0; i < 7; i++)
          disc(ctx, x+Math.sin(i*2.4+prop.rot)*18*s,
            y-12*s+Math.cos(i*1.7)*8*s, 3.6*s, cols[i%4]);
      }
      break;
    }
    case 'rock': case 'mesaButte': case 'bones': case 'shells':
    case 'iceShard': case 'standingStone': {
      softShadow(ctx, x, y, 28*s, 10*s);
      const fill = prop.kind === 'iceShard' ? '#cfe9f4' : prop.kind === 'mesaButte' ? '#c98a5a'
        : prop.kind === 'bones' || prop.kind === 'shells' ? '#f2ead8' : '#8d9299';
      poly(ctx, [x-26*s,y, x-14*s,y-30*s, x+8*s,y-40*s, x+26*s,y-16*s, x+22*s,y], fill);
      poly(ctx, [x-14*s,y-30*s, x+8*s,y-40*s, x+4*s,y-8*s, x-8*s,y-6*s],
        'rgba(255,255,255,0.35)');
      break;
    }
    case 'cactus': {
      softShadow(ctx, x, y, 20*s, 8*s);
      line(ctx, x, y, x, y-58*s, '#4c8a4f', 15*s);
      ctx.strokeStyle = '#4c8a4f'; ctx.lineWidth = 10*s;
      for (const side of [-1, 1]) {
        const ay = y-(side < 0 ? 34 : 42)*s;
        ctx.beginPath(); ctx.moveTo(x, ay); ctx.lineTo(x+side*20*s, ay);
        ctx.lineTo(x+side*20*s, ay-18*s); ctx.stroke();
      }
      disc(ctx, x, y-62*s, 6*s, '#ff8fb2');
      break;
    }
    case 'mushroom': {
      softShadow(ctx, x, y, 24*s, 9*s);
      rect(ctx, x-7*s, y-26*s, 14*s, 26*s, '#f3e5cf');
      oval(ctx, x, y-28*s, 30*s, 17*s,
        prop.district === 'amethyst' ? '#8a5fc0' : '#c9553e', 0, Math.PI, 0);
      for (const [ox, oy] of [[-14,-36],[8,-42],[18,-30]])
        disc(ctx, x+ox*s, y+oy*s, 4.5*s, 'rgba(255,255,255,0.85)');
      break;
    }
    case 'crystal': {
      softShadow(ctx, x, y, 26*s, 10*s);
      for (const [ox, hgt, w] of [[-16,52,15],[2,78,19],[18,44,13]]) {
        // Flat two-tone facets instead of a gradient per shard (frame budget).
        poly(ctx, [x+(ox-w/2)*s,y, x+ox*s,y-hgt*s, x+(ox+w/2)*s,y],
          '#9a6fd0', 'rgba(255,255,255,0.6)', 1.6);
        poly(ctx, [x+(ox-w/2)*s,y, x+ox*s,y-hgt*s, x+ox*s,y], '#d9c2ff');
      }
      break;
    }
    case 'stall': {
      softShadow(ctx, x, y+8*s, 42*s, 14*s);
      rect(ctx, x-38*s, y-16*s, 76*s, 26*s, '#a8763e');
      poly(ctx, [x-48*s,y-34*s, x,y-62*s, x+48*s,y-34*s, x+38*s,y-18*s, x-38*s,y-18*s],
        ['#c9553e','#2e7d86','#e0a33c','#7d4fc0'][Math.floor(prop.tone*4)]);
      for (let i = -2; i <= 2; i++)
        rect(ctx, x+i*17*s-4*s, y-44*s, 8*s, 24*s, 'rgba(255,255,255,0.8)');
      const goods = ['#ff8a5c','#8fd45c','#ffd94d','#ff8fb2'];
      for (let i = 0; i < 6; i++)
        disc(ctx, x-28*s+i*11*s, y-20*s, 6*s, goods[i%4]);
      break;
    }
    case 'lamp': {
      line(ctx, x, y, x, y-54*s, '#4a4038', 5*s);
      if (state.lampGlow > 0.15) {
        const grad = ctx.createRadialGradient(x, y-60*s, 2, x, y-60*s, 62*s);
        grad.addColorStop(0, `rgba(255,214,120,${0.55*state.lampGlow})`);
        grad.addColorStop(1, 'rgba(255,214,120,0)');
        disc(ctx, x, y-60*s, 62*s, grad);
      }
      disc(ctx, x, y-60*s, 9*s, state.lampGlow > 0.15 ? '#ffd97a' : '#cfd8dc', '#4a4038');
      break;
    }
    case 'signpost': {
      line(ctx, x, y, x, y-56*s, '#6d4a2e', 6*s);
      ctx.fillStyle = '#a8763e';
      for (const [dy, rot, dx] of [[-50,-0.12,-4],[-32,0.1,-40]]) {
        ctx.save(); ctx.translate(x, y+dy*s); ctx.rotate(rot);
        ctx.fillRect(dx*s, -8*s, 44*s, 15*s); ctx.restore();
      }
      disc(ctx, x, y-60*s, 7*s, '#d4a44a');
      break;
    }
    default: break;
  }
}
