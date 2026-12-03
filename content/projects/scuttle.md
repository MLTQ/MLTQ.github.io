---
# Page-only fields for SCUTTLE. Everything else lives in content/projects.js.
stats:
  0.93 GiB | PACKED 4-BIT STATIC VRAM
  46 / 60 | ZERO-INDEX CTF IN 1.42 s
  0.949 | CALIBRATED PAGE AUC
  38.9% | BM25 MISSES RESCUED
media:
  scuttle/scuttle_ctf_speedrun.png | Zero-index 60-flag Search CTF (≤16 reads, warm RTX 4090), wall-clock seconds per captured flag, and 75 hard flags where BM25 top-4 missed.
links:
  White paper | https://github.com/MLTQ/scuttle/blob/main/WHITEPAPER.md
  Weights (Multiqueue/scuttle-1.7b) | https://huggingface.co/Multiqueue/scuttle-1.7b
  Demo graphs (MLTQ/scuttle-demos) | https://github.com/MLTQ/scuttle-demos
---

*Like crawling, but faster.* Scuttle gives AI agents calibrated search intuition over linked
document graphs — citation networks, statutory federal codes, wikis, Markdown and Obsidian
vaults, messy local dataswamps, and read-only SQLite databases. Instead of running slow
autoregressive reasoning loops at every hop, it runs one `LFM3-1.7B` backbone forward pass
(18 linear O(N) conv/sliding layers, 6 full-attention layers, no 128k `lm_head`, zero text
generation) into 15 KB of fp32 decision heads that output both `P(page contributes | q, page)`
(`0.949` AUC) and six cumulative ordinal distance probabilities `P(d ≤ k | q, link)` for
`k ∈ {0, 1, 2, 3, 4, 6}` across up to 100 links at once. A shared best-first harness dispatches
a parallel swarm from those probabilities and finishes a multi-hop search in ~1.4 seconds.

## WHAT BROKE BEFORE SCUTTLE

Earlier attempts (`SerMod`, `O55`) stalled around 41–43% on LitSearch. Auditing their
validation states isolated three separate failure modes that had to be fixed together:

- **Direct-hit compression (`0.8^d`):** A single discounted score crushed direct target links (`d=0`) within 0.44 logits of 1-hop links (`d=1`) while `d=1` links outnumbered `d=0` 14:1, leaving cross-menu concordance at 78.6%. Six decoupled cumulative ordinal heads combined by exact Abel summation dedicate 50% of the priority scale purely to `d=0` vs. `d ≥ 1`, lifting cross-menu `d=0` concordance to 91–93%.
- **The `d_page` context halo:** Shift-invariant per-menu listwise loss let whole link menus drift up or down with the current page's topicality, so a `d=2` link on a `d=1` page outscored a `d=1` link on a `d=2` page. Request-grouped 6-state bundle training pools listwise frontier loss across all non-target menus of a query simultaneously, removing the drift.
- **Menu-cap label noise:** Capping menus at 12 outgoing + 12 incoming dropped 51.8% of incoming citation edges and corrupted 52.7% of visible link distances. Flexible 100-link menus (`60 out + 40 in` with unused-slot rollover), true uncapped BFS labels across four graph topologies (255,575 documents, 543,516 edges, 4.05M verified link labels, 0 mismatches), and two rounds of balanced 100-link on-policy DAgger closed the gap without overfitting.

![Training and 4-domain validation bundle loss, per-domain first-click accuracy through on-policy DAgger, and Page AUC / cross-menu d=0 concordance.](media/scuttle/scuttle_convergence.png)

## SWARM NAVIGATION & NEGATIVE FINDINGS

One checkpoint (`Multiqueue/scuttle-1.7b`) reaches 52.8% Crawl@10 on LitSearch (55.8% in 4-seed
3-hop parallel swarms, +17.1 pts over O55 DAgger), 56.6% on US Federal Law (eCFR), 43.0% on
Wikispeedia (5.4× BM25), and 52.1% on unarXive. In a controlled 1,049-query With vs. Without
Scuttle comparison at an identical 16-document budget, combined Recall@16 climbs from 48.5% to
62.6% (+14.1 pts) and Top-3 from 31.1% to 47.3% (+16.2 pts). The gain widens as queries grow
less lexically direct — +4.5 pts on LitSearch, +8.2 pts on eCFR (`p = 0.00081`), +23.7 pts on
masked-topic Wikispeedia (`p < 10⁻²⁰`) — rescuing 210 of 540 (38.9%) complete BM25 misses. On
the 75-flag Hard Hybrid CTF where BM25 top-4 missed, Scuttle solves 56.0% (2.1× flat BM25
scrolling), and 35.7% of its captures never appeared in BM25's top 100.

One negative finding worth keeping: boosting frontier nodes reached by multiple parallel swarm
seeds via noisy-OR (`agg="conv"`) *hurt* 4-seed swarm recall by −9.8 points (55.8% → 46.0%).
In scale-free citation graphs all four seeds point at the same generic mega-hubs (BERT,
Transformer, Adam), so rewarding path convergence traps the swarm in hubs. Calibrated
`agg="max"` lets whichever branch catches the specific scent pull ahead immediately.

![LitSearch real human questions, cross-domain 100-link Crawl@10, and controlled With vs. Without Scuttle across 1,049 queries at an identical 16-document budget.](media/scuttle/scuttle_benchmarks.png)

## 2026.11.25 — MCP, DATASWAMPS & HERMES

v0.3.0 ships Scuttle as a CLI, Python library, zero-bloat stdio MCP server (`scuttle-mcp`), and
a zero-`torch` Hermes Agent plugin talking over localhost HTTP to a resident `scuttle-serve`
daemon. The universal indexer caches by file and WAL mtime across Markdown/Obsidian vaults
(`[[wikilinks]]`, frontmatter aliases and tags), messy dataswamps (PDFs, HTML, code `import` /
`#include` edges, JSONL/CSV, image stubs, and capped lexical bridges for unlinked files), and
strictly read-only SQLite databases (`mode=ro`, foreign-key and `*_id` edge extraction).

## 2026.11.24 — THE 4-BIT PARETO KNEE & FRONTIER RACE

Because a local scout has to share a GPU with a reasoning model, we swept precision from BF16
all the way down to 1-bit binary PTQ. `bitsandbytes` NF4 leaves LFM3's 128k-vocab embedding
table in BF16 (524 MB — nearly 40% of a 4-bit model). Packing both Linear layers and embeddings
in pure PyTorch (`scuttle_int4.safetensors`, 973 MB download, zero `bitsandbytes` or C++
extensions) cuts static VRAM 3.5× from 3.22 GiB to **0.93 GiB** (1.70 GiB peak on 100-link
menus, 0.0 GiB idle with `--idle-offload 120`), runs 4.6% faster than BF16 (`1,423 ms` vs.
`1,491 ms`), and captures 46/60 zero-index CTF flags (76.7%) vs. BF16's 45/60 (75.0%).

Against a blind multi-turn cloud frontier model (`58/60`, 96.7%, 64.2 s mean / 36.5 s median,
66.5 s per flag), local 0.93 GiB Scuttle recovers ~80% of the solve rate — narrowing to 85% vs.
95% on US Federal Law (`17/20` vs. `19/20`), 80% vs. 95% on LitSearch (`16/20` vs. `19/20`),
and `0.9575` vs. `0.9894` Page AUC — while running 35.7× faster per captured flag (`1.86 s/flag`)
at zero API cost. Against the exact same 1.7B weights prompted as a generative agent (`10/60`,
`8.43 s/run`, `50.56 s/flag`), Scuttle is 7.1× faster per run and captures 4.5× more flags.

Below 4 bits sits a sharp PTQ cliff: 3-bit HQQ saves only 170 MB (`0.76 GiB`) while losing
15–17 percentage points of CTF accuracy (`36/60`, 60.0%), and 2-bit, 1.58-bit ternary, and
1-bit collapse to 10–28% with broken `page_head` calibration (`F1 = 0.0000`). Pure-PyTorch
4-bit packed + 4-bit embeddings sits directly on the lossless knee and is the default.

![Speed vs. accuracy Pareto, 0.93 GiB Scuttle vs. frontier cloud model by domain, and BF16 to 1-bit PTQ curve showing the 4-bit lossless knee.](media/scuttle/scuttle_quant_frontier.png)

## HONEST EDGES

On eCFR US Federal Law, Scuttle lifted Recall@16 by +8.2 pts and Top-3 by +3.5 pts while Top-1
trailed BM25 (`16.9%` vs. `21.1%`, `p = 0.08`), because shared statutory boilerplate fills the
opening 700-character snippet; blending `p_contributes` with a small BM25 tie-breaker or
reading deeper into legal sections remains to be wired in. All LitSearch numbers come from the
1/3 development split; the remaining 2/3 holdout is untouched.
