// Screenshot staging: ?shot=cover|mesa|coast|hollow places the traveller in
// a reachable game state and freezes after fixed steps for reproducibility.

import { boardVehicle } from './player.js';
import { districtAt } from './world-data.js';

export const SHOT_SCENES = {
  cover: {
    label:'Meridian Cross by sail-cart, morning',
    x:3150, y:2120, angle:0.65, mode:'cart', vehicleId:'cart', speed:74,
    hour:9.4, weather:'clear', mainIndex:0, cogs:1, visited:1, zoom:0.92,
    camX:3380, camY:2272, elapsed:16,
  },
  mesa: {
    label:'Gliding over Ochre Mesa toward the windmill',
    x:5050, y:1080, angle:0.18, mode:'glider', z:120, speed:128,
    hour:15.2, weather:'clear', mainIndex:4, cogs:7, visited:4, zoom:1.0,
    camX:5300, camY:1020, elapsed:143,
  },
  coast: {
    label:'Sailing the skiff past Saltcoast pier at sunset',
    x:1500, y:4240, angle:-2.75, mode:'boat', vehicleId:'boat2', speed:66,
    hour:18.1, weather:'clear', mainIndex:5, cogs:11, visited:5, zoom:0.92,
    camX:1370, camY:4020, elapsed:261,
  },
  hollow: {
    label:'On foot beneath the Crystal Spire, swing-bridge swung away',
    x:5650, y:3300, angle:-0.5, mode:'foot', speed:36,
    hour:18.55, weather:'clear', mainIndex:7, cogs:15, visited:6, zoom:0.96,
    camX:5620, camY:3190, elapsed:417,
  },
};

export function stagingFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot || !SHOT_SCENES[shot]) return null;
  return { name:shot, scene:SHOT_SCENES[shot],
    seed:Number(params.get('seed') || 20261224) };
}

export function applyStaging(state, staging) {
  const scene = staging.scene;
  state.screen = 'play';
  state.staged = staging.name;
  state.clock.hour = scene.hour;
  state.clock.elapsed = scene.elapsed;
  state.clock.weather = scene.weather;
  state.clock.weatherTimer = 9999;
  state.tasks.mainIndex = scene.mainIndex;
  state.tasks.mainDone = false;
  state.tasks.collectBase = 0;
  state.cogs = scene.cogs;
  state.cogsList.forEach((cog, i) => { cog.taken = i < scene.mainIndex+2; });
  ['gearheart','elderheart','observatory','windmill','signal','crystal']
    .slice(0, scene.visited).forEach((id) => state.visited.add(id));
  const p = state.player;
  p.x = scene.x; p.y = scene.y; p.angle = scene.angle;
  p.facing = Math.cos(scene.angle) < 0 ? -1 : 1;
  p.z = scene.z || 0; p.vz = 0; p.stamina = 86;
  p.walkPhase = 2.1;
  if (scene.vehicleId) {
    const vehicle = state.vehicles.find((v) => v.id === scene.vehicleId);
    vehicle.x = scene.x; vehicle.y = scene.y; vehicle.angle = scene.angle;
    vehicle.speed = scene.speed;
    boardVehicle(state, vehicle);
  } else {
    p.mode = scene.mode;
    p.vehicleId = null;
  }
  p.vx = Math.cos(scene.angle)*scene.speed;
  p.vy = Math.sin(scene.angle)*scene.speed;
  p.speed = scene.speed;
  state.camera.x = scene.camX; state.camera.y = scene.camY;
  state.camera.zoom = scene.zoom;
  state.districtId = districtAt(scene.x, scene.y).id;
  state.bannerTimer = 0;
  state.toastTimer = 0;
  state.dialogue = null;
  state.events.length = 0;
  return scene;
}
