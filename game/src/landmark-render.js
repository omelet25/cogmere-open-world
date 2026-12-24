// Landmark renderer: eighteen named landmarks, tall silhouettes to steer by.
import { districtById } from './world-data.js';
import { disc, line, namePlate, oval, poly, rect, softShadow } from './prop-render.js';

export function drawGear(ctx, x, y, r, rot, fill = '#d4a44a', teeth = 10) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.fillStyle = fill;
  for (let i = 0; i < teeth; i++) {
    ctx.save(); ctx.rotate(i/teeth*6.283);
    ctx.fillRect(r*0.82, -r*0.16, r*0.34, r*0.32); ctx.restore();
  }
  disc(ctx, 0, 0, r, fill);
  disc(ctx, 0, 0, r*0.34, 'rgba(90,64,32,0.85)');
  disc(ctx, 0, 0, r*0.16, '#fff7e0');
  ctx.restore();
}

function towerBody(ctx, x, y, w, h, wall, roof) {
  softShadow(ctx, x, y, w*0.75, w*0.3);
  rect(ctx, x-w/2, y-h, w, h, wall);
  rect(ctx, x+w*0.16, y-h, w*0.34, h, 'rgba(90,70,50,0.22)');
  ctx.strokeStyle = 'rgba(70,50,34,0.6)'; ctx.lineWidth = 2.4;
  ctx.strokeRect(x-w/2, y-h, w, h);
  poly(ctx, [x-w*0.68,y-h, x,y-h-w*0.85, x+w*0.68,y-h], roof, 'rgba(70,50,34,0.6)');
}

export function drawLandmark(ctx, state, view, scale, lm) {
  const x = (lm.x-view.x0)*scale, y = (lm.y-view.y0)*scale, s = scale, t = state.clock.elapsed;
  const d = districtById(lm.district);
  switch (lm.kind) {
    case 'clockTower': {
      towerBody(ctx, x, y, 96*s, 205*s, '#f3e5cf', '#b5533c');
      const cy = y - 168*s;
      disc(ctx, x, cy, 40*s, '#fff7e0', '#8a6428', 6*s);
      const hourA = state.clock.hour/12*Math.PI*2 - Math.PI/2;
      const minA = state.clock.hour%1*Math.PI*2 - Math.PI/2;
      line(ctx, x, cy, x+Math.cos(hourA)*22*s, cy+Math.sin(hourA)*22*s, '#4a3620', 6*s);
      line(ctx, x, cy, x+Math.cos(minA)*32*s, cy+Math.sin(minA)*32*s, '#4a3620', 4*s);
      const spin = state.tasks.mainDone ? 0.5 : 0.05;
      drawGear(ctx, x, y-102*s, 30*s, t*spin);
      for (const side of [-1, 1])
        drawGear(ctx, x+side*48*s, y-60*s, 20*s, -t*spin*1.5, '#b98a3a', 8);
      rect(ctx, x-13*s, y-44*s, 26*s, 36*s, state.lampGlow > 0.3 ? '#ffd97a' : '#9fc4d4');
      line(ctx, x, y-262*s, x, y-296*s, '#6d4a2e', 4*s);
      ctx.fillStyle = '#c9553e';
      ctx.beginPath(); ctx.moveTo(x, y-296*s);
      ctx.quadraticCurveTo(x+28*s, y-289*s+Math.sin(t*3)*4*s, x+54*s, y-282*s);
      ctx.quadraticCurveTo(x+26*s, y-275*s, x, y-271*s); ctx.closePath(); ctx.fill();
      break;
    }
    case 'giantTree': {
      softShadow(ctx, x, y, 130*s, 40*s);
      ctx.strokeStyle = '#5d3d24'; ctx.lineCap = 'round'; ctx.lineWidth = 40*s;
      ctx.beginPath(); ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x-12*s, y-92*s, x+5*s, y-148*s); ctx.stroke();
      ctx.lineWidth = 18*s;
      for (const [ox, oy] of [[-96,-190],[92,-200],[-52,-232],[60,-242]]) {
        ctx.beginPath(); ctx.moveTo(x+4*s, y-138*s);
        ctx.quadraticCurveTo(x+ox*0.5*s, y-176*s, x+ox*s, y+oy*s); ctx.stroke();
      }
      for (const [ox, oy, r] of [[-104,-212,74],[100,-224,80],[0,-262,96],[-48,-236,70],[54,-246,74],[0,-200,68]])
        disc(ctx, x+ox*s, y+oy*s, r*s, (ox+oy)%2 ? '#2f6b35' : '#47884a');
      disc(ctx, x-36*s, y-276*s, 44*s, 'rgba(255,255,210,0.25)');
      drawGear(ctx, x+52*s, y-54*s, 27*s, t*0.12);
      const swingX = Math.sin(t*1.2)*11*s;
      line(ctx, x-92*s, y-188*s, x-92*s+swingX, y-112*s, '#8a643c', 3*s);
      rect(ctx, x-114*s+swingX, y-115*s, 44*s, 8*s, '#a8763e');
      break;
    }
    case 'observatory': {
      softShadow(ctx, x, y, 105*s, 34*s);
      rect(ctx, x-78*s, y-105*s, 156*s, 105*s, '#dfe9f0');
      ctx.strokeStyle = 'rgba(70,90,110,0.6)'; ctx.lineWidth = 2.4;
      ctx.strokeRect(x-78*s, y-105*s, 156*s, 105*s);
      oval(ctx, x, y-105*s, 88*s, 74*s, '#4a6b8a', 0, Math.PI, 0);
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 3*s;
      for (const k of [-0.45, 0, 0.45]) {
        ctx.beginPath(); ctx.moveTo(x+k*130*s, y-105*s);
        ctx.quadraticCurveTo(x+k*90*s, y-165*s, x, y-179*s); ctx.stroke();
      }
      ctx.save(); ctx.translate(x+26*s, y-150*s); ctx.rotate(-0.72);
      rect(ctx, 0, -13*s, 128*s, 26*s, '#d4a44a');
      rect(ctx, 108*s, -17*s, 24*s, 34*s, '#8a6428');
      ctx.restore();
      for (const ox of [-48, 0, 48])
        rect(ctx, x+(ox-11)*s, y-72*s, 22*s, 30*s,
          state.lampGlow > 0.3 ? '#ffd97a' : '#9fc4d4');
      drawGear(ctx, x-92*s, y-40*s, 24*s, t*0.15, '#b9c9d4', 9);
      break;
    }
    case 'windmill': {
      towerBody(ctx, x, y, 84*s, 168*s, '#f0dfc2', '#a34d33');
      const hubY = y - 160*s;
      ctx.save(); ctx.translate(x, hubY);
      ctx.rotate(t*(0.25 + state.clock.windStrength*0.85));
      for (let i = 0; i < 4; i++) {
        ctx.save(); ctx.rotate(i*Math.PI/2);
        poly(ctx, [0,0, 14*s,-88*s, 44*s,-83*s, 26*s,0], '#f7efe0', 'rgba(120,90,60,0.7)');
        ctx.restore();
      }
      ctx.restore();
      disc(ctx, x, hubY, 15*s, '#8a6428');
      rect(ctx, x-15*s, y-52*s, 30*s, 52*s, '#6d4a2e');
      break;
    }
    case 'signalTower': case 'watchtower': {
      towerBody(ctx, x, y, 72*s, 178*s,
        lm.kind === 'signalTower' ? '#f7efe0' : '#c9b18a', d.roof);
      if (lm.kind === 'signalTower') {
        rect(ctx, x-36*s, y-148*s, 72*s, 30*s, '#c9553e');
        rect(ctx, x-36*s, y-92*s, 72*s, 30*s, '#c9553e');
        if (state.lampGlow > 0.2) {
          const beamX = x + Math.sin(t*0.7)*450*s;
          ctx.save(); ctx.globalAlpha = 0.20*state.lampGlow;
          poly(ctx, [x,y-190*s, beamX,y-90*s, beamX,y+60*s], '#ffe9a8');
          ctx.restore();
        }
        disc(ctx, x, y-190*s, 14*s, '#ffd97a', '#8a6428', 3*s);
      } else {
        rect(ctx, x-48*s, y-190*s, 96*s, 15*s, '#8a643c');
        for (let i = -4; i <= 4; i++)
          line(ctx, x+i*11*s, y-176*s, x+i*11*s, y-208*s, '#6d4a2e', 4*s);
        line(ctx, x-48*s, y-208*s, x+48*s, y-208*s, '#6d4a2e', 4*s);
      }
      break;
    }
    case 'crystalSpire': case 'crystalCluster': case 'mesaSpire': {
      softShadow(ctx, x, y, 110*s, 34*s);
      const shards = lm.kind === 'mesaSpire'
        ? [[-56,142,70,'#c98a5a'],[0,228,90,'#dfa45e'],[58,124,62,'#b87a48']]
        : lm.kind === 'crystalSpire'
          ? [[-66,156,54],[0,252,76],[68,134,48],[32,92,38]]
          : [[-82,116,58],[-26,178,70],[40,148,62],[90,94,46]];
      for (const [ox, hgt, w, col] of shards) {
        let fill = col;
        if (lm.kind !== 'mesaSpire') {
          fill = ctx.createLinearGradient(x+ox*s, y-hgt*s, x+ox*s, y);
          fill.addColorStop(0, '#efdcff'); fill.addColorStop(0.55, '#a87fe0');
          fill.addColorStop(1, '#5d3a96');
        }
        poly(ctx, [x+(ox-w/2)*s,y, x+(ox-w*0.18)*s,y-hgt*0.72*s, x+ox*s,y-hgt*s,
          x+(ox+w*0.24)*s,y-hgt*0.66*s, x+(ox+w/2)*s,y], fill,
          lm.kind === 'mesaSpire' ? 'rgba(120,70,40,0.6)' : 'rgba(255,255,255,0.65)');
        if (lm.kind === 'mesaSpire')
          for (const k of [0.3, 0.52, 0.74])
            line(ctx, x+(ox-w/2+6)*s, y-hgt*k*s, x+(ox+w/2-6)*s, y-hgt*k*s,
              'rgba(140,85,45,0.55)', 4*s);
      }
      if (lm.kind !== 'mesaSpire' && state.lampGlow > 0.2) {
        const grad = ctx.createRadialGradient(x, y-150*s, 8, x, y-150*s, 240*s);
        grad.addColorStop(0, `rgba(200,160,255,${0.4*state.lampGlow})`);
        grad.addColorStop(1, 'rgba(200,160,255,0)');
        disc(ctx, x, y-150*s, 240*s, grad);
      }
      break;
    }
    case 'mushrooms': {
      for (const [ox, oy, sc] of [[-70,0,1.5],[10,-14,2.1],[84,6,1.25]]) {
        ctx.save(); ctx.translate(x+ox*s, y+oy*s); ctx.scale(sc, sc);
        softShadow(ctx, 0, 0, 34*s, 11*s);
        rect(ctx, -10*s, -44*s, 20*s, 44*s, '#f3e5cf');
        oval(ctx, 0, -46*s, 48*s, 27*s, '#c9553e', 0, Math.PI, 0);
        for (const [dx, dy] of [[-22,-58],[10,-68],[28,-50]])
          disc(ctx, dx*s, dy*s, 6*s, 'rgba(255,255,255,0.9)');
        ctx.restore();
      }
      break;
    }
    case 'iceArch': case 'coralArch': {
      const coral = lm.kind === 'coralArch';
      softShadow(ctx, x, y, 130*s, 32*s);
      ctx.lineCap = 'round';
      for (const [ox, r, wdt] of [[-124,50,25],[128,42,21]]) { // side arches
        ctx.strokeStyle = coral ? '#f2795c' : '#a8cadd'; ctx.lineWidth = wdt*s;
        ctx.beginPath(); ctx.arc(x+ox*s, y-2*s, r*s, Math.PI, 0); ctx.stroke();
      }
      ctx.strokeStyle = coral ? '#ff9a8a' : '#b9d9ea'; ctx.lineWidth = 42*s;
      ctx.beginPath(); ctx.arc(x, y-6*s, 88*s, Math.PI, 0); ctx.stroke();
      ctx.strokeStyle = coral ? 'rgba(255,205,190,0.8)' : 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 14*s;
      ctx.beginPath(); ctx.arc(x, y-14*s, 92*s, Math.PI*1.08, Math.PI*1.55); ctx.stroke();
      for (let i = 0; i <= 10; i++) { // polyps studding the arch
        const a = Math.PI + i/10*Math.PI;
        const px = x+Math.cos(a)*88*s, py = y-6*s+Math.sin(a)*88*s;
        disc(ctx, px, py, (i%2 ? 9 : 13)*s,
          coral ? (i%3 ? '#ffb09a' : '#ff7a5c') : 'rgba(255,255,255,0.85)');
        if (coral && i%2 === 0) disc(ctx, px+11*s, py-13*s, 6*s, '#ff8fb2');
      }
      if (coral) {
        for (const side of [-1, 1]) { // branching fans, starfish at the feet
          for (let i = 0; i < 4; i++) {
            const bx = x+side*(84+i*11)*s, tipY = y-(36+(i*17)%28)*s;
            line(ctx, bx, y, bx+side*(6+i*7)*s, tipY, i%2 ? '#f2795c' : '#ff9a8a', 9*s);
            disc(ctx, bx+side*(6+i*7)*s, tipY, 7*s, '#ffc4b0');
          }
          disc(ctx, x+side*134*s, y+9*s, 9*s, '#ffb04d');
        }
        drawGear(ctx, x, y-112*s, 16*s, t*0.3); // harbour gear at the apex
      }
      break;
    }
    case 'standingStones': {
      softShadow(ctx, x, y, 110*s, 32*s);
      for (let i = 0; i < 7; i++) {
        const a = i/7*Math.PI*2, px = x+Math.cos(a)*92*s, py = y+Math.sin(a)*44*s;
        const hgt = (88+(i%3)*26)*s;
        ctx.save(); ctx.translate(px, py); ctx.rotate(Math.sin(i*2.1)*0.09);
        rect(ctx, -17*s, -hgt, 34*s, hgt, '#8d99a8');
        rect(ctx, -17*s, -hgt, 12*s, hgt, 'rgba(255,255,255,0.4)');
        disc(ctx, 0, -hgt*0.72, 5*s, 'rgba(140,255,210,0.75)');
        ctx.restore();
      }
      drawGear(ctx, x, y-26*s, 26*s, t*0.1, '#9fb4c4', 9);
      break;
    }
    case 'airshipMast': {
      softShadow(ctx, x, y, 80*s, 26*s);
      line(ctx, x, y, x, y-240*s, '#6d4a2e', 13*s);
      for (const side of [-1, 1]) {
        line(ctx, x, y-96*s, x+side*80*s, y, '#6d4a2e', 6*s);
        line(ctx, x, y-240*s, x+side*64*s, y-152*s, '#6d4a2e', 6*s);
      }
      const bob = Math.sin(t*0.8)*8*s;
      ctx.save(); ctx.translate(x+88*s, y-254*s+bob); ctx.rotate(Math.sin(t*0.6)*0.05);
      const grad = ctx.createLinearGradient(0, -46*s, 0, 46*s);
      grad.addColorStop(0, '#e08a5c'); grad.addColorStop(1, '#b5533c');
      oval(ctx, 0, 0, 96*s, 46*s, grad);
      rect(ctx, -96*s, -12*s, 192*s, 24*s, 'rgba(255,247,224,0.85)');
      rect(ctx, -27*s, 56*s, 54*s, 27*s, '#8a643c');
      for (const side of [-1, 1])
        line(ctx, side*52*s, 32*s, side*23*s, 56*s, '#6d4a2e', 3*s);
      ctx.restore();
      break;
    }
    case 'harbourCrane': {
      softShadow(ctx, x, y, 95*s, 28*s);
      line(ctx, x-52*s, y, x-18*s, y-205*s, '#7d5a34', 17*s);
      line(ctx, x+42*s, y, x-18*s, y-205*s, '#7d5a34', 17*s);
      line(ctx, x-18*s, y-205*s, x+140*s, y-240*s, '#7d5a34', 13*s);
      const swayX = Math.sin(t*0.9)*13*s;
      line(ctx, x+128*s, y-236*s, x+128*s+swayX, y-140*s, '#4a3620', 4*s);
      drawGear(ctx, x+128*s+swayX, y-104*s, 38*s, t*0.22);
      drawGear(ctx, x-18*s, y-205*s, 22*s, -t*0.4, '#b98a3a', 8);
      break;
    }
    case 'waterwheel': {
      softShadow(ctx, x, y, 100*s, 30*s);
      rect(ctx, x-96*s, y-132*s, 84*s, 132*s, '#c9b18a');
      poly(ctx, [x-108*s,y-132*s, x-54*s,y-188*s, x,y-132*s], '#b5533c');
      const wx = x+44*s, wy = y-92*s;
      ctx.save(); ctx.translate(wx, wy); ctx.rotate(t*0.55);
      ctx.strokeStyle = '#7d5a34'; ctx.lineWidth = 13*s;
      ctx.beginPath(); ctx.arc(0, 0, 80*s, 0, 6.29); ctx.stroke();
      for (let i = 0; i < 8; i++) {
        ctx.save(); ctx.rotate(i/8*6.283);
        line(ctx, 0, 0, 80*s, 0, '#7d5a34', 9*s);
        rect(ctx, 63*s, -15*s, 31*s, 31*s, '#a8763e');
        ctx.restore();
      }
      ctx.restore();
      disc(ctx, wx, wy, 16*s, '#d4a44a');
      for (let i = 0; i < 5; i++)
        disc(ctx, wx-54*s+i*27*s, y-6*s+Math.sin(t*4+i)*4*s, 8*s, 'rgba(255,255,255,0.65)');
      break;
    }
    case 'arena': {
      softShadow(ctx, x, y, 150*s, 52*s);
      oval(ctx, x, y-26*s, 152*s, 86*s, '#d9c39a');
      oval(ctx, x, y-30*s, 108*s, 56*s, '#ecd9ac');
      ctx.strokeStyle = 'rgba(140,105,65,0.7)'; ctx.lineWidth = 4*s;
      ctx.beginPath(); ctx.ellipse(x, y-30*s, 108*s, 56*s, 0, 0, 6.29); ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = i/8*Math.PI*2;
        const px = x+Math.cos(a)*138*s, py = y-30*s+Math.sin(a)*74*s;
        const col = i%2 ? '#c9553e' : '#2e7d86';
        rect(ctx, px-3*s, py-46*s, 6*s, 46*s, col);
        poly(ctx, [px+3*s,py-46*s, px+30*s,py-39*s, px+3*s,py-32*s], col);
      }
      break;
    }
    case 'prismFalls': {
      softShadow(ctx, x, y, 105*s, 32*s);
      poly(ctx, [x-100*s,y, x-58*s,y-188*s, x+28*s,y-224*s, x+100*s,y-106*s, x+100*s,y], '#65538f');
      const cols = ['rgba(255,120,150,0.75)','rgba(255,200,90,0.75)','rgba(140,255,190,0.75)',
        'rgba(120,200,255,0.8)','rgba(200,150,255,0.8)'];
      cols.forEach((col, i) => rect(ctx, x-32*s+i*16*s, y-206*s, 12*s, 200*s, col));
      for (let i = 0; i < 6; i++)
        disc(ctx, x-48*s+i*20*s, y-4*s+Math.sin(t*5+i*1.4)*5*s, 11*s, 'rgba(255,255,255,0.8)');
      break;
    }
    default: break;
  }
  if (Math.hypot(state.player.x-lm.x, state.player.y-lm.y) < 1050)
    namePlate(ctx, lm.name, x, y+21*s, s, 'rgba(38,28,18,0.72)', '#ffeec2', 17);
}
