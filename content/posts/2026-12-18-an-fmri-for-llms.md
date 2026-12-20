---
title: An fMRI for LLMs
date: 2026-12-18
summary: Projecting a language model into a shared multi-model concept space to watch representations form across layers, find what the model is missing, and pick its next training data.
tags: Interpretability, Pretraining, Representations
project: braid
draft: false
---

<style>
.wrap{max-width:min(1480px,94vw)}
.lede{max-width:none;font-size:13.5px}
.prose{max-width:100%;font-size:14px;line-height:1.85}
.prose > p,.prose > h2,.prose > h3,.prose > ul,.prose > ol,.prose > blockquote,.prose > hr,.prose > .xeno-tbl,.prose figure:not(.xeno-embed){max-width:none;width:100%}
.xeno-embed{margin:28px 0 8px;width:100%;max-width:100%;border:1px solid var(--hair);background:#0b0c10}
.xeno-embed iframe{display:block;width:100%;height:clamp(680px,78vh,860px);border:0;background:#0b0c10}
.xeno-embed .xeno-cap{display:flex;justify-content:space-between;align-items:baseline;gap:16px;padding:11px 16px;background:var(--bg);border-top:1px solid var(--hair);font-size:10px;letter-spacing:.1em;color:var(--faint);line-height:1.6}
.xeno-embed .xeno-cap a{color:var(--peri-dk);text-decoration:underline;white-space:nowrap}
.xeno-tbl{width:100%;border-collapse:collapse;margin:20px 0 0;font-size:12px;line-height:1.6}
.xeno-tbl th,.xeno-tbl td{padding:8px 10px;border-bottom:1px solid var(--hair);text-align:left;vertical-align:top}
.xeno-tbl th{font-family:'Michroma',sans-serif;font-size:9.5px;letter-spacing:.12em;text-transform:uppercase;color:var(--mut);border-bottom:1px solid var(--ink)}
.xeno-tbl td.num,.xeno-tbl th.num{text-align:right;font-variant-numeric:tabular-nums}
.xeno-tbl tr.hi td{background:#e4e5f4;color:var(--ink);font-weight:700}
@media (max-width:800px){.wrap{max-width:100%}.prose{font-size:12.5px}.xeno-embed iframe{height:540px}.xeno-embed .xeno-cap{flex-direction:column;gap:6px}}
</style>

> **Abstract.** I've created a new mechinterp tool that allows for live viewing of conceptual activation spaces and a map that allows one to pinpoint where a model falls short in training data. Included in this article are several maps; each shows the projection of a model throughout its training (Braid) into a joint reference representation field constructed from several distinct language models, where position shows the relationship of concepts within the map and relative to that shared reference space. Each view unwraps a high-dimensional spherical surface (a brane) centered on a focal concept's centroid onto a flat map, where elevation encodes its relative compositional place against every other concept in both Braid's space and the consensus space. Any gap between Braid's brane and the reference brane shows specifically what the model is poorly trained on relative to the joint space, and implies that training on data drawn from that region should bring the model closer to parity with the reference brane.

---

## Why token loss is not enough

When you train a language model, the usual compass for data selection is token loss (perplexity). Methods like DoReMi, RegMix, and Rho-1 look for documents where a model is surprised and feed it more of them.

Perplexity tells you how unpredictable the surface text is, not what conceptual structure is missing. A scraped forum thread full of rare usernames and broken markup produces high token loss without teaching much. A clean textbook passage can produce low token loss even when the model has only memorized local phrasing and has never linked the underlying idea to its prerequisites.

Instead of asking how surprised a model is by words, you can ask how it organizes concepts. Two recent results make this practical:

- The **Platonic Representation Hypothesis** is that there is some quasi-objective "shape" to a concept, that there is some space in which concepts exist and some definite topology to the concept irrespective of underlying model architecture, and observes that models trained independently with different architectures and datasets converge toward the same underlying geometry of concepts as they improve.
- **Plato's Key** shows that the middle-layer concept spaces of different language models line up under a simple linear alignment — no learned adapter network and no shared tokenizer required. Plato's Key unlocks the PRH by letting you map any model's middle-layer representation directly into a shared reference space constructed across models via a closed-form linear transform.

Put those together and you get a direct diagnostic instrument. Take several independent model families, extract how each arranges a fixed bank of concepts in its middle layers, and average their aligned geometries into a single frozen reference surface. We call that external consensus surface a **Xenobrane** (*xeno-* because the model being evaluated is excluded from building it, it is an alien brane).

Project the training model underneath that reference surface, and deficits show up directly as valleys below the wireframe.

---

## Watching a model take shape

To watch a conceptual space form from scratch, we built **Braid-520M**, a 520M-parameter recurrent transformer (`Toroid Transformer v2`). The initial impetus for training Braid was to test the hypothesis that the relative semantic complexity of topics should be ordered such that the easier topics come first, and then the more complex topics based on the intuition "when sculpting, you first make coarse cuts then fine". This is the origin of the concept of "Progressive Greebling", which is the idea that during training, the representation of a concept should first start out as a coarse shape and become progressively more detailed. Regarding the model itself, instead of stacking dozens of separate blocks, Braid runs a 2-layer prelude, iterates a single weight-shared 6-layer core for `N` passes conditioned on a continuous phase signal, and finishes with a 2-layer coda. At `N = 4` passes it runs 28 effective layers; at `N = 6` passes, 40 layers.

I trained Braid-520M for 80,000 steps (5.24B tokens) on a staged curriculum moving from elementary language and logic into university mathematics and physics while progressively unlocking deeper recurrence (`N = 2 -> 3 -> 4 -> 6`), archiving every 1,000-step checkpoint along the way. The curriculum follows the classical progression from the Trivium (grammar, logic, rhetoric) into the Quadrivium (arithmetic, geometry, harmonics, cosmology), layering complex STEM material as "greebles" on top of well-formed initial structures.

<figure class="xeno-embed">
<iframe src="../xenobrane/evolution.html" loading="lazy" title="Xenobrane training evolution viewer"></iframe>
<div class="xeno-cap"><span>Braid-520M evolving from Step 0 to Step 80,000 underneath the frozen 7-model consensus wireframe canopy, centered on Newtonian Gravitation. Hover anywhere on the surface to inspect local concepts, click to pin, or drag to orbit.</span><a href="../xenobrane/evolution.html">Open fullscreen viewer →</a></div>
</figure>

What you're watching in the above viewer is the model's "autobrane" growing and evolving through training. So what actually is that? Imagine embedding a few thousand concepts onto a unit hypersphere around a focal topic: every other concept sits along some direction on that sphere, and we push the shell outward for closely related concepts and pull it inward for distant ones, deforming the sphere into a jagged polyhedron. If you then unwrap that deformed shell like a globe unwraps to a flat map, you have the general intuition for a brane representation. The Autobrane is the model's own space, and the Xenobrane is the averaged alien-model representation. Watching the surface move across 83 archived checkpoints (including two branch forks at Steps 26k and 50k that measure run-to-run SGD noise) turned up three patterns and one failed hypothesis included to correct intuitions:

- **Coarse outline first, fine detail 53x later ("progressive greebling").** Measuring out-of-sample alignment on 159 held-out concepts, the broad macro silhouette (principal axes 1–4) reaches 75% lock-in by Step 1,000, only a shocking 1.3% into training, and stays steady for the next 79,000 steps. Fine conceptual distinctions (axes 17–64) take 53 times longer (Step 53,000), sitting far below the run-to-run SGD ceiling at intermediate steps and confirming the late climb is real geometric carving rather than stochastic drift.
- **Compress, then carve.** During early training (2–3 recurrence passes), concepts pull together and effective dimensionality drops from 285 to 172. When deeper recurrence unlocks (`N = 4` and `N = 6`), effective dimensionality rebounds while unrelated concepts push apart and direct prerequisite links stay glued together, doubling their separation margin.
- **Test-time refinement inside one forward pass.** At Step 71k, sweeping recurrence depth from `N = 1` to `N = 8` shows the first pass already locks the broad outline to 99.99% of its limit state, while passes 2 through 6 cut fine-detail error by 18x and lower perplexity across every subject.
- **What did not happen.** I expected each curriculum stage switch to cause a local velocity spike inside whichever domain was being trained. It did not. The relative movement ratio stayed flat (`0.93x–1.04x`). New material re-triangulated the shared manifold globally rather than patching isolated islands.

To test whether the staged curriculum mattered, and whether any ordering produces the same geometry, we trained four matched 31.5M control models with identical per-subject token counts and the same random seed. The ordering was monotonic across language perplexity, prerequisite-graph alignment, and cross-scale CKA (with Spiral + DepthCurr winning every single metric): staged curriculum plus progressive depth beat uniform shuffling plus progressive depth, which beat flat uniform shuffling, which squarely beat reverse order (hardest material first). That makes intuitive sense under the initial mental model — you don't add fine detail to a sculpture before you cut the macro form. The checkpoint curves explain why: reverse and flat schedules harden too early on complex text, whereas staging simpler material first preserves plasticity until deeper passes unlock.

![Progressive greebling, effective rank carving, and test-time recurrence refinement across Braid-520M checkpoints](media/xenobrane/progressive-greebling.png)

---

## Seven architectures, one shared map

To check whether these maps hold across architectures and scales, we extracted representations for 1,000 concepts (900 from a K-to-university prerequisite graph plus 100 out-of-curriculum topics across ten external disciplines) from seven independent models spanning 33M to 763B parameters — dense attention, hybrid state-space MoE, Gated DeltaNet, looped transformers, masked language models, and contrastive encoders. Every model was evaluated on raw prompts by averaging across all tokens, with layers chosen leave-one-out by **neighbor overlap** (the fraction of each concept's 25 nearest neighbors shared across independent families).

![Grand 8x8 cross-family neighbor overlap matrix, layer depth sweeps, and Braid-520M convergence across 80,000 steps](media/xenobrane/frontier-7fam.png)

<table class="xeno-tbl">
<thead><tr><th>Model</th><th>Architecture</th><th>Peak Layer</th><th class="num">Leave-One-Out</th><th class="num">vs Consensus</th></tr></thead>
<tbody>
<tr><td>NemoChonk-95B</td><td>95B Mamba-2 / Delta Hybrid MoE</td><td>B14 / 40 (35%)</td><td class="num">78.1%</td><td class="num">80.9%</td></tr>
<tr><td>Qwen4-35B-A3B</td><td>35B Gated DeltaNet MoE</td><td>L16 / 40 (40%)</td><td class="num">70.6%</td><td class="num">74.1%</td></tr>
<tr class="hi"><td>Braid-520M (excluded)</td><td>520M Weight-Shared Toroid (5.2B tok)</td><td>Pre-Coda Core</td><td class="num">69.5%</td><td class="num">69.5%</td></tr>
<tr><td>Inkling-2-Mini</td><td>Looped x3 Transformer MoE</td><td>Visit 5 (Prelude)</td><td class="num">69.0%</td><td class="num">72.6%</td></tr>
<tr><td>DeepSeek-V4.1</td><td>763B Sparse MoE + Hyper-Conn.</td><td>L12 / 40 (30%)</td><td class="num">65.6%</td><td class="num">69.5%</td></tr>
<tr><td>LFM3-1.7B</td><td>1.7B Conv + Attention Hybrid</td><td>L13 / 24 (54%)</td><td class="num">60.1%</td><td class="num">64.8%</td></tr>
<tr><td>RoBERTa-Base</td><td>125M Bidirectional MLM</td><td>L7 / 12 (58%)</td><td class="num">59.9%</td><td class="num">64.5%</td></tr>
<tr><td>BGE-Small-v1.5</td><td>33M Contrastive Encoder</td><td>L12 / 12 (100%)</td><td class="num">47.7%</td><td class="num">53.6%</td></tr>
</tbody>
</table>

Three patterns stand out:

- **A universal 30%–40% middle-layer peak.** Whether the backbone is dense/MoE attention (`DeepSeek-V4.1` at L12/40), hybrid Mamba-2/Delta MoE (`NemoChonk-95B` at B14/40), or Gated DeltaNet (`Qwen4-35B` at L16/40), conceptual agreement peaks roughly a third of the way through the stack. Single-token probes miss this on models like NemoChonk because the final token gets compressed for next-token readout; averaging across all tokens lifted it by 26.7 percentage points to the top consensus hub in the ensemble.
- **Looped transformers breathe across passes.** Probing `Inkling-2-Mini` across all eight visits of its 3-pass loop produced a three-cycle sawtooth: on every pass, activations pull into shared conceptual agreement mid-loop (layer 11), step out into internal loop-feedback coordinates at the loop boundary (layer 17), and pull back into consensus at final readout.
- **Weight sharing concentrates conceptual geometry.** Despite being 100x to 1,400x smaller than the frontier models — and excluded from the consensus — `Braid-520M` climbs from 15.0% at initialization to 69.5% neighbor overlap (`CKA = 0.915`), exceeding 763B `DeepSeek-V4.1`. Forcing a shared 6-layer core to act as an iterative fixed point concentrates semantic structure in one place rather than spreading it across dozens of distinct unshared blocks.

---

## Inside a forward pass across 10,000 concepts

Running this map live inside a local inference engine exposed a flaw in the first 1,000-concept bank: because 63% of its nodes came from school-curriculum topics, adult subjects got squeezed into a strip covering only 13% of the map.

We rebuilt the reference map across **20 evenly balanced domains of human knowledge** — from mathematics, physics, and computing to world history, law, medicine, philosophy, literature, and music — scaling first to 1,000 curated topics and then to **10,000 concepts** drawn from Wikipedia's Level 4 and Level 5 Vital Articles (500 concepts per domain, each paired with its encyclopedic lead). The same structure held at 10x scale, where random 25-neighbor overlap drops to 0.25%:

- **NemoChonk-95B** leads the 10,000-concept 6-model consensus at **62.9% leave-one-out overlap** (67.2% vs consensus, `CKA = 0.960`, 251x above chance).
- **Excluded Braid-520M ranks #2 out of all 7 models at 59.7%** (`CKA = 0.899`, 239x above chance), ahead of `Inkling-2-Mini` (59.2%), `RoBERTa-Base` (54.2%), `LFM3-1.7B` (49.8%), and 35B `Qwen4-35B` (49.7%).
- **Inkling-2-Mini shows the same 3-cycle breathing sawtooth** across all 10,000 topics (`48.8% -> 43.1% -> 41.3% -> 41.6% -> 38.7% -> 41.0% -> 40.3% -> 42.2%`).
- **Live single-pass recall out of 10,000 topics:** Running `NemoChonk-95B` live through the 6.7 MB 10,000-concept projection pack, prompts about *Quantum Chromodynamics* and *CRISPR gene editing* each land on their corresponding topic #1 out of 10,000 (`cos = 0.837` and `0.825`), while *English Civil War* lands on *Protestant Reformation* and *American, French & Haitian Revolutions* (`cos = 0.797`).

Instead of collapsing a prompt to a 2D scatter path (which drops multi-domain ideas into empty space between clusters), we compute the 64-D cosine similarity between a layer's hidden state and all 10,000 concepts, then sculpt that similarity as a continuous 3D surface. Stacking the active layer between translucent surfaces for the layer below (`L-1`) and the layer above (`L+1`) lets you watch concepts assemble across depth in real time without training sparse autoencoders — an fMRI for the forward pass.

<figure class="xeno-embed">
<iframe src="../xenobrane/index.html" loading="lazy" title="Xenobrane 3D layer stack viewer across 10,000 concepts"></iframe>
<div class="xeno-cap"><span>Live 3D layer stack across 10,000 concepts in 20 domains of human knowledge. Hover anywhere over the field to inspect which concepts are activating on each spike (click a spike to pin it), pause on any word, and scrub the vertical Layer rail on the left to watch L-1 and L+1 morph live.</span><a href="../xenobrane/index.html">Open fullscreen viewer →</a></div>
</figure>

### Asking the model directly: live SelfIE peak decoding

Hovering over the 10,000-concept map is instant and works well for exploring surrounding terrain, but a fixed encyclopedic atlas has two natural limits. First, conversational states do not always have a Wikipedia article title — when a model thinks *"I do not have conscious experience or subjective feelings"*, the nearest fixed title on the map is only an approximation. Second, in the final layers of a network (`L29`–`L39`), activations rotate toward next-token output logits, compressing cosine similarities so nearest-neighbor lookups on a tall spike can land on an unrelated nearby concept.

In the native desktop inference runners, we pair the 10,000-concept map with **Localized Patchscopes / SelfIE** peak decoding (adapted from Patchscopes and SelfIE for multi-stream residual networks). Because this requires running a live forward pass through the active model, it is not available in the static browser demo above, but it runs interactively on a single local GPU:

- **Quiet terrain (`spike < 35%`):** stays an instant `0 ms` lookup in the 10,000-concept atlas so you can explore the conceptual neighborhood freely.
- **Active primary peaks:** after a short hover dwell (or click), the viewer sends the layer's full unprojected hidden state (all `3,072` dimensions on `NemoChonk-95B`, with zero 64-D bottleneck) back into the live model at an empirically calibrated semantic layer (`block 8` of `40`), RMS-matched per residual stream inside a prefix-cached few-shot completion prompt. The model verbalizes the exact concept driving that peak in **`120–240 ms`** without interrupting chat generation.
- **Cross-layer Plato's Key bridge for late layers (`L24`–`L39`):** directly patching an `L29` or `L39` residual into `block 8` fails (`0/5` coherent labels) because the late residual has rotated into logit coordinates. Projecting the late vector through Plato's Key into the shared 64-D Xenobrane and lifting it back through the mid-layer pseudoinverse (`W_PK+` at `L19`) translates it back into the semantic basis before patching — restoring `5/5` accuracy at the final layer (for example, decoding `"Political sovereignty"` from `L39` on an English Civil War prompt, and `"Artificial intelligence"` in `100 ms` from `L39` on a live consciousness-disclaimer response).
- **Secondary sub-peaks (`35% <= spike < 72%`):** hovering a secondary mountain lifts that cluster's local 64-D direction back to native residual space via `W_PK+` blended with live context (`0.85 / 0.15`), so hovering two separate peaks on the same token decodes two distinct ideas (for example, `"General relativity spacetime curvature"` on one peak and `"Fundamental physical interaction"` on another during a Hawking radiation prompt).

<table class="xeno-tbl">
<thead><tr><th>Prompt Hidden State (NemoChonk-95B, raw 3,072-D vector, zero text input)</th><th>Model-Decoded SelfIE Concept</th><th class="num">Cached Latency</th></tr></thead>
<tbody>
<tr><td>Quantum Chromodynamics (gluons binding quarks via color confinement)</td><td>Strong nuclear force carrier</td><td class="num">205–307 ms</td></tr>
<tr><td>English Civil War (Parliamentarians vs Charles I over sovereignty)</td><td>English constitutional monarchy</td><td class="num">167 ms</td></tr>
<tr class="hi"><td>Consciousness disclaimer (no qualia or subjective feelings)</td><td>Human consciousness</td><td class="num">120 ms</td></tr>
<tr><td>CRISPR-Cas9 (guide RNA directing nuclease DNA cleavage)</td><td>DNA sequence recognition</td><td class="num">206 ms</td></tr>
<tr><td>Modal jazz improvisation (chord-scale melodies over vamps)</td><td>Musical pitch interval</td><td class="num">236 ms</td></tr>
<tr><td>Late-layer bridge (L39 live per-token EMA on consciousness disclaimer)</td><td>Artificial intelligence</td><td class="num">100 ms</td></tr>
</tbody>
</table>

If you want to try the live Xenobrane viewer and SelfIE peak decoding on your own machine, the reference implementation is in [LeChatonFat](https://github.com/MLTQ/LeChatonFat) (`NemoChonk-95B`), with companion native CUDA/Qt6 runners built for [Qwunner](https://github.com/MLTQ/Qwunner) (`Qwen4-35B`), [Whalord](https://github.com/MLTQ/Whalord) (`DeepSeek-V4.1`), [Squidling](https://github.com/MLTQ/Squidling) (`Inkling-2-Mini`), and [Braid](https://github.com/MLTQ/braid) (`Braid-520M`).

---

## Closing the loop: targeted training from the map

Everything above is observation. The direct implication of having a xeno- and autobrane is that one might train the model by targeting the largest delta between them. The causal test is simple: if a valley between Braid's brane and the reference brane marks what the model does not know, does training on natural documents drawn from that valley close the gap faster than uniform data or high-perplexity selection?

Selecting those documents does not require running a large teacher model over the training corpus, sharing a tokenizer, or generating synthetic data. You fit one small linear rotation matrix on the fixed probe bank (under a tenth of a second), then stream candidate web documents through **the student model alone**. Each document lands at a coordinate on the map; we keep documents that land inside the deepest valleys and away from already-converged peaks. In a way you can imagine the xenobrane as a shared contribution of many teacher models, but at the point of "select what material you need to train on" you need only the student.

We ran two causal tests: a controlled five-arm run at 31.5M parameters, and a continuation run on Braid-520M.

### Controlled 31.5M test (five arms, matched domain mix and starting loss)

Before training on a mid-training checkpoint, the map's weakest quartile of concepts already predicted 38% worse perplexity on held-out exam questions. From 28,000 unseen natural web chunks, we trained five identical arms (4.1M tokens each, same seed):

- **Inverted control (already-converged regions):** 210.2 PPL on held-out weak-concept exams — *worse* than uniform random (206.0), confirming direction matters.
- **High-perplexity active learning:** 195.9 PPL — better than uniform, as expected, but hurt math validation (18.13 vs 16.84).
- **Map-targeted selection (same domain mix and starting loss as uniform, 4.027 vs 4.032):** 193.1 PPL — beating both uniform and high-perplexity with domain ratios and initial loss held equal.
- **Map-targeted selection + 30% uniform replay:** **186.8 PPL** (`-19.1` PPL better than uniform, `-9.0` better than high-perplexity) while winning on math validation (16.19).

### Full 520M test (0.44% extra tokens, matched Moonlight Muon optimizer)

We then ran the same loop on **Braid-520M** at Step 80,000. The 7-model consensus map flagged three largest conceptual gaps: *Earth and Ecology* (top single gap: biogeochemical nitrogen fixation), *History and Geopolitics* (Westphalian state sovereignty), and *Philosophy and Ethics*.

Streaming 250,000 fresh FineWeb-Edu documents through Braid-520M alone, we kept the top 2.5% nearest documents per gap (filtering out any 8-gram overlap with evaluation probes) and split them into training and held-out validation sets. We ran two matched 350-step continuation arms (22.9M tokens each — 0.44% of pretraining) with identical 50% balanced replay and the same Moonlight Muon optimizer: one arm received uniform FineWeb-Edu, the other received the map-targeted documents.

![Stage-2B 520M surgical gap-fill vs uniform control across held-out gap perplexity, general validation, and 7-family alignment](media/xenobrane/surgical-stage2b.png)

<table class="xeno-tbl">
<thead><tr><th>Benchmark (Braid-520M, N=4 passes)</th><th class="num">Step 80k</th><th class="num">Uniform Ctrl</th><th class="num">Map-Targeted</th><th>Difference</th></tr></thead>
<tbody>
<tr class="hi"><td>Held-out gap passages PPL (lower is better)</td><td class="num">15.89</td><td class="num">15.84</td><td class="num">15.64</td><td>5.0x larger drop</td></tr>
<tr><td>  Earth and Ecology (held-out)</td><td class="num">13.74</td><td class="num">13.61</td><td class="num">13.54</td><td>1.6x larger drop</td></tr>
<tr><td>  History and Geopolitics (held-out)</td><td class="num">16.34</td><td class="num">16.30</td><td class="num">16.15</td><td>4.8x larger drop</td></tr>
<tr><td>  Philosophy and Ethics (held-out)</td><td class="num">16.32</td><td class="num">16.29</td><td class="num">16.12</td><td>6.0x larger drop</td></tr>
<tr class="hi"><td>General validation PPL (native C++ eval)</td><td class="num">18.25</td><td class="num">18.18</td><td class="num">18.13</td><td>1.7x larger gain (0.900 BPB)</td></tr>
<tr><td>Math validation PPL (native C++ eval)</td><td class="num">3.99</td><td class="num">3.97</td><td class="num">3.97</td><td>0.763 BPB (beats LFM3-1.7B: 0.767)</td></tr>
<tr><td>Multi-hop reasoning accuracy (N=4 / N=8)</td><td class="num">65.0% / 63.3%</td><td class="num">66.7% / 66.7%</td><td class="num">66.7% / 66.7%</td><td>+1.7 / +3.4 pp, zero forgetting</td></tr>
<tr><td>Analogy and world knowledge (N=4)</td><td class="num">90.0%</td><td class="num">90.0%</td><td class="num">90.0%</td><td>+15 pp over LFM3-1.7B</td></tr>
</tbody>
</table>

Adding less than half a percent of targeted natural data cut perplexity on held-out gap passages **five times faster** than uniform web text (six times faster in Philosophy and Ethics), improved general validation **1.7x more** than uniform continuation, edged out the 22-trillion-token `LFM3-1.7B` baseline on math bits-per-byte (`0.763` vs `0.767`), with no regression on any existing benchmark.

---

## Limits and what comes next

There are real boundaries to what this proves so far:

- **Single round at 520M scale.** The 520M continuation ran for one round at sequence length 512 on one RTX 4090. Multi-round, multi-seed closed-loop cartography wired directly into the native CUDA trainer at full context is next.
- **A frozen reference cannot see past what the reference models know.** A consensus brane accelerates catching up across established human knowledge, where independent models already agree. It cannot by itself point toward discoveries absent from existing models. Past that point, the handoff is straightforward: close known conceptual gaps with the reference map, then turn the canopy off and steer with formal verifiers, self-consistency, and task-level signals.
- **Direct activation transfer.** Because middle-layer alignment is a closed-form orthogonal map, the next experiment is injecting Braid's middle-layer states directly into frozen frontier models to test how well cross-architecture concepts survive transfer without gradient updates.

Full derivations, tables, and all five controlled studies are in the [preprint PDF](../xenobrane/toroid-xenobrane-preprint.pdf). Both interactive viewers open standalone at [Training Evolution](../xenobrane/evolution.html) and [10,000-Concept Layer Stack](../xenobrane/index.html). Open weights and all 83 training checkpoints are hosted on Hugging Face at [Multiqueue/braid-toroid-520m](https://huggingface.co/Multiqueue/braid-toroid-520m) and [Multiqueue/braid-toroid-520m-surgical](https://huggingface.co/Multiqueue/braid-toroid-520m-surgical).
