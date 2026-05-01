import { motion } from 'motion/react';
import { Cpu, Lock } from 'lucide-react';
import { GameState } from '../types.ts';
import { GENERATORS } from '../data.ts';
import { generatorCost, generatorMultiplier, globalMultiplier } from '../game.ts';
import { fmt } from '../format.ts';

interface Props {
  state: GameState;
  generatorId: string;
  onBuy: (id: string) => void;
}

export function GeneratorRow({ state, generatorId, onBuy }: Props) {
  const def = GENERATORS.find(g => g.id === generatorId)!;
  const owned = state.generators.find(g => g.id === generatorId)?.owned ?? 0;
  const cost = generatorCost(def, owned);
  const canAfford = state.compute >= cost;
  const perOne = def.baseProd * generatorMultiplier(state, def.id) * globalMultiplier(state);
  const totalContribution = perOne * owned;

  // Locked tiers reveal once the previous tier has at least one purchase.
  const tierIndex = GENERATORS.findIndex(g => g.id === def.id);
  const prev = tierIndex > 0 ? GENERATORS[tierIndex - 1] : null;
  const prevOwned = prev ? state.generators.find(g => g.id === prev.id)?.owned ?? 0 : 1;
  const locked = owned === 0 && prev !== null && prevOwned === 0;

  if (locked) {
    return (
      <div className="flex items-center gap-3 p-3 rounded-xl border border-slate-800 bg-slate-900/30 opacity-60">
        <div className="w-10 h-10 rounded-lg bg-slate-800 flex items-center justify-center text-slate-600">
          <Lock size={16} />
        </div>
        <div className="flex-1 text-xs text-slate-500">
          Buy a {prev?.name} to unlock the next tier.
        </div>
      </div>
    );
  }

  return (
    <motion.button
      whileTap={canAfford ? { scale: 0.99 } : {}}
      onClick={() => canAfford && onBuy(def.id)}
      disabled={!canAfford}
      className={`w-full flex items-center gap-3 p-3 rounded-xl border transition-all text-left ${
        canAfford
          ? 'border-emerald-500/30 bg-slate-900/60 hover:bg-emerald-500/10 hover:border-emerald-400 cursor-pointer'
          : 'border-slate-800 bg-slate-900/40 cursor-not-allowed'
      }`}
    >
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${owned > 0 ? 'bg-emerald-900/30 text-emerald-300' : 'bg-slate-800 text-slate-400'}`}>
        <Cpu size={18} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <div className="font-bold text-white text-sm md:text-base truncate">{def.name}</div>
          <div className="text-[10px] font-mono text-slate-500 tabular-nums">×{owned}</div>
        </div>
        <div className="text-[11px] text-slate-500 italic truncate">{def.flavor}</div>
        <div className="flex items-baseline justify-between gap-3 mt-1">
          <div className="text-[11px] font-mono text-slate-400 tabular-nums">
            +{fmt(perOne)}/s each {owned > 0 && <span className="text-emerald-400/80">· total {fmt(totalContribution)}/s</span>}
          </div>
          <div className={`text-sm font-black tabular-nums ${canAfford ? 'text-emerald-300' : 'text-slate-500'}`}>
            {fmt(cost)}
          </div>
        </div>
      </div>
    </motion.button>
  );
}
