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

// Active modifiers that decay over time. Doctrine effects, event rewards/
// penalties, and Cartel-style auto-buffs all flow through this list so the UI
// can show *exactly* what's affecting your numbers right now.
export type BuffKind =
  | { type: 'all-mult'; mult: number }
  | { type: 'click-mult'; mult: number }
  | { type: 'gen-mult'; generatorId: string; mult: number }
  | { type: 'cost-mult'; mult: number }       // discount on next purchases (gen + upgrades)
  | { type: 'pause-prod' };                    // production halts entirely

export interface ActiveBuff {
  id: string;
  source: string;        // human-facing label ("Cartel Surge", "Server Outage", etc.)
  hue: number;           // 0..360 for HSL coloring
  expiresAt: number;     // ms epoch
  kind: BuffKind;
}

// Spawned random events the player must respond to (or auto-resolve to default).
export interface PendingEvent {
  defId: string;
  spawnedAt: number;
  expiresAt: number;
}

export interface GameState {
  // Per-run state (reset on Singularity).
  compute: number;
  lifetimeCompute: number;
  totalClicks: number;
  generators: GeneratorState[];
  upgrades: UpgradeState[];

  // Persistent across runs.
  insight: number;
  metaUpgrades: MetaUpgradeState[];
  ascensions: number;
  allTimeCompute: number;

  // Run modifiers + events.
  doctrineId?: string;
  needsDoctrinePick: boolean;
  doctrineChoices?: string[];      // the 4 IDs offered for the current pick
  buffs: ActiveBuff[];
  pendingEvent?: PendingEvent;
  lastEventAt: number;             // realtime-only timestamp; used to gate spawns
  lastCartelAt: number;            // for Compute Cartel doctrine

  // Bookkeeping.
  lastTick: number;
  startedAt: number;
}

export interface GeneratorDef {
  id: string;
  name: string;
  flavor: string;
  baseCost: number;
  baseProd: number;
  costScale: number;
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
  cost: number;
  effect: MetaUpgradeKind;
}

// Doctrines: roguelike run modifiers. Each is a small bundle of static
// multipliers/cost effects, plus optional `runtime` flags for behaviors that
// fire on a tick (Cartel, etc).
export type DoctrineEffect =
  | { type: 'all-mult'; mult: number }
  | { type: 'click-mult'; mult: number }
  | { type: 'tier-cost'; tierStart: number; tierEnd: number; mult: number }      // 0-indexed inclusive
  | { type: 'tier-prod'; tierStart: number; tierEnd: number; mult: number }
  | { type: 'insight-mult'; mult: number }
  | { type: 'cartel-burst' }                                                      // every 10s, 5s 2× burst on a random gen
  | { type: 'start-compute'; amount: number };

export interface DoctrineDef {
  id: string;
  name: string;
  flavor: string;
  hue: number;
  effects: DoctrineEffect[];
}

// Events: timed prompts during a run. Each option mutates state when chosen.
export type EventEffect =
  | { type: 'compute-pct'; pct: number }                       // negative pct = pay
  | { type: 'compute-flat'; amount: number }
  | { type: 'lose-gen-top'; count: number }
  | { type: 'grant-gen-cheapest'; count: number }
  | { type: 'add-buff'; buff: Omit<ActiveBuff, 'id' | 'expiresAt'> & { durationSec: number } };

export interface EventOption {
  label: string;
  detail: string;          // small subtitle ("Costs 30% compute")
  tone: 'good' | 'bad' | 'neutral';
  effects: EventEffect[];
  isDefault?: boolean;     // chosen if the timer expires
}

export interface EventDef {
  id: string;
  title: string;
  description: string;
  durationSec: number;
  hue: number;
  unlockMinGenerators?: number;   // gate by progress so wave 1 isn't crisis-only
  weight?: number;                // relative spawn weight; default 1
  options: EventOption[];
}
