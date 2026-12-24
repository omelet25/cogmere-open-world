// Townsfolk and animals: twenty named NPCs plus deer, goats, sheep, crabs
// and foxes, wandering seeded paths near home; cogs wait by the landmarks.

import { NPC_DEFS, ANIMAL_DEFS, COG_SPOTS, dist2 } from './world-data.js';
import { makeRng } from './scatter.js';

export function makeNpcs(seed = 991) {
  const rng = makeRng(seed);
  return NPC_DEFS.map((def, i) => ({
    ...def, homeX:def.x, homeY:def.y, tx:def.x, ty:def.y,
    angle:rng()*Math.PI*2, phase:rng()*10, wait:rng()*4,
    speed:21+rng()*13, index:i, talking:0,
  }));
}

export function makeAnimals(seed = 517) {
  const rng = makeRng(seed);
  return ANIMAL_DEFS.map((def) => ({
    ...def, homeX:def.x, homeY:def.y, tx:def.x, ty:def.y,
    angle:rng()*Math.PI*2, phase:rng()*10, wait:rng()*5, speed:16+rng()*18,
  }));
}

export function makeCogs() {
  return COG_SPOTS.map(([x, y], i) => ({ id:i, x, y, taken:false, phase:i*0.7 }));
}

function wander(actor, dt, rng, radius) {
  actor.phase += dt*6;
  if (actor.wait > 0) { actor.wait -= dt; return; }
  const dx = actor.tx-actor.x, dy = actor.ty-actor.y;
  const d = Math.hypot(dx, dy);
  if (d < 14) {
    actor.wait = 1.5+rng()*4.5;
    const ang = rng()*Math.PI*2, rad = rng()*radius;
    actor.tx = actor.homeX+Math.cos(ang)*rad;
    actor.ty = actor.homeY+Math.sin(ang)*rad*0.75;
    return;
  }
  actor.angle = Math.atan2(dy, dx);
  actor.x += dx/d*actor.speed*dt;
  actor.y += dy/d*actor.speed*dt;
}

export function updateNpcs(state, dt) {
  const rng = state.npcRng;
  for (const npc of state.npcs) {
    if (npc.talking > 0) { npc.talking -= dt; continue; }
    const near = dist2(npc.x, npc.y, state.player.x, state.player.y) < 130**2;
    if (near && state.player.mode === 'foot') { // face a nearby player
      npc.angle = Math.atan2(state.player.y-npc.y, state.player.x-npc.x);
      continue;
    }
    wander(npc, dt, rng, 210);
  }
  for (const animal of state.animals) {
    const near = dist2(animal.x, animal.y, state.player.x, state.player.y) < 150**2;
    if (near && animal.kind !== 'crab') { // skittish animals trot away
      const dx = animal.x-state.player.x, dy = animal.y-state.player.y;
      const d = Math.hypot(dx, dy) || 1;
      animal.angle = Math.atan2(dy, dx);
      animal.x += dx/d*animal.speed*2.1*dt;
      animal.y += dy/d*animal.speed*2.1*dt;
      animal.phase += dt*11;
      continue;
    }
    wander(animal, dt, rng, 260);
  }
}

export function collectCogs(state) {
  const p = state.player;
  let got = 0;
  for (const cog of state.cogsList) {
    if (cog.taken) continue;
    if (dist2(cog.x, cog.y, p.x, p.y) < 62**2 && p.mode !== 'glider') {
      cog.taken = true; state.cogs++; got++;
      state.events.push('cog');
      state.floaters.push({ x:cog.x, y:cog.y-40, text:'+1 brass cog', timer:1.6, color:'#ffd94d' });
    }
  }
  return got;
}

export function nearestNpc(state, maxDist = 120) {
  let best = null, bestD = maxDist*maxDist;
  for (const npc of state.npcs) {
    const d = dist2(npc.x, npc.y, state.player.x, state.player.y);
    if (d < bestD) { bestD = d; best = npc; }
  }
  return best;
}
