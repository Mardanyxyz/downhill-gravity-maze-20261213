// The eight-maze campaign: each maze is bigger, and each new tool is
// introduced in a maze where failing with it is cheap before it is tested.
export const CAMPAIGN = [
  { name: "FIRST TILT",     size: 9,  seed: 1103, shards: 3, thorns: 0, moss: 0, portals: false,
    goal: "Roll the sun-orb to the EXIT gate. Q / E rotate the world." },
  { name: "LONG WAY DOWN",  size: 11, seed: 2207, shards: 3, thorns: 0, moss: 2, portals: false,
    goal: "Moss pads brake your slide — park on one to change direction." },
  { name: "THORN HOLLOW",   size: 11, seed: 3313, shards: 3, thorns: 3, moss: 2, portals: false,
    goal: "Thorn pits: falling costs +5 seconds and your resting place." },
  { name: "TWIN GATES",     size: 13, seed: 4421, shards: 3, thorns: 3, moss: 2, portals: true,
    goal: "Twin portals keep your momentum: in one, out the other, still falling." },
  { name: "THE SWITCHBACK", size: 13, seed: 5531, shards: 3, thorns: 5, moss: 3, portals: true,
    goal: "Every corridor overshoots. Plan two rotations ahead." },
  { name: "CARTOGRAPHER",   size: 15, seed: 6643, shards: 3, thorns: 6, moss: 3, portals: true,
    goal: "A big chart to ink. Shards hide in the dead ends gravity skips." },
  { name: "THORN GARDEN",   size: 15, seed: 7759, shards: 3, thorns: 9, moss: 4, portals: true,
    goal: "Thorns guard the fast lines. The safe route is the long one." },
  { name: "THE LAST DESCENT", size: 17, seed: 8867, shards: 3, thorns: 10, moss: 4, portals: true,
    goal: "Everything at once. Beat par and the chart is yours." },
];
export const SCORE = { shard: 250, chartFull: 400, parBonus: 300, fallPenaltySeconds: 5 };
