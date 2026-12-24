// Cogmere main: fixed-seed world, fixed-step simulation, talking, boarding,
// tasks and rendering. Keyboard and mouse; no network.

import { WORLD, LANDMARKS, VEHICLE_DEFS, districtAt, clamp } from './world-data.js';
import { buildScatter, makeRng, visibleIn } from './scatter.js';
import { makeClock, updateClock, skyTint, drawParticles, drawSkyWash } from './clock-weather.js';
import { makeInput, moveVector, consumePressed, endFrameInput } from './input.js';
import { makeAudio, startAudio, sfx, updateAudio, toggleMute } from './audio.js';
import { makePlayer, updatePlayer, nearestInteractable, boardVehicle, leaveVehicle, tramState, bridgeAt } from './player.js';
import { makeNpcs, makeAnimals, makeCogs, updateNpcs, collectCogs } from './npcs.js';
import { makeTaskState, currentMain, trackedObjective, sideTaskFromGiver, acceptSideTask, completeSideTask, advanceMain, SIDE_TASKS } from './tasks.js';
import { planRoute, swingBridgeState, nearestSwingBridge } from './route-planner.js';
import { drawTerrain, drawRoute, drawObjectiveBeacon, drawWorldEdge } from './terrain-render.js';
import { drawBuilding, drawProp } from './prop-render.js';
import { drawLandmark } from './landmark-render.js';
import { drawPlayer, drawNpc, drawAnimal, drawVehicle, drawTram, drawCog, drawFloaters } from './actor-render.js';
import { drawHud } from './hud-render.js';
import { drawOverlay, mapToWorld, MAP_RECT } from './map-screen.js';
import { stagingFromUrl, applyStaging, SHOT_SCENES } from './staging.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = makeInput(canvas);
const audio = makeAudio();

export function makeState(seed = WORLD.seed) {
  return {
    seed, scatter:buildScatter(seed), landmarks:LANDMARKS, clock:makeClock(9.4),
    player:makePlayer(3400, 2680), npcs:makeNpcs(), animals:makeAnimals(),
    cogsList:makeCogs(), vehicles:VEHICLE_DEFS.map((v) => ({ ...v, speed:0 })),
    tasks:makeTaskState(), cogs:0, visited:new Set(),
    camera:{ x:3400, y:2560, zoom:1.08, panX:0, panY:0 },
    screen:'title', waypoint:null, objective:null, route:null, prompt:'',
    dialogue:null, bannerTitle:'', bannerSub:'', bannerTimer:0, toast:'',
    toastTimer:0, floaters:[], events:[], bridgeAngles:{}, npcRng:makeRng(4242),
    lampGlow:0, districtId:'wheat', staged:null, fireworks:0, routeTimer:0,
    sideTaskFor:null, mainGiver:null,
  };
}

const state = makeState();
state.sideTaskFor = (name) => sideTaskFromGiver(state, name);
const staging = stagingFromUrl();
if (staging) applyStaging(state, staging);
refreshObjective(state, true);

function refreshObjective(state, force = false) {
  state.objective = trackedObjective(state);
  const main = currentMain(state);
  state.mainGiver = main ? main.giver : null;
  if (state.objective && (force || state.routeTimer <= 0)) {
    const p = state.player, o = state.objective;
    state.route = p.mode === 'glider' // a glider flies the straight gold line
      ? { points:[{ x:p.x, y:p.y }, { x:o.x, y:o.y }],
          length:Math.hypot(o.x-p.x, o.y-p.y) }
      : planRoute(p.x, p.y, o.x, o.y);
    state.routeTimer = 0.8;
  }
  if (!state.objective) state.route = null;
}

function toast(state, text, seconds = 4.2) { state.toast = text; state.toastTimer = seconds; }
function banner(state, title, sub) {
  state.bannerTitle = title; state.bannerSub = sub; state.bannerTimer = 3.6;
}

function talkTo(state, npc) {
  npc.talking = 2.5;
  const main = currentMain(state);
  const say = (text) => { state.dialogue = { name:npc.name, role:npc.role, text }; };
  if (main && main.kind === 'talk' && main.giver === npc.name) {
    say(npc.line);
    toast(state, advanceMain(state), 5.5);
    sfx(audio, 'accept');
    refreshObjective(state, true);
    return;
  }
  const side = sideTaskFromGiver(state, npc.name);
  if (side && !state.tasks.activeSide) {
    acceptSideTask(state, side);
    say(`${npc.line} — Side task accepted: ${side.text}. Follow the gold route!`);
    sfx(audio, 'accept');
    refreshObjective(state, true);
    return;
  }
  say(npc.line);
  sfx(audio, 'talk');
}

function mendTarget(state) { // mend task in reach on foot, if any
  const main = currentMain(state);
  return main && main.kind === 'mend' && state.player.mode === 'foot'
    && Math.hypot(state.player.x-main.x, state.player.y-main.y) < main.r+60 ? main : null;
}

function interact(state) {
  if (state.dialogue) { state.dialogue = null; return; }
  const main = mendTarget(state);
  if (main) {
    toast(state, advanceMain(state), 6);
    sfx(audio, state.tasks.mainDone ? 'fanfare' : 'task');
    if (state.tasks.mainDone) state.fireworks = 14;
    state.floaters.push({ x:main.x, y:main.y-120, text:'GEAR MENDED!', timer:2.2, color:'#ffd94d' });
    refreshObjective(state, true);
    return;
  }
  const target = nearestInteractable(state);
  if (!target) return;
  if (target.kind === 'talk') talkTo(state, target.npc);
  else if (target.kind === 'board') {
    boardVehicle(state, target.vehicle);
    toast(state, `Boarded the ${target.vehicle.name}. E to leave.`);
  } else if (target.kind === 'leaveVehicle') {
    toast(state, `Left the ${leaveVehicle(state).name}.`);
  } else if (target.kind === 'boardTram') {
    state.player.mode = 'tram'; state.player.vehicleId = null;
    sfx(audio, 'bell');
    toast(state, 'Ring tram: ride to the next gate, E to leave when she stops.');
  } else if (target.kind === 'leaveTram') {
    const tram = tramState(state.clock), p = state.player;
    p.mode = 'foot';
    p.x = tram.x+Math.cos(tram.angle)*120;
    p.y = tram.y+Math.sin(tram.angle)*120;
    sfx(audio, 'bell'); toast(state, `Stepped off at ${tram.station}.`);
  }
}

function updateTasks(state, dt) {
  const near = (x, y, r) => Math.hypot(state.player.x-x, state.player.y-y) < r;
  const finishSide = (side) => {
    toast(state, completeSideTask(state, side), 5.5);
    sfx(audio, 'task'); refreshObjective(state, true);
  };
  const main = currentMain(state);
  if (main && main.kind === 'collect'
    && state.cogs-state.tasks.collectBase >= main.count) {
    toast(state, advanceMain(state), 6);
    sfx(audio, 'task');
    refreshObjective(state, true);
  }
  const sideId = state.tasks.activeSide;
  if (sideId) {
    const side = SIDE_TASKS.find((t) => t.id === sideId);
    if (side.kind === 'collect'
      && state.cogs-state.tasks.collectBase >= side.count) {
      finishSide(side);
    } else if (side.kind === 'reach' && near(side.x, side.y, side.r)) {
      finishSide(side);
    } else if (side.kind === 'race') {
      state.tasks.raceTimer += dt;
      const cp = side.checkpoints[state.tasks.raceCheckpoint];
      if (near(cp[0], cp[1], 150)) {
        state.tasks.raceCheckpoint++;
        sfx(audio, 'bell');
        if (state.tasks.raceCheckpoint >= side.checkpoints.length) finishSide(side);
        else {
          toast(state, `Checkpoint ${state.tasks.raceCheckpoint}/${side.checkpoints.length} — keep rolling!`, 3);
          refreshObjective(state, true);
        }
      } else if (state.tasks.raceTimer > side.limit) {
        state.tasks.side[side.id] = undefined;
        state.tasks.activeSide = null;
        toast(state, `${side.title}: time up. Talk to ${side.giver} to try again.`, 5);
        refreshObjective(state, true);
      }
    }
  }
  for (const lm of LANDMARKS) {
    if (!state.visited.has(lm.id) && near(lm.x, lm.y, 260)) {
      state.visited.add(lm.id);
      banner(state, lm.name, `${state.visited.size} of 18 landmarks discovered`);
      sfx(audio, 'cog');
    }
  }
  const district = districtAt(state.player.x, state.player.y);
  if (district.id !== state.districtId) {
    state.districtId = district.id;
    banner(state, district.name, district.motto);
  }
  if (state.waypoint && near(state.waypoint.x, state.waypoint.y, 90)) {
    state.waypoint = null;
    toast(state, 'Waypoint reached.', 2.6);
    refreshObjective(state, true);
  }
}

function updatePrompt(state) {
  const main = mendTarget(state);
  if (main) { state.prompt = `E — ${main.title}`; return; }
  const target = nearestInteractable(state);
  if (target) { state.prompt = `E — ${target.label}`; return; }
  const bridge = bridgeAt(state, state.player.x, state.player.y);
  if (bridge && bridge.swing) {
    const s = swingBridgeState(bridge.bridge, state.clock.elapsed);
    state.prompt = s.aligned ? `${bridge.name}: open`
      : `${bridge.name}: swung away, back in ${s.wait}s`;
    return;
  }
  const near = nearestSwingBridge(state.player.x, state.player.y);
  if (near.distance < 420) {
    const s = swingBridgeState(near.bridge, state.clock.elapsed);
    if (!s.aligned) {
      state.prompt = `${near.bridge.name} reopens in ${s.wait}s — wait or reroute`;
      return;
    }
  }
  state.prompt = '';
}

function step(state, dt) {
  const district = districtAt(state.player.x, state.player.y);
  updateClock(state.clock, dt, district.id);
  state.lampGlow = skyTint(state.clock.hour).lamp;
  const move = state.screen === 'play' && !state.dialogue ? moveVector(input) : { x:0, y:0 };
  updatePlayer(state, move, dt, {
    sprint:input.keys.has('shift'),
    hop:state.screen === 'play' && consumePressed(input, ' '),
    glide:input.keys.has(' ') || input.keys.has('g'),
  });
  updateNpcs(state, dt);
  collectCogs(state);
  updateTasks(state, dt);
  updatePrompt(state);
  state.routeTimer -= dt;
  refreshObjective(state);
  for (const key of ['bannerTimer','toastTimer','fireworks'])
    state[key] = Math.max(0, state[key]-dt);
  for (const f of state.floaters) f.timer -= dt;
  state.floaters = state.floaters.filter((f) => f.timer > 0);
  const cam = state.camera, k = 1-Math.exp(-4.2*dt); // follow + lookahead
  cam.x += (state.player.x + state.player.vx*0.55 + cam.panX - cam.x)*k;
  cam.y += (state.player.y + state.player.vy*0.55 + cam.panY - cam.y)*k;
  cam.panX *= Math.exp(-1.1*dt);
  cam.panY *= Math.exp(-1.1*dt);
  for (const event of state.events.splice(0)) sfx(audio, event);
  updateAudio(audio, state);
}

function handleUiInput(state) {
  if (input.anyGesture) startAudio(audio);
  if (state.screen === 'title') {
    if (consumePressed(input, 'enter') || input.clicked) {
      state.screen = 'play';
      banner(state, 'Meridian Cross', 'the heart of Cogmere');
      sfx(audio, 'accept');
    }
    return;
  }
  const toggles = [['m','map'],['tab','map'],['j','journal'],['h','help']];
  const hit = toggles.find(([key]) => consumePressed(input, key));
  if (hit) state.screen = state.screen === hit[1] ? 'play' : hit[1];
  else if (consumePressed(input, 'p') || consumePressed(input, 'escape')) {
    state.screen = state.screen === 'play' ? 'pause' : 'play';
  } else if (consumePressed(input, 'n')) {
    toast(state, toggleMute(audio) ? 'Sound off' : 'Sound on', 2.2);
  }
  if (state.screen === 'play' && consumePressed(input, 'e')) interact(state);
  if (input.wheel)
    state.camera.zoom = clamp(state.camera.zoom*(input.wheel > 0 ? 0.92 : 1.09), 0.72, 1.7);
  if (input.mouseDown && (input.dragX || input.dragY)) {
    state.camera.panX -= input.dragX/state.camera.zoom;
    state.camera.panY -= input.dragY/state.camera.zoom;
    input.dragX = 0; input.dragY = 0;
  }
  if (input.clicked) {
    const setWaypoint = (point) => {
      state.waypoint = point;
      state.screen = 'play';
      toast(state, 'Waypoint set — follow the gold route.', 3);
      refreshObjective(state, true);
    };
    if (state.screen === 'map') {
      const r = MAP_RECT, c = input.clicked;
      if (c.x >= r.x && c.x <= r.x + r.w && c.y >= r.y && c.y <= r.y + r.h)
        setWaypoint(mapToWorld(c.x, c.y));
    } else if (state.screen === 'play') {
      const view = currentView(state), c = input.clicked;
      setWaypoint({
        x:clamp(view.x0+c.x/state.camera.zoom, 80, WORLD.width-80),
        y:clamp(view.y0+c.y/state.camera.zoom, 80, WORLD.height-80),
      });
    }
  }
}

function currentView(state) {
  const w = 1280/state.camera.zoom, h = 720/state.camera.zoom;
  return { x0:state.camera.x-w/2, y0:state.camera.y-h/2,
    x1:state.camera.x+w/2, y1:state.camera.y+h/2 };
}

function render(state) {
  const scale = state.camera.zoom;
  const view = currentView(state);
  ctx.clearRect(0, 0, 1280, 720);
  for (const layer of [drawTerrain, drawRoute, drawObjectiveBeacon])
    layer(ctx, state, view, scale);
  drawWorldEdge(ctx, view, scale);
  const drawables = []; // depth-sorted world objects, culled to the view
  const layers = [
    [state.scatter.props, 220, 0, drawProp], [state.scatter.buildings, 260, 30, drawBuilding],
    [LANDMARKS, 340, 20, drawLandmark], [state.animals, 120, 0, drawAnimal],
    [state.npcs, 140, 0, drawNpc], [state.vehicles, 1e9, 16, drawVehicle],
  ];
  for (const [list, pad, yOff, drawFn] of layers)
    for (const item of visibleIn(list, view, pad))
      drawables.push({ y:item.y+yOff, draw:() => drawFn(ctx, state, view, scale, item) });
  for (const cog of visibleIn(state.cogsList, view, 80))
    if (!cog.taken)
      drawables.push({ y:cog.y, draw:() => drawCog(ctx, state, view, scale, cog) });
  drawables.push({ y:1e9, draw:() => drawTram(ctx, state, view, scale) });
  drawables.push({
    y:state.player.mode === 'glider' ? 1e9+1 : state.player.y+18,
    draw:() => drawPlayer(ctx, state, view, scale),
  });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();
  drawFloaters(ctx, state, view, scale);
  drawParticles(ctx, view, state.clock, districtAt(state.player.x, state.player.y), scale);
  drawSkyWash(ctx, state.clock);
  drawHud(ctx, state);
  drawOverlay(ctx, state);
}

// Fixed-step simulation; staged scenes step a fixed count, then hold still.
let accumulator = 0, lastTime = performance.now(), stagedSteps = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now-lastTime)/1000);
  lastTime = now;
  handleUiInput(state);
  if (state.staged) {
    if (stagedSteps < 18) {
      for (let i = 0; i < 6; i++) step(state, 1/60);
      stagedSteps += 6;
      const scene = SHOT_SCENES[state.staged]; // hold camera, hide banner/toast
      if (scene) {
        state.camera.x = scene.camX; state.camera.y = scene.camY;
        state.player.speed = scene.speed;
      }
      state.bannerTimer = 0; state.toastTimer = 0;
      refreshObjective(state, true);
      if (stagedSteps >= 18) window.__ready = true;
    }
  } else if (state.screen !== 'pause') {
    accumulator += dt;
    for (let guard = 0; accumulator >= 1/60 && guard++ < 8; accumulator -= 1/60)
      step(state, 1/60);
  }
  render(state);
  endFrameInput(input);
}
requestAnimationFrame(frame);

window.__game = {
  state,
  summary() {
    const p = state.player;
    return { screen:state.screen, staged:state.staged,
      player:{ x:Math.round(p.x), y:Math.round(p.y), mode:p.mode },
      mainIndex:state.tasks.mainIndex, cogs:state.cogs, visited:state.visited.size,
      district:districtAt(p.x, p.y).name, objective:state.objective,
      routeLength:state.route ? Math.round(state.route.length) : null };
  },
};
