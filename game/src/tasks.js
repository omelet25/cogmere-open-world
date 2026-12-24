// Tasks: a nine-step main chain mending each district gear, plus sixteen
// side tasks. The gold route always points at the tracked objective.

export const MAIN_TASKS = [
  { id:'m1', title:'The Stopped Gearheart', giver:'Keeper Wren', kind:'talk', x:3210, y:2380, r:90,
    text:'Speak with Keeper Wren at Meridian Cross', done:'Wren presses a brass key into your hand. "Six gears, traveller."' },
  { id:'m2', title:'Three Brass Cogs', giver:'Keeper Wren', kind:'collect', count:3, x:3400, y:2400, r:9999,
    text:'Gather 3 brass cogs anywhere in Cogmere', done:'Three cogs, warm from the road. Enough to start mending.' },
  { id:'m3', title:'Mend the Forest Gear', giver:'Moss', kind:'mend', x:880, y:880, r:150,
    text:'Mend the forest gear beneath the Elderheart Tree', done:'The Elderheart hums. Bramblewood turns again.' },
  { id:'m4', title:'Align the Observatory Lens', giver:'Dr. Ilse', kind:'mend', x:3680, y:720, r:150,
    text:'Align the Frostpeak Observatory lens on the Gearheart', done:'A beam of noon light strikes the clock tower. Frostpeak turns.' },
  { id:'m5', title:'Restart the Mesa Windmill', giver:'Rook', kind:'mend', x:5400, y:1080, r:150,
    text:'Restart the Mesa Windmill sails', done:'Sails creak, then sing. Ochre Mesa turns.' },
  { id:'m6', title:'Lift the Harbour Gear', giver:'Juno', kind:'mend', x:1420, y:3400, r:160,
    text:'Use the Harbour Crane to lift the harbour gear', done:'The great gear rises dripping from the bay. Saltcoast turns.' },
  { id:'m7', title:'Clear the Great Waterwheel', giver:'Tam', kind:'mend', x:2720, y:3520, r:150,
    text:'Clear the Great Waterwheel in Wheatmere', done:'Water rushes, the wheel groans round. Wheatmere turns.' },
  { id:'m8', title:'Charge the Crystal Spire', giver:'Prism', kind:'mend', x:5960, y:3220, r:160,
    text:'Charge the Crystal Spire in Amethyst Hollow', done:'The spire holds a clear, high note. The hollow turns.' },
  { id:'m9', title:'Restart the Gearheart', giver:'Keeper Wren', kind:'mend', x:3400, y:2300, r:170,
    text:'Return to Meridian Cross and restart the Gearheart', done:'Bells, gears, cheering — Cogmere turns as one. Free roam unlocked!' },
];

export const SIDE_TASKS = [
  { id:'s1', title:'Mushroom Supper', giver:'Tilda', kind:'reach', x:1620, y:1520, r:120, reward:2, text:'Visit Mushroom Hollow for Tilda' },
  { id:'s2', title:'Watchtower View', giver:'Bram', kind:'reach', x:560, y:1760, r:110, reward:2, text:'Climb to Bramble Watchtower' },
  { id:'s3', title:"Ice Fisher's Luck", giver:'Fen', kind:'reach', x:4080, y:560, r:170, reward:2, text:'Stand on Frostmere Ice' },
  { id:'s4', title:'Stones at Night', giver:'Sanna', kind:'reach', x:4180, y:1420, r:130, reward:3, text:'Visit the Aurora Stones' },
  { id:'s5', title:'Spire Scavenger', giver:'Odo', kind:'collect', count:2, x:6120, y:700, r:9999, reward:3, text:'Gather 2 more brass cogs for Odo' },
  { id:'s6', title:'Masthead Glide', giver:'Vex', kind:'reach', x:5980, y:1680, r:120, reward:3, text:'Reach the Airship Mast' },
  { id:'s7', title:'Signal Check', giver:'Maris', kind:'reach', x:620, y:4080, r:120, reward:2, text:'Visit the Saltcoast Signal Tower' },
  { id:'s8', title:'Coral Sunset', giver:'Cobb', kind:'reach', x:1680, y:4180, r:130, reward:2, text:'Visit Coral Arch' },
  { id:'s9', title:'Arena Lap', giver:'Hazel', kind:'race', reward:4, text:'Cart race: Harvest Arena → Wheatmere → Meridian Cross',
    checkpoints:[[4120,3980],[3400,3680],[3400,2520]], limit:150 },
  { id:'s10', title:'Tram Tourist', giver:'Pell', kind:'reach', x:3400, y:1840, r:130, reward:2, text:'Ride the ring tram to North Gate' },
  { id:'s11', title:'Cathedral Steps', giver:'Noor', kind:'reach', x:5280, y:4080, r:140, reward:3, text:'Visit Amethyst Cathedral' },
  { id:'s12', title:'Ribbon of Light', giver:'Lio', kind:'reach', x:6280, y:4280, r:130, reward:3, text:'Visit Prism Falls' },
  { id:'s13', title:"Cartwright's Test", giver:'Ada', kind:'race', reward:4, text:'Cart race: Meridian Cross → East Gate → Amethyst Village',
    checkpoints:[[3400,2520],[4300,2380],[5670,3550]], limit:210 },
  { id:'s14', title:'Deer Trail', giver:'Moss', kind:'reach', x:620, y:2400, r:150, reward:3, text:'Walk the Bramble Deer Trail midpoint' },
  { id:'s15', title:'Switchback', giver:'Rook', kind:'reach', x:6280, y:2420, r:150, reward:3, text:'Cross the Mesa Switchback midpoint' },
  { id:'s16', title:'Icefall Echo', giver:'Dr. Ilse', kind:'reach', x:2780, y:560, r:130, reward:3, text:'Visit Icefall Arch' },
];

export function makeTaskState() {
  return { mainIndex:0, mainDone:false, collectBase:0, side:{},
    activeSide:null, raceCheckpoint:0, raceTimer:0, completedSide:0 };
}

export function currentMain(state) {
  return state.tasks.mainDone ? null : MAIN_TASKS[state.tasks.mainIndex];
}

function activeSide(state) {
  return state.tasks.activeSide
    ? SIDE_TASKS.find((t) => t.id === state.tasks.activeSide) : null;
}

export function trackedObjective(state) {
  if (state.waypoint)
    return { x:state.waypoint.x, y:state.waypoint.y, label:'Waypoint', kind:'waypoint' };
  const side = activeSide(state);
  if (side) {
    if (side.kind === 'race') {
      const cp = side.checkpoints[state.tasks.raceCheckpoint];
      return { x:cp[0], y:cp[1], label:side.title, kind:'race' };
    }
    return { x:side.x, y:side.y, label:side.title, kind:'side' };
  }
  const main = currentMain(state);
  return main ? { x:main.x, y:main.y, label:main.title, kind:'main' } : null;
}

export function sideTaskFromGiver(state, npcName) {
  return SIDE_TASKS.find((t) => t.giver === npcName && !state.tasks.side[t.id]);
}

export function acceptSideTask(state, task) {
  state.tasks.side[task.id] = 'active';
  state.tasks.activeSide = task.id;
  state.tasks.raceCheckpoint = 0;
  state.tasks.raceTimer = 0;
  if (task.kind === 'collect') state.tasks.collectBase = state.cogs;
  state.waypoint = null;
}

export function completeSideTask(state, task) {
  state.tasks.side[task.id] = 'done';
  state.tasks.activeSide = null;
  state.tasks.completedSide++;
  state.cogs += task.reward;
  return `${task.title} complete! +${task.reward} brass cogs`;
}

export function advanceMain(state) {
  const task = currentMain(state);
  if (!task) return '';
  state.tasks.mainIndex++;
  if (state.tasks.mainIndex >= MAIN_TASKS.length) state.tasks.mainDone = true;
  const next = currentMain(state);
  if (next && next.kind === 'collect') state.tasks.collectBase = state.cogs;
  state.waypoint = null;
  return task.done;
}

export function taskProgressText(state) {
  const main = currentMain(state);
  if (!main) return 'Gearheart restored — explore Cogmere freely';
  if (main.kind === 'collect')
    return `${main.text} (${Math.min(main.count, state.cogs-state.tasks.collectBase)}/${main.count})`;
  return main.text;
}

export function sideProgressText(state) {
  const side = activeSide(state);
  if (!side) return '';
  if (side.kind === 'collect')
    return `${side.text} (${Math.min(side.count, state.cogs-state.tasks.collectBase)}/${side.count})`;
  if (side.kind === 'race')
    return `${side.text} — checkpoint ${state.tasks.raceCheckpoint+1}/${side.checkpoints.length}, ${Math.max(0, Math.ceil(side.limit-state.tasks.raceTimer))}s left`;
  return side.text;
}
