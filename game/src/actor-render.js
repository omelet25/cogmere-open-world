// Actor renderer: traveller, townsfolk, animals, vehicles, tram and cogs,
// drawn large to read at a glance.
import { tramState } from './player.js';
import { disc, flushLabels, line, namePlate, oval, poly, rect, roundRect, softShadow } from './prop-render.js';
import { drawGear } from './landmark-render.js';

function person(ctx, x, y, s, o) {
  const bob = Math.abs(Math.sin(o.phase))*4*s, swing = Math.sin(o.phase)*10*s;
  softShadow(ctx, x, y+4*s, 20*s, 8*s);
  for (const side of [-1, 1])
    line(ctx, x+side*6*s, y-22*s-bob, x+side*7*s-side*swing, y, '#4a3a2c', 8*s);
  ctx.fillStyle = o.coat;
  ctx.beginPath();
  ctx.moveTo(x-15*s, y-20*s-bob);
  ctx.quadraticCurveTo(x-17*s, y-52*s-bob, x-10*s, y-60*s-bob);
  ctx.lineTo(x+10*s, y-60*s-bob);
  ctx.quadraticCurveTo(x+17*s, y-52*s-bob, x+15*s, y-20*s-bob);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(50,36,24,0.55)'; ctx.lineWidth = 2; ctx.stroke();
  rect(ctx, x-13*s, y-58*s-bob, 7*s, 34*s, 'rgba(255,255,255,0.20)');
  rect(ctx, x-14*s, y-34*s-bob, 28*s, 6*s, '#6d4a2e');
  rect(ctx, x+8*s*o.facing, y-32*s-bob, 13*s, 15*s, '#a8763e');
  for (const side of [-1, 1])
    line(ctx, x+side*13*s, y-54*s-bob,
      x+side*19*s+side*swing*0.7, y-30*s-bob, o.coat, 8*s);
  disc(ctx, x, y-72*s-bob, 13*s, '#f0c8a0', 'rgba(90,60,40,0.5)', 1.8);
  disc(ctx, x+5*s*o.facing, y-73*s-bob, 2.1*s, '#3a2c22');
  if (o.hat === 'wide') {
    oval(ctx, x, y-82*s-bob, 22*s, 7*s, '#e0c078');
    oval(ctx, x, y-87*s-bob, 12*s, 9*s, '#e0c078', 0, Math.PI, 0);
  } else if (o.hat === 'hood') {
    ctx.strokeStyle = o.coat; ctx.lineWidth = 8*s;
    ctx.beginPath(); ctx.arc(x, y-73*s-bob, 15*s, Math.PI*0.95, Math.PI*2.05); ctx.stroke();
  } else {
    oval(ctx, x, y-81*s-bob, 14*s, 9*s, o.hatColor || '#2e7d86', 0, Math.PI, 0);
    rect(ctx, x+(o.facing > 0 ? 6 : -20)*s, y-83*s-bob, 14*s, 4*s,
      o.hatColor || '#2e7d86');
  }
  if (o.scarf) {
    const flutter = Math.sin(o.phase*1.7)*5*s;
    ctx.strokeStyle = o.scarf; ctx.lineWidth = 7*s;
    ctx.beginPath(); ctx.moveTo(x-6*s*o.facing, y-60*s-bob);
    ctx.quadraticCurveTo(x-26*s*o.facing, y-54*s-bob+flutter,
      x-38*s*o.facing, y-42*s-bob+flutter*1.6);
    ctx.stroke();
    rect(ctx, x-11*s, y-64*s-bob, 22*s, 8*s, o.scarf);
  }
  if (o.backpack) {
    ctx.fillStyle = '#7d5a34';
    roundRect(ctx, x-13*s-6*s*o.facing, y-58*s-bob, 15*s, 26*s, 5*s); ctx.fill();
    disc(ctx, x-6*s-6*s*o.facing, y-45*s-bob, 5*s, '#d4a44a');
  }
}

const HERO = { coat:'#2e7d86', hat:'cap', hatColor:'#c9553e', scarf:'#ffd94d', backpack:true };

export function drawPlayer(ctx, state, view, scale) {
  const p = state.player, x = (p.x-view.x0)*scale, y = (p.y-view.y0)*scale;
  const lift = p.z*scale*0.9;
  if (p.mode === 'glider') {
    softShadow(ctx, x+26*scale, y+18*scale, 44*scale, 15*scale);
    ctx.save(); ctx.translate(x, y-lift);
    ctx.rotate(Math.sin(state.clock.elapsed*2.2)*0.06);
    const grad = ctx.createLinearGradient(-95*scale, 0, 95*scale, 0);
    grad.addColorStop(0, '#c9553e'); grad.addColorStop(0.5, '#f0a35c');
    grad.addColorStop(1, '#c9553e');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-98*scale, 6*scale);
    ctx.quadraticCurveTo(-40*scale, -34*scale, 0, -26*scale);
    ctx.quadraticCurveTo(40*scale, -34*scale, 98*scale, 6*scale);
    ctx.quadraticCurveTo(40*scale, -2*scale, 0, 4*scale);
    ctx.quadraticCurveTo(-40*scale, -2*scale, -98*scale, 6*scale);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(110,50,30,0.7)'; ctx.lineWidth = 2.6; ctx.stroke();
    for (const side of [-1, 1])
      line(ctx, side*52*scale, -12*scale, 0, 26*scale, '#6d4a2e', 3*scale);
    ctx.restore();
    person(ctx, x, y-lift+52*scale, scale*0.92,
      { ...HERO, facing:p.facing, phase:state.clock.elapsed*3 });
    return;
  }
  if (p.vehicleId || p.mode === 'tram') return;
  person(ctx, x, y-lift, scale, { ...HERO, facing:p.facing, phase:p.walkPhase });
  namePlate(ctx, 'You · Gear-Mender', x, y-lift-122*scale, scale,
    'rgba(20,60,66,0.78)', '#d8fbff');
}

export function drawNpc(ctx, state, view, scale, npc) {
  const x = (npc.x-view.x0)*scale, y = (npc.y-view.y0)*scale;
  person(ctx, x, y, scale*0.94, {
    coat:npc.coat, hat:npc.hat, facing:Math.cos(npc.angle) < 0 ? -1 : 1,
    phase:npc.wait <= 0 ? npc.phase : npc.phase*0.15,
  });
  if (Math.hypot(state.player.x-npc.x, state.player.y-npc.y) >= 760) return;
  const isMain = state.mainGiver === npc.name;
  const badge = isMain || (state.sideTaskFor && state.sideTaskFor(npc.name))
    ? { color:isMain ? '#ffd94d' : '#8fd4ff',
        dy:Math.sin(state.clock.elapsed*3.4 + npc.index)*5*scale }
    : null;
  namePlate(ctx, npc.name, x, y-118*scale, scale,
    'rgba(38,28,18,0.70)', '#ffeec2', 14.5, badge);
}

export function drawAnimal(ctx, state, view, scale, animal) {
  const x = (animal.x-view.x0)*scale, y = (animal.y-view.y0)*scale, s = scale*0.85;
  const facing = Math.cos(animal.angle) < 0 ? -1 : 1;
  const hop = Math.abs(Math.sin(animal.phase))*5*s;
  softShadow(ctx, x, y+3*s, 24*s, 8*s);
  ctx.save(); ctx.translate(x, y-hop); ctx.scale(facing, 1);
  if (animal.kind === 'crab') {
    oval(ctx, 0, -10*s, 20*s, 12*s, '#e06a4a');
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++)
        line(ctx, side*14*s, -6*s, side*(28+i*4)*s, (2+i*3)*s, '#c9553e', 4*s);
      disc(ctx, side*24*s, -20*s, 9*s, '#e06a4a');
      disc(ctx, side*6*s, -24*s, 2.6*s, '#3a2c22');
    }
    ctx.restore(); return;
  }
  const body = { deer:'#b98a5e', goat:'#e8e2d4', sheep:'#f7f2e4', fox:'#e08a4a' }[animal.kind];
  const swing = Math.sin(animal.phase)*7;
  for (const [ox, ph] of [[-14,swing],[-8,-swing],[12,-swing],[18,swing]])
    line(ctx, ox*s, -16*s, (ox+ph*0.6)*s, 0, '#6d5a44', 5*s);
  oval(ctx, 0, -26*s, 27*s, 17*s, body);
  if (animal.kind === 'sheep')
    for (const [ox, oy] of [[-14,-34],[2,-40],[16,-33]])
      disc(ctx, ox*s, oy*s, 13*s, '#fffaf0');
  line(ctx, 20*s, -32*s, 34*s, -46*s, body, 11*s);
  oval(ctx, 40*s, -48*s, 13*s, 9*s, body, 0.4);
  disc(ctx, 44*s, -51*s, 2.4*s, '#3a2c22');
  if (animal.kind === 'deer') {
    ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 3.4*s;
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(34*s, -54*s);
      ctx.quadraticCurveTo((30+side*8)*s, -74*s, (24+side*14)*s, -86*s); ctx.stroke();
    }
    for (const [ox, oy] of [[-10,-30],[6,-25]])
      disc(ctx, ox*s, oy*s, 3.4*s, 'rgba(255,255,255,0.75)');
  }
  if (animal.kind === 'fox') {
    ctx.fillStyle = '#e08a4a';
    ctx.beginPath();
    ctx.moveTo(-24*s, -30*s);
    ctx.quadraticCurveTo(-52*s, -44*s, -58*s, -20*s);
    ctx.quadraticCurveTo(-40*s, -12*s, -24*s, -18*s); ctx.closePath(); ctx.fill();
    disc(ctx, -54*s, -24*s, 8*s, '#fff4e0');
  }
  ctx.restore();
}

// Mast, billowing sail and pennant, shared by the sail-cart and the skiff.
function drawSail(ctx, state, s, mastX, top, foot, billow, sailTop, sailFoot, flag) {
  line(ctx, mastX*s, 0, mastX*s, top*s, '#6d4a2e', 6*s);
  const grad = ctx.createLinearGradient(mastX*s, top*s, mastX*s, foot*s);
  grad.addColorStop(0, sailTop); grad.addColorStop(1, sailFoot);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(mastX*s, top*s);
  ctx.quadraticCurveTo((mastX+billow)*s, (top+foot)/2*s, (mastX+40)*s, foot*s);
  ctx.lineTo(mastX*s, foot*s); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(120,95,60,0.8)'; ctx.lineWidth = 2.6; ctx.stroke();
  poly(ctx, [mastX*s,top*s, (mastX+34)*s,(top+8)*s, mastX*s,(top+18)*s], flag);
}

export function drawVehicle(ctx, state, view, scale, vehicle) {
  const x = (vehicle.x-view.x0)*scale, y = (vehicle.y-view.y0)*scale, s = scale;
  const driven = state.player.vehicleId === vehicle.id;
  ctx.save(); ctx.translate(x, y); ctx.rotate(vehicle.angle);
  if (vehicle.kind === 'cart') {
    softShadow(ctx, 6*s, 14*s, 62*s, 24*s);
    for (const [ox, oy] of [[-38,-30],[38,-30],[-38,30],[38,30]]) {
      ctx.save(); ctx.translate(ox*s, oy*s);
      ctx.rotate(state.clock.elapsed*(vehicle.speed || 0)*0.05);
      ctx.strokeStyle = '#5d3d24'; ctx.lineWidth = 6*s;
      ctx.beginPath(); ctx.arc(0, 0, 17*s, 0, 6.29); ctx.stroke();
      ctx.lineWidth = 3.4*s;
      for (let i = 0; i < 4; i++) {
        ctx.save(); ctx.rotate(i*Math.PI/4);
        ctx.beginPath(); ctx.moveTo(-16*s, 0); ctx.lineTo(16*s, 0);
        ctx.stroke(); ctx.restore();
      }
      ctx.restore();
    }
    ctx.fillStyle = '#a8763e';
    roundRect(ctx, -56*s, -34*s, 112*s, 68*s, 12*s); ctx.fill();
    ctx.strokeStyle = '#6d4a2e'; ctx.lineWidth = 3.4*s; ctx.stroke();
    ctx.fillStyle = '#c98f52';
    roundRect(ctx, -48*s, -27*s, 96*s, 54*s, 9*s); ctx.fill();
    rect(ctx, -48*s, -27*s, 34*s, 54*s, '#8a643c');
    drawGear(ctx, -31*s, 0, 15*s, state.clock.elapsed*0.8, '#d4a44a', 8);
    drawSail(ctx, state, s, 6, -118, -14, 16 + state.clock.windStrength*26,
      '#fff7e0', '#f0d9a8', '#c9553e');
    disc(ctx, 58*s, 0, 8*s, state.lampGlow > 0.2 ? '#ffd97a' : '#cfd8dc', '#6d4a2e');
  } else {
    softShadow(ctx, 4*s, 12*s, 66*s, 24*s);
    if ((vehicle.speed || 0) > 12) {
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 4*s;
      for (const side of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(-52*s, side*12*s);
        ctx.quadraticCurveTo(-96*s, side*30*s, -140*s, side*44*s); ctx.stroke();
      }
    }
    poly(ctx, [-62*s,-24*s, 38*s,-26*s, 72*s,0, 38*s,26*s, -62*s,24*s, -76*s,0],
      '#7d4a2e', '#4a2e1a', 3.4*s);
    poly(ctx, [-52*s,-17*s, 34*s,-18*s, 58*s,0, 34*s,18*s, -52*s,17*s], '#c98f52');
    drawSail(ctx, state, s, 2, -112, -12, 36, '#e8fbff', '#a8dcec', '#2e7d86');
  }
  ctx.restore();
  if (driven) {
    person(ctx, x, y-6*scale, scale*0.9, {
      ...HERO, facing:Math.cos(vehicle.angle) < 0 ? -1 : 1,
      phase:state.clock.elapsed*2,
    });
  } else {
    namePlate(ctx, vehicle.name, x, y-148*scale, scale,
      'rgba(38,28,18,0.66)', '#ffeec2', 14);
  }
}

export function drawTram(ctx, state, view, scale) {
  const tram = tramState(state.clock);
  const x = (tram.x-view.x0)*scale, y = (tram.y-view.y0)*scale, s = scale;
  if (x < -220 || x > 1500 || y < -220 || y > 940) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(tram.heading);
  softShadow(ctx, 8*s, 18*s, 92*s, 34*s);
  for (const offset of [-58, 58]) {
    ctx.save(); ctx.translate(offset*s, 0);
    ctx.fillStyle = '#2e7d86';
    roundRect(ctx, -52*s, -36*s, 104*s, 72*s, 16*s); ctx.fill();
    ctx.strokeStyle = '#1d5258'; ctx.lineWidth = 3.4*s; ctx.stroke();
    ctx.fillStyle = '#c9553e';
    roundRect(ctx, -52*s, -36*s, 104*s, 20*s, 10*s); ctx.fill();
    ctx.fillStyle = state.lampGlow > 0.25 ? '#ffd97a' : '#cfe9f4';
    for (const ox of [-34,-12,12,34]) {
      roundRect(ctx, (ox-9)*s, -8*s, 18*s, 26*s, 5*s); ctx.fill();
    }
    for (const [ox, oy] of [[-36,-34],[36,-34],[-36,34],[36,34]])
      disc(ctx, ox*s, oy*s, 11*s, '#4a4038');
    ctx.restore();
  }
  drawGear(ctx, 0, 0, 17*s, state.clock.elapsed*1.6, '#d4a44a', 9);
  ctx.restore();
  if (state.player.mode === 'tram') {
    person(ctx, x, y-10*scale, scale*0.9, {
      ...HERO, facing:Math.cos(tram.heading) < 0 ? -1 : 1,
      phase:state.clock.elapsed*2,
    });
  }
  namePlate(ctx, tram.dwelling ? `Ring Tram · ${tram.station}` : 'Ring Tram',
    x, y-96*scale, scale, 'rgba(20,60,66,0.74)', '#d8fbff', 14.5);
}

export function drawCog(ctx, state, view, scale, cog) {
  if (cog.taken) return;
  const x = (cog.x-view.x0)*scale;
  const y = (cog.y-view.y0)*scale + Math.sin(state.clock.elapsed*2.6 + cog.phase)*6*scale;
  const glow = ctx.createRadialGradient(x, y-18*scale, 2, x, y-18*scale, 44*scale);
  glow.addColorStop(0, 'rgba(255,217,77,0.55)');
  glow.addColorStop(1, 'rgba(255,217,77,0)');
  disc(ctx, x, y-18*scale, 44*scale, glow);
  drawGear(ctx, x, y-18*scale, 17*scale, state.clock.elapsed*1.4 + cog.phase, '#ffd94d', 8);
}

export function drawFloaters(ctx, state, view, scale) {
  flushLabels(ctx); // every queued name plate lands on top of the world
  ctx.textAlign = 'center';
  for (const f of state.floaters) {
    const x = (f.x-view.x0)*scale;
    const y = (f.y-view.y0)*scale - (1.6-f.timer)*34*scale;
    ctx.globalAlpha = Math.min(1, f.timer);
    ctx.font = `900 ${Math.round(19*scale)}px Georgia, serif`;
    ctx.strokeStyle = 'rgba(60,40,0,0.85)'; ctx.lineWidth = 4;
    ctx.strokeText(f.text, x, y);
    ctx.fillStyle = f.color || '#ffd94d'; ctx.fillText(f.text, x, y);
  }
  ctx.globalAlpha = 1;
}
