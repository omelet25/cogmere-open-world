// Cogmere world data: districts, landmarks, roads, swing-bridges, townsfolk,
// vehicles and cogs — hand-placed so the map and the ground agree.

export const WORLD = { width: 6800, height: 4800, seed: 20261224 };
export const HUB = { x: 3400, y: 2400, name: 'Meridian Cross' };

export const DISTRICTS = [
  { id:'bramble', name:'Bramblewood', motto:'the forest gear', cx:1130, cy:1180, ground:'#5d9c52',
    groundDark:'#477e40', groundLight:'#79b96a', roof:'#7a4a2b', roofAlt:'#96603a',
    tree:'#2f6b35', treeAlt:'#4c8a3f', particle:'leaves' },
  { id:'frost', name:'Frostpeak', motto:'the observatory gear', cx:3400, cy:980, ground:'#cfe3ee',
    groundDark:'#aecddd', groundLight:'#eef7fb', roof:'#4a6b8a', roofAlt:'#6d8fab',
    tree:'#3d6b63', treeAlt:'#55857a', particle:'snow' },
  { id:'mesa', name:'Ochre Mesa', motto:'the windmill gear', cx:5670, cy:1180, ground:'#dfa45e',
    groundDark:'#c98a45', groundLight:'#efc07e', roof:'#a34d33', roofAlt:'#bf6a44',
    tree:'#7d8a3d', treeAlt:'#9aa64f', particle:'dust' },
  { id:'salt', name:'Saltcoast', motto:'the harbour gear', cx:1130, cy:3620, ground:'#8fc7a8',
    groundDark:'#6fae8d', groundLight:'#b2dec2', roof:'#2e7d86', roofAlt:'#e0e6da',
    tree:'#3f8a5f', treeAlt:'#5aa873', particle:'spray' },
  { id:'wheat', name:'Wheatmere', motto:'the harvest gear', cx:3400, cy:3680, ground:'#d9bd63',
    groundDark:'#c2a44c', groundLight:'#eed488', roof:'#b5533c', roofAlt:'#cf7350',
    tree:'#6d9440', treeAlt:'#8ab054', particle:'pollen' },
  { id:'amethyst', name:'Amethyst Hollow', motto:'the crystal gear', cx:5670, cy:3620, ground:'#7d6aa8',
    groundDark:'#65538f', groundLight:'#9a86c4', roof:'#4b3573', roofAlt:'#6d4f9e',
    tree:'#4f4a7d', treeAlt:'#6a5f9e', particle:'motes' },
];

export function districtAt(x, y) {
  if ((x-HUB.x)**2 + (y-HUB.y)**2 < 690**2) return DISTRICTS[4]; // hub enclave
  const wobbleX = Math.sin(y/620)*130 + Math.sin(y/211)*45;
  const wobbleY = Math.sin(x/700)*120 + Math.sin(x/263)*40;
  const col = x + wobbleX < 2267 ? 0 : x + wobbleX < 4533 ? 1 : 2;
  return DISTRICTS[(y + wobbleY < 2400 ? 0 : 3) + col];
}

// kind drives the landmark renderer; anchors are tall enough to steer by.
export const LANDMARKS = [
  { id:'elderheart', name:'Elderheart Tree', district:'bramble', kind:'giantTree', x:880, y:760, r:120, anchor:true },
  { id:'mushroom', name:'Mushroom Hollow', district:'bramble', kind:'mushrooms', x:1620, y:1520, r:95 },
  { id:'watchtower', name:'Bramble Watchtower', district:'bramble', kind:'watchtower', x:560, y:1760, r:70 },
  { id:'observatory', name:'Frostpeak Observatory', district:'frost', kind:'observatory', x:3680, y:620, r:105, anchor:true },
  { id:'icefall', name:'Icefall Arch', district:'frost', kind:'iceArch', x:2780, y:560, r:90 },
  { id:'aurora', name:'Aurora Stones', district:'frost', kind:'standingStones', x:4180, y:1420, r:95 },
  { id:'ochrespire', name:'Ochre Spire', district:'mesa', kind:'mesaSpire', x:6120, y:700, r:110 },
  { id:'windmill', name:'Mesa Windmill', district:'mesa', kind:'windmill', x:5400, y:980, r:85 },
  { id:'airship', name:'Airship Mast', district:'mesa', kind:'airshipMast', x:5980, y:1680, r:90 },
  { id:'signal', name:'Saltcoast Signal Tower', district:'salt', kind:'signalTower', x:620, y:4080, r:85, anchor:true },
  { id:'coral', name:'Coral Arch', district:'salt', kind:'coralArch', x:1680, y:4180, r:95 },
  { id:'crane', name:'Harbour Crane', district:'salt', kind:'harbourCrane', x:1420, y:3300, r:90 },
  { id:'gearheart', name:'Gearheart Clock Tower', district:'wheat', kind:'clockTower', x:3400, y:2180, r:110, anchor:true },
  { id:'waterwheel', name:'Great Waterwheel', district:'wheat', kind:'waterwheel', x:2720, y:3420, r:95 },
  { id:'arena', name:'Harvest Arena', district:'wheat', kind:'arena', x:4120, y:3980, r:120 },
  { id:'crystal', name:'Crystal Spire', district:'amethyst', kind:'crystalSpire', x:5960, y:3120, r:110, anchor:true },
  { id:'cathedral', name:'Amethyst Cathedral', district:'amethyst', kind:'crystalCluster', x:5280, y:4080, r:105 },
  { id:'prismfalls', name:'Prism Falls', district:'amethyst', kind:'prismFalls', x:6280, y:4280, r:95 },
];

export const VILLAGES = [
  { id:'brambleVillage', name:'Bramblewood Village', district:'bramble', x:1150, y:1250, houses:7 },
  { id:'frostVillage', name:'Frostpeak Village', district:'frost', x:3400, y:980, houses:6 },
  { id:'mesaVillage', name:'Ochre Mesa Village', district:'mesa', x:5670, y:1280, houses:7 },
  { id:'saltVillage', name:'Saltcoast Village', district:'salt', x:1150, y:3550, houses:7 },
  { id:'wheatVillage', name:'Wheatmere Village', district:'wheat', x:3400, y:3680, houses:8 },
  { id:'amethystVillage', name:'Amethyst Village', district:'amethyst', x:5670, y:3550, houses:6 },
  { id:'hub', name:'Meridian Cross', district:'wheat', x:3400, y:2520, houses:12 },
];

// Roads are drawn along these edges and the planner runs Dijkstra over the
// same edges, so the gold route always matches the ground.
export const ROAD_NODES = [
  [3400,2400],[2550,2380],[1750,1900],[1150,1250],[2300,1050],[3400,980],
  [4550,1050],[5670,1280],[5050,1900],[4300,2380],[5050,2920],[5670,3550],
  [4550,3760],[3400,3680],[2300,3760],[1150,3550],[1750,2920],[3400,1660],
  [3400,3060],[620,2400],[6280,2420],[4520,4320],[2260,4340],[3400,4340],
];
export const ROAD_EDGES = [
  [3,4],[4,5],[5,6],[6,7],[7,8],[8,10],[10,11],[11,12],[12,13],[13,14],
  [14,15],[15,16],[16,2],[2,3], // ring road through the six villages
  [0,1],[1,2],[1,16],[0,17],[17,5],[17,4],[17,6],[0,18],[18,13],[18,14],
  [18,12],[0,9],[9,8],[9,10], // spokes to Meridian Cross
  [15,22],[22,23],[23,21],[21,11],[13,23], // southern market road
  [3,19],[19,15],[7,20],[20,11], // shortcut trails, narrower but routable
];
export const TRAIL_EDGES = new Set(['3-19','19-15','7-20','20-11']);

// Eight named shortcuts: four swing-bridges plus four landscape routes.
export const SHORTCUTS = [
  { name:'North River Swing-Bridge', kind:'swingBridge' },
  { name:'South River Swing-Bridge', kind:'swingBridge' },
  { name:'North Gorge Swing-Bridge', kind:'swingBridge' },
  { name:'South Gorge Swing-Bridge', kind:'swingBridge' },
  { name:'Bramble Deer Trail', kind:'trail' },
  { name:'Mesa Switchback', kind:'trail' },
  { name:'Observatory Glide Line', kind:'glide' },
  { name:'Crystal Pass', kind:'trail' },
];

// Swing-bridges rotate on a centre pier; phase keeps the four out of step.
export const SWING_BRIDGES = [
  { id:'swingNorthRiver', name:'North River Swing-Bridge', x:2790, y:1520, angle:0, phase:0.0, span:210 },
  { id:'swingSouthRiver', name:'South River Swing-Bridge', x:2410, y:3260, angle:0, phase:0.37, span:210 },
  { id:'swingNorthGorge', name:'North Gorge Swing-Bridge', x:4990, y:1660, angle:0, phase:0.62, span:200 },
  { id:'swingSouthGorge', name:'South Gorge Swing-Bridge', x:5090, y:3340, angle:0, phase:0.18, span:200 },
];
export const BRIDGE_CYCLE = 56; // seconds: dwell, swing, dwell, swing back

export const FIXED_BRIDGES = [
  { x1:2380, y1:2380, x2:2720, y2:2380, name:'Meridian Bridge' },
  { x1:2680, y1:1015, x2:3020, y2:995, name:'Frostpeak Bridge' },
  { x1:2140, y1:3760, x2:2480, y2:3760, name:'Waterwheel Bridge' },
  { x1:4880, y1:1050, x2:5220, y2:1050, name:'Mesa Gorge Bridge' },
  { x1:4880, y1:3760, x2:5220, y2:3760, name:'Crystal Gorge Bridge' },
  { x1:4140, y1:2380, x2:4460, y2:2380, name:'East Gate Bridge' },
];

export const RIVER = [
  [3080,-80],[2980,620],[2820,1180],[2790,1520],[2660,1980],[2550,2380],
  [2480,2820],[2410,3260],[2310,3760],[2050,4200],[1680,4560],[1420,4880],
];
export const GORGE = [
  [4980,-80],[5060,700],[4960,1240],[4990,1660],[5080,2140],[5020,2680],
  [5090,3340],[5160,3980],[5060,4880],
];
export const LAKES = [
  { x:720, y:660, rx:330, ry:210, name:'Bramble Mirror Lake' },
  { x:4080, y:560, rx:300, ry:180, name:'Frostmere Ice', frozen:true },
  { x:980, y:4420, rx:760, ry:330, name:'Saltcoast Bay' },
  { x:6060, y:4520, rx:520, ry:260, name:'Prism Pool' },
];

// Piers reaching into the water; angle points from shore out over it.
export const DOCKS = [
  { x:2620, y:2280, name:'Meridian Dock', angle:Math.PI },
  { x:1080, y:4120, name:'Saltcoast Pier', angle:Math.PI/2 },
  { x:2380, y:3660, name:'Waterwheel Dock', angle:Math.PI },
  { x:1010, y:820, name:'Mirror Lake Dock', angle:Math.PI*0.9 },
];

export const VEHICLE_DEFS = [
  { id:'cart', name:'Sail-Cart', kind:'cart', x:3260, y:2620, angle:-0.4 },
  { id:'cart2', name:'Sail-Cart', kind:'cart', x:5560, y:1420, angle:0.8 },
  { id:'boat', name:'River Skiff', kind:'boat', x:2560, y:2310, angle:1.2 },
  { id:'boat2', name:'Bay Skiff', kind:'boat', x:1480, y:3380, angle:-0.6 },
];
export const TRAM = { cx:3400, cy:2400, radius:560, period:96,
  stations:['North Gate','East Gate','South Gate','West Gate'] };

// Twenty townsfolk; wander keeps each near home.
export const NPC_DEFS = [
  { name:'Keeper Wren', role:'Gearheart keeper', x:3210, y:2380, coat:'#b5533c', hat:'cap', line:'The Gearheart stopped at dawn. Six districts, six gears — mend them and Cogmere turns again.' },
  { name:'Pell', role:'tram conductor', x:3960, y:2400, coat:'#2e7d86', hat:'cap', line:'Ring tram stops at all four gates. Hop on when she pauses, hop off at the next.' },
  { name:'Moss', role:'bramble forager', x:1210, y:1310, coat:'#2e5d33', hat:'hood', line:'Elderheart hums when its gear is true. Listen by the roots, traveller.' },
  { name:'Tilda', role:'mushroom gatherer', x:1580, y:1470, coat:'#96603a', hat:'wide', line:'Mushroom Hollow glows after rain. Mind the spores, they tickle.' },
  { name:'Bram', role:'watchtower guard', x:640, y:1830, coat:'#5d6b3a', hat:'cap', line:'From the watchtower you can glide clear to the deer trail. Try it.' },
  { name:'Dr. Ilse', role:'observatory astronomer', x:3620, y:700, coat:'#4a6b8a', hat:'hood', line:'The observatory lens must point at the Gearheart. Geometry, not luck.' },
  { name:'Fen', role:'ice fisher', x:4020, y:760, coat:'#6d8fab', hat:'wide', line:'Frostmere ice holds a cart in deep winter. Mostly. Usually.' },
  { name:'Sanna', role:'stone reader', x:4120, y:1500, coat:'#7d6aa8', hat:'hood', line:'Aurora Stones sing on clear nights. The gear below answers.' },
  { name:'Rook', role:'windmill miller', x:5570, y:1150, coat:'#a34d33', hat:'wide', line:'No wind, no flour. Give the sails a push and the mesa eats.' },
  { name:'Vex', role:'airship rigger', x:5920, y:1760, coat:'#9c5a2e', hat:'cap', line:'Airship mast is the best glide launch in Cogmere. Mind the drop.' },
  { name:'Odo', role:'mesa prospector', x:6060, y:820, coat:'#bf6a44', hat:'wide', line:'Ochre Spire sheds brass cogs after storms. I just find them first.' },
  { name:'Maris', role:'signal keeper', x:765, y:4140, coat:'#2e7d86', hat:'cap', line:'Signal Tower flashes the bridge times. Watch it before you cross.' },
  { name:'Juno', role:'harbour crane operator', x:1480, y:3380, coat:'#e0a33c', hat:'cap', line:'Crane lifts gears, boats, and once a very surprised sheep.' },
  { name:'Cobb', role:'coral diver', x:1620, y:4100, coat:'#3f8a5f', hat:'hood', line:'Coral Arch frames the bay at sunset. Worth the walk, every time.' },
  { name:'Hazel', role:'wheat farmer', x:3340, y:3760, coat:'#8a6d2f', hat:'wide', line:'Harvest Arena races start at the bell. Carts only, no gliders!' },
  { name:'Tam', role:'waterwheel tender', x:2800, y:3500, coat:'#6d9440', hat:'cap', line:'Great Waterwheel turns the mill and half of Wheatmere besides.' },
  { name:'Prism', role:'crystal tuner', x:5900, y:3220, coat:'#6d4f9e', hat:'hood', line:'Crystal Spire holds a note. Strike it true and the hollow glows.' },
  { name:'Noor', role:'cathedral mason', x:5340, y:4160, coat:'#4b3573', hat:'wide', line:'Amethyst Cathedral grew, not built. We just sweep the steps.' },
  { name:'Lio', role:'falls painter', x:6200, y:4360, coat:'#9a86c4', hat:'wide', line:'Prism Falls splits light into ribbons. I paint one ribbon a day.' },
  { name:'Ada', role:'cartwright', x:3520, y:2620, coat:'#b5533c', hat:'cap', line:'Sail-cart loves a tailwind. Check the compass ribbon before you roll.' },
];

export const ANIMAL_DEFS = [
  { kind:'deer', x:900, y:1500 }, { kind:'deer', x:1500, y:900 },
  { kind:'goat', x:3800, y:1250 }, { kind:'goat', x:5850, y:1520 },
  { kind:'sheep', x:3050, y:3950 }, { kind:'sheep', x:3750, y:3450 },
  { kind:'sheep', x:3180, y:4100 }, { kind:'crab', x:1050, y:4250 },
  { kind:'crab', x:1350, y:4320 }, { kind:'fox', x:5550, y:3900 },
  { kind:'fox', x:6050, y:3750 }, { kind:'deer', x:700, y:2100 },
  { kind:'goat', x:5200, y:800 }, { kind:'sheep', x:4200, y:3650 },
];

// Twenty-four brass cogs near landmarks, bridges and trail ends.
export const COG_SPOTS = [
  [880,920],[1620,1380],[560,1620],[3680,780],[2780,720],[4180,1280],
  [6120,860],[5400,1140],[5980,1840],[620,3940],[1680,4040],[1420,3160],
  [3400,2020],[2720,3280],[4120,3840],[5960,3280],[5280,3940],[6280,4140],
  [2550,2240],[4300,2240],[620,2540],[6280,2560],[3400,4200],[1150,3410],
];

export function districtById(id) { return DISTRICTS.find((d) => d.id === id); }
export function dist2(ax, ay, bx, by) { const dx = ax-bx, dy = ay-by; return dx*dx + dy*dy; }
export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
