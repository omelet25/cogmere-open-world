// Player movement and vehicles: weighted walking, sprint, glide, sail-cart,
// skiff and ring tram. Water and gorge block feet; bridges and boats cross.

import { WORLD, FIXED_BRIDGES, SWING_BRIDGES, TRAM, clamp, dist2 } from './world-data.js';
import { isWater, isGorge, roadDist, segDist } from './scatter.js';
import { swingBridgeState, easeInOut } from './route-planner.js';
import { windVector } from './clock-weather.js';

// Paces per second: the 7,115-pace east-west road takes about 3.1 minutes
// on foot, about 67 seconds by sail-cart on the road.
export const SPEEDS = { walk:38, sprint:76, cartRoad:106, cartOffroad:68, boat:92, glider:136 };

export function makePlayer(x = 3400, y = 2680) {
  return { x, y, vx:0, vy:0, angle:-Math.PI/2, facing:1, mode:'foot',
    vehicleId:null, z:0, vz:0, stamina:100, walkPhase:0, stepTimer:0,
    districtId:'wheat', speed:0 };
}

export function bridgeAt(state, x, y) {
  for (const b of FIXED_BRIDGES)
    if (segDist(x, y, b.x1, b.y1, b.x2, b.y2) < 40)
      return { name:b.name, swing:false };
  for (const b of SWING_BRIDGES) {
    const s = swingBridgeState(b, state.clock.elapsed);
    const hx = Math.cos(s.angle)*b.span/2, hy = Math.sin(s.angle)*b.span/2;
    if (segDist(x, y, b.x-hx, b.y-hy, b.x+hx, b.y+hy) < 42)
      return { name:b.name, swing:true, aligned:s.aligned, bridge:b, state:s };
  }
  return null;
}

export function blockedAt(state, x, y, mode) {
  if (x < 70 || y < 70 || x > WORLD.width-70 || y > WORLD.height-70) return true;
  if (mode === 'glider' || mode === 'tram') return false;
  const onBridge = bridgeAt(state, x, y);
  if (mode === 'boat') return !isWater(x, y) && !onBridge;
  if ((isWater(x, y) || isGorge(x, y)) && !onBridge) return true;
  for (const b of state.scatter.buildings)
    if (dist2(x, y, b.x, b.y) < (b.w*0.40)**2) return true;
  for (const lm of state.landmarks)
    if (dist2(x, y, lm.x, lm.y) < (lm.r*0.42)**2) return true;
  return false;
}

function tryMove(state, p, nx, ny, mode) {
  if (!blockedAt(state, nx, ny, mode)) { p.x = nx; p.y = ny; return true; }
  if (!blockedAt(state, nx, p.y, mode)) { p.x = nx; p.vy *= 0.4; return true; }
  if (!blockedAt(state, p.x, ny, mode)) { p.y = ny; p.vx *= 0.4; return true; }
  p.vx *= 0.35; p.vy *= 0.35;
  return false;
}

export function tramState(clock) {
  const cycle = 80, leg = cycle/4, travel = 13;
  const t = clock.elapsed % cycle;
  const legIndex = Math.floor(t/leg), lt = t - legIndex*leg;
  const k = lt < travel ? easeInOut(lt/travel) : 1;
  const angle = -Math.PI/2 + (legIndex+k)*(Math.PI/2);
  return { x:TRAM.cx+Math.cos(angle)*TRAM.radius,
    y:TRAM.cy+Math.sin(angle)*TRAM.radius, angle, heading:angle+Math.PI/2,
    dwelling:lt >= travel, station:TRAM.stations[(legIndex+1)%4] };
}

export function updatePlayer(state, move, dt, opts) {
  const p = state.player, wind = windVector(state.clock);
  const standing = bridgeAt(state, p.x, p.y); // a swinging deck carries you
  if (standing && standing.swing && p.mode === 'foot') {
    const delta = standing.state.angle
      - (state.bridgeAngles[standing.bridge.id] ?? standing.state.angle);
    if (delta !== 0) {
      const dx = p.x-standing.bridge.x, dy = p.y-standing.bridge.y;
      const cos = Math.cos(delta), sin = Math.sin(delta);
      p.x = standing.bridge.x + dx*cos - dy*sin;
      p.y = standing.bridge.y + dx*sin + dy*cos;
    }
  }
  for (const b of SWING_BRIDGES)
    state.bridgeAngles[b.id] = swingBridgeState(b, state.clock.elapsed).angle;
  if (p.mode === 'tram') {
    const tram = tramState(state.clock);
    p.x = tram.x; p.y = tram.y; p.angle = tram.heading;
    p.speed = tram.dwelling ? 0 : 62;
    p.vx = Math.cos(tram.heading)*p.speed;
    p.vy = Math.sin(tram.heading)*p.speed;
    return;
  }
  const vehicle = p.vehicleId ? state.vehicles.find((v) => v.id === p.vehicleId) : null;
  let maxSpeed = SPEEDS.walk, accel = 340, drag = 6.5;
  if (p.mode === 'foot') {
    const sprinting = opts.sprint && p.stamina > 1 && (move.x || move.y);
    maxSpeed = sprinting ? SPEEDS.sprint : SPEEDS.walk;
    p.stamina = sprinting ? Math.max(0, p.stamina-dt*16)
      : Math.min(100, p.stamina+dt*13);
    if (opts.hop && p.z <= 0) { p.vz = 235; p.z = 1; state.events.push('hop'); }
  } else if (p.mode === 'cart') {
    const tailwind = wind.x*Math.cos(p.angle) + wind.y*Math.sin(p.angle);
    maxSpeed = (roadDist(p.x, p.y) < 52 ? SPEEDS.cartRoad : SPEEDS.cartOffroad)
      * (1+tailwind*0.16);
    accel = 235; drag = 1.15;
  } else if (p.mode === 'boat') {
    maxSpeed = SPEEDS.boat; accel = 175; drag = 0.9;
  } else if (p.mode === 'glider') {
    maxSpeed = SPEEDS.glider
      * (1+(wind.x*Math.cos(p.angle)+wind.y*Math.sin(p.angle))*0.2);
    accel = 210; drag = 1.4;
    p.stamina = Math.max(0, p.stamina-dt*13);
  }
  if (move.x || move.y) {
    let diff = Math.atan2(move.y, move.x) - p.angle;
    while (diff > Math.PI) diff -= Math.PI*2;
    while (diff < -Math.PI) diff += Math.PI*2;
    const turnRate = p.mode === 'foot' ? 14 : p.mode === 'glider' ? 2.6 : 3.4;
    p.angle += clamp(diff, -turnRate*dt, turnRate*dt);
    p.facing = Math.cos(p.angle) < -0.15 ? -1
      : Math.cos(p.angle) > 0.15 ? 1 : p.facing;
    if (p.mode === 'foot' || p.mode === 'glider') {
      p.vx += move.x*accel*dt; p.vy += move.y*accel*dt;
    } else { // vehicles drive along their heading; steering turns the hull
      p.vx += Math.cos(p.angle)*accel*dt;
      p.vy += Math.sin(p.angle)*accel*dt;
    }
  }
  const dragK = Math.exp(-drag*dt);
  p.vx *= dragK; p.vy *= dragK;
  const speed = Math.hypot(p.vx, p.vy);
  if (speed > maxSpeed) { p.vx *= maxSpeed/speed; p.vy *= maxSpeed/speed; }
  p.speed = Math.hypot(p.vx, p.vy);
  tryMove(state, p, p.x+p.vx*dt, p.y+p.vy*dt, p.mode);
  if (vehicle) {
    vehicle.x = p.x; vehicle.y = p.y;
    vehicle.angle = p.angle; vehicle.speed = p.speed;
  }
  if (p.mode === 'glider') { // hop and glide altitude
    p.z = Math.max(0, p.z - dt*(opts.glide && p.stamina > 0 ? 7 : 30));
    if (p.z <= 0) landGlider(state);
  } else if (p.z > 0) {
    p.vz -= 720*dt; p.z += p.vz*dt;
    if (opts.glide && p.vz < 40 && p.stamina > 5) {
      p.mode = 'glider'; p.z = Math.max(p.z, 46);
      const sp = Math.max(p.speed, 92);
      p.vx = Math.cos(p.angle)*sp; p.vy = Math.sin(p.angle)*sp;
      state.events.push('glide');
    } else if (p.z <= 0) { p.z = 0; p.vz = 0; }
  }
  if (p.mode === 'foot' && p.speed > 8) {
    p.walkPhase += dt*p.speed*0.16;
    p.stepTimer -= dt*p.speed;
    if (p.stepTimer <= 0) { p.stepTimer = 52; state.events.push('step'); }
  }
}

function landGlider(state) {
  const p = state.player;
  p.mode = 'foot'; p.z = 0; p.vz = 0;
  if (isWater(p.x, p.y) || isGorge(p.x, p.y)) {
    // A wet or rocky landing scrambles you to the nearest bank.
    outer: for (let r = 40; r < 520; r += 40) {
      for (let a = 0; a < 12; a++) {
        const x = p.x+Math.cos(a/12*6.283)*r, y = p.y+Math.sin(a/12*6.283)*r;
        if (!blockedAt(state, x, y, 'foot')) { p.x = x; p.y = y; break outer; }
      }
    }
    state.events.push('splash');
  }
}

export function nearestInteractable(state) {
  const p = state.player, options = [];
  if (p.mode === 'tram') {
    const tram = tramState(state.clock);
    return tram.dwelling
      ? { kind:'leaveTram', label:`Leave tram at ${tram.station}`, d:0 } : null;
  }
  if (p.vehicleId) {
    const v = state.vehicles.find((vv) => vv.id === p.vehicleId);
    return { kind:'leaveVehicle', vehicle:v, label:`Leave the ${v.name}`, d:0 };
  }
  for (const npc of state.npcs) {
    const d = Math.hypot(npc.x-p.x, npc.y-p.y);
    if (d < 105) options.push({ kind:'talk', npc, label:`Talk to ${npc.name}, ${npc.role}`, d });
  }
  for (const v of state.vehicles) {
    const d = Math.hypot(v.x-p.x, v.y-p.y);
    if (d < 118) options.push({ kind:'board', vehicle:v, label:`Board the ${v.name}`, d });
  }
  const tram = tramState(state.clock);
  const tramD = Math.hypot(tram.x-p.x, tram.y-p.y);
  if (tram.dwelling && tramD < 150)
    options.push({ kind:'boardTram', label:`Board ring tram at ${tram.station}`, d:tramD });
  options.sort((a, b) => a.d-b.d);
  return options[0] || null;
}

export function boardVehicle(state, vehicle) {
  const p = state.player;
  p.mode = vehicle.kind; p.vehicleId = vehicle.id;
  p.x = vehicle.x; p.y = vehicle.y; p.angle = vehicle.angle; p.vx = 0; p.vy = 0;
  state.events.push('board');
}

export function leaveVehicle(state) {
  const p = state.player;
  const vehicle = state.vehicles.find((v) => v.id === p.vehicleId);
  p.mode = 'foot'; p.vehicleId = null; p.vx = 0; p.vy = 0;
  for (let r = 46; r < 420; r += 34) { // step ashore beside the vehicle
    for (let a = 0; a < 14; a++) {
      const x = p.x+Math.cos(a/14*6.283)*r, y = p.y+Math.sin(a/14*6.283)*r;
      if (!blockedAt(state, x, y, 'foot')) {
        p.x = x; p.y = y; state.events.push('board'); return vehicle;
      }
    }
  }
  state.events.push('board');
  return vehicle;
}
