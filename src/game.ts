import { ActiveBuff, EventDef, EventEffect, EventOption, GameState, GeneratorDef, MetaUpgradeDef, UpgradeDef } from './types.ts';
import { GENERATORS, UPGRADES, META_UPGRADES } from './data.ts';
import { DOCTRINES, doctrineById, rollDoctrineChoices } from './doctrines.ts';
import { EVENTS, eventById, rollEvent } from './events.ts';

const STORAGE_KEY = 'idle-singularity:save:v1';
const MAX_OFFLINE_SECONDS = 60 * 60 * 8;
const EVENT_INTERVAL_MIN_SEC = 35;
const EVENT_INTERVAL_MAX_SEC = 75;
const EVENT_GATE_MIN_GEN = 2;            // need at least one generator before any event spawns

let _buffId = 1;
const newBuffId = () => `b${_buffId++}-${Math.random().toString(36).slice(2, 7)}`;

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
    needsDoctrinePick: true,
    doctrineChoices: rollDoctrineChoices(),
    buffs: [],
    lastEventAt: 0,
    lastCartelAt: 0,
    lastTick: Date.now(),
    startedAt: Date.now(),
  };
}

// --- Doctrine helpers ------------------------------------------------------

function generatorTierIndex(genId: string): number {
  return GENERATORS.findIndex(g => g.id === genId);
}

function doctrineProductionMult(state: GameState, generatorId: string): number {
  const d = doctrineById(state.doctrineId);
  if (!d) return 1;
  let mult = 1;
  const tier = generatorTierIndex(generatorId);
  for (const e of d.effects) {
    if (e.type === 'all-mult') mult *= e.mult;
    else if (e.type === 'tier-prod' && tier >= e.tierStart && tier <= e.tierEnd) mult *= e.mult;
  }
  return mult;
}

function doctrineCostMult(state: GameState, generatorId: string): number {
  const d = doctrineById(state.doctrineId);
  if (!d) return 1;
  let mult = 1;
  const tier = generatorTierIndex(generatorId);
  for (const e of d.effects) {
    if (e.type === 'tier-cost' && tier >= e.tierStart && tier <= e.tierEnd) mult *= e.mult;
  }
  return mult;
}

function doctrineClickMult(state: GameState): number {
  const d = doctrineById(state.doctrineId);
  if (!d) return 1;
  let mult = 1;
  for (const e of d.effects) {
    if (e.type === 'click-mult') mult *= e.mult;
    else if (e.type === 'all-mult') mult *= e.mult;
  }
  return mult;
}

function doctrineInsightMult(state: GameState): number {
  const d = doctrineById(state.doctrineId);
  if (!d) return 1;
  return d.effects.reduce((m, e) => e.type === 'insight-mult' ? m * e.mult : m, 1);
}

// --- Buff helpers ---------------------------------------------------------

function activeBuffs(state: GameState, now: number): ActiveBuff[] {
  return state.buffs.filter(b => b.expiresAt > now);
}

function buffAllMult(state: GameState, now: number): number {
  let mult = 1;
  for (const b of activeBuffs(state, now)) {
    if (b.kind.type === 'all-mult') mult *= b.kind.mult;
    else if (b.kind.type === 'pause-prod') mult = 0;
  }
  return mult;
}

function buffGenMult(state: GameState, generatorId: string, now: number): number {
  let mult = 1;
  for (const b of activeBuffs(state, now)) {
    if (b.kind.type === 'gen-mult' && b.kind.generatorId === generatorId) mult *= b.kind.mult;
  }
  return mult;
}

function buffClickMult(state: GameState, now: number): number {
  let mult = 1;
  for (const b of activeBuffs(state, now)) {
    if (b.kind.type === 'click-mult') mult *= b.kind.mult;
    else if (b.kind.type === 'all-mult') mult *= b.kind.mult;
  }
  return mult;
}

function buffCostMult(state: GameState, now: number): number {
  let mult = 1;
  for (const b of activeBuffs(state, now)) {
    if (b.kind.type === 'cost-mult') mult *= b.kind.mult;
  }
  return mult;
}

// --- Public derived getters -----------------------------------------------

export function generatorCost(def: GeneratorDef, owned: number, state: GameState, now: number = Date.now()): number {
  const base = def.baseCost * Math.pow(def.costScale, owned);
  return Math.ceil(base * doctrineCostMult(state, def.id) * buffCostMult(state, now));
}

export function upgradeCost(def: UpgradeDef, state: GameState, now: number = Date.now()): number {
  return Math.ceil(def.cost * buffCostMult(state, now));
}

export function totalProduction(state: GameState, now: number = Date.now()): number {
  const allMult = globalMultiplier(state) * buffAllMult(state, now);
  if (allMult === 0) return 0;
  let total = 0;
  for (const def of GENERATORS) {
    const owned = state.generators.find(g => g.id === def.id)?.owned ?? 0;
    if (owned === 0) continue;
    const perOne = def.baseProd
      * generatorMultiplier(state, def.id)
      * doctrineProductionMult(state, def.id)
      * buffGenMult(state, def.id, now);
    total += owned * perOne * allMult;
  }
  return total;
}

export function generatorPerOne(state: GameState, def: GeneratorDef, now: number = Date.now()): number {
  return def.baseProd
    * generatorMultiplier(state, def.id)
    * doctrineProductionMult(state, def.id)
    * buffGenMult(state, def.id, now)
    * globalMultiplier(state)
    * buffAllMult(state, now);
}

export function generatorMultiplier(state: GameState, generatorId: string): number {
  let mult = 1;
  for (const u of state.upgrades) {
    if (!u.purchased) continue;
    const def = UPGRADES.find(d => d.id === u.id);
    if (!def) continue;
    if (def.effect.type === 'gen-mult' && def.effect.generatorId === generatorId) mult *= def.effect.mult;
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

export function clickPower(state: GameState, now: number = Date.now()): number {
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
  return base * globalMultiplier(state) * doctrineClickMult(state) * buffClickMult(state, now);
}

export function autoClickRate(state: GameState): number {
  let cps = 0;
  for (const m of state.metaUpgrades) {
    const def = META_UPGRADES.find(d => d.id === m.id);
    if (def && def.effect.type === 'auto-clicker') cps += def.effect.cps;
  }
  return cps;
}

export function isUpgradeVisible(state: GameState, def: UpgradeDef): boolean {
  if (def.unlock.kind === 'gen-owned') {
    const owned = state.generators.find(g => g.id === def.unlock.generatorId)?.owned ?? 0;
    return owned >= def.unlock.count;
  }
  return true;
}

// --- Prestige -------------------------------------------------------------

export function pendingInsight(state: GameState): number {
  if (state.lifetimeCompute < 1e9) return 0;
  return Math.floor(15 * Math.sqrt(state.lifetimeCompute / 1e12) * doctrineInsightMult(state));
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

// --- Tick -----------------------------------------------------------------

// Production-only tick. Used for both the realtime loop and offline catch-up.
export function tick(state: GameState, seconds: number, now: number = Date.now()): GameState {
  if (seconds <= 0) return state;
  if (state.needsDoctrinePick) {
    return { ...state, lastTick: now };
  }
  const prodPerSec = totalProduction(state, now);
  const earned = prodPerSec * seconds;
  const auto = autoClickRate(state) * seconds;
  const fromAuto = auto * clickPower(state, now);
  const totalEarned = earned + fromAuto;
  return {
    ...state,
    compute: state.compute + totalEarned,
    lifetimeCompute: state.lifetimeCompute + totalEarned,
    allTimeCompute: state.allTimeCompute + totalEarned,
    totalClicks: state.totalClicks + auto,
    lastTick: now,
  };
}

// Realtime-only step: buff decay, doctrine cartel bursts, event scheduling.
// Called from the React interval, NOT from offline catch-up.
export function realtimeStep(state: GameState, now: number): GameState {
  let next = state;

  // Drop expired buffs.
  const live = next.buffs.filter(b => b.expiresAt > now);
  if (live.length !== next.buffs.length) next = { ...next, buffs: live };

  // Drop expired pending event by auto-resolving its default option.
  if (next.pendingEvent && next.pendingEvent.expiresAt <= now) {
    const def = eventById(next.pendingEvent.defId);
    if (def) {
      const fallback = def.options.find(o => o.isDefault) ?? def.options[def.options.length - 1];
      next = applyEventOption(next, def, fallback, now);
    }
    next = { ...next, pendingEvent: undefined };
  }

  // Compute Cartel doctrine: every 10s, drop a 5s 2× buff on a random owned generator.
  const d = doctrineById(next.doctrineId);
  if (d && d.effects.some(e => e.type === 'cartel-burst')) {
    if (now - next.lastCartelAt > 10_000) {
      const ownedGens = next.generators.filter(g => g.owned > 0);
      if (ownedGens.length > 0) {
        const target = ownedGens[Math.floor(Math.random() * ownedGens.length)];
        const buff: ActiveBuff = {
          id: newBuffId(),
          source: 'Cartel Surge',
          hue: 50,
          expiresAt: now + 5_000,
          kind: { type: 'gen-mult', generatorId: target.id, mult: 2 },
        };
        next = { ...next, buffs: [...next.buffs, buff], lastCartelAt: now };
      } else {
        next = { ...next, lastCartelAt: now }; // wait until they buy something
      }
    }
  }

  // Random event scheduling. Skip if a doctrine pick is pending or one is already active.
  if (!next.pendingEvent && !next.needsDoctrinePick) {
    const ownsAny = (next.generators.find(g => g.owned >= EVENT_GATE_MIN_GEN) ?? null) !== null;
    if (ownsAny) {
      if (next.lastEventAt === 0) {
        // Seed first spawn time so events start coming after a short delay.
        next = { ...next, lastEventAt: now - (EVENT_INTERVAL_MIN_SEC - 20) * 1000 };
      } else {
        const elapsed = (now - next.lastEventAt) / 1000;
        if (elapsed > EVENT_INTERVAL_MIN_SEC) {
          // Probability ramps up between MIN and MAX so spawns feel organic.
          const t = Math.min(1, (elapsed - EVENT_INTERVAL_MIN_SEC) / (EVENT_INTERVAL_MAX_SEC - EVENT_INTERVAL_MIN_SEC));
          if (Math.random() < t * 0.05) {
            const def = rollEvent(next);
            if (def) {
              next = {
                ...next,
                pendingEvent: {
                  defId: def.id,
                  spawnedAt: now,
                  expiresAt: now + def.durationSec * 1000,
                },
                lastEventAt: now,
              };
            }
          }
        }
      }
    }
  }

  return next;
}

// --- Mutations ------------------------------------------------------------

export function buyGenerator(state: GameState, generatorId: string, now: number = Date.now()): GameState {
  const def = GENERATORS.find(g => g.id === generatorId);
  if (!def) return state;
  const cur = state.generators.find(g => g.id === generatorId);
  if (!cur) return state;
  const cost = generatorCost(def, cur.owned, state, now);
  if (state.compute < cost) return state;
  return {
    ...state,
    compute: state.compute - cost,
    generators: state.generators.map(g => g.id === generatorId ? { ...g, owned: g.owned + 1 } : g),
  };
}

export function buyUpgrade(state: GameState, upgradeId: string, now: number = Date.now()): GameState {
  const def = UPGRADES.find(u => u.id === upgradeId);
  if (!def) return state;
  const cur = state.upgrades.find(u => u.id === upgradeId);
  if (!cur || cur.purchased) return state;
  const cost = upgradeCost(def, state, now);
  if (state.compute < cost) return state;
  return {
    ...state,
    compute: state.compute - cost,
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

export function clickOnce(state: GameState, now: number = Date.now()): GameState {
  if (state.needsDoctrinePick) return state;
  const power = clickPower(state, now);
  return {
    ...state,
    compute: state.compute + power,
    lifetimeCompute: state.lifetimeCompute + power,
    allTimeCompute: state.allTimeCompute + power,
    totalClicks: state.totalClicks + 1,
  };
}

// Doctrine pick.
export function pickDoctrine(state: GameState, doctrineId: string): GameState {
  const def = doctrineById(doctrineId);
  if (!def) return state;
  let next: GameState = { ...state, doctrineId, needsDoctrinePick: false, doctrineChoices: undefined };
  // Apply start-of-run effects.
  for (const e of def.effects) {
    if (e.type === 'start-compute') {
      next = {
        ...next,
        compute: next.compute + e.amount,
        lifetimeCompute: next.lifetimeCompute + e.amount,
      };
    }
  }
  return next;
}

// Resolve a player choice on a pending event.
export function resolveEvent(state: GameState, optionIndex: number, now: number = Date.now()): GameState {
  if (!state.pendingEvent) return state;
  const def = eventById(state.pendingEvent.defId);
  if (!def) return { ...state, pendingEvent: undefined };
  const option = def.options[optionIndex];
  if (!option) return state;
  return { ...applyEventOption(state, def, option, now), pendingEvent: undefined };
}

function applyEventOption(state: GameState, _def: EventDef, option: EventOption, now: number): GameState {
  let next = state;
  for (const eff of option.effects) {
    next = applyEventEffect(next, eff, now);
  }
  return next;
}

function applyEventEffect(state: GameState, eff: EventEffect, now: number): GameState {
  switch (eff.type) {
    case 'compute-pct': {
      const delta = state.compute * (eff.pct / 100);
      return { ...state, compute: Math.max(0, state.compute + delta) };
    }
    case 'compute-flat': {
      return { ...state, compute: Math.max(0, state.compute + eff.amount) };
    }
    case 'lose-gen-top': {
      // Find highest-tier generator with owned > 0; remove `count` from it.
      const idx = [...state.generators].reverse().findIndex(g => g.owned > 0);
      if (idx === -1) return state;
      const realIdx = state.generators.length - 1 - idx;
      const target = state.generators[realIdx];
      const after = Math.max(0, target.owned - eff.count);
      const generators = state.generators.map((g, i) => i === realIdx ? { ...g, owned: after } : g);
      return { ...state, generators };
    }
    case 'grant-gen-cheapest': {
      // Grant N copies of the second-cheapest tier the player already owns at least 1 of.
      // If they only own one tier, grant the next-up tier instead.
      const ownedTiers = state.generators
        .map((g, i) => ({ tier: i, owned: g.owned, id: g.id }))
        .filter(o => o.owned > 0)
        .sort((a, b) => a.tier - b.tier);
      let targetIdx: number;
      if (ownedTiers.length === 0) targetIdx = 0;
      else if (ownedTiers.length === 1) targetIdx = Math.min(state.generators.length - 1, ownedTiers[0].tier + 1);
      else targetIdx = ownedTiers[1].tier;
      const generators = state.generators.map((g, i) => i === targetIdx ? { ...g, owned: g.owned + eff.count } : g);
      return { ...state, generators };
    }
    case 'add-buff': {
      const buff: ActiveBuff = {
        id: newBuffId(),
        source: eff.buff.source,
        hue: eff.buff.hue,
        kind: eff.buff.kind,
        expiresAt: now + eff.buff.durationSec * 1000,
      };
      return { ...state, buffs: [...state.buffs, buff] };
    }
  }
}

// --- Persistence ----------------------------------------------------------

export function saveState(state: GameState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, lastTick: Date.now() }));
  } catch { /* ignore */ }
}

export function loadState(): { state: GameState; offlineSeconds: number } | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<GameState>;
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.generators)) return null;
    const generators = GENERATORS.map(g => parsed.generators!.find(p => p.id === g.id) ?? { id: g.id, owned: 0 });
    const upgrades = UPGRADES.map(u => parsed.upgrades?.find(p => p.id === u.id) ?? { id: u.id, purchased: false });
    const lastTick = typeof parsed.lastTick === 'number' ? parsed.lastTick : Date.now();
    const offlineSeconds = Math.min((Date.now() - lastTick) / 1000, MAX_OFFLINE_SECONDS);
    const state: GameState = {
      compute: parsed.compute ?? 0,
      lifetimeCompute: parsed.lifetimeCompute ?? 0,
      totalClicks: parsed.totalClicks ?? 0,
      generators,
      upgrades,
      insight: parsed.insight ?? 0,
      metaUpgrades: parsed.metaUpgrades ?? [],
      ascensions: parsed.ascensions ?? 0,
      allTimeCompute: parsed.allTimeCompute ?? 0,
      doctrineId: parsed.doctrineId,
      needsDoctrinePick: parsed.needsDoctrinePick ?? !parsed.doctrineId,
      doctrineChoices: parsed.doctrineChoices ?? rollDoctrineChoices(),
      buffs: [],                       // never restore mid-flight buffs
      pendingEvent: undefined,         // ditto for events
      lastEventAt: 0,
      lastCartelAt: 0,
      lastTick,
      startedAt: parsed.startedAt ?? Date.now(),
    };
    return { state, offlineSeconds: Math.max(0, offlineSeconds) };
  } catch {
    return null;
  }
}

export function clearSave(): void {
  try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
}

export function getGeneratorDef(id: string): GeneratorDef | undefined {
  return GENERATORS.find(g => g.id === id);
}
export function getUpgradeDef(id: string): UpgradeDef | undefined {
  return UPGRADES.find(u => u.id === id);
}
export function getMetaUpgradeDef(id: string): MetaUpgradeDef | undefined {
  return META_UPGRADES.find(m => m.id === id);
}

// Re-export catalogues for components that just want the lists.
export { DOCTRINES, EVENTS };
