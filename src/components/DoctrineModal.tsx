import { motion } from 'motion/react';
import { Sparkles, Compass } from 'lucide-react';
import { DoctrineDef } from '../types.ts';
import { DOCTRINES } from '../doctrines.ts';

interface Props {
  choices: string[];
  ascensions: number;
  onPick: (id: string) => void;
}

export function DoctrineModal({ choices, ascensions, onPick }: Props) {
  const cards = choices
    .map(id => DOCTRINES.find(d => d.id === id))
    .filter((d): d is DoctrineDef => Boolean(d));

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="max-w-3xl w-full bg-slate-900/90 border border-fuchsia-500/30 rounded-3xl p-6 md:p-8 shadow-2xl shadow-fuchsia-900/40"
      >
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2.5 rounded-xl bg-fuchsia-900/40 border border-fuchsia-500/30 text-fuchsia-300">
            <Compass size={20} />
          </div>
          <div>
            <div className="text-[10px] uppercase font-black tracking-[0.3em] text-fuchsia-400">
              {ascensions === 0 ? 'Initialize Run' : `Run #${ascensions + 1}`}
            </div>
            <h2 className="text-2xl md:text-3xl font-black text-white italic tracking-tight">Choose your Doctrine</h2>
          </div>
        </div>
        <p className="text-sm text-slate-400 mb-6">
          Doctrines reshape this run only. Pick one — they reset on the next Singularity.
        </p>

        <div className="grid sm:grid-cols-2 gap-3">
          {cards.map(d => (
            <button
              key={d.id}
              onClick={() => onPick(d.id)}
              className="group p-4 rounded-2xl border bg-slate-950/60 hover:bg-slate-900 border-slate-800 hover:border-fuchsia-500/50 text-left transition-all relative overflow-hidden"
              style={{ borderColor: `hsla(${d.hue}, 70%, 50%, 0.25)` }}
            >
              <div
                className="absolute -top-12 -right-12 w-32 h-32 rounded-full blur-3xl opacity-30 group-hover:opacity-60 transition-opacity"
                style={{ background: `hsl(${d.hue}, 80%, 50%)` }}
              />
              <div className="flex items-start justify-between gap-2 mb-2 relative">
                <div className="font-black text-base tracking-tight" style={{ color: `hsl(${d.hue}, 90%, 75%)` }}>
                  {d.name}
                </div>
                <Sparkles size={16} className="text-fuchsia-400 opacity-50 group-hover:opacity-100" />
              </div>
              <p className="text-xs text-slate-300 leading-relaxed relative">{d.flavor}</p>
            </button>
          ))}
        </div>

        <div className="mt-6 text-center text-[10px] uppercase tracking-[0.3em] text-slate-600 font-mono">
          Pick wisely. No take-backs until the next Singularity.
        </div>
      </motion.div>
    </div>
  );
}
