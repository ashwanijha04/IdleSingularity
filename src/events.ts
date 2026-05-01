import { EventDef } from './types.ts';

// Random timed events. Each spawns a card with options; if the player ignores
// the timer, the option flagged `isDefault` resolves automatically. We keep
// the surface small (5 events) but each has a real decision.
export const EVENTS: EventDef[] = [
  {
    id: 'investor-pulled-funding',
    title: 'Investor Pulled Funding',
    description: 'A lead investor wants out citing "alignment concerns." Pay them out, or watch your top generator walk.',
    durationSec: 14,
    hue: 0,
    unlockMinGenerators: 3,
    options: [
      {
        label: 'Pay them out',
        detail: 'Lose 30% of current compute',
        tone: 'neutral',
        effects: [{ type: 'compute-pct', pct: -30 }],
      },
      {
        label: 'Let them go',
        detail: 'Lose 2 of your highest tier owned',
        tone: 'bad',
        isDefault: true,
        effects: [{ type: 'lose-gen-top', count: 2 }],
      },
    ],
  },
  {
    id: 'breakthrough-discovery',
    title: 'Breakthrough Discovery',
    description: 'A red-team accidentally publishes a paper that triples training efficiency for the next minute.',
    durationSec: 10,
    hue: 145,
    weight: 0.6,
    options: [
      {
        label: 'Capitalize',
        detail: '+200% production for 60 seconds',
        tone: 'good',
        isDefault: true,
        effects: [{
          type: 'add-buff',
          buff: {
            source: 'Breakthrough', hue: 145,
            kind: { type: 'all-mult', mult: 3 },
            durationSec: 60,
          },
        }],
      },
    ],
  },
  {
    id: 'server-outage',
    title: 'Datacenter Cooling Failure',
    description: 'A coolant leak threatens the rack farm. Spend to keep them online or swallow the downtime.',
    durationSec: 10,
    hue: 220,
    unlockMinGenerators: 5,
    options: [
      {
        label: 'Spin up backup',
        detail: 'Lose 20% of current compute',
        tone: 'neutral',
        effects: [{ type: 'compute-pct', pct: -20 }],
      },
      {
        label: 'Take it offline',
        detail: 'Production halted for 25 seconds',
        tone: 'bad',
        isDefault: true,
        effects: [{
          type: 'add-buff',
          buff: {
            source: 'Outage', hue: 220,
            kind: { type: 'pause-prod' },
            durationSec: 25,
          },
        }],
      },
    ],
  },
  {
    id: 'talent-hire-wave',
    title: 'Hiring Wave',
    description: 'Three engineers from a competitor walk into your office. They\'ll join — for free.',
    durationSec: 12,
    hue: 270,
    weight: 0.7,
    unlockMinGenerators: 4,
    options: [
      {
        label: 'Onboard them all',
        detail: '+5 of your second-cheapest generator',
        tone: 'good',
        isDefault: true,
        effects: [{ type: 'grant-gen-cheapest', count: 5 }],
      },
    ],
  },
  {
    id: 'tax-audit',
    title: 'Surprise Tax Audit',
    description: 'A regulator wants 25% of your treasury. Refuse and they\'ll choke production for half a minute.',
    durationSec: 14,
    hue: 30,
    unlockMinGenerators: 6,
    options: [
      {
        label: 'Settle quietly',
        detail: 'Lose 25% of current compute',
        tone: 'neutral',
        effects: [{ type: 'compute-pct', pct: -25 }],
      },
      {
        label: 'Fight in court',
        detail: 'Production ×0.5 for 30 seconds',
        tone: 'bad',
        isDefault: true,
        effects: [{
          type: 'add-buff',
          buff: {
            source: 'Audit', hue: 30,
            kind: { type: 'all-mult', mult: 0.5 },
            durationSec: 30,
          },
        }],
      },
    ],
  },
  {
    id: 'fire-sale',
    title: 'Hardware Fire Sale',
    description: 'A failing competitor is liquidating. Snap up gear at half price for the next 20 seconds.',
    durationSec: 8,
    hue: 195,
    weight: 0.6,
    unlockMinGenerators: 3,
    options: [
      {
        label: 'Buy in bulk',
        detail: 'All purchases 40% off for 20 seconds',
        tone: 'good',
        isDefault: true,
        effects: [{
          type: 'add-buff',
          buff: {
            source: 'Fire Sale', hue: 195,
            kind: { type: 'cost-mult', mult: 0.6 },
            durationSec: 20,
          },
        }],
      },
    ],
  },
];

export function eventById(id: string): EventDef | undefined {
  return EVENTS.find(e => e.id === id);
}

// Pick a random eligible event. Eligibility requires the player to have at
// least the event's `unlockMinGenerators` count in any single tier.
export function rollEvent(state: { generators: { owned: number }[] }): EventDef | undefined {
  const maxOwned = Math.max(0, ...state.generators.map(g => g.owned));
  const eligible = EVENTS.filter(e => maxOwned >= (e.unlockMinGenerators ?? 0));
  if (eligible.length === 0) return undefined;
  // Weighted pick.
  const totalWeight = eligible.reduce((sum, e) => sum + (e.weight ?? 1), 0);
  let r = Math.random() * totalWeight;
  for (const e of eligible) {
    r -= e.weight ?? 1;
    if (r <= 0) return e;
  }
  return eligible[eligible.length - 1];
}
