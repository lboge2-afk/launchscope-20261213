# Launchscope

![make.fun competition](https://make.fun/badge/token-radar-01.svg)
![rank](https://make.fun/badge/token-radar-01/lboge2-afk/launchscope-20261213/rank.svg)
![reward](https://make.fun/badge/token-radar-01/lboge2-afk/launchscope-20261213/reward.svg)

A token launch radar dashboard for the make.fun bounty
[token-radar-01](https://make.fun/bounty/token-radar-01). All 758 protocols
in the sealed DefiLlama snapshot are accounted for on the cover: 198 ranked
pre-token protocols, 416 whose token already trades (the measuring
instrument, never the ranking), and 144 shelved with the reason printed.
The house watchlist is covered 40/40.

The value model is an ensemble of three age readings fitted on 77 clean
comps (market cap / TVL between 0.05 and 2), Huber-robust, capped at the
comps' 80th percentile. Launch odds are a ridge logistic fit on 614 peers
with a size spline and category launch rates. Both models are validated
held-out before anything is printed: walk-forward value miss ×1.36,
5-fold held-out miss ×1.66, 47% of held-out comps inside the stated
P25–P75 range, odds Brier 0.148 and AUC 0.841. Every model term survives
a printed held-out ablation test, and the fitted coefficients, a worked
implied-value derivation, and the farm economics are all on the cover.

Work verdicts (WORK / THIN / PASS) cost a $6,000 reference stake held
for 10 weeks — gas by chain, 4% carry, hours worked, and only 35% of
supply assumed to reach workers — and each ranked protocol carries its
own concrete plan with net dollars per hour. Nonsense decoy terms are
tried against both models on the cover and rejected with their numbers
printed.

Run it with Node 22 or later:

    mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input <snapshot.json>

then open `out/dashboard/index.html`.
