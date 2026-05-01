import { motion } from 'motion/react';
import { Sparkles, X, CheckCircle2, Lock } from 'lucide-react';
import { GameState } from '../types.ts';
import { META_UPGRADES } from '../data.ts';
import { pendingInsight, canPrestige } from '../game.ts';
import { fmt } from '../format.ts';

interface Props {
  state: GameState;
  onPrestige: () => void;
  onBuyMeta: (id: string) => void;
  onClose: () => void;
}

export function PrestigeModal({ state, onPrestige, onBuyMeta, onClose }: Props) {
  const gain = pendingInsight(state);
  const ready = canPrestige(state);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="max-w-2xl w-full bg-slate-900 border border-fuchsia-500/30 rounded-3xl shadow-2xl shadow-fuchsia-900/40 relative max-h-[90vh] overflow-y-auto"
      >
        <button onClick={onClose} className="absolute top-4 right-4 text-slate-500 hover:text-white">
          <X size={20} />
        </button>

        <div className="p-6 md:p-8 border-b border-slate-800">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-3 rounded-2xl bg-fuchsia-900/40 border border-fuchsia-500/30 text-fuchsia-300">
              <Sparkles size={24} />
            </div>
            <div>
              <div className="text-[10px] uppercase font-black tracking-[0.3em] text-fuchsia-400">Prestige</div>
              <h2 className="text-2xl md:text-3xl font-black text-white italic tracking-tight">Trigger the Singularity</h2>
            </div>
          </div>
          <p className="text-sm text-slate-300 leading-relaxed mb-4">
            Reset all generators, upgrades, and current compute. Earn <span className="text-fuchsia-300 font-black">Insight</span> based on lifetime compute this run, and spend it on permanent upgrades.
          </p>

          <div className="grid grid-cols-3 gap-3 mb-4">
            <Stat label="This run" value={`${fmt(state.lifetimeCompute)} ¢`} accent="text-emerald-300" />
            <Stat label="Insight gained" value={`+${fmt(gain, 0)}`} accent={ready ? 'text-fuchsia-300' : 'text-slate-500'} />
            <Stat label="Total Insight" value={fmt(state.insight + gain, 0)} accent="text-fuchsia-200" />
          </div>

          <button
            onClick={onPrestige}
            disabled={!ready}
            className={`w-full py-3.5 font-black uppercase tracking-widest rounded-xl transition-all ${
              ready
                ? 'bg-fuchsia-600 hover:bg-fuchsia-500 text-white shadow-lg shadow-fuchsia-900/40'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            {ready ? 'Ascend' : 'Need 1B lifetime compute to ascend'}
          </button>
        </div>

        <div className="p-6 md:p-8">
          <div className="flex items-center gap-2 mb-4">
            <span className="text-[10px] font-black uppercase tracking-[0.3em] text-fuchsia-400">Permanent Upgrades</span>
            <div className="h-px flex-1 bg-fuchsia-900/30" />
            <span className="text-xs font-mono text-fuchsia-200 tabular-nums">{fmt(state.insight, 0)} Insight</span>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            {META_UPGRADES.map(m => {
              const owned = state.metaUpgrades.some(x => x.id === m.id);
              const affordable = !owned && state.insight >= m.cost;
              return (
                <button
                  key={m.id}
                  onClick={() => affordable && onBuyMeta(m.id)}
                  disabled={!affordable || owned}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    owned
                      ? 'border-emerald-500/30 bg-emerald-950/20'
                      : affordable
                        ? 'border-fuchsia-500/40 bg-fuchsia-950/20 hover:bg-fuchsia-500/10 hover:border-fuchsia-400 cursor-pointer'
                        : 'border-slate-800 bg-slate-900/40 cursor-not-allowed opacity-70'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    {owned ? <CheckCircle2 size={14} className="text-emerald-400" /> : <Lock size={14} className={affordable ? 'text-fuchsia-300' : 'text-slate-600'} />}
                    <div className="text-[11px] font-bold text-white">{m.name}</div>
                  </div>
                  <div className="text-[10px] text-slate-400 italic leading-tight mb-2">{m.flavor}</div>
                  <div className={`text-[11px] font-mono font-bold tabular-nums ${owned ? 'text-emerald-300' : affordable ? 'text-fuchsia-300' : 'text-slate-500'}`}>
                    {owned ? 'Acquired' : `${m.cost} Insight`}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function Stat({ label, value, accent }: { label: string; value: string; accent: string }) {
  return (
    <div className="p-3 bg-slate-950/50 border border-slate-800 rounded-xl">
      <div className="text-[9px] text-slate-500 uppercase font-mono tracking-widest mb-0.5">{label}</div>
      <div className={`text-base font-black tabular-nums ${accent}`}>{value}</div>
    </div>
  );
}
