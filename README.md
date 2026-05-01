# Idle Singularity

Bootstrap an AGI from a single laptop. Click for compute, hire ML engineers, build foundation models, eventually trigger the Singularity to prestige and run it back faster.

A small incremental / idle game built with React + Vite + TypeScript + Tailwind + Motion.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3100.

## Scripts

- `npm run dev` — Vite dev server on port 3100
- `npm run build` — production build to `dist/`
- `npm run preview` — preview the production build
- `npm run lint` — `tsc --noEmit`

## How it works

- **Doctrines** (run modifiers): every run starts with a pick-1-of-4 draw. Doctrines reshape that run only — _Stealth Lab_ makes click power ×10 but slows generators, _Compute Cartel_ pulses a random generator ×2 every 10 s, _Doomsday Hedge_ trades production for ×3 Insight on prestige, and so on. Choose a strategy, not just a target.
- **Click pad** (left): every click adds Compute. Click power scales with upgrades, prestige bonuses, the active doctrine, and any active buff. Floating `+N` spawns at the cursor.
- **Generators** (middle): 10 tiers from Curious Intern to Multiverse Forge, each costing 1.15× more per copy. Locked tiers reveal as you climb.
- **Upgrades** (right): click multipliers, per-generator ×2 unlocks at 25 owned, global multipliers at 50 owned. Visibility-gated so the early game stays clean.
- **Active events**: every 35–75 s a timed crisis or opportunity card slides in (Investor Pulled Funding, Datacenter Cooling Failure, Breakthrough Discovery, Fire Sale, etc.). Pick an option before the timer runs out or the default resolves.
- **Active buffs strip** sits below the resource bar so you always know which modifiers (doctrine + temporary event buffs) are shaping your numbers right now, with live countdown timers.
- **Prestige** ("Ascend" button): once lifetime compute crosses 1B, you can trigger the Singularity to wipe the run and bank Insight = `floor(15 × √(lifetime / 1e12))` × doctrine modifier. Spend Insight on permanent meta-upgrades (click ×10, all production ×N, autoclicker, starting capital).
- **Auto-save**: localStorage every 5 s + on visibility change. Offline progress is replayed through the production tick on reload (no events fire offline), capped at 8 hours.

## Hosting

This is a static SPA — `npm run build` produces a `dist/` you can drop on Vercel, Netlify, GitHub Pages, Cloudflare Pages, or any static host. No backend, no env vars required.
