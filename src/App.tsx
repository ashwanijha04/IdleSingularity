import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { Sparkles, Save, RotateCcw, Brain } from 'lucide-react';
import { GENERATORS, UPGRADES } from './data.ts';
import {
  freshState,
  loadState,
  saveState,
  clearSave,
  tick,
  realtimeStep,
  buyGenerator,
  buyUpgrade,
  buyMetaUpgrade,
  clickOnce,
  clickPower,
  totalProduction,
  pendingInsight,
  isUpgradeVisible,
  upgradeCost,
  pickDoctrine,
  resolveEvent,
  prestige as doPrestige,
} from './game.ts';
import { eventById } from './events.ts';
import { fmt, fmtDuration } from './format.ts';
import { GameState } from './types.ts';
import { GeneratorRow } from './components/GeneratorRow.tsx';
import { UpgradeCard } from './components/UpgradeCard.tsx';
import { PrestigeModal } from './components/PrestigeModal.tsx';
import { ClickPad } from './components/ClickPad.tsx';
import { OfflineModal } from './components/OfflineModal.tsx';
import { DoctrineModal } from './components/DoctrineModal.tsx';
import { EventCard } from './components/EventCard.tsx';
import { ActiveBuffs } from './components/ActiveBuffs.tsx';

const TICK_MS = 100;

export default function App() {
  const initial = useMemo(() => {
    const loaded = loadState();
    if (!loaded) return { state: freshState(), offlineSeconds: 0 };
    return loaded;
  }, []);

  const [state, setState] = useState<GameState>(initial.state);
  const [offlineEarned, setOfflineEarned] = useState<{ seconds: number; earned: number } | null>(null);
  const [showPrestige, setShowPrestige] = useState(false);

  // Apply offline catch-up exactly once on mount.
  const offlineApplied = useRef(false);
  useEffect(() => {
    if (offlineApplied.current) return;
    offlineApplied.current = true;
    if (initial.offlineSeconds > 5 && !initial.state.needsDoctrinePick) {
      setState(prev => {
        const before = prev.compute;
        const next = tick(prev, initial.offlineSeconds);
        setOfflineEarned({ seconds: initial.offlineSeconds, earned: next.compute - before });
        return next;
      });
    }
  }, [initial.offlineSeconds, initial.state.needsDoctrinePick]);

  // Production + realtime tick loop.
  useEffect(() => {
    const id = window.setInterval(() => {
      setState(prev => {
        const now = Date.now();
        const afterStep = realtimeStep(prev, now);
        return tick(afterStep, TICK_MS / 1000, now);
      });
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, []);

  // Auto-save every 5s + visibility change + before unload.
  useEffect(() => {
    const id = window.setInterval(() => saveState(state), 5000);
    const onHide = () => saveState(state);
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('beforeunload', onHide);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('beforeunload', onHide);
    };
  }, [state]);

  const onClick = useCallback(() => setState(s => clickOnce(s)), []);
  const onBuyGen = useCallback((id: string) => setState(s => buyGenerator(s, id)), []);
  const onBuyUpgrade = useCallback((id: string) => setState(s => buyUpgrade(s, id)), []);
  const onBuyMeta = useCallback((id: string) => setState(s => buyMetaUpgrade(s, id)), []);
  const onPrestige = useCallback(() => {
    setState(s => doPrestige(s));
    setShowPrestige(false);
  }, []);
  const onPickDoctrine = useCallback((id: string) => setState(s => pickDoctrine(s, id)), []);
  const onResolveEvent = useCallback((idx: number) => setState(s => resolveEvent(s, idx)), []);

  const reset = () => {
    if (!window.confirm('Wipe ALL progress including Insight? This cannot be undone.')) return;
    clearSave();
    setState(freshState());
  };
  const manualSave = () => saveState(state);

  const cps = totalProduction(state);
  const click = clickPower(state);
  const insightAvailable = pendingInsight(state);
  const visibleUpgrades = UPGRADES.filter(u => isUpgradeVisible(state, u) && !state.upgrades.find(x => x.id === u.id)?.purchased);
  const purchasedUpgrades = UPGRADES.filter(u => state.upgrades.find(x => x.id === u.id)?.purchased);
  const pendingEventDef = state.pendingEvent ? eventById(state.pendingEvent.defId) : undefined;

  return (
    <div className="min-h-screen bg-[#04060f] text-slate-100 font-sans selection:bg-fuchsia-500/30">
      <div className="fixed inset-0 pointer-events-none opacity-[0.04] bg-[radial-gradient(circle_at_20%_20%,rgba(217,70,239,0.6),transparent_50%),radial-gradient(circle_at_80%_30%,rgba(56,189,248,0.4),transparent_50%),radial-gradient(circle_at_50%_90%,rgba(168,85,247,0.5),transparent_50%)]" />

      <header className="sticky top-0 z-40 bg-slate-950/80 backdrop-blur-md border-b border-slate-800">
        <div className="max-w-6xl mx-auto px-4 md:px-6 py-3 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-fuchsia-600 flex items-center justify-center text-white shadow-lg shadow-fuchsia-900/40">
            <Brain size={18} />
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-sm md:text-lg font-black uppercase italic tracking-tighter">Idle Singularity</h1>
            <div className="text-[9px] md:text-[10px] text-slate-500 font-mono uppercase tracking-widest flex items-center gap-2">
              <span>Ascension #{state.ascensions}</span>
              <span className="opacity-30">•</span>
              <span>Played {fmtDuration((Date.now() - state.startedAt) / 1000)}</span>
            </div>
          </div>

          <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg border border-fuchsia-500/30 bg-fuchsia-950/30 text-fuchsia-200">
            <Sparkles size={14} />
            <span className="text-xs font-mono font-bold tabular-nums">{fmt(state.insight, 0)} Insight</span>
          </div>

          <button
            onClick={() => setShowPrestige(true)}
            disabled={state.needsDoctrinePick}
            className={`px-3 md:px-4 py-2 rounded-lg font-black text-xs uppercase tracking-widest transition-all disabled:opacity-30 ${
              insightAvailable > 0
                ? 'bg-fuchsia-600 hover:bg-fuchsia-500 text-white shadow-lg shadow-fuchsia-900/40 animate-pulse-soft'
                : 'bg-slate-800 text-slate-400 hover:text-white'
            }`}
            title={insightAvailable > 0 ? `Ascend now to gain +${insightAvailable} Insight` : 'Need 1B lifetime compute to ascend'}
          >
            <Sparkles size={14} className="inline mr-1.5" />
            {insightAvailable > 0 ? `+${fmt(insightAvailable, 0)}` : 'Ascend'}
          </button>

          <button onClick={manualSave} title="Save" className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-all hidden md:block">
            <Save size={16} />
          </button>
          <button onClick={reset} title="Wipe progress" className="p-2 rounded-lg text-slate-500 hover:text-red-300 hover:bg-red-950/30 transition-all">
            <RotateCcw size={16} />
          </button>
        </div>

        {/* Live resource bar */}
        <div className="border-t border-slate-800/60">
          <div className="max-w-6xl mx-auto px-4 md:px-6 py-2 flex items-center justify-between gap-4">
            <div>
              <div className="text-[9px] md:text-[10px] uppercase font-black tracking-[0.3em] text-emerald-400">Compute</div>
              <div className="text-2xl md:text-3xl font-black text-white tabular-nums">
                {fmt(state.compute)} <span className="text-emerald-400/60 text-base">¢</span>
              </div>
            </div>
            <div className="text-right">
              <div className="text-[9px] md:text-[10px] uppercase font-black tracking-[0.3em] text-blue-400">Per Second</div>
              <div className="text-lg md:text-2xl font-black text-blue-200 tabular-nums">+{fmt(cps)}/s</div>
            </div>
          </div>
        </div>

        <ActiveBuffs doctrineId={state.doctrineId} buffs={state.buffs} />
      </header>

      <main className="max-w-6xl mx-auto px-4 md:px-6 py-6 grid lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)_minmax(0,360px)] gap-6">
        {/* Left: clicker */}
        <section className="order-1 lg:order-1">
          <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-6 sticky top-44">
            <div className="text-[10px] uppercase font-black tracking-[0.3em] text-fuchsia-400 mb-4 text-center">Manual Compute</div>
            <ClickPad perClick={click} onClick={onClick} />
            <div className="mt-5 grid grid-cols-2 gap-3 text-center">
              <div className="p-2 bg-slate-950/50 rounded-xl border border-slate-800">
                <div className="text-[9px] uppercase text-slate-500 font-mono">Total clicks</div>
                <div className="text-sm font-black tabular-nums">{fmt(state.totalClicks, 0)}</div>
              </div>
              <div className="p-2 bg-slate-950/50 rounded-xl border border-slate-800">
                <div className="text-[9px] uppercase text-slate-500 font-mono">All-time</div>
                <div className="text-sm font-black tabular-nums">{fmt(state.allTimeCompute)}</div>
              </div>
            </div>
          </div>
        </section>

        {/* Middle: generators */}
        <section className="order-3 lg:order-2 min-w-0">
          <div className="flex items-center gap-3 mb-3">
            <h2 className="text-xs font-black uppercase tracking-[0.3em] text-emerald-400">Generators</h2>
            <div className="h-px flex-1 bg-emerald-900/30" />
          </div>
          <div className="grid gap-2">
            {GENERATORS.map(g => (
              <GeneratorRow key={g.id} state={state} generatorId={g.id} onBuy={onBuyGen} />
            ))}
          </div>
        </section>

        {/* Right: upgrades */}
        <section className="order-2 lg:order-3 min-w-0">
          <div className="flex items-center gap-3 mb-3">
            <h2 className="text-xs font-black uppercase tracking-[0.3em] text-amber-400">Upgrades</h2>
            <div className="h-px flex-1 bg-amber-900/30" />
          </div>
          {visibleUpgrades.length === 0 && purchasedUpgrades.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500 italic border border-dashed border-slate-800 rounded-2xl">
              Buy a few generators to unlock upgrades.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
              {visibleUpgrades.map(u => {
                const cost = upgradeCost(u, state);
                return (
                  <UpgradeCard
                    key={u.id}
                    def={u}
                    cost={cost}
                    purchased={false}
                    affordable={state.compute >= cost}
                    onBuy={onBuyUpgrade}
                  />
                );
              })}
              {purchasedUpgrades.length > 0 && (
                <>
                  <div className="text-[9px] uppercase text-slate-600 font-mono mt-3">Acquired</div>
                  {purchasedUpgrades.map(u => (
                    <UpgradeCard
                      key={u.id}
                      def={u}
                      cost={upgradeCost(u, state)}
                      purchased={true}
                      affordable={false}
                      onBuy={onBuyUpgrade}
                    />
                  ))}
                </>
              )}
            </div>
          )}
        </section>
      </main>

      <footer className="max-w-6xl mx-auto px-4 md:px-6 pb-12 text-center text-[10px] uppercase tracking-[0.3em] text-slate-600 font-mono">
        Idle Singularity • Auto-saves every 5s • Offline progress capped at 8h
      </footer>

      <AnimatePresence>
        {showPrestige && (
          <PrestigeModal
            state={state}
            onPrestige={onPrestige}
            onBuyMeta={onBuyMeta}
            onClose={() => setShowPrestige(false)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {offlineEarned && (
          <OfflineModal
            seconds={offlineEarned.seconds}
            earned={offlineEarned.earned}
            onClose={() => setOfflineEarned(null)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {state.needsDoctrinePick && state.doctrineChoices && (
          <DoctrineModal
            choices={state.doctrineChoices}
            ascensions={state.ascensions}
            onPick={onPickDoctrine}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {pendingEventDef && state.pendingEvent && (
          <EventCard
            def={pendingEventDef}
            spawnedAt={state.pendingEvent.spawnedAt}
            expiresAt={state.pendingEvent.expiresAt}
            onResolve={onResolveEvent}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
