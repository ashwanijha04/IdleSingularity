import { GameState, GeneratorDef, UpgradeDef, MetaUpgradeDef } from './types.ts';
import { GENERATORS, UPGRADES, META_UPGRADES } from './data.ts';

const STORAGE_KEY = 'idle-singularity:save:v1';
const MAX_OFFLINE_SECONDS = 60 * 60 * 8; // cap offline catch-up at 8 hours

export function freshState(insight = 0, metaIds: string[] = [], ascensions = 0, allTimeCompute = 0): GameState {
  const startBonus = metaIds.reduce((sum, id) => {
    const m = META_UPGRADES.find(x => x.id === id);
    if (m && m.effect.type === 'start-bonus') return sum + m.effect.compute;
    return sum;
  }, 0);

  return {
    compute: startBonus,
    lifetimeCompute: startBonus,
    totalClicks: 0,
    generators: GENERATORS.map(g => ({ id: g.id, owned: 0 })),
    upgrades: UPGRADES.map(u => ({ id: u.id, purchased: false })),
    insight,
    metaUpgrades: metaIds.map(id => ({ id, purchased: true })),
    ascensions,
    allTimeCompute,
    lastTick: Date.now(),
    startedAt: Date.now(),
  };
}

// Cost of the next purchase of a generator (compounds with each owned).
export function generatorCost(def: GeneratorDef, owned: number): number {
  return Math.ceil(def.baseCost * Math.pow(def.costScale, owned));
}

// Total production per second across all generators, applying all multipliers.
export function totalProduction(state: GameState): number {
  const allMult = globalMultiplier(state);
  let total = 0;
  for (const def of GENERATORS) {
    const owned = state.generators.find(g => g.id === def.id)?.owned ?? 0;
    if (owned === 0) continue;
    total += owned * def.baseProd * generatorMultiplier(state, def.id) * allMult;
  }
  return total;
}

export function generatorMultiplier(state: GameState, generatorId: string): number {
  let mult = 1;
  for (const u of state.upgrades) {
    if (!u.purchased) continue;
    const def = UPGRADES.find(d => d.id === u.id);
    if (!def) continue;
    if (def.effect.type === 'gen-mult' && def.effect.generatorId === generatorId) {
      mult *= def.effect.mult;
    }
  }
  return mult;
}

export function globalMultiplier(state: GameState): number {
  let mult = 1;
  for (const u of state.upgrades) {
    if (!u.purchased) continue;
    const def = UPGRADES.find(d => d.id === u.id);
    if (def && def.effect.type === 'all-mult') mult *= def.effect.mult;
  }
  for (const m of state.metaUpgrades) {
    const def = META_UPGRADES.find(d => d.id === m.id);
    if (def && def.effect.type === 'all-mult') mult *= def.effect.mult;
  }
  return mult;
}

export function clickPower(state: GameState): number {
  let base = 1;
  for (const u of state.upgrades) {
    if (!u.purchased) continue;
    const def = UPGRADES.find(d => d.id === u.id);
    if (def && def.effect.type === 'click-mult') base *= def.effect.mult;
  }
  for (const m of state.metaUpgrades) {
    const def = META_UPGRADES.find(d => d.id === m.id);
    if (def && def.effect.type === 'click-power') base *= def.effect.mult;
  }
  return base * globalMultiplier(state);
}

export function autoClickRate(state: GameState): number {
  let cps = 0;
  for (const m of state.metaUpgrades) {
    const def = META_UPGRADES.find(d => d.id === m.id);
    if (def && def.effect.type === 'auto-clicker') cps += def.effect.cps;
  }
  return cps;
}

// Visibility: an upgrade only shows after its unlock condition is met.
export function isUpgradeVisible(state: GameState, def: UpgradeDef): boolean {
  if (def.unlock.kind === 'gen-owned') {
    const owned = state.generators.find(g => g.id === def.unlock.generatorId)?.owned ?? 0;
    return owned >= def.unlock.count;
  }
  return true;
}

// Insight gained from prestiging right now.
// Tuned so first prestige hits ~5–10 Insight after the first ~30 minutes of play.
export function pendingInsight(state: GameState): number {
  if (state.lifetimeCompute < 1e9) return 0;
  return Math.floor(15 * Math.sqrt(state.lifetimeCompute / 1e12));
}

export function canPrestige(state: GameState): boolean {
  return pendingInsight(state) > 0;
}

export function prestige(state: GameState): GameState {
  const gained = pendingInsight(state);
  return freshState(
    state.insight + gained,
    state.metaUpgrades.map(m => m.id),
    state.ascensions + 1,
    state.allTimeCompute,
  );
}

// Apply a tick of `seconds` worth of production. Mutates a copy and returns it.
// Centralized so click/tick/offline all go through the same accumulator.
export function tick(state: GameState, seconds: number): GameState {
  if (seconds <= 0) return state;
  const prodPerSec = totalProduction(state);
  const earned = prodPerSec * seconds;
  const auto = autoClickRate(state) * seconds;
  const fromAuto = auto * clickPower(state);
  const totalEarned = earned + fromAuto;
  return {
    ...state,
    compute: state.compute + totalEarned,
    lifetimeCompute: state.lifetimeCompute + totalEarned,
    allTimeCompute: state.allTimeCompute + totalEarned,
    totalClicks: state.totalClicks + auto,
    lastTick: Date.now(),
  };
}

export function buyGenerator(state: GameState, generatorId: string): GameState {
  const def = GENERATORS.find(g => g.id === generatorId);
  if (!def) return state;
  const cur = state.generators.find(g => g.id === generatorId);
  if (!cur) return state;
  const cost = generatorCost(def, cur.owned);
  if (state.compute < cost) return state;
  return {
    ...state,
    compute: state.compute - cost,
    generators: state.generators.map(g => g.id === generatorId ? { ...g, owned: g.owned + 1 } : g),
  };
}

export function buyUpgrade(state: GameState, upgradeId: string): GameState {
  const def = UPGRADES.find(u => u.id === upgradeId);
  if (!def) return state;
  const cur = state.upgrades.find(u => u.id === upgradeId);
  if (!cur || cur.purchased) return state;
  if (state.compute < def.cost) return state;
  return {
    ...state,
    compute: state.compute - def.cost,
    upgrades: state.upgrades.map(u => u.id === upgradeId ? { ...u, purchased: true } : u),
  };
}

export function buyMetaUpgrade(state: GameState, upgradeId: string): GameState {
  const def = META_UPGRADES.find(m => m.id === upgradeId);
  if (!def) return state;
  if (state.metaUpgrades.some(m => m.id === upgradeId)) return state;
  if (state.insight < def.cost) return state;
  return {
    ...state,
    insight: state.insight - def.cost,
    metaUpgrades: [...state.metaUpgrades, { id: upgradeId, purchased: true }],
  };
}

export function clickOnce(state: GameState): GameState {
  const power = clickPower(state);
  return {
    ...state,
    compute: state.compute + power,
    lifetimeCompute: state.lifetimeCompute + power,
    allTimeCompute: state.allTimeCompute + power,
    totalClicks: state.totalClicks + 1,
  };
}

// Persistence ---------------------------------------------------------

export function saveState(state: GameState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, lastTick: Date.now() }));
  } catch {
    // ignore quota / private mode
  }
}

export function loadState(): { state: GameState; offlineSeconds: number } | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.generators)) return null;
    // Backfill any new generators / upgrades the player hadn't seen yet.
    const generators = GENERATORS.map(g => parsed.generators.find(p => p.id === g.id) ?? { id: g.id, owned: 0 });
    const upgrades = UPGRADES.map(u => parsed.upgrades.find(p => p.id === u.id) ?? { id: u.id, purchased: false });
    const offlineSeconds = Math.min((Date.now() - parsed.lastTick) / 1000, MAX_OFFLINE_SECONDS);
    return {
      state: { ...parsed, generators, upgrades },
      offlineSeconds: Math.max(0, offlineSeconds),
    };
  } catch {
    return null;
  }
}

export function clearSave(): void {
  try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
}

// Convenience for components that need both the def and dynamic data.
export function getGeneratorDef(id: string): GeneratorDef | undefined {
  return GENERATORS.find(g => g.id === id);
}
export function getUpgradeDef(id: string): UpgradeDef | undefined {
  return UPGRADES.find(u => u.id === id);
}
export function getMetaUpgradeDef(id: string): MetaUpgradeDef | undefined {
  return META_UPGRADES.find(m => m.id === id);
}
