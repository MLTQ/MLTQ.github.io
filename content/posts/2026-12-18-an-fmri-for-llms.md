---
title: An fMRI for LLMs
date: 2026-12-18
summary: Mapping concepts at every layer of a language model, naming peaks with SelfIE, replaying an answer with a concept activated, and using gaps in the map to select training data.
tags: Interpretability, Pretraining, Representations
project: braid
draft: false
custom_header: true
---

<link rel="stylesheet" href="../xenobrane/article.css">
<header class="xb-intro" id="overview">
<div>
<div class="xb-kicker">Mechanistic interpretability</div>
<h1>An <em>fMRI</em> for LLMs</h1>
<p>How to follow a concept across layers, replay an answer with that concept turned up or down, and use the same map to choose training data.</p>
<nav aria-label="Research materials">
<a class="xb-paper" href="../xenobrane/toroid-xenobrane-preprint.pdf"><svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M4 2h8l4 4v12H4z M11 2v5h5 M7 10h6 M7 13h6"/></svg>Preprint <span>PDF</span></a>
<a href="#evolution">Training evolution <span>↓</span></a>
<a href="#layers">Layer stack <span>↓</span></a>
</nav>
</div>
<figure>
<img src="media/xenobrane/brane-pair.svg" width="690" height="500" alt="Exploded view of the green seven-model Xenobrane above the violet Braid Autobrane, both centered on Newtonian gravitation. The offset separates the two surfaces for display.">
<figcaption>Braid-520M · Step 80,000 · Newtonian gravitation</figcaption>
</figure>
</header>

<nav class="xb-index" aria-label="Article sections">
<a href="#method">Method</a>
<a href="#training">Training</a>
<a href="#alignment">Alignment</a>
<a href="#inference">Layers</a>
<a href="#selfie">SelfIE</a>
<a href="#branching">Branch replay</a>
<a href="#selection">Data selection</a>
<a href="#limits">Future work</a>
</nav>

<div class="xb-abstract">
<h2>Abstract</h2>
<div>
<p>I built two maps to study how a language model organizes concepts. The <strong class="auto">Autobrane</strong> represents the model’s own geometry. The <strong class="xeno">Xenobrane</strong> is a frozen reference built by aligning other models on the same set of concepts. Braid, the model I’m studying, contributes nothing to that reference.</p>
<p>I can also build an Autobrane at every layer as the model writes. I can stop on a token, ask the model to name a peak with SelfIE, and replay the rest of the answer with a concept strengthened or suppressed. An unsteered replay helps separate the effect of that change from the variation I’d get by sampling again.</p>
<p>Comparing the maps suggests where to look for gaps in training. I tested that idea by continuing Braid’s training on documents selected from those regions. On held-out passages about the target concepts, perplexity fell from 15.89 to 15.64, compared with 15.84 for a matched uniform sample.</p>
</div>
</div>

<h2 class="xb-section" id="method"><span>01</span>Why token loss is not enough</h2>

When you train a language model, the usual compass for data selection is token loss (perplexity). Methods like DoReMi, RegMix, and Rho-1 look for documents where a model is surprised and feed it more of them.

Perplexity tells you how unpredictable the surface text is, not what conceptual structure is missing. A scraped forum thread full of rare usernames and broken markup produces high token loss without teaching much. A clean textbook passage can produce low token loss even when the model has only memorized local phrasing and has never linked the underlying idea to its prerequisites.

Instead of asking how surprised a model is by words, you can ask how it organizes concepts. Two recent results make this practical:

- The **Platonic Representation Hypothesis** is that there is some quasi-objective "shape" to a concept, that there is some space in which concepts exist and some definite topology to the concept irrespective of underlying model architecture, and observes that models trained independently with different architectures and datasets converge toward the same underlying geometry of concepts as they improve.
- **Plato's Key** shows that the middle-layer concept spaces of different language models line up under a simple linear alignment — no learned adapter network and no shared tokenizer required. Plato's Key unlocks the PRH by letting you map any model's middle-layer representation directly into a shared reference space constructed across models via a closed-form linear transform.

Put those together and you get a direct diagnostic instrument. Take several independent model families, extract how each arranges a fixed bank of concepts in its middle layers, and average their aligned geometries into a single frozen reference surface. We call that external consensus surface a **Xenobrane** (*xeno-* because the model being evaluated is excluded from building it, it is an alien brane).

The model’s own map, its **Autobrane**, can be measured at any layer. For the training study I use the state just before Braid’s coda. To read the map, choose a focal concept such as Newtonian gravitation. For each other concept, compare its cosine similarity to the focal concept in Braid with the corresponding similarity in the reference. A negative difference means the pair is less closely related in Braid. Whether that difference identifies useful training data is an experimental question.

<div class="xb-formula" role="math" aria-label="Residual equals the similarity of the pair in the Autobrane minus its similarity in the Xenobrane">
<span>Δ<sub>ij</sub></span> = <span class="auto">cos<sub>Autobrane</sub>(i, j)</span> − <span class="xeno">cos<sub>Xenobrane</sub>(i, j)</span>
</div>

<h2 class="xb-section" id="training"><span>02</span>Watching a model take shape</h2>

To watch a conceptual space form from scratch, we built **Braid-520M**, a 520M-parameter recurrent transformer (`Toroid Transformer v2`). The initial impetus for training Braid was to test the hypothesis that the relative semantic complexity of topics should be ordered such that the easier topics come first, and then the more complex topics based on the intuition "when sculpting, you first make coarse cuts then fine". This is the origin of the concept of "Progressive Greebling", which is the idea that during training, the representation of a concept should first start out as a coarse shape and become progressively more detailed. Regarding the model itself, instead of stacking dozens of separate blocks, Braid runs a 2-layer prelude, iterates a single weight-shared 6-layer core for `N` passes conditioned on a continuous phase signal, and finishes with a 2-layer coda. At `N = 4` passes it runs 28 effective layers; at `N = 6` passes, 40 layers.

I trained Braid-520M for 80,000 steps (5.24B tokens) on a staged curriculum moving from elementary language and logic into university mathematics and physics while progressively unlocking deeper recurrence (`N = 2 -> 3 -> 4 -> 6`), archiving every 1,000-step checkpoint along the way. The curriculum follows the classical progression from the Trivium (grammar, logic, rhetoric) into the Quadrivium (arithmetic, geometry, harmonics, cosmology), layering complex STEM material as "greebles" on top of well-formed initial structures.

<figure class="xb-viewer" id="evolution">
<div class="xb-heading"><span>Interactive &nbsp; / &nbsp; Training evolution</span><a href="../xenobrane/evolution.html">Open viewer ↗</a></div>
<iframe src="../xenobrane/evolution.html" loading="lazy" title="Training view comparing Braid at 35 checkpoints with the seven-model Xenobrane"></iframe>
<figcaption>Braid-520M at 35 sampled checkpoints from step 0 to 80,000. Drag to orbit, select a concept to pin it, or press Play to follow training. The wireframe is the seven-model reference.</figcaption>
</figure>

The colored surface is Braid’s Autobrane. Imagine embedding a few thousand concepts onto a unit hypersphere around a focal topic: every other concept sits along some direction on that sphere, and we push the shell outward for closely related concepts and pull it inward for distant ones, deforming the sphere into a jagged polyhedron. If you then unwrap that deformed shell like a globe unwraps to a flat map, you have the general intuition for a brane representation. Watching the surface move across 83 archived checkpoints (including two branch forks at Steps 26k and 50k that measure run-to-run SGD noise) turned up three patterns and one failed hypothesis included to correct intuitions:

- **Coarse outline first, fine detail 53× later ("progressive greebling").** Measuring out-of-sample alignment on 159 held-out concepts, the broad macro silhouette (principal axes 1–4) reaches 75% lock-in by Step 1,000, just 1.3% into training, and stays steady for the next 79,000 steps. Fine conceptual distinctions (axes 17–64) take 53 times longer (Step 53,000), sitting far below the run-to-run SGD ceiling at intermediate steps and confirming the late climb is real geometric carving rather than stochastic drift.
- **Compress, then carve.** During early training (2–3 recurrence passes), concepts pull together and effective dimensionality drops from 285 to 172. When deeper recurrence unlocks (`N = 4` and `N = 6`), effective dimensionality rebounds while unrelated concepts push apart and direct prerequisite links stay glued together, doubling their separation margin.
- **How much detail does recurrence add?** At step 71,000 I ran the same 318 probes at six recurrence depths. Each depth uses a different integration schedule. I measured the residual (`1 − CKA`) against the eight-pass run. For PC 65–192 it fell from 0.0177672 at one pass to 0.0000988026 at six, a **179.83× reduction** (about 180×). Starting at two passes instead gives **10.98×**. In a separate test, perplexity fell across all seven subjects from one pass to four.
- **What did not happen.** I expected each curriculum stage switch to cause a local velocity spike inside whichever domain was being trained. It did not. The relative movement ratio stayed flat (`0.93x–1.04x`). New material re-triangulated the shared manifold globally rather than patching isolated islands.

To test whether the staged curriculum mattered, and whether any ordering produces the same geometry, we trained four matched 31.5M control models with identical per-subject token counts and the same random seed. The ordering was monotonic across language perplexity, prerequisite-graph alignment, and cross-scale CKA (with Spiral + DepthCurr winning every single metric): staged curriculum plus progressive depth beat uniform shuffling plus progressive depth, which beat flat uniform shuffling, which squarely beat reverse order (hardest material first). That makes intuitive sense under the initial mental model — you don't add fine detail to a sculpture before you cut the macro form. The checkpoint curves explain why: reverse and flat schedules harden too early on complex text, whereas staging simpler material first preserves plasticity until deeper passes unlock.

<figure class="xb-plot">
<div class="xb-heading"><span>Fig. 01 &nbsp; / &nbsp; How concept geometry takes shape</span><a href="media/xenobrane/progressive-greebling.png">Full size ↗</a></div>
<a class="xb-image" href="media/xenobrane/progressive-greebling.png" aria-label="View figure 01 at full resolution"><img src="media/xenobrane/progressive-greebling.png" loading="lazy" width="3098" height="1878" alt="Progressive greebling, effective rank carving, and test-time recurrence refinement across Braid-520M checkpoints"></a>
<figcaption>On 159 held-out concepts, the coarse axes reach 75% alignment at step 1,000. The fine axes reach the same threshold at step 53,000. Panel F holds the checkpoint fixed at step 71,000 and varies the number of recurrent passes. The eight-pass run is the reference.</figcaption>
</figure>

<h2 class="xb-section" id="alignment"><span>03</span>Seven architectures, one shared map</h2>

To check whether these maps hold across architectures and scales, we extracted representations for 1,000 concepts (900 from a K-to-university prerequisite graph plus 100 out-of-curriculum topics across ten external disciplines) from seven independent models spanning 33M to 763B parameters — dense attention, hybrid state-space MoE, Gated DeltaNet, looped transformers, masked language models, and contrastive encoders. Every model was evaluated on raw prompts by averaging across all tokens, with layers chosen leave-one-out by **neighbor overlap** (the fraction of each concept's 25 nearest neighbors shared across independent families).

<figure class="xb-plot">
<div class="xb-heading"><span>Fig. 02 &nbsp; / &nbsp; Agreement across model families</span><a href="media/xenobrane/frontier-7fam.png">Full size ↗</a></div>
<a class="xb-image" href="media/xenobrane/frontier-7fam.png" aria-label="View figure 02 at full resolution"><img src="media/xenobrane/frontier-7fam.png" loading="lazy" width="3061" height="2081" alt="Grand 8x8 cross-family neighbor overlap matrix, layer depth sweeps, and Braid-520M convergence across 80,000 steps"></a>
<figcaption>The matrix compares each pair of models. The curves below track Braid against individual models and the consensus across 81 main-run checkpoints. Braid is excluded from the reference.</figcaption>
</figure>

<div class="xb-table" tabindex="0" role="region" aria-label="Neighbor overlap on the 1,000-concept bank">
<table><caption>Neighbor overlap on the 1,000-concept bank</caption>
<thead><tr><th scope="col">Model</th><th scope="col">Architecture</th><th scope="col">Peak Layer</th><th scope="col" class="num">Leave-one-out</th><th scope="col" class="num">vs. consensus</th></tr></thead>
<tbody>
<tr><th scope="row">NemoChonk-95B</th><td>95B Mamba-2 / Delta Hybrid MoE</td><td>B14 / 40 (35%)</td><td class="num">78.1%</td><td class="num">80.9%</td></tr>
<tr><th scope="row">Qwen4-35B-A3B</th><td>35B Gated DeltaNet MoE</td><td>L16 / 40 (40%)</td><td class="num">70.6%</td><td class="num">74.1%</td></tr>
<tr class="hi"><th scope="row">Braid-520M (excluded)</th><td>520M Weight-Shared Toroid (5.2B tok)</td><td>Pre-Coda Core</td><td class="num">69.5%</td><td class="num">69.5%</td></tr>
<tr><th scope="row">Inkling-2-Mini</th><td>Looped x3 Transformer MoE</td><td>Visit 5 (Prelude)</td><td class="num">69.0%</td><td class="num">72.6%</td></tr>
<tr><th scope="row">DeepSeek-V4.1</th><td>763B Sparse MoE + Hyper-Conn.</td><td>L12 / 40 (30%)</td><td class="num">65.6%</td><td class="num">69.5%</td></tr>
<tr><th scope="row">LFM3-1.7B</th><td>1.7B Conv + Attention Hybrid</td><td>L13 / 24 (54%)</td><td class="num">60.1%</td><td class="num">64.8%</td></tr>
<tr><th scope="row">RoBERTa-Base</th><td>125M Bidirectional MLM</td><td>L7 / 12 (58%)</td><td class="num">59.9%</td><td class="num">64.5%</td></tr>
<tr><th scope="row">BGE-Small-v1.5</th><td>33M Contrastive Encoder</td><td>L12 / 12 (100%)</td><td class="num">47.7%</td><td class="num">53.6%</td></tr>
</tbody>
</table>
</div>

Three patterns stand out in these measurements.

- **A 30%–40% peak in three model families.** Whether the backbone is dense/MoE attention (`DeepSeek-V4.1` at L12/40), hybrid Mamba-2/Delta MoE (`NemoChonk-95B` at B14/40), or Gated DeltaNet (`Qwen4-35B` at L16/40), conceptual agreement peaks roughly a third of the way through the stack. Single-token probes miss this on models like NemoChonk because the final token gets compressed for next-token readout; averaging across all tokens lifted it by 26.7 percentage points to the top consensus hub in the ensemble.
- **Looped transformers breathe across passes.** Probing `Inkling-2-Mini` across all eight visits of its 3-pass loop produced a three-cycle sawtooth: on every pass, activations pull into shared conceptual agreement mid-loop (layer 11), step out into internal loop-feedback coordinates at the loop boundary (layer 17), and pull back into consensus at final readout.
- **Weight sharing concentrates conceptual geometry.** Despite being 100x to 1,400x smaller than the frontier models — and excluded from the consensus — `Braid-520M` climbs from 15.0% at initialization to 69.5% neighbor overlap (`CKA = 0.915`), exceeding 763B `DeepSeek-V4.1`. Forcing a shared 6-layer core to act as an iterative fixed point concentrates semantic structure in one place rather than spreading it across dozens of distinct unshared blocks.

<h2 class="xb-section" id="inference"><span>04</span>An Autobrane at every layer</h2>

When I’m watching an answer form, I want to ask two different questions. As the model writes about a black hole, when does *event horizon* become a strong match? And at the word *horizon*, which layers are closest to that concept?

The first question follows a single layer through time. The second holds the text still and moves through depth. **Every layer has its own Autobrane.** For a recurrent model, I can also sample the same block on successive visits. Shared weights can produce different states on each visit.

For each token and layer, the native runner can normalize the hidden state and apply a Plato’s Key projection fitted for that layer. The resulting 64-dimensional vector is scored against the same 10,000 concept directions at every depth. Keeping those directions fixed is what makes the stack readable. A peak can grow, weaken or move to another neighborhood while the reference coordinates stay put.

The **Autobrane** is the model’s changing surface. The **Xenobrane** is the shared reference. In the training map, height is about the relationship between two concepts. In the live view, it’s about the relationship between a hidden state and each concept. The viewer smooths and rescales the terrain for display, so I use the cosine scores to compare layers. A tall peak is neither a probability nor a measure of how confident the model is in its answer.

### One word, six views

In the recorded Hawking radiation example, stop at display position 14, *horizon*. The replay spaces its 24 word labels across 33 model positions, so they mark approximate locations in the prompt. Keep NemoChonk-95B in **Cumulative** mode with smoothing at 0.45 and move the layer slider. At block 14 the closest atlas entry concerns the Higgs mechanism. By block 32 it’s general relativity. At block 39 it’s *Event horizon*. The same text produces three different nearest neighbors. Reading only the last one would hide the other two.

<figure class="xb-readout" id="horizon">
<table><caption>Nearest concept at “horizon” · Word 14 of 24</caption>
<thead><tr><th scope="col">Block</th><th scope="col">Cumulative</th><th scope="col">Single word</th></tr></thead>
<tbody>
<tr><th scope="row">B8</th><td>Gravitational waves<span class="xb-score" style="--level:74.8%">0.748</span></td><td>Active galactic nuclei<span class="xb-score" style="--level:61.1%">0.611</span></td></tr>
<tr><th scope="row">B14</th><td>Higgs mechanism<span class="xb-score" style="--level:78.6%">0.786</span></td><td>Gravitational waves<span class="xb-score" style="--level:57.7%">0.577</span></td></tr>
<tr><th scope="row">B20</th><td>Higgs mechanism<span class="xb-score" style="--level:71.5%">0.715</span></td><td>Black hole thermodynamics<span class="xb-score" style="--level:61.4%">0.614</span></td></tr>
<tr><th scope="row">B26</th><td>Schrödinger equation<span class="xb-score" style="--level:53.1%">0.531</span></td><td>Bose–Einstein condensate<span class="xb-score" style="--level:45.1%">0.451</span></td></tr>
<tr><th scope="row">B32</th><td>General relativity<span class="xb-score" style="--level:82.3%">0.823</span></td><td>Black hole thermodynamics<span class="xb-score" style="--level:69.5%">0.695</span></td></tr>
<tr><th scope="row">B39</th><td>Event horizon<span class="xb-score" style="--level:66.9%">0.669</span></td><td>Convex set<span class="xb-score" style="--level:55.7%">0.557</span></td></tr>
</tbody>
</table>
<figcaption>Recorded NemoChonk-95B replay, “Hawking radiation.” Each bar shows the winning cosine on a scale from 0 to 1. Titles are shortened. Both modes apply 0.45 smoothing, so even “Single word” carries some signal from earlier words.</figcaption>
</figure>

In the viewer, switch from **Cumulative** to **Single word** to see how much the readout depends on how the words are pooled. At block 39, *horizon* now picks out *Convex set*. This is a useful failure case. A nearest neighbor always exists, even when the title is a poor description of the passage.

<figure class="xb-viewer" id="layers">
<div class="xb-heading"><span>Interactive &nbsp; / &nbsp; Layer stack</span><a href="../xenobrane/index.html">Open viewer ↗</a></div>
<iframe src="../xenobrane/index.html" loading="lazy" title="Layer and word replay over a six-model reference with 10,000 concepts"></iframe>
<figcaption>Choose a recorded prompt, pause on a word, then move the layer slider. The solid surface shows similarity to 10,000 concepts. The neighboring meshes show the adjacent sampled layers. This demo replays saved activations.</figcaption>
</figure>

### The live stack in LeChatonFat

The desktop tab is still called **Xenobrane**. The solid surface you inspect there is the active layer’s **Autobrane**. In the capture below I’ve selected block 19. The lower red mesh shows block 9, and the two blue meshes show blocks 29 and 39. The gold mesh is the fixed reference. The vertical path connects the selected token across depths, while the token ribbon traces the sequence at a chosen depth.

<figure class="xb-plot xb-capture" id="live-stack">
<div class="xb-heading"><span>Desktop &nbsp; / &nbsp; Autobrane layer stack</span><a href="media/xenobrane/lechaton-layer-stack.png">Full size ↗</a></div>
<a class="xb-image" href="media/xenobrane/lechaton-layer-stack.png" aria-label="Open the full LeChatonFat capture"><img src="media/xenobrane/lechaton-layer-stack.png" width="1880" height="1031" loading="lazy" alt="LeChatonFat shows four stacked NemoChonk surfaces at L9, L19, L29 and L39, with L19 selected, an active Pirate pin at +1.0, and a forked continuation below."></a>
<figcaption>NemoChonk-95B on the 10,000-concept atlas. The gold “Pirate” handle is a direction I chose to activate. The ranking at the right is a separate measurement of the current state. A pin label and the nearest atlas title need not agree.</figcaption>
</figure>

The number of visible surfaces is configurable. This run recorded four depths. The browser example above recorded six. Four of its six projections use the nearest available calibration block. In the [companion article](autobranes-and-xenobranes.html#profile) you can follow a single concept across all six and see how the pooling rule changes its rank. To measure all 40 blocks of NemoChonk, the [native server](https://github.com/MLTQ/LeChatonFat/blob/main/apps/serve/main.cpp) accepts `--tap-blocks all`, and the [calibration tool](https://github.com/MLTQ/LeChatonFat/blob/main/tools/fit_xenobrane.py) accepts `--blocks all`. The two selections need to match. A smooth transition between two recorded layers is an interpolation. Only the recorded layers supply measurements.

### Why I rebuilt the atlas

Running this map live inside a local inference engine exposed a flaw in the original concept bank. School subjects accounted for 63% of its entries, squeezing adult subjects into just 13% of the map.

We rebuilt the reference map across **20 evenly balanced domains of human knowledge** — from mathematics, physics, and computing to world history, law, medicine, philosophy, literature, and music — scaling first to 1,000 curated topics and then to **10,000 concepts** (1,000 curated anchors and 9,000 Wikipedia Vital Articles, with 500 concepts per domain). With 10,000 entries, two random lists of 25 neighbors overlap by just 0.25% on average.

- **NemoChonk-95B** leads the 10,000-concept 6-model consensus at **62.9% leave-one-out overlap** (67.2% vs consensus, `CKA = 0.960`, 251x above chance).
- **Excluded Braid-520M ranks #2 out of all 7 models at 59.7%** (`CKA = 0.899`, 239x above chance), ahead of `Inkling-2-Mini` (59.2%), `RoBERTa-Base` (54.2%), `LFM3-1.7B` (49.8%), and 35B `Qwen4-35B` (49.7%).
- **Inkling-2-Mini shows the same 3-cycle breathing sawtooth** across all 10,000 topics (`48.8% -> 43.1% -> 41.3% -> 41.6% -> 38.7% -> 41.0% -> 40.3% -> 42.2%`).
- **Live single-pass recall out of 10,000 topics:** Running `NemoChonk-95B` live through the 6.7 MB 10,000-concept projection pack, prompts about *Quantum Chromodynamics* and *CRISPR gene editing* each land on their corresponding topic #1 out of 10,000 (`cos = 0.837` and `0.825`), while *English Civil War* lands on *Protestant Reformation* and *American, French & Haitian Revolutions* (`cos = 0.797`).

<h2 class="xb-section" id="selfie"><span>05</span>Asking the model to name a peak</h2>

An encyclopedia has an entry for *human consciousness*. It’s less likely to contain an entry for *the assistant explaining that it has no subjective experience*. Searching the atlas and asking the model to describe a state give me two ways to inspect that difference.

The first is a lookup. The second adapts [SelfIE](https://arxiv.org/abs/2403.10949) and [Patchscopes](https://arxiv.org/abs/2401.06102). I pause the flight and hover over a peak. At or above the viewer’s 35% display threshold, the desktop app can send a vector to a separate labeling prompt. The runner patches it into the placeholder at block 8, matching the scale of each residual stream, and asks NemoChonk for a short description. The label is generated by the model. It can be wrong.

Which vector goes into the prompt depends on where I point.

- **Main peak at an early or middle layer.** The decoder uses the full 3,072-dimensional direction from the selected state, with the chosen temporal smoothing. It doesn’t have to reconstruct that direction from the atlas.
- **Main peak at a late layer.** A state close to the output can be hard to read at block 8. For blocks 29 and 39 in this capture, I project the state to the shared space, then lift it into the coordinates of block 19 with a regularized pseudoinverse. This translation is lossy.
- **A separate peak at the same token.** The viewer uses the neighborhood under the pointer. It lifts the local cluster direction and blends it with the live context in an 85/15 ratio. Proximity to the leading peak determines which route is used, so even a tall secondary peak can get its own label.

For example, two peaks in the Hawking radiation calibration produced “General relativity spacetime curvature” and “Fundamental physical interaction.” The local atlas directions helped form those prompts. I use those labels to plan an intervention. They can’t independently establish that the model used both ideas.

<div class="xb-table" tabindex="0" role="region" aria-label="Labels decoded from NemoChonk-95B hidden states">
<table><caption>Labels decoded from NemoChonk-95B hidden states</caption>
<thead><tr><th scope="col">Source of the patched state</th><th scope="col">SelfIE label</th><th scope="col" class="num">Cached latency</th></tr></thead>
<tbody>
<tr><th scope="row">Quantum Chromodynamics (gluons binding quarks via color confinement)</th><td>Strong nuclear force carrier</td><td class="num">205–307 ms</td></tr>
<tr><th scope="row">English Civil War (Parliamentarians vs Charles I over sovereignty)</th><td>English constitutional monarchy</td><td class="num">167 ms</td></tr>
<tr class="hi"><th scope="row">Consciousness disclaimer (no qualia or subjective feelings)</th><td>Human consciousness</td><td class="num">120 ms</td></tr>
<tr><th scope="row">CRISPR-Cas9 (guide RNA directing nuclease DNA cleavage)</th><td>DNA sequence recognition</td><td class="num">206 ms</td></tr>
<tr><th scope="row">Modal jazz improvisation (chord-scale melodies over vamps)</th><td>Musical pitch interval</td><td class="num">236 ms</td></tr>
<tr><th scope="row">Late-layer bridge (L39 live per-token EMA on consciousness disclaimer)</th><td>Artificial intelligence</td><td class="num">100 ms</td></tr>
</tbody>
</table>
</div>

These examples come from the desktop calibration. Cached timings depend on the machine and the current workload. The browser replay has no model attached, so it can show the nearest atlas entries but cannot generate a new label.

<h2 class="xb-section" id="branching"><span>06</span>Replay the answer from a chosen token</h2>

Suppose the model is explaining the English Civil War. At the point where it starts discussing Parliament, I want to know how much the rest of the answer depends on the idea of monarchy. I can keep the words up to that point exactly the same and change a direction inside the model before it predicts the next word.

### From a concept to an intervention

In **Search · Sculpt**, I can choose an atlas entry or type a phrase such as *monarchy, kings, Charles I, crown, throne*. The atlas route lifts a concept vector back into the model. The phrase route runs the text through the model, averages the selected block’s states without the beginning-of-sequence token, and subtracts the calibration mean. I can inspect the nearest atlas entries before committing to either direction.

Dragging a handle changes a **local preview** of the surface. That’s a sketch of the intervention I’m requesting. When I select **Re-run from tok**, the preview switches off. The server keeps the prefix through the selected token, recomputes that token with the intervention, and generates a fresh continuation. The old trajectory remains as a translucent trail. I can compare both where the paths separate and what changes in the text.

In the current NemoChonk configuration, a positive pin adds a scaled direction across blocks 16–28 in all three residual streams. A negative pin pushes the other way and attenuates any positive projection onto that direction. This is a temporary change to activations. The model weights stay fixed.

<figure class="xb-schedule" id="pin-timing">
<table><caption>When does the branch apply a pin?</caption>
<thead><tr><th scope="col">Branch</th><th scope="col">Fork</th><th scope="col">+1</th><th scope="col">+2</th><th scope="col">+3</th><th scope="col">+4</th></tr></thead>
<tbody>
<tr><th scope="row">Resample</th><td><span>Off</span></td><td><span>Off</span></td><td><span>Off</span></td><td><span>Off</span></td><td><span>Off</span></td></tr>
<tr><th scope="row">Impulse</th><td class="active"><span>On</span></td><td><span>Off</span></td><td><span>Off</span></td><td><span>Off</span></td><td><span>Off</span></td></tr>
<tr><th scope="row">Sustained</th><td class="active"><span>On</span></td><td class="active"><span>On</span></td><td class="active"><span>On</span></td><td class="active"><span>On</span></td><td class="active"><span>On</span></td></tr>
</tbody>
</table>
<figcaption>The fork is the last token of the shared prefix. The next four columns show successive tokens in the new answer. “On” marks a direct intervention at that step. Its effects can persist after the pin switches off. This example assumes all locks are clear.</figcaption>
</figure>

**Impulse** applies the branch pins only as the model processes the selected token. **Sustained** keeps them active during the continuation. A **lock** is different again. It stays active across prompts on that server until cleared. In the screenshot, “Pirate” is locked at +1.0. The output monitor says “unsteered resample” because the branch added no *extra* pins. The lock was still active.

### What would count as evidence?

I would start by clearing the locks and resampling the same prefix with no pins. Then I’d compare an impulse, sustained suppression, and an unrelated direction of matched strength. The desktop fork can draw a fresh seed. For a controlled comparison, the branch API accepts an explicit seed and temperature. I’d repeat the comparison across seeds and score the resulting answers for historical accuracy, treatment of the monarchy, and coherence.

The [calibration script](https://github.com/MLTQ/LeChatonFat/blob/main/tools/calibrate_sculpt_branch.py) pairs the history prompt with an unrelated question about photosynthesis. That second prompt matters. If the model stops mentioning kings but also struggles to explain a leaf, I’ve damaged more than the behavior I meant to study. A single fork is useful for finding a question. The matched runs are how I’d test it.

The [LeChatonFat desktop viewer](https://github.com/MLTQ/LeChatonFat/blob/main/desktop/src/xenobrane_flight.cpp) and [model runtime](https://github.com/MLTQ/LeChatonFat/blob/main/src/model/runtime.cu) implement this workflow. Related native runners include [Qwunner](https://github.com/MLTQ/Qwunner), [Whalord](https://github.com/MLTQ/Whalord), [Squidling](https://github.com/MLTQ/Squidling), and [Braid](https://github.com/MLTQ/braid).

<h2 class="xb-section" id="selection"><span>07</span>Selecting training data from the map</h2>

A fork changes one continuation while the weights stay fixed. I also wanted to know whether the maps could change what Braid learned next. Where the two surfaces disagree most, does training on documents from that region help more than an equally large uniform sample or a batch chosen by token loss?

Selecting those documents does not require running a large teacher model over the training corpus, sharing a tokenizer, or generating synthetic data. You fit one small linear rotation matrix on the fixed probe bank (under a tenth of a second), then stream candidate web documents through **the student model alone**. Each document lands at a coordinate on the map; we keep documents that land inside the deepest valleys and away from already-converged peaks. In a way you can imagine the xenobrane as a shared contribution of many teacher models, but at the point of "select what material you need to train on" you need only the student.

We ran two causal tests: a controlled five-arm run at 31.5M parameters, and a continuation run on Braid-520M.

### Five selection strategies at 31.5M parameters

Before training on a mid-training checkpoint, the map's weakest quartile of concepts already predicted 38% worse perplexity on held-out exam questions. From 28,000 unseen natural web chunks, we trained five identical arms (4.1M tokens each, same seed):

- **Inverted control (already-converged regions):** 210.2 PPL on held-out weak-concept exams — *worse* than uniform random (206.0), confirming direction matters.
- **High-perplexity active learning:** 195.9 PPL — better than uniform, as expected, but hurt math validation (18.13 vs 16.84).
- **Map-targeted selection (same domain mix and starting loss as uniform, 4.027 vs 4.032):** 193.1 PPL — beating both uniform and high-perplexity with domain ratios and initial loss held equal.
- **Map-targeted selection + 30% uniform replay:** **186.85 PPL** (`-19.1` PPL better than uniform, `-9.0` better than high-perplexity) with math validation PPL of 16.19.

### Continuing Braid-520M with 0.44% more tokens

We then ran the same loop on **Braid-520M** at Step 80,000. The 7-model consensus map flagged three largest conceptual gaps: *Earth and Ecology* (top single gap: biogeochemical nitrogen fixation), *History and Geopolitics* (Westphalian state sovereignty), and *Philosophy and Ethics*.

Streaming 250,000 fresh FineWeb-Edu documents through Braid-520M alone, we kept the top 2.5% nearest documents per gap (filtering out any 8-gram overlap with evaluation probes) and split them into training and held-out validation sets. We ran two matched 350-step continuation arms (22.9M tokens each — 0.44% of pretraining) with identical 50% balanced replay and the same Moonlight Muon optimizer: one arm received uniform FineWeb-Edu, the other received the map-targeted documents.

<figure class="xb-plot">
<div class="xb-heading"><span>Fig. 03 &nbsp; / &nbsp; Targeted and uniform continuation</span><a href="media/xenobrane/surgical-stage2b.png">Full size ↗</a></div>
<a class="xb-image" href="media/xenobrane/surgical-stage2b.png" aria-label="View figure 03 at full resolution"><img src="media/xenobrane/surgical-stage2b.png" loading="lazy" width="3084" height="1705" alt="Stage-2B 520M surgical gap-fill vs uniform control across held-out gap perplexity, general validation, and 7-family alignment"></a>
<figcaption>Each arm adds 22.94 million tokens. Panel B tracks perplexity on held-out gap passages. Panels C–E show changes from the starting checkpoint. Purple indicates uniform sampling and green indicates targeted sampling.</figcaption>
</figure>

<div class="xb-table" tabindex="0" role="region" aria-label="Braid-520M before and after continuation">
<table><caption>Braid-520M before and after continuation</caption>
<thead><tr><th scope="col">Benchmark (N=4 passes)</th><th scope="col" class="num">Step 80k</th><th scope="col" class="num">Uniform Ctrl</th><th scope="col" class="num">Map-Targeted</th><th scope="col">Difference</th></tr></thead>
<tbody>
<tr class="hi"><th scope="row">Held-out gap passages PPL (lower is better)</th><td class="num">15.89</td><td class="num">15.84</td><td class="num">15.64</td><td>5.0x larger drop</td></tr>
<tr><th scope="row">  Earth and Ecology (held-out)</th><td class="num">13.74</td><td class="num">13.61</td><td class="num">13.54</td><td>1.6x larger drop</td></tr>
<tr><th scope="row">  History and Geopolitics (held-out)</th><td class="num">16.34</td><td class="num">16.30</td><td class="num">16.15</td><td>4.8x larger drop</td></tr>
<tr><th scope="row">  Philosophy and Ethics (held-out)</th><td class="num">16.32</td><td class="num">16.29</td><td class="num">16.12</td><td>6.0x larger drop</td></tr>
<tr class="hi"><th scope="row">General validation PPL (native C++ eval)</th><td class="num">18.25</td><td class="num">18.18</td><td class="num">18.13</td><td>1.7x larger gain (0.900 BPB)</td></tr>
<tr><th scope="row">Math validation PPL (native C++ eval)</th><td class="num">3.99</td><td class="num">3.97</td><td class="num">3.97</td><td>0.763 BPB (beats LFM3-1.7B: 0.767)</td></tr>
<tr><th scope="row">Multi-hop reasoning accuracy (N=4 / N=8)</th><td class="num">65.0% / 63.3%</td><td class="num">66.7% / 66.7%</td><td class="num">66.7% / 66.7%</td><td>+1.7 / +3.4 pp, zero forgetting</td></tr>
<tr><th scope="row">Analogy and world knowledge (N=4)</th><td class="num">90.0%</td><td class="num">90.0%</td><td class="num">90.0%</td><td>+15 pp over LFM3-1.7B</td></tr>
</tbody>
</table>
</div>

At the same token budget, the targeted arm produced a **fivefold larger drop** in held-out gap perplexity than uniform web text (sixfold in Philosophy and Ethics), improved general validation **1.7x more** than uniform continuation, edged out the 22-trillion-token `LFM3-1.7B` baseline on math bits-per-byte (`0.763` vs `0.767`), with no regression on any existing benchmark.

<h2 class="xb-section" id="limits"><span>08</span>Limits and future work</h2>

The 520M experiment tested one round of targeted continuation. The live viewer adds a way to intervene during a single answer. The next four experiments ask whether either effect survives a harder test.

### 1. Can the curriculum follow a moving target?

After the model learns from a batch of selected documents, rebuild its Autobrane and score the gaps again against the same frozen Xenobrane. Does the next batch still need to cover the same subjects? I’d compare this feedback loop with a ranking frozen on day one, uniform sampling and selection by token loss. Each arm gets the same budget. I’d run at least three seeds at a context length of 1,024 and up to six passes, track forgotten material, and evaluate generated examples separately from retrieved text.

### 2. Can a temporary ablation guide permanent pruning?

Start with a reversible change. Suppress a direction, then check what the model can still do on tasks I want to preserve. Profile which experts, attention heads and MLP channels those tasks use. Components that stay idle are candidates for pruning. For components that serve several purposes, test removing just the targeted direction from their output. Compare one large edit with small rounds of pruning and recalibration. The important numbers are retained accuracy, memory saved and how quickly the suppressed skill returns with further training.

### 3. Can a model correct drift without constant steering?

A sustained pin pushes at every step, even when the model is already following the instruction. I’d collect matched answers to the same questions, with and without successful instruction following, and fit directions to the differences. Then I’d set a **floor** near the low end of the successful examples. If the current projection falls short, add a fraction of the shortfall. Otherwise, leave it alone. A ceiling applies the same rule in reverse.

I’d test these constraints against ordinary prompting and constant steering in long conversations and under conflicting instructions. I’d also measure unnecessary refusals and errors on benign tasks. A model can satisfy a bound along one direction and still change its answer in another direction or at a later layer.

### 4. Can specialists share a trunk without getting in each other’s way?

Give each of Braid’s nine Muses five smaller specialists. Urania, for example, could route a physics question to plasma physics or astrophysics. At each token, choose one or two Muses and one or two specialists within each. Compare the hierarchy with a flat router at equal active compute, including the cost of routing. Then swap or prune one specialist and measure what happens to its siblings.

A frozen reference has a limit of its own. It can only point to structure its members already share. Beyond that, I’d turn to formal verifiers and task-level feedback. I also want to test whether a middle-layer state transferred from Braid into a different frozen model changes factual recall. Similar geometry alone doesn’t answer that question.

<h3 id="materials">Paper, demos and checkpoints</h3>

For the definitions and a worked inference example, see [Autobranes and Xenobranes](autobranes-and-xenobranes.html) and the [methods paper](../xenobrane/autobranes-and-xenobranes.pdf). The five Braid studies are in the [preprint PDF](../xenobrane/toroid-xenobrane-preprint.pdf). Both interactive viewers open standalone at [Training Evolution](../xenobrane/evolution.html) and [10,000-Concept Layer Stack](../xenobrane/index.html). Open weights and all 83 training checkpoints are hosted on Hugging Face at [Multiqueue/braid-toroid-520m](https://huggingface.co/Multiqueue/braid-toroid-520m) and [Multiqueue/braid-toroid-520m-surgical](https://huggingface.co/Multiqueue/braid-toroid-520m-surgical).
