import { useCallback, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Brain } from 'lucide-react';
import { fmt } from '../format.ts';

interface FloatingNumber { id: number; value: number; x: number; y: number; }

interface Props {
  perClick: number;
  onClick: () => void;
}

export function ClickPad({ perClick, onClick }: Props) {
  const [floats, setFloats] = useState<FloatingNumber[]>([]);

  const handleClick = useCallback((e: React.MouseEvent<HTMLButtonElement>) => {
    onClick();
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const id = Date.now() + Math.random();
    setFloats(prev => [...prev.slice(-12), { id, value: perClick, x, y }]);
    setTimeout(() => {
      setFloats(prev => prev.filter(f => f.id !== id));
    }, 900);
  }, [onClick, perClick]);

  return (
    <motion.button
      whileTap={{ scale: 0.96 }}
      onClick={handleClick}
      className="relative w-full aspect-square max-w-[280px] mx-auto rounded-full bg-gradient-to-br from-fuchsia-600 via-violet-700 to-blue-700 shadow-2xl shadow-fuchsia-900/40 flex flex-col items-center justify-center text-white overflow-hidden select-none border-4 border-fuchsia-400/30"
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(255,255,255,0.25),transparent_60%)] pointer-events-none" />
      <div className="absolute inset-2 rounded-full border border-white/10 pointer-events-none" />

      <Brain size={64} className="drop-shadow-[0_0_18px_rgba(217,70,239,0.6)] mb-2" />
      <div className="text-[10px] uppercase font-black tracking-[0.3em] text-fuchsia-200">Compute</div>
      <div className="text-2xl font-black tabular-nums">+{fmt(perClick)}</div>
      <div className="text-[10px] uppercase tracking-widest text-fuchsia-300 mt-1 opacity-80">per click</div>

      <AnimatePresence>
        {floats.map(f => (
          <motion.span
            key={f.id}
            initial={{ opacity: 1, y: 0, scale: 0.8 }}
            animate={{ opacity: 0, y: -80, scale: 1.1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9, ease: 'easeOut' }}
            style={{ left: f.x, top: f.y }}
            className="absolute pointer-events-none font-black text-amber-300 drop-shadow-md text-lg"
          >
            +{fmt(f.value)}
          </motion.span>
        ))}
      </AnimatePresence>
    </motion.button>
  );
}
