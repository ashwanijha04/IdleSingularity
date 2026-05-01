import { motion } from 'motion/react';
import { Moon } from 'lucide-react';
import { fmt, fmtDuration } from '../format.ts';

interface Props {
  seconds: number;
  earned: number;
  onClose: () => void;
}

export function OfflineModal({ seconds, earned, onClose }: Props) {
  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="max-w-md w-full bg-slate-900 border border-blue-500/30 rounded-3xl p-6 md:p-8 shadow-2xl"
      >
        <div className="flex items-center gap-3 mb-5">
          <div className="p-3 rounded-2xl bg-blue-900/30 border border-blue-500/30 text-blue-300">
            <Moon size={22} />
          </div>
          <div>
            <div className="text-[10px] uppercase font-black tracking-[0.3em] text-blue-400">Offline Catch-up</div>
            <h2 className="text-xl font-black text-white tracking-tight">Your AGI didn't sleep</h2>
          </div>
        </div>
        <p className="text-sm text-slate-300 mb-4 leading-relaxed">
          You were away for <span className="text-white font-bold">{fmtDuration(seconds)}</span>. Your fleet kept grinding and earned:
        </p>
        <div className="p-4 bg-slate-950/60 border border-emerald-500/30 rounded-2xl mb-5 text-center">
          <div className="text-[10px] uppercase font-black tracking-[0.3em] text-emerald-400 mb-1">Compute earned</div>
          <div className="text-3xl font-black text-emerald-300 tabular-nums">+{fmt(earned)} ¢</div>
        </div>
        <button
          onClick={onClose}
          className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-black uppercase tracking-widest rounded-xl transition-all"
        >
          Get back to it
        </button>
      </motion.div>
    </div>
  );
}
