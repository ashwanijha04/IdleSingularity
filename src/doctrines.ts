import { DoctrineDef } from './types.ts';

// Doctrines are picked at the start of each run from a random draw. Each one
// changes how the run plays — slow-and-steady, click-heavy, cheap-early,
// late-flex, chaotic, or speed-prestige. The "Standard" doctrine is always
// offered as a control so you can opt out.
export const DOCTRINES: DoctrineDef[] = [
  {
    id: 'standard',
    name: 'Standard Run',
    flavor: 'No special protocol. Just bootstrap and grind.',
    hue: 220,
    effects: [],
  },
  {
    id: 'open-source',
    name: 'Open Source',
    flavor: 'All production +50%. Click power halved. Knowledge wants to be free.',
    hue: 145,
    effects: [
      { type: 'all-mult', mult: 1.5 },
      { type: 'click-mult', mult: 0.5 },
    ],
  },
  {
    id: 'stealth-lab',
    name: 'Stealth Lab',
    flavor: 'Click power ×10. All production ×0.7. Move fast, ship rarely.',
    hue: 300,
    effects: [
      { type: 'click-mult', mult: 10 },
      { type: 'all-mult', mult: 0.7 },
    ],
  },
  {
    id: 'hyperscaler',
    name: 'Hyperscaler',
    flavor: 'Tier 1–4 generators cost half. Tier 7–10 generators cost 50% more.',
    hue: 200,
    effects: [
      { type: 'tier-cost', tierStart: 0, tierEnd: 3, mult: 0.5 },
      { type: 'tier-cost', tierStart: 6, tierEnd: 9, mult: 1.5 },
    ],
  },
  {
    id: 'late-bloomer',
    name: 'Late Bloomer',
    flavor: 'Tier 1–5 produce ×0.7. Tier 6–10 produce ×2.0.',
    hue: 35,
    effects: [
      { type: 'tier-prod', tierStart: 0, tierEnd: 4, mult: 0.7 },
      { type: 'tier-prod', tierStart: 5, tierEnd: 9, mult: 2.0 },
    ],
  },
  {
    id: 'compute-cartel',
    name: 'Compute Cartel',
    flavor: 'Every 10s, one random generator goes ×2 for 5s. Nothing illegal.',
    hue: 50,
    effects: [
      { type: 'cartel-burst' },
    ],
  },
  {
    id: 'doomsday-hedge',
    name: 'Doomsday Hedge',
    flavor: 'Production ×0.7 — but Insight gain on prestige is ×3. Speedrun the Singularity.',
    hue: 350,
    effects: [
      { type: 'all-mult', mult: 0.7 },
      { type: 'insight-mult', mult: 3 },
    ],
  },
  {
    id: 'bootstrap',
    name: 'Bootstrap',
    flavor: 'Start the run with 25K compute. All production −15%.',
    hue: 170,
    effects: [
      { type: 'start-compute', amount: 25_000 },
      { type: 'all-mult', mult: 0.85 },
    ],
  },
];

export function doctrineById(id: string | undefined): DoctrineDef | undefined {
  return DOCTRINES.find(d => d.id === id);
}

// Sample N distinct doctrines for the picker. Always includes "standard" so
// players have a sane no-op option even on a bad draw.
export function rollDoctrineChoices(n = 4): string[] {
  const pool = DOCTRINES.filter(d => d.id !== 'standard');
  const shuffled = pool.slice().sort(() => Math.random() - 0.5);
  return ['standard', ...shuffled.slice(0, n - 1).map(d => d.id)];
}
