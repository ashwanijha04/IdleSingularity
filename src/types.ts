export interface GeneratorState {
  id: string;
  owned: number;
}

export interface UpgradeState {
  id: string;
  purchased: boolean;
}

export interface MetaUpgradeState {
  id: string;
  purchased: boolean;
}

export interface GameState {
  // Per-run resources (reset on Singularity).
  compute: number;             // current compute (¢)
  lifetimeCompute: number;     // earned this run; resets on prestige
  totalClicks: number;         // resets on prestige
  generators: GeneratorState[];
  upgrades: UpgradeState[];

  // Persistent across runs.
  insight: number;             // meta-currency
  metaUpgrades: MetaUpgradeState[];
  ascensions: number;
  allTimeCompute: number;      // never resets

  // Bookkeeping.
  lastTick: number;            // ms epoch — used for offline catch-up
  startedAt: number;
}

export interface GeneratorDef {
  id: string;
  name: string;
  flavor: string;
  baseCost: number;
  baseProd: number;            // compute per second
  costScale: number;           // typically 1.15
}

export type UpgradeKind =
  | { type: 'click-mult'; mult: number }
  | { type: 'gen-mult'; generatorId: string; mult: number }
  | { type: 'all-mult'; mult: number };

export interface UpgradeDef {
  id: string;
  name: string;
  flavor: string;
  cost: number;
  // Visibility gate so we don't drown the player at turn 1.
  unlock: { kind: 'gen-owned'; generatorId: string; count: number };
  effect: UpgradeKind;
}

export type MetaUpgradeKind =
  | { type: 'click-power'; mult: number }
  | { type: 'all-mult'; mult: number }
  | { type: 'start-bonus'; compute: number }
  | { type: 'auto-clicker'; cps: number };

export interface MetaUpgradeDef {
  id: string;
  name: string;
  flavor: string;
  cost: number;                // in Insight
  effect: MetaUpgradeKind;
}
