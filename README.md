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

- **Click pad** (left): every click adds Compute. Click power scales with upgrades and prestige bonuses, and shows a floating `+N` at the cursor.
- **Generators** (middle): 10 tiers from Curious Intern to Multiverse Forge, each costing 1.15× more per copy. Locked tiers reveal as you climb.
- **Upgrades** (right): click multipliers, per-generator x2 unlocks at 25 owned, global multipliers at 50 owned. Visibility-gated so the early game stays clean.
- **Prestige** ("Ascend" button): once lifetime compute crosses 1B, you can trigger the Singularity to wipe the run and bank Insight = `floor(15 × √(lifetime / 1e12))`. Spend Insight on permanent meta-upgrades (click ×10, all production ×N, autoclicker, starting capital).
- **Auto-save**: localStorage every 5 s + on visibility change. Offline progress is replayed through the same tick function on reload, capped at 8 hours.

## Hosting

This is a static SPA — `npm run build` produces a `dist/` you can drop on Vercel, Netlify, GitHub Pages, Cloudflare Pages, or any static host. No backend, no env vars required.
