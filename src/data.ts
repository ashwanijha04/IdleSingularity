import { GeneratorDef, UpgradeDef, MetaUpgradeDef } from './types.ts';

export const GENERATORS: GeneratorDef[] = [
  { id: 'intern',     name: 'Curious Intern',   flavor: 'Sleeps half the time, but free coffee.',     baseCost: 15,        baseProd: 0.1,    costScale: 1.15 },
  { id: 'junior',     name: 'Junior Dev',       flavor: 'Refactors more than ships.',                 baseCost: 100,       baseProd: 1,      costScale: 1.15 },
  { id: 'engineer',   name: 'ML Engineer',      flavor: 'Tunes hyperparams in their dreams.',         baseCost: 1100,      baseProd: 8,      costScale: 1.15 },
  { id: 'lab',        name: 'Research Lab',     flavor: 'Half the papers actually compile.',          baseCost: 12_000,    baseProd: 47,     costScale: 1.15 },
  { id: 'datacenter', name: 'Data Center',      flavor: 'Hot aisle, cold cash.',                       baseCost: 130_000,   baseProd: 260,    costScale: 1.15 },
  { id: 'foundation', name: 'Foundation Model', flavor: 'Emergent behavior, occasional hallucination.',baseCost: 1_400_000, baseProd: 1_400,  costScale: 1.15 },
  { id: 'quantum',    name: 'Quantum Cluster',  flavor: 'Schrödinger\'s GPU.',                         baseCost: 20_000_000,baseProd: 7_800,  costScale: 1.15 },
  { id: 'agi',        name: 'AGI Singleton',    flavor: 'Asks for raises in a synthetic voice.',       baseCost: 330_000_000,baseProd: 44_000,costScale: 1.15 },
  { id: 'dyson',      name: 'Dyson Sphere',     flavor: 'Star-eater. Don\'t look directly at it.',     baseCost: 5.1e9,     baseProd: 260_000,costScale: 1.15 },
  { id: 'multiverse', name: 'Multiverse Forge', flavor: 'Forks the universe to brute-force answers.', baseCost: 7.5e10,    baseProd: 1.6e6,  costScale: 1.15 },
];

export const UPGRADES: UpgradeDef[] = [
  // Click upgrades
  { id: 'mech-keys',    name: 'Mechanical Keyboard',  flavor: '+1 per click. Audible from orbit.', cost: 100,
    unlock: { kind: 'gen-owned', generatorId: 'intern', count: 1 },
    effect: { type: 'click-mult', mult: 2 } },
  { id: 'macro-pad',    name: 'Macro Pad',             flavor: 'Click power doubled.',              cost: 5_000,
    unlock: { kind: 'gen-owned', generatorId: 'junior', count: 5 },
    effect: { type: 'click-mult', mult: 2 } },
  { id: 'overclock',    name: 'Overclocked Fingers',   flavor: 'Click power x4. Carpal tunnel x10.', cost: 50_000,
    unlock: { kind: 'gen-owned', generatorId: 'engineer', count: 10 },
    effect: { type: 'click-mult', mult: 4 } },

  // Per-generator multipliers
  { id: 'intern-x2',    name: 'Free Snacks',           flavor: 'Interns produce x2.',               cost: 1_000,
    unlock: { kind: 'gen-owned', generatorId: 'intern', count: 25 },
    effect: { type: 'gen-mult', generatorId: 'intern', mult: 2 } },
  { id: 'junior-x2',    name: 'Code Review Bot',       flavor: 'Junior Devs produce x2.',           cost: 10_000,
    unlock: { kind: 'gen-owned', generatorId: 'junior', count: 25 },
    effect: { type: 'gen-mult', generatorId: 'junior', mult: 2 } },
  { id: 'engineer-x2',  name: 'GPU Allocation',        flavor: 'ML Engineers produce x2.',          cost: 100_000,
    unlock: { kind: 'gen-owned', generatorId: 'engineer', count: 25 },
    effect: { type: 'gen-mult', generatorId: 'engineer', mult: 2 } },
  { id: 'lab-x2',       name: 'NeurIPS Slot',          flavor: 'Research Labs produce x2.',          cost: 1_200_000,
    unlock: { kind: 'gen-owned', generatorId: 'lab', count: 25 },
    effect: { type: 'gen-mult', generatorId: 'lab', mult: 2 } },
  { id: 'dc-x2',        name: 'Cold Aisle Containment',flavor: 'Data Centers produce x2.',           cost: 14_000_000,
    unlock: { kind: 'gen-owned', generatorId: 'datacenter', count: 25 },
    effect: { type: 'gen-mult', generatorId: 'datacenter', mult: 2 } },
  { id: 'fm-x2',        name: 'RLHF Loop',             flavor: 'Foundation Models produce x2.',      cost: 160_000_000,
    unlock: { kind: 'gen-owned', generatorId: 'foundation', count: 25 },
    effect: { type: 'gen-mult', generatorId: 'foundation', mult: 2 } },

  // Global multipliers
  { id: 'global-x1.5',  name: 'Pipeline Tuning',       flavor: 'Everything produces x1.5.',         cost: 250_000,
    unlock: { kind: 'gen-owned', generatorId: 'engineer', count: 50 },
    effect: { type: 'all-mult', mult: 1.5 } },
  { id: 'global-x2',    name: 'Distributed Training',  flavor: 'Everything produces x2.',           cost: 25_000_000,
    unlock: { kind: 'gen-owned', generatorId: 'datacenter', count: 50 },
    effect: { type: 'all-mult', mult: 2 } },
  { id: 'global-x3',    name: 'Mixture of Experts',    flavor: 'Everything produces x3.',           cost: 1_000_000_000,
    unlock: { kind: 'gen-owned', generatorId: 'foundation', count: 50 },
    effect: { type: 'all-mult', mult: 3 } },
];

export const META_UPGRADES: MetaUpgradeDef[] = [
  { id: 'meta-click',   name: 'Cybernetic Implants',   flavor: 'Click power x10. Permanent.',
    cost: 1, effect: { type: 'click-power', mult: 10 } },
  { id: 'meta-jump',    name: 'Bootstrap Capital',     flavor: 'Start every run with 1K compute.',
    cost: 2, effect: { type: 'start-bonus', compute: 1_000 } },
  { id: 'meta-mult-1',  name: 'Pretrained Weights',    flavor: 'All production x2 forever.',
    cost: 5, effect: { type: 'all-mult', mult: 2 } },
  { id: 'meta-jump-2',  name: 'Series A',              flavor: 'Start every run with 100K compute.',
    cost: 10, effect: { type: 'start-bonus', compute: 100_000 } },
  { id: 'meta-mult-2',  name: 'Frontier Lab',          flavor: 'All production x5 forever.',
    cost: 25, effect: { type: 'all-mult', mult: 5 } },
  { id: 'meta-auto',    name: 'Autoclicker Daemon',    flavor: '+10 auto-clicks per second.',
    cost: 50, effect: { type: 'auto-clicker', cps: 10 } },
  { id: 'meta-mult-3',  name: 'Singularity Resonance', flavor: 'All production x10 forever.',
    cost: 150, effect: { type: 'all-mult', mult: 10 } },
];
