# Token Radar R11 — best token launch radar

[![make.fun](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01)
[![make.fun](https://make.fun/badge/token-radar-01/GeMseN-Test/token-radar-r11-20261204.svg)](https://make.fun/bounty/token-radar-01)
[![make.fun](https://make.fun/badge/token-radar-01/GeMseN-Test/token-radar-r11-20261204/rank.svg)](https://make.fun/bounty/token-radar-01)
[![make.fun](https://make.fun/badge/token-radar-01/GeMseN-Test/token-radar-r11-20261204/reward.svg)](https://make.fun/bounty/token-radar-01)

Entry for [token-radar-01 — Build the best token launch radar](https://make.fun/bounty/token-radar-01) (make.fun, $1,325 pot).

## What it is

A radar that prices all 198 pre-token protocols in the frozen snapshot (758 DefiLlama protocols, as_of 14 Nov 2026) by **expected value** — implied value × launch odds — and shows how to farm each one. Nothing is hardcoded: the curve, the odds and the farm plans are all recomputed from the snapshot at run time.

- **Value curve:** `log10(mcap) = 3.529 + 0.457·log10(TVL)` on 95 dated priced peers, R² 0.168, plus shrunk per-category offsets and a momentum tilt. Held-out: LOO miss ×3.03, walk-forward ×3.27, category-blind ×2.81, starter flat ×3.77.
- **Launch odds:** logistic on age, chain count, smoothed group token-rate (leave-one-out, no self-leak) and kinship. Brier 0.176 LOO (constant 0.250), kinship β +1.13.
- **Top pick:** Polymarket International — implied $96.6M × odds 53.6% = **$51.8M EV**. Total board EV $932.7M.
- **Farm:** 9–10 costed steps per protocol (day / cost / time / tx), 4 tiers (ROBUST 22 / FARM 51 / THIN 108 / SKIP 17), a 15-farm portfolio allocator, and a deposit / drop-share calculator that recomputes every net figure in the browser.
- **Proof:** nearest held-out priced peers in every detail view, integrity strip (board hash recomputed in the browser: MATCH), nested CV, ablation table, T-bill comparison. The 144 set-aside protocols are priced too, in a separate dimmed table.

## Run it

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input <path/to/snapshot.json>
```

Reads the snapshot, writes `board.json`, `data.js`, `dashboard/`, `screenshots/` and `dossier.json` (via `buildDossier` from `vendor/makefun-board.ts`). Node 22, standard library only. Deterministic: two runs are byte-identical.
