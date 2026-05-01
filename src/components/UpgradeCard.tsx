import { motion } from 'motion/react';
import { Zap, CheckCircle2 } from 'lucide-react';
import { UpgradeDef } from '../types.ts';
import { fmt } from '../format.ts';

interface Props {
  def: UpgradeDef;
  purchased: boolean;
  affordable: boolean;
  compute: number;
  onBuy: (id: string) => void;
}

export function UpgradeCard({ def, purchased, affordable, onBuy }: Props) {
  if (purchased) {
    return (
      <div className="flex items-center gap-2 p-2.5 rounded-lg border border-emerald-500/30 bg-emerald-950/20">
        <CheckCircle2 size={16} className="text-emerald-400 flex-shrink-0" />
        <div className="text-[11px] font-bold text-emerald-300 truncate">{def.name}</div>
      </div>
    );
  }
  return (
    <motion.button
      whileTap={affordable ? { scale: 0.97 } : {}}
      onClick={() => affordable && onBuy(def.id)}
      disabled={!affordable}
      className={`flex flex-col gap-1 p-2.5 rounded-lg border text-left transition-all ${
        affordable
          ? 'border-amber-500/40 bg-amber-950/20 hover:bg-amber-500/10 hover:border-amber-400 cursor-pointer'
          : 'border-slate-800 bg-slate-900/40 cursor-not-allowed opacity-70'
      }`}
    >
      <div className="flex items-center gap-2">
        <Zap size={14} className={affordable ? 'text-amber-400' : 'text-slate-600'} />
        <div className="text-[11px] font-bold text-white truncate flex-1">{def.name}</div>
      </div>
      <div className="text-[10px] text-slate-400 italic leading-tight">{def.flavor}</div>
      <div className={`text-[11px] font-mono font-bold tabular-nums ${affordable ? 'text-amber-300' : 'text-slate-500'}`}>
        {fmt(def.cost)} ¢
      </div>
    </motion.button>
  );
}
