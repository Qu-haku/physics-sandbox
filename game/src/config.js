export const WIDTH = 1280;
export const HEIGHT = 800;
export const YARD = { x: 24, y: 100, w: 1232, h: 553 };
export const FLOOR = 622;
export const STEP = 1000 / 60;
export const BUDGET = 360;
export const BILL_RATES = { blocks: 120, tnt: 180, ammo: 25 };
export const CUT_LINE = 491;
export const GOAL = { x: 801, y: 517, w: 148, h: 105 };
export const INK = '#1c262a';
export const PAPER = '#f5dfb2';
export const AMBER = '#ffbd46';
export const RED = '#ee6050';
export const GREEN = '#b8de83';

export const TOOLS = [
  { id: 'wood', name: 'Timber', cost: 12, w: 112, h: 16, long: true },
  { id: 'steel', name: 'Girder', cost: 24, w: 142, h: 19, long: true },
  { id: 'plank', name: 'Plank', cost: 8, w: 86, h: 10, long: true },
  { id: 'wheel', name: 'Wheel', cost: 18, w: 43, h: 43, round: true },
  { id: 'rubber', name: 'Ball', cost: 10, w: 36, h: 36, round: true },
  { id: 'rope', name: 'Rope', cost: 9, w: 95, h: 5, long: true },
  { id: 'tnt', name: 'TNT', cost: 32, w: 30, h: 42 },
  { id: 'cannon', name: 'Cannon', cost: 68, w: 62, h: 36 }
];
export const byId = Object.fromEntries(TOOLS.map(tool => [tool.id, tool]));
