import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { AlertTriangle } from 'lucide-react';
import { EventDef } from '../types.ts';

interface Props {
  def: EventDef;
  spawnedAt: number;
  expiresAt: number;
  onResolve: (optionIndex: number) => void;
}

// Card slides in from the right, ticks down its own progress bar at 30fps,
// and dispatches `onResolve(index)` when an option is clicked. Expiry/auto-
// resolve is handled by the realtime step in game.ts.
export function EventCard({ def, spawnedAt, expiresAt, onResolve }: Props) {
  const [, setNow] = useState(performance.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(performance.now()), 60);
    return () => window.clearInterval(id);
  }, []);

  const total = expiresAt - spawnedAt;
  const remaining = Math.max(0, expiresAt - Date.now());
  const pct = total > 0 ? remaining / total : 0;
  const seconds = Math.ceil(remaining / 1000);

  return (
    <motion.div
      initial={{ x: 80, opacity: 0, scale: 0.95 }}
      animate={{ x: 0, opacity: 1, scale: 1 }}
      exit={{ x: 80, opacity: 0 }}
      className="fixed right-4 top-32 md:top-40 z-50 max-w-sm w-[calc(100vw-2rem)] md:w-96 rounded-2xl border shadow-2xl overflow-hidden bg-slate-900/95 backdrop-blur-md"
      style={{
        borderColor: `hsla(${def.hue}, 70%, 55%, 0.45)`,
        boxShadow: `0 25px 60px hsla(${def.hue}, 70%, 30%, 0.4)`,
      }}
    >
      <div className="absolute top-0 left-0 h-1 transition-all" style={{ width: `${pct * 100}%`, background: `hsl(${def.hue}, 80%, 60%)` }} />

      <div className="p-4 border-b border-slate-800/60">
        <div className="flex items-center gap-2 mb-1.5">
          <AlertTriangle size={14} style={{ color: `hsl(${def.hue}, 80%, 70%)` }} />
          <div className="text-[10px] font-black uppercase tracking-[0.3em]" style={{ color: `hsl(${def.hue}, 80%, 75%)` }}>
            Incoming Event
          </div>
          <div className="ml-auto text-[10px] font-mono tabular-nums text-slate-500">{seconds}s</div>
        </div>
        <div className="text-base font-black text-white tracking-tight mb-1">{def.title}</div>
        <p className="text-xs text-slate-300 leading-snug">{def.description}</p>
      </div>

      <div className="p-3 grid gap-2">
        {def.options.map((opt, i) => {
          const cls =
            opt.tone === 'good' ? 'border-emerald-500/40 hover:bg-emerald-500/10 hover:border-emerald-400'
            : opt.tone === 'bad' ? 'border-rose-500/40 hover:bg-rose-500/10 hover:border-rose-400'
            : 'border-slate-700 hover:bg-slate-800 hover:border-slate-500';
          const accent =
            opt.tone === 'good' ? 'text-emerald-300'
            : opt.tone === 'bad' ? 'text-rose-300'
            : 'text-slate-200';
          return (
            <button
              key={i}
              onClick={() => onResolve(i)}
              className={`p-2.5 rounded-xl border text-left transition-all bg-slate-950/40 ${cls}`}
            >
              <div className={`text-xs font-black uppercase tracking-wide ${accent}`}>{opt.label}</div>
              <div className="text-[10px] text-slate-400 mt-0.5">{opt.detail}{opt.isDefault ? ' • auto on timeout' : ''}</div>
            </button>
          );
        })}
      </div>
    </motion.div>
  );
}
