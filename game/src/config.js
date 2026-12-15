// Twin Lanterns: level table and the catalogue of hidden differences.
// Coordinates are normalised inside one picture panel (0..1, 0..1);
// r is the click radius in the same units (x scale).

export const VIEW = { w: 1280, h: 720 };
export const PANEL = { y: 148, w: 580, h: 472, leftX: 40, rightX: 660 };

export const DIFFERENCES = {
  moon:    { x: 0.825, y: 0.150, r: 0.062, label: "the moon" },
  lantern: { x: 0.394, y: 0.353, r: 0.052, label: "a festival lantern" },
  bird:    { x: 0.585, y: 0.130, r: 0.055, label: "a sky bird" },
  kite:    { x: 0.690, y: 0.300, r: 0.058, label: "the kite" },
  window:  { x: 0.193, y: 0.613, r: 0.052, label: "a lit window" },
  sign:    { x: 0.468, y: 0.513, r: 0.055, label: "the shop sign" },
  smoke:   { x: 0.120, y: 0.430, r: 0.060, label: "chimney smoke" },
  cat:     { x: 0.520, y: 0.700, r: 0.058, label: "the bridge cat" },
  sail:    { x: 0.315, y: 0.805, r: 0.062, label: "the boat sail" },
  flower:  { x: 0.895, y: 0.920, r: 0.058, label: "a foreground flower" },
  blossom: { x: 0.895, y: 0.443, r: 0.062, label: "the blossom tree" },
  flag:    { x: 0.671, y: 0.725, r: 0.052, label: "the harbour flag" },
};

export const LEVELS = [
  {
    name: "Harbour Dusk", time: 100, hints: 3,
    sky: ["#2b3a7d", "#7a4a8c", "#e88ca0"], water: "#274b73", hill: "#2e3560",
    diffs: ["moon", "lantern", "window", "cat", "sail"],
  },
  {
    name: "Lantern Night", time: 90, hints: 3,
    sky: ["#141b4d", "#3c2a6e", "#8c4a7d"], water: "#1d3a5f", hill: "#232a52",
    diffs: ["moon", "bird", "kite", "sign", "smoke", "cat", "flower"],
  },
  {
    name: "Festival Midnight", time: 80, hints: 2,
    sky: ["#0b1038", "#2c1e5e", "#6e3568"], water: "#16294d", hill: "#1a2148",
    diffs: ["lantern", "bird", "kite", "window", "sign", "blossom", "sail", "flag", "flower"],
  },
];

export const WRONG_PENALTY_SECONDS = 5;
export const FIND_POINTS = 100;
