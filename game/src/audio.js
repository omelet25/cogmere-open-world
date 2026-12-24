// Generated sound: WebAudio only, no audio files. Task chimes, engine hum,
// wind, birdsong and crickets, starting on the first gesture.

export function makeAudio() {
  return { ctx:null, master:null, engine:null, engineGain:null,
    windGain:null, muted:false, lastChirp:0 };
}

export function startAudio(audio) {
  if (audio.ctx) { if (audio.ctx.state === 'suspended') audio.ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  const ctx = new AC();
  audio.ctx = ctx;
  audio.master = ctx.createGain();
  audio.master.gain.value = audio.muted ? 0 : 0.5;
  audio.master.connect(ctx.destination);
  // Wind: looped filtered noise, gain follows wind strength and speed.
  const noise = ctx.createBufferSource();
  const buf = ctx.createBuffer(1, ctx.sampleRate*2, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i++) {
    const white = Math.random()*2-1;
    last = (last + 0.02*white)/1.02;
    data[i] = last*3.2;
  }
  noise.buffer = buf; noise.loop = true;
  const windFilter = ctx.createBiquadFilter();
  windFilter.type = 'bandpass'; windFilter.frequency.value = 480; windFilter.Q.value = 0.6;
  audio.windGain = ctx.createGain(); audio.windGain.gain.value = 0.04;
  noise.connect(windFilter); windFilter.connect(audio.windGain);
  audio.windGain.connect(audio.master);
  noise.start();
  // Engine: a low triangle hum whose pitch follows vehicle speed.
  audio.engine = ctx.createOscillator();
  audio.engine.type = 'triangle'; audio.engine.frequency.value = 52;
  audio.engineGain = ctx.createGain(); audio.engineGain.gain.value = 0;
  audio.engine.connect(audio.engineGain); audio.engineGain.connect(audio.master);
  audio.engine.start();
}

function tone(audio, freq, dur, type = 'sine', gain = 0.16, when = 0, slide = 0) {
  if (!audio.ctx || audio.muted) return;
  const ctx = audio.ctx, t = ctx.currentTime + when;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq+slide), t+dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t+0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t+dur);
  osc.connect(g); g.connect(audio.master);
  osc.start(t); osc.stop(t+dur+0.05);
}

export function sfx(audio, name) {
  if (!audio.ctx) return;
  if (name === 'step') tone(audio, 140+Math.random()*40, 0.07, 'triangle', 0.03);
  else if (name === 'talk') { tone(audio, 520, 0.09, 'sine', 0.08); tone(audio, 660, 0.1, 'sine', 0.07, 0.07); }
  else if (name === 'cog') { tone(audio, 1180, 0.14, 'sine', 0.12); tone(audio, 1560, 0.2, 'sine', 0.1, 0.06); }
  else if (name === 'task') [523,659,784,1046].forEach((f, i) => tone(audio, f, 0.34, 'triangle', 0.14, i*0.11));
  else if (name === 'accept') [392,523,659].forEach((f, i) => tone(audio, f, 0.26, 'triangle', 0.11, i*0.09));
  else if (name === 'board') tone(audio, 220, 0.22, 'triangle', 0.12, 0, 160);
  else if (name === 'bell') { tone(audio, 880, 0.9, 'sine', 0.14); tone(audio, 1320, 0.7, 'sine', 0.06); }
  else if (name === 'splash') tone(audio, 320, 0.3, 'sine', 0.08, 0, -180);
  else if (name === 'glide') tone(audio, 700, 0.5, 'sine', 0.05, 0, 500);
  else if (name === 'bridge') tone(audio, 98, 0.8, 'triangle', 0.12, 0, 40);
  else if (name === 'fanfare') [392,523,659,784,1046,1318].forEach((f, i) => tone(audio, f, 0.55, 'triangle', 0.15, i*0.14));
}

export function updateAudio(audio, state) {
  if (!audio.ctx) return;
  const speed = Math.hypot(state.player.vx, state.player.vy);
  const driving = ['cart','boat','tram'].includes(state.player.mode);
  audio.engineGain.gain.setTargetAtTime(
    driving ? Math.min(0.11, 0.02+speed/2600) : 0, audio.ctx.currentTime, 0.12);
  audio.engine.frequency.setTargetAtTime(48+speed*0.55, audio.ctx.currentTime, 0.12);
  const wind = 0.025 + state.clock.windStrength*0.05
    + (state.player.mode === 'glider' ? 0.09 : speed/4000);
  audio.windGain.gain.setTargetAtTime(Math.min(0.16, wind), audio.ctx.currentTime, 0.25);
  const now = state.clock.elapsed;
  if (now - audio.lastChirp > 5) {
    audio.lastChirp = now;
    if (state.clock.hour > 6 && state.clock.hour < 19) tone(audio, 2300, 0.12, 'sine', 0.022);
    else tone(audio, 4200, 0.05, 'sine', 0.01);
  }
}

export function toggleMute(audio) {
  audio.muted = !audio.muted;
  if (audio.master) audio.master.gain.value = audio.muted ? 0 : 0.5;
  return audio.muted;
}
