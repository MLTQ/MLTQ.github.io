---
# Page-only fields for TOROID TRANSFORMER. Everything else lives in content/projects.js.
stats:
  520M | WEIGHT-SHARED TOROID (2+6×N+2)
  5.24B TOK | 80K STEPS · STAGED CURRICULUM
  69.5% | 7-FAMILY ALIGNMENT (BEATS 763B)
  5.0× | FASTER GAP CLOSURE (0.44% DATA)
media_after_body: true
media:
  xenobrane/progressive-greebling.png | Progressive greebling, effective rank carving, and test-time recurrence refinement across 83 Choir-520M checkpoints.
  xenobrane/frontier-7fam.png | 7-family cross-architecture neighbor overlap matrix (33M to 763B) and Choir-520M convergence over 80,000 steps.
  xenobrane/surgical-stage2b.png | Stage-2B 520M closed-loop Xenobrane surgical gap-fill vs matched uniform control.
links:
  Autobranes and Xenobranes | ../writing/autobranes-and-xenobranes.html
  An fMRI for LLMs (writeup) | ../writing/an-fmri-for-llms.html
  Preprint PDF | ../xenobrane/toroid-xenobrane-preprint.pdf
  Training Evolution Viewer | ../xenobrane/evolution.html
  10,000-Concept Layer Stack | ../xenobrane/index.html
  Weights + 83 Checkpoints (HF) | https://huggingface.co/Multiqueue/choir-toroid-520m
  Surgical Checkpoint (HF) | https://huggingface.co/Multiqueue/choir-toroid-520m-surgical
---

The **Toroid Transformer** (`Toroid v2`, flagship checkpoint **Choir-520M**) is a recurrent
language model built to grow conceptual structure the way an organism develops — coarse form
first, fine articulation later — rather than stacking dozens of unshared blocks over flat
random shuffles.

Instead of forty distinct transformer layers, it splits into a **2-layer prelude**, a single
weight-shared **6-layer toroidal core** iterated for `N` continuous-time passes, and a
**2-layer coda** (`2 + 6×N + 2`, `D = 2048`, GQA `16/4`, SwiGLU `5120`, QK-Norm, tied SmolLM2
BPE embeddings). At `N = 4` passes it runs 28 effective layers; at `N = 6` passes, 40 layers —
all inside 520M parameters.

## CONTINUOUS-TIME TOROID RECURRENCE

Each recurrent pass feeds the previous core state back alongside the immutable prelude anchor
`x_0` through a learned bridge and a sinusoidal phase embedding `phi(t)`, updating via
Euler-scaled per-channel leaky integration with step size `dt = 1 / (N - 1)`:

- **Anchored fixed-point dynamics:** Holding `x_0` as a persistent anchor prevents drift across
  passes while letting test-time recurrence scale cleanly from `N = 1` up through `N = 8` on
  the exact same weights.
- **Test-time refinement.** At step 71,000, the fine-detail residual (`1 − CKA`, PC 65–192) relative to the eight-pass run fell by a factor of **179.83** from one to six passes and **10.98** from two to six. Each depth used its own integration schedule. Perplexity fell across all seven subjects from one pass to four.
- **Native CUDA/C++ trainer and runner:** Trained and served directly in native C++/CUDA
  (`choir`) with BF16 weights, Moonlight Muon (`NS-5`) + AdamW optimization, and live 6-stage
  tap streaming (`PRE·L1`, `CORE·P1..P4`, `CODA·L9`) straight into Choir's 3D stacked Xenobrane
  viewer.

## STAGED DEVELOPMENTAL CURRICULUM

Choir-520M trained for 80,000 steps (`5.24B` tokens) along a spiral progression from the
classical **Trivium** (grammar, logic, rhetoric) into the **Quadrivium** (arithmetic, geometry,
harmonics, cosmology), progressively unlocking deeper recurrence (`maxN: 2 -> 3 -> 4 -> 6`)
while archiving every 1,000-step checkpoint (`83` snapshots total, including two twin-fork
leaves at Steps 26k and 50k to measure SGD drift).

Across four equal-marginal 31.5M control models sharing identical per-subject token counts and
random seed, the ordering was monotonic across language perplexity, prerequisite-graph
alignment, and cross-scale CKA: **staged curriculum + progressive depth > uniform + progressive
depth > flat uniform > reverse order**. Starting with simpler foundations keeps the manifold
plastic until deeper passes unlock, whereas flat and reverse schedules harden too early.

## PLATONIC CONCENTRATION AND CLOSED-LOOP GROWTH

Forcing a single shared 6-layer core to act as an iterative fixed point concentrates semantic
geometry into one place rather than diffusing it across dozens of separate blocks:

- **Cross-architecture consensus:** Excluded completely from building the 7-family reference
  Xenobrane (`33M` to `763B` parameters), Choir-520M climbs from `15.0%` at init to **`69.5%`**
  mutual 25-NN overlap (`CKA = 0.915`), exceeding 763B `DeepSeek-V4.1` (`65.6%`) and ranking
  `#2` out of 7 models (`59.7%`) when scaled to 10,000 balanced Full Human Knowledge concepts.
- **Closed-loop surgical continuation:** Projecting Choir-520M's own Autobrane beneath the
  frozen Xenobrane at Step 80,000 flagged its deepest unfilled conceptual valleys (*Earth and
  Ecology*, *History and Geopolitics*, *Philosophy and Ethics*). Selecting natural FineWeb-Edu
  documents inside those valleys using **Choir alone** (`+22.9M` tokens, `0.44%` of
  pretraining) dropped held-out gap perplexity **`5.0×` faster** than matched uniform data
  (`6.0×` in Philosophy and Ethics), improved general validation **`1.7×` more**, and beat the
  22-trillion-token `LFM3-1.7B` baseline on math bits-per-byte (`0.763` vs `0.767`) with zero
  forgetting.

Full derivations, interactive 3D viewers, and open checkpoints are linked above and detailed in
[An fMRI for LLMs](../writing/an-fmri-for-llms.html).
