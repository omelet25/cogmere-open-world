// Clock, weather and sky: an eight-minute day, district weather, wind that
// pushes sails and gliders, and the light model every renderer tints by.

import { clamp } from './world-data.js';
import { hash2 } from './scatter.js';

export const DAY_LENGTH = 480; // seconds of play per full day

export function makeClock(startHour = 9.4) {
  return { hour:startHour, elapsed:0, windAngle:-0.6, windStrength:0.55,
    weather:'clear', weatherTimer:40 };
}

export function updateClock(clock, dt, districtId) {
  clock.elapsed += dt;
  clock.hour = (clock.hour + dt/DAY_LENGTH*24) % 24;
  clock.windAngle += Math.sin(clock.elapsed/47)*0.02*dt; // wind veers slowly
  clock.windStrength = clamp(0.55 + Math.sin(clock.elapsed/31)*0.3
    + Math.sin(clock.elapsed/9)*0.12, 0.15, 1);
  clock.weatherTimer -= dt;
  if (clock.weatherTimer <= 0) {
    clock.weatherTimer = 55 + hash2(Math.floor(clock.elapsed), 7)*70;
    const roll = hash2(Math.floor(clock.elapsed), 13);
    if (districtId === 'frost') clock.weather = roll < 0.55 ? 'snow' : 'clear';
    else if (districtId === 'mesa') clock.weather = roll < 0.4 ? 'dust' : 'clear';
    else if (districtId === 'salt' || districtId === 'bramble')
      clock.weather = roll < 0.35 ? 'rain' : 'clear';
    else clock.weather = roll < 0.18 ? 'rain' : 'clear';
  }
  return clock;
}

// Sun height -1..1 and the tint the whole scene is washed with.
export function daylight(hour) {
  const sun = Math.sin((hour-6)/12*Math.PI);
  const dawn = clamp(1-Math.abs(hour-6.6)/1.6, 0, 1)
    + clamp(1-Math.abs(hour-18.4)/1.6, 0, 1);
  return { sun, dawn:clamp(dawn, 0, 1), night:clamp(-sun*1.6, 0, 1) };
}

export function skyTint(hour) {
  const { sun, dawn, night } = daylight(hour);
  if (night > 0.55) return { color:'rgba(18,24,64,0.38)', lamp:1, label:'Night' };
  if (dawn > 0.45 && sun < 0.45)
    return { color:'rgba(255,138,76,0.16)', lamp:0.75, label:hour < 12 ? 'Dawn' : 'Dusk' };
  if (sun < 0.25) return { color:'rgba(70,80,140,0.22)', lamp:0.9, label:hour < 12 ? 'Early' : 'Evening' };
  return { color:'rgba(255,246,200,0.05)', lamp:0, label:hour < 12 ? 'Morning' : 'Afternoon' };
}

// Day/dusk/night wash plus vignette, cached per tint colour: repainting a
// full-screen radial gradient every frame was the priciest fill we had.
let washCache = null;
export function drawSkyWash(ctx, clock) {
  const color = skyTint(clock.hour).color;
  if (!washCache || washCache.color !== color) {
    const c = document.createElement('canvas');
    c.width = 1280; c.height = 720;
    const g = c.getContext('2d');
    g.fillStyle = color; g.fillRect(0, 0, 1280, 720);
    const vignette = g.createRadialGradient(640, 360, 420, 640, 360, 860);
    vignette.addColorStop(0, 'rgba(0,0,0,0)');
    vignette.addColorStop(1, 'rgba(20,14,8,0.30)');
    g.fillStyle = vignette; g.fillRect(0, 0, 1280, 720);
    washCache = { color, canvas:c };
  }
  ctx.drawImage(washCache.canvas, 0, 0);
}

export function formatHour(hour) {
  const h = Math.floor(hour), m = Math.floor((hour-h)*60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function windVector(clock) {
  return { x:Math.cos(clock.windAngle)*clock.windStrength,
    y:Math.sin(clock.windAngle)*clock.windStrength };
}

export function windName(angle) {
  const dirs = ['east','south-east','south','south-west','west','north-west','north','north-east'];
  return dirs[Math.round(((angle%(Math.PI*2))+Math.PI*2)/(Math.PI/4))%8];
}

// Ambient particles per district, from a wrapping hash field so the same
// frame always draws the same motes, leaves, snow or spray.
export function drawParticles(ctx, view, clock, district, scale) {
  const kind = district.particle, { night } = daylight(clock.hour);
  const count = clock.weather === 'clear' ? 34 : 110;
  const w = view.x1-view.x0, h = view.y1-view.y0;
  ctx.save();
  for (let i = 0; i < count; i++) {
    const seedX = hash2(i, 101), seedY = hash2(i, 202);
    const drift = clock.elapsed*(kind === 'snow' ? 26 : kind === 'dust' ? 90 : 44);
    const wx = view.x0 + (seedX*w + drift*(0.4+seedY)) % w;
    const fall = kind === 'snow' || clock.weather === 'rain'
      ? (clock.elapsed*(kind === 'snow' ? 38 : 260) + seedY*900) % h
      : Math.sin(clock.elapsed*0.9+i)*26;
    const wy = view.y0 + (seedY*h + fall) % h;
    const sx = (wx-view.x0)*scale, sy = (wy-view.y0)*scale;
    if (clock.weather === 'rain') {
      ctx.strokeStyle = 'rgba(190,220,255,0.55)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx-5, sy+15); ctx.stroke();
    } else if (kind === 'snow') {
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath(); ctx.arc(sx, sy, 2.2+seedX*2, 0, 6.29); ctx.fill();
    } else if (kind === 'dust') {
      ctx.fillStyle = 'rgba(240,200,140,0.35)';
      ctx.beginPath(); ctx.ellipse(sx, sy, 16+seedX*22, 4, 0.2, 0, 6.29); ctx.fill();
    } else if (night > 0.4) {
      const glow = 0.35 + 0.65*Math.abs(Math.sin(clock.elapsed*1.7+i*1.3));
      ctx.fillStyle = kind === 'motes' ? `rgba(210,170,255,${0.75*glow})`
        : `rgba(255,240,170,${0.8*glow})`;
      ctx.beginPath(); ctx.arc(sx, sy, 2.4, 0, 6.29); ctx.fill();
    } else {
      ctx.fillStyle = kind === 'leaves' ? 'rgba(120,190,90,0.65)'
        : kind === 'spray' ? 'rgba(230,250,255,0.7)' : 'rgba(255,246,190,0.55)';
      ctx.beginPath(); ctx.ellipse(sx, sy, 4.5, 2.4, clock.elapsed+i, 0, 6.29); ctx.fill();
    }
  }
  ctx.restore();
}
