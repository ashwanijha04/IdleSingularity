import { useEffect, useState } from 'react';
import { Compass, Zap } from 'lucide-react';
import { ActiveBuff } from '../types.ts';
import { DOCTRINES } from '../doctrines.ts';
import { fmtDuration } from '../format.ts';

interface Props {
  doctrineId?: string;
  buffs: ActiveBuff[];
}

// A horizontal strip showing the active doctrine + every active buff with a
// live countdown. Sits just below the resource bar so the player can always
// answer "why are my numbers like this right now?"
export function ActiveBuffs({ doctrineId, buffs }: Props) {
  const [, setNow] = useState(performance.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(performance.now()), 200);
    return () => window.clearInterval(id);
  }, []);

  const doctrine = DOCTRINES.find(d => d.id === doctrineId);
  if (!doctrine && buffs.length === 0) return null;

  return (
    <div className="border-t border-slate-800/40">
      <div className="max-w-6xl mx-auto px-4 md:px-6 py-2 flex items-center gap-2 overflow-x-auto no-scrollbar">
        {doctrine && (
          <div
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl border whitespace-nowrap"
            style={{
              borderColor: `hsla(${doctrine.hue}, 70%, 50%, 0.4)`,
              background: `hsla(${doctrine.hue}, 60%, 15%, 0.4)`,
            }}
            title={doctrine.flavor}
          >
            <Compass size={12} style={{ color: `hsl(${doctrine.hue}, 80%, 75%)` }} />
            <span className="text-[10px] font-black uppercase tracking-widest" style={{ color: `hsl(${doctrine.hue}, 80%, 80%)` }}>
              {doctrine.name}
            </span>
          </div>
        )}

        {buffs.map(b => {
          const remaining = Math.max(0, (b.expiresAt - Date.now()) / 1000);
          const sub = describeKind(b);
          return (
            <div
              key={b.id}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl border whitespace-nowrap"
              style={{
                borderColor: `hsla(${b.hue}, 70%, 55%, 0.45)`,
                background: `hsla(${b.hue}, 60%, 15%, 0.45)`,
              }}
              title={sub}
            >
              <Zap size={12} style={{ color: `hsl(${b.hue}, 80%, 75%)` }} />
              <span className="text-[10px] font-black uppercase tracking-widest" style={{ color: `hsl(${b.hue}, 80%, 85%)` }}>
                {b.source}
              </span>
              <span className="text-[10px] font-mono text-slate-300 tabular-nums">{fmtDuration(remaining)}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function describeKind(b: ActiveBuff): string {
  switch (b.kind.type) {
    case 'all-mult': return `All production ×${b.kind.mult.toFixed(2)}`;
    case 'click-mult': return `Click power ×${b.kind.mult.toFixed(2)}`;
    case 'gen-mult': return `${b.kind.generatorId} ×${b.kind.mult.toFixed(2)}`;
    case 'cost-mult': return `Costs ×${b.kind.mult.toFixed(2)}`;
    case 'pause-prod': return 'Production halted';
  }
}
