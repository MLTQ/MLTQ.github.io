---
title: Let the Loops Cook, but Don’t Get Cooked
date: 2026-12-30
summary: How Inkling-2-Mini gives Python more passes than JSON without a task label, why freezing the first cycle’s memory makes early exits work, and what four numbers can carry between cycles.
tags: Architecture, Inference, Looped Transformers, Mechanistic interpretability, CUDA
project: squidling
draft: false
custom_header: true
---

<link rel="stylesheet" href="../xenobrane/article.css">
<link rel="stylesheet" href="../xenobrane/autobranes.css">
<link rel="stylesheet" href="../macro-breath/macro-breath.css">
<link rel="stylesheet" href="../frozen-channel/cook.css">

<header class="xb-intro ap-top" id="overview">
<div>
<div class="xb-kicker">Selective recurrence &nbsp; / &nbsp; Inkling-2-Mini</div>
<h1><span class="auto">Let the Loops Cook,</span> <span class="xeno"><i>but</i> Don’t Get Cooked</span></h1>
<p>Give Inkling nine passes and it takes an average of 5.35 for Python, 3.89 for JSON. We never told it which task it was doing. We gave each token a chance to stop.</p>
<nav aria-label="Article shortcuts">
<a class="xb-paper" href="#gate">Try the confidence gate <span>↓</span></a>
<a href="#four-numbers">Why four numbers?</a>
</nav>
</div>
<figure class="fc-orbits">
<a href="media/frozen-channel/cycle-routing.svg"><img src="media/frozen-channel/cycle-routing.svg" width="920" height="660" fetchpriority="high" alt="Inkling Python decode, 19,793 tokens. Follow the ramps inward for more passes or right to exit after three passes (54.9%), six (11.9%) and nine (33.2%), averaging 5.35 passes per token."></a>
</figure>
</header>

<nav class="xb-index ap-index" aria-label="Article sections">
<a href="#overcooking">Overcooking</a>
<a href="#funnel">The funnel</a>
<a href="#memory">Frozen memory</a>
<a href="#four-numbers">Four numbers</a>
<a href="#scorecard">Scorecard</a>
<a href="#implications">Implications</a>
<a href="#try-it">Try it</a>
<a href="#addendum">Addendum</a>
</nav>

<aside class="mb-findings" aria-label="Key findings">
<a href="#overcooking"><small>Token loss</small><b>49.5%</b><span>of scored tokens got less probable on the second cycle, even as average loss fell.</span></a>
<a href="#memory"><small>Extra memory</small><b>−69%</b><span>at six passes with a shared cache and rank-four bridge, from 792 to 244 MiB.</span></a>
<a href="#scorecard"><small>Live decode</small><b>85.5 tok/s</b><span>with a nine-pass cap, ahead of uniform six at 80.0 and uniform nine at 57.1.</span></a>
</aside>

<details class="mb-summary">
<summary class="mb-summary-kicker">Read the plain-language summary</summary>
<ul>
<li><strong>Extra passes help different tokens at different times.</strong> Across 3,472 tokens, the lowest mean loss came at six passes for factual recall and formal logic, and at twelve for arithmetic and open prose.</li>
<li><strong>A training-free confidence funnel picks what gets looped—live inside GPU decode.</strong> Checking how far the model’s #1 next-word score leads #2 after Cycle 1 identifies tokens that gain more than 0.05 nats with <strong>0.86 AUROC</strong> (and a purely internal feature-clarity check reaches <strong>0.72 AUROC</strong>). Running this as a device-side CUDA conditional funnel automatically adapts depth to the task—exiting <strong>82.8%</strong> of tokens at 3 passes on structured 8K+24K JSON, <strong>60.0%</strong> on GSM8K math, and <strong>54.9%</strong> on Python code—so <strong>Live Funnel 9× (85.5 tok/s)</strong> runs faster than uniform 6× (80.0 tok/s) while beating both stock and every uniform depth on unit-tested Python (<strong>20/30 MBPP</strong>) and scoring <strong>8/8</strong> on 8K+24K multi-hop JSON.</li>
<li><strong>Freezing Cycle 1’s memory lets tokens exit without leaving gaps.</strong> Only 2 of Inkling’s 12 looped layers store 128K full-context memory (16 heads total), and their keys are already 94–95% settled after Cycle 1. The frozen rank-four configuration cuts extra VRAM by <strong>69%</strong> (+244 MiB vs. +792 MiB at 6 passes), fits 18 passes on one 24 GB GPU, and guarantees that when easy tokens skip Cycle 2 they leave <em>zero holes</em> in the cache for later tokens.</li>
<li><strong>A narrow bridge becomes competitive with frozen memory.</strong> One rotated coordinate scored highest on the combined multiple-choice set. Four gave the lowest measured next-token loss in the sweep, 30/30 on GSM8K and 8/8 on the JSON tasks. The prompt anchor and full-context cache remain available at every width.</li>
</ul>
</details>

<figure class="fc-hero" id="token-exits">
<div class="fc-tabs" role="group" aria-label="Compare recorded workloads" hidden>
<button aria-pressed="true">Python</button><button aria-pressed="false">Math</button><button aria-pressed="false">JSON</button>
</div>
<a href="media/frozen-channel/exits-python.svg"><img src="media/frozen-channel/exits-python.svg" width="840" height="492" alt="Python token exits at 3, 6 and 9 passes were 54.9%, 11.9% and 33.2%."></a>
<figcaption><b>Fig. 01 · Where tokens exit.</b> Band width shows the share of tokens stopping at each depth. All three runs use the same nine-pass cap, confidence threshold (3.5) and rank-four bridge. <span aria-live="polite" data-counts>10,873 of 19,793 Python tokens exit after three passes.</span></figcaption>
</figure>

<h2 class="xb-section" id="overcooking"><span>01</span>Why uniform looping fights itself</h2>

<p>In <a href="macro-breath-looping.html">Macro-Breath Looping</a>, we showed that Inkling-2-Mini—a model whose middle 12 layers were trained to loop 3 times—can be run for 6, 9, 12, or 15 passes without retraining by completing full 3-pass cycles (“breaths”) with a learned rotation bridge between them.</p>

<p>When we actually used it day-to-day on an RTX 4090, two nagging questions showed up right away. First, every extra cycle cost another ~800 MiB of GPU memory for a fresh copy of the long-context KV cache, running out of VRAM before 15 passes. Second, even when deeper loops improved hard reasoning (MMLU-Hard and GSM8K), shorter tasks like ARC-Challenge gently drifted down as we stacked more cycles.</p>

<p>That raised a sharper question: <strong>do all tokens, all concepts, and all memory caches actually want the same number of loops?</strong></p>

<p>To find out, we measured exact per-token prediction error (how surprised the model is by the true next token) on <strong>3,472 tokens across 6 domains</strong>—open prose, factual recall, code structure, formal logic, arithmetic, and long-range variable binding—at 3, 6, 9, and 12 passes.</p>

<p>We call it <strong>overcooking</strong> when the next token in the text becomes less probable after another cycle. From three to six passes, that happened at <strong>1,717 of 3,472 positions</strong>. The other 1,755 improved. Mean loss fell, yet the top prediction switched from wrong to right only 40 times and from right to wrong 49 times. A probability change and an answer change are different events.</p>

<p>Looking at which cycle actually minimized error for each individual token splits the 3,472 tokens across all four depths:</p>

<ul>
<li><strong>30.6%</strong> are already at their best after <strong>Cycle 1 (3 passes)</strong>.</li>
<li><strong>32.9%</strong> peak at <strong>Cycle 2 (6 passes)</strong>.</li>
<li><strong>17.2%</strong> peak at <strong>Cycle 3 (9 passes)</strong>.</li>
<li><strong>19.3%</strong> keep improving all the way to <strong>Cycle 4 (12 passes)</strong>.</li>
</ul>

<p>If we knew the next token in advance, we could pick the best depth for each position. Mean negative log-likelihood (NLL, lower is better) would fall from 1.0219 to 0.9223. That drop is <strong>7.4 times</strong> the gain from six uniform passes (1.0085). It measures the headroom available to an oracle with hindsight.</p>

<p>Even more revealing: <strong>different tasks and different learned concepts have genuinely different optimal loop counts.</strong> Factual recall, formal logic, code structure, and long-range variable binding reach their lowest mean loss at six passes. Prose improves throughout. Arithmetic gets slightly worse at six passes before reaching its lowest loss at twelve. Grouping tokens by Inkling’s 16,000-feature sparse autoencoder (an internal dictionary of concepts active during a pass), 109 frequent concepts split cleanly across depths: <strong>26 peak at 3×</strong> (fixed idioms, structural glue), <strong>45 peak at 6×</strong>, <strong>12 at 9×</strong>, and <strong>26 at 12×</strong>. Verbal content words improve straight through 12 passes (<code>1.712 → 1.693 → 1.688 → 1.686</code>), while non-verbal structural tokens peak sharply at 6 passes (<code>0.853 → 0.841 → 0.845</code>).</p>

<h2 class="xb-section" id="funnel"><span>02</span>Which tokens get another turn?</h2>

<p>An oracle that peeks at the answer is only an upper bound. The real question is whether the model can tell <em>at the end of Cycle 1</em>—before paying for Cycle 2—which tokens are settled and which ones still need to cook.</p>

<p>We tested nine candidate routing signals captured at Cycle 1. Two completely zero-training signals stood out immediately:</p>

<ol>
<li><b>Top-2 confidence gap (0.86 AUROC):</b> subtract the second-highest word score (logit) from the highest word score at the end of Cycle 1. When the #1 choice already leads #2 by a wide margin, stop; when two candidates are neck-and-neck, send the token back into the loop. (An AUROC of 0.50 is random guessing; 1.00 is perfect separation of tokens that gain &gt;0.05 nats from Cycle 2.)</li>
<li><b>Internal feature clarity (0.72 AUROC):</b> measure how strongly Cycle 1’s hidden state aligns with its single sharpest feature in the 16K concept dictionary—without even projecting to vocabulary scores. When the internal state is crisp, exit; when it is blurry, take another cycle.</li>
</ol>

<h3 id="gate">What does confidence predict?</h3>

<p>We went back to the same 3,472 positions (2,062 train and 1,410 test) and asked the reverse question. Could a narrow gap also flag tokens that get <em>worse</em> by more than 0.05 nats? It could, with <strong>0.82 AUROC</strong>. For predicting <em>any</em> improvement, however small, the score was just <strong>0.53</strong>. Uncertainty tells us where another cycle can make a large difference. The direction is much harder to call. On the test split alone the three scores were 0.87 for a large gain, 0.82 for a large loss and 0.54 for any gain.</p>

<figure class="fc-gate" hidden>
<div class="xb-heading">Replay the second cycle</div>
<div class="fc-controls"><label for="margin">Send tokens with a gap below <output for="margin" id="tau">3.50</output></label><select aria-label="Token sample"><option value="all">All 3,472 tokens</option><option value="test">Test split · 1,410</option></select></div>
<input id="margin" type="range" min="0" max="8" step="0.25" value="3.5">
<div class="fc-scale"><span>0 · Stop sooner</span><span>8 · Loop more</span></div>
<div data-result aria-live="polite"></div>
<div class="fc-bars" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
<div class="fc-key"><span>Improved</span><span>Worsened</span><span>Small change</span><span>Stopped at 3</span></div>
<figcaption>Offline replay using the original separate caches. For each position we select its recorded three- or six-pass loss. Changes within ±0.05 nats count as small. The slider cannot simulate how generating a different token would change later context. <a href="../frozen-channel/measurements.json">Download the measurements ↗</a></figcaption>
</figure>

<figure class="ap-plate" id="fig-funnel">
<div class="xb-heading"><span>Fig. 02 &nbsp; / &nbsp; Token-by-token optimal depths, domain curves, and the zero-training cascading funnel</span><a href="media/frozen-channel/overcooking-and-funnel.svg">Full size ↗</a></div>
<a class="xb-image" href="media/frozen-channel/overcooking-and-funnel.svg"><img src="media/frozen-channel/overcooking-and-funnel.svg" width="1000" height="550" loading="lazy" alt="Two-panel analysis. Left: Breakdown of 3,472 tokens by optimal depth (30.6% at 3x, 32.9% at 6x, 17.2% at 9x, 19.3% at 12x), showing factual recall and formal logic peaking at 6x while arithmetic and prose reach their lowest loss to 12x. Right: A 4-tier cascading funnel (100% -> 50% -> 25% -> 12%, averaging 5.61 passes/token) using top-2 confidence gap or internal feature clarity beats uniform 6x, 9x, and 12x simultaneously."></a>
<figcaption><b>Left:</b> Uniform looping averages out winners and losers—factual recall and formal logic peak at 6 passes and overcook if pushed deeper, while arithmetic and prose reach their lowest loss to 12 passes. <b>Right:</b> In this offline replay, a 4-tier cascading funnel beats uniform 6×, 9×, and 12× all at once while spending less than half the trunk passes of 12×.</figcaption>
</figure>

<p>On the 3,472-token evaluation, a simple <strong>4-tier cascading funnel</strong>—100% run Cycle 1, the most uncertain 50% run Cycle 2, the hardest 25% run Cycle 3, and the hardest 12% run Cycle 4—averages just <strong>5.61 passes per token</strong> (under half the trunk passes of 12×) and beats uniform 6×, 9×, and 12× <em>simultaneously</em> (<strong><code>1.0060</code></strong> using the confidence gap and <strong><code>1.0079</code></strong> using internal feature clarity, versus <code>1.0085</code> for uniform 6× and <code>1.0086</code> for uniform 12×).</p>

<p>At a threshold of 3.5 in the two-cycle replay, 1,622 positions loop again. That captures 628 of the 641 large improvements and 571 of the 609 large regressions. The net change depends on <em>how much</em> the probabilities move. Mean loss falls from 1.02194 to 1.00754, just below 1.00851 for six uniform passes.</p>

<h3>Running the funnel live inside GPU decode</h3>

<p>To make this real—not just an offline simulation—we built the cascading confidence funnel directly into Inkling’s CUDA decode graph inside Autobrane using <strong>device-side conditional graph nodes</strong> (<code>cudaGraphCondTypeIf</code>). The CPU never stalls or syncs to ask whether a token should loop again:</p>

<ol>
<li>Every token runs <strong>Cycle 1 (3 passes)</strong> and the 6-layer output coda, producing its Cycle-1 word scores.</li>
<li>A tiny GPU kernel (under 8 microseconds) finds the top-2 score gap <code>z₁ − z₂</code>. If the token is confident (<code>z₁ − z₂ ≥ τ</code>), the GPU skips every remaining cycle right on the device and emits the Cycle-1 token at full 3-pass speed.</li>
<li>If the token is still unsure (<code>z₁ − z₂ &lt; τ</code>), the GPU enters Cycle 2, re-reads Cycle 1’s frozen memory, restores the 6 coda convolution states, and refreshes the output scores. For 9-pass or 12-pass funnels, the threshold tightens geometrically at each cycle (<code>τ, 0.55τ, 0.30τ</code>) so only genuinely ambiguous tokens cascade to Cycle 3 and Cycle 4.</li>
</ol>

<div class="xb-table" tabindex="0" role="region" aria-label="Live RTX 4090 decode throughput and exit distribution for the CUDA-conditional token funnel">
<table>
<caption>Live RTX 4090 decode speed &amp; exit telemetry (clean base Inkling-2-Mini · 128K context · Frozen-KV r=4)</caption>
<thead>
<tr>
  <th scope="col">Decode mode</th>
  <th scope="col" class="num">ΔVRAM</th>
  <th scope="col" class="num">Decode speed</th>
  <th scope="col" class="num">Speedup vs uniform</th>
  <th scope="col" class="num">Avg passes</th>
  <th scope="col" class="num">Exit split (3× / 6× / 9× / 12×)</th>
</tr>
</thead>
<tbody>
<tr>
  <th scope="row"><code>Stock 3×</code> (baseline)</th>
  <td class="num">+0 MiB</td>
  <td class="num"><strong>135.8 tok/s</strong></td>
  <td class="num">—</td>
  <td class="num">3.00×</td>
  <td class="num">100% / — / — / —</td>
</tr>
<tr>
  <th scope="row"><code>Uniform 6×</code> (no funnel)</th>
  <td class="num">+253 MiB</td>
  <td class="num">80.0 tok/s</td>
  <td class="num">1.00×</td>
  <td class="num">6.00×</td>
  <td class="num">0% / 100% / — / —</td>
</tr>
<tr class="hi">
  <th scope="row"><code>Live Funnel 6×</code> (τ = 3.0)</th>
  <td class="num">+295 MiB</td>
  <td class="num"><strong>99.9 tok/s</strong></td>
  <td class="num"><strong>+25%</strong></td>
  <td class="num">4.12×</td>
  <td class="num">62.6% / 37.4% / — / —</td>
</tr>
<tr>
  <th scope="row"><code>Uniform 9×</code> (no funnel)</th>
  <td class="num">+537 MiB</td>
  <td class="num">57.1 tok/s</td>
  <td class="num">1.00×</td>
  <td class="num">9.00×</td>
  <td class="num">0% / 0% / 100% / —</td>
</tr>
<tr class="hi">
  <th scope="row"><code>Live Funnel 9×</code> (τ = 3.5) ★</th>
  <td class="num">+538 MiB</td>
  <td class="num"><strong>85.5 tok/s</strong></td>
  <td class="num"><strong>+50%</strong></td>
  <td class="num">4.94×</td>
  <td class="num">61.0% / 13.4% / 25.7% / —</td>
</tr>
<tr class="hi">
  <th scope="row"><code>Live Funnel 9×</code> (τ = 3.0)</th>
  <td class="num">+537 MiB</td>
  <td class="num"><strong>90.9 tok/s</strong></td>
  <td class="num"><strong>+59%</strong></td>
  <td class="num">4.59×</td>
  <td class="num">66.8% / 13.4% / 19.9% / —</td>
</tr>
<tr>
  <th scope="row"><code>Uniform 12×</code> (no funnel)</th>
  <td class="num">+793 MiB</td>
  <td class="num">44.0 tok/s</td>
  <td class="num">1.00×</td>
  <td class="num">12.00×</td>
  <td class="num">0% / 0% / 0% / 100%</td>
</tr>
<tr class="hi">
  <th scope="row"><code>Live Funnel 12×</code> (τ = 3.0)</th>
  <td class="num">+793 MiB</td>
  <td class="num"><strong>86.4 tok/s</strong></td>
  <td class="num"><strong>+96% (2.0×)</strong></td>
  <td class="num">4.82×</td>
  <td class="num">70.4% / 10.2% / 7.6% / 11.8%</td>
</tr>
</tbody>
</table>
</div>

<p>Read those bottom rows twice: both <strong>Live Funnel 9× (85.5–90.9 tok/s)</strong> and <strong>Live Funnel 12× (86.4 tok/s)</strong> run <strong>faster than uniform 6× (80.0 tok/s)</strong>—and nearly <strong>2× faster than uniform 12× (44.0 tok/s)</strong>—because 60–70% of tokens exit cleanly at 3 passes while the hardest tokens still cascade to 9 or 12 passes.</p>

<aside class="mb-note is-teal">
<b>Zero-label task adaptation in the wild:</b>
At a fixed nine-pass cap and threshold of 3.5, <strong>82.8%</strong> of JSON tokens left after three passes, compared with <strong>60.0%</strong> on GSM8K and <strong>54.9%</strong> on MBPP. The gate saw only the score gap. The labels in <a href="#token-exits">Figure 1</a> tell us which run we are looking at.
</aside>

<h2 class="xb-section" id="memory"><span>03</span>How can a later token read a skipped pass?</h2>

<p>Wait—if early-exit funnels are that effective, why don’t standard looped transformers do this automatically?</p>

<p>Imagine token 10 exits after Cycle 1, but token 11 needs Cycle 2. If every cycle keeps its own key/value (KV) cache, token 11 looks back and finds a hole. Token 10 never wrote an entry there. Our solution is to let later cycles read the one history every token contributed to.</p>

<p>To see whether Cycle 2 actually needed its own memory at all, we opened up all 12 looped layers (layers 6 through 17) and tracked all <strong>288 query heads and 96 key/value heads</strong> across 4 full cycles (12 passes). Two architectural facts changed everything:</p>

<ul>
<li><b>Only 2 of the 12 looped layers store long-context memory.</b> Ten of the layers only look at a tiny local window of the last 1,024 tokens (~4 MiB each). Only <strong>Layer 11 and Layer 17 (8 key/value heads each, 16 heads total)</strong> attend across the full 128K context.</li>
<li><b>Long-context keys barely move across cycles.</b> While query heads specialize strongly <em>inside</em> Cycle 1 (73 peak on pass 1, 57 on pass 2, 158 on pass 3), the keys written in Cycle 2 are already <strong>94–95% aligned</strong> with Cycle 1’s keys—and between Cycle 2, Cycle 3, and Cycle 4, memory stops moving almost entirely (less than 0.5% drift).</li>
</ul>

<figure class="ap-plate" id="fig-memory">
<div class="xb-heading"><span>Fig. 03 &nbsp; / &nbsp; Loop memory layout, GPU memory savings, and all 16 long-context heads tested individually</span><a href="media/frozen-channel/memory-and-heads.svg">Full size ↗</a></div>
<a class="xb-image" href="media/frozen-channel/memory-and-heads.svg"><img src="media/frozen-channel/memory-and-heads.svg" width="1000" height="510" loading="lazy" alt="Three-panel diagram. Panel A shows Inkling’s 12 looped layers: 10 small local-window layers and only 2 full-context layers (L11 and L17). Panel B compares extra GPU VRAM growth: separate KV runs out of memory at 15 passes while Frozen Cycle-1 KV cuts growth by 66% and fits 18 passes. Panel C shows the error impact of freezing each of the 16 long-memory heads individually, with L11 Head 5 dominating and L11 Heads 6 and 0 improving error when frozen."></a>
<figcaption><b>A:</b> Only Layer 11 and Layer 17 hold 128K memory. <b>B:</b> In the dedicated memory sweep, locking them read-only after Cycle 1 cuts extra VRAM by 66% (+280 MiB vs. +816 MiB at 6 passes), fitting 12 passes in less VRAM than old 6 passes and unlocking 18 passes on one 24 GB GPU. <b>C:</b> Freezing each of the 16 heads alone shows strong asymmetry—Layer 11 Head 5 dominates sensitivity, while freezing Head 6 or Head 0 actually improves prediction error.</figcaption>
</figure>

<p>Freezing each of the 16 full-context heads one by one (Panel C) confirmed that even memory heads get overcooked: freezing <strong>Layer 11 Head 6</strong> or <strong>Head 0</strong> actually lowered prediction error, and freezing the quietest 8 of 16 heads beat dense 6-pass looping outright. When we went all the way and locked <strong>all 16 long-context heads read-only after Cycle 1</strong> (and in the live funnel, read Cycle 1’s local-window rings read-only too, with a pre-step copy of Cycle 1’s 4-token convolution taps), two huge things happened at once:</p>

<ol>
<li><b>Zero extra long-context KV cache, and zero cache holes.</b> Cycle 1 writes every token’s full memory once. Extra cycles only <em>read</em> it. Whether earlier tokens exited at 3×, 6×, 9×, or 12×, Cycle 1’s memory is always 100% complete and chronological. In the separate scorecard run, comparing dense rank 256 with frozen rank four, extra VRAM at six passes drops from <strong>+792 MiB to +244 MiB (−69%)</strong>, and the dedicated sweep fits 15× and 18× on one 24 GB card.</li>
<li><b>Freezing memory made hard reasoning <em>better</em>.</b> Instead of paying a quality penalty for constant memory, MMLU-Hard jumped from 62.5% (separate KV) to <strong>64.1%</strong> at 6 passes and <strong>64.4%</strong> at 9 passes in the rank-256 audit. At rank four, the six-pass score was 63.8%. (Overwriting Cycle 1’s KV slot in place also saved VRAM, but scored lower on GSM8K and MBPP—keeping Cycle 1’s memory untouched was strictly better.)</li>
</ol>

<h2 class="xb-section" id="four-numbers"><span>04</span>What fits through a four-number bridge?</h2>

<p>Once Cycle 1’s memory was frozen, we asked the same “what actually needs to be looped?” question about the <strong>2,304-number hidden state</strong> crossing the bridge between cycles.</p>

<p>Under separate KV memory, shrinking the bridge below 256 dimensions had always failed—520-question multiple-choice accuracy crashed from 74.0% down to 71.0% at 4–8 dimensions. When we ran the exact same sweep (<strong>0, 1, 2, 4, 8, 16, 32, 64, 128, 256 rotated dimensions</strong>) with <strong>Frozen Cycle-1 memory</strong>, the entire curve flipped upside down.</p>

<figure class="ap-plate" id="fig-reversal">
<div class="xb-heading"><span>Fig. 04 &nbsp; / &nbsp; The reversal: measured 520-question accuracy across bridge widths from 0 to 256 dimensions</span><a href="media/frozen-channel/rank-collapse-reversal.svg">Full size ↗</a></div>
<a class="xb-image" href="media/frozen-channel/rank-collapse-reversal.svg"><img src="media/frozen-channel/rank-collapse-reversal.svg" width="1000" height="540" loading="lazy" alt="Chart of 520-question multiple-choice accuracy against bridge width (0 to 256 dimensions out of 2,304). With separate KV memory per cycle (red dashed), narrow bridges crash to 71.0% and only recover at 256 dims. With Frozen Cycle-1 KV (teal solid), narrow bridges of 1 to 4 dims peak above the stock baseline (75.2% at r=1, 74.2% at r=4 with best NLL and 100% GSM8K/JSON) and decline as the bridge widens past 16 dims."></a>
<figcaption>Measured on 520 hard multiple-choice questions (320 MMLU-Hard + 200 ARC-Challenge) on clean base Inkling-2-Mini. Freezing Cycle-1 memory completely inverts the optimal bridge width: 1–4 rotated numbers beat 256.</figcaption>
</figure>

<p>Look at both ends of that teal curve:</p>

<ul>
<li><b>Even the rank-0 control hits 75.0%.</b> Passing <em>zero</em> token-specific numbers from Cycle 1’s output—just re-centering slightly and running the 12 layers a second time against Cycle 1’s clean frozen memory—already jumps above stock (74.0% → 75.0%) on static multiple-choice questions. Simply taking a second pass over already-contextualized notes sharpens single-step decisions.</li>
<li><b>4 rotated numbers (0.17% of 2,304) hit the sweet spot—and widening past 16 hurts.</b> Rank 0 still trails on next-token prediction error (<code>1.205</code>). Adding <strong>1 number</strong> reaches 75.2% MC and 20/30 Python coding, but slips to 6/8 on 8K+24K multi-hop JSON. Opening the bridge to <strong>4 numbers</strong> hits the lowest prediction error of the sweep (<strong><code>1.19695</code></strong>, beating even full 256-dimension separate-KV 6× at <code>1.19853</code>) while locking in <strong>30/30 GSM8K</strong>, <strong>19/30 MBPP</strong>, and <strong>8/8 8K+24K multi-hop JSON</strong>. Wider settings scored 73.1–73.7%. The difference between rank four and stock is one answer on this set (386 vs. 385).</li>
</ul>

<aside class="mb-note is-teal">
<b>What still crosses the boundary?</b>
The bridge carries four token-specific coefficients from the previous cycle’s output. The next cycle also has the original 2,304-dimensional input, with a blend weight of 0.70, and the frozen memory. That makes a narrower interpretation plausible. The four numbers may steer how the model reads a much larger state it already has.
</aside>
<figure class="ap-plate">
<div class="xb-heading"><span>Inside the bridge</span><a href="media/frozen-channel/hero-pinhole-lens.svg">Full size ↗</a></div>
<a class="xb-image" href="media/frozen-channel/hero-pinhole-lens.svg"><img src="media/frozen-channel/hero-pinhole-lens.svg" width="900" height="640" loading="lazy" alt="The prompt anchor and shared KV memory bypass the rank-four bridge between cycles."></a>
<figcaption>Only the update from the last cycle passes through the narrow channel. The rank-zero control removes that update and preserves the other two paths.</figcaption>
</figure>

<h3 id="inside-four-numbers">What do those four numbers actually encode?</h3>

<p>Take the space after “the” and the end of “in Europe”. One leaves the next word wide open. The other often leads straight into punctuation. <strong>We could tell those two situations apart by looking at a single number crossing the bridge.</strong></p>

<p>We projected the Layer 17 output at each of 3,472 token positions onto the four basis vectors used by the production bridge. The third coordinate, <code>d2</code>, tended to be low on bare spaces and high just before punctuation. The first, <code>d0</code>, picked up something we’d already measured at the other end of the model.</p>

<figure class="fc-axes" aria-labelledby="axis-title">
<div class="xb-heading" id="axis-title"><span>Layer 17 &nbsp; / &nbsp; Four bridge coordinates</span><span>3,472 tokens</span></div>
<div class="fc-poles"><span>− &nbsp; Lower values</span><span>Higher values &nbsp; +</span></div>
<div class="fc-axis" style="--axis:#5142ac">
<div class="fc-name">Confidence and register</div>
<div>Open-ended prose<samp>, the → sudden</samp></div>
<div class="fc-node"><span>d0</span></div>
<div>Predictable syntax<samp>[mid → ]</samp></div>
<div class="fc-metric">Top-two gap <b>r = +0.72</b> · Entropy <b>r = −0.60</b></div>
</div>
<div class="fc-axis" style="--axis:#007568">
<div class="fc-name">Position in context</div>
<div>Inside an expression<samp>swap( → a</samp></div>
<div class="fc-node"><span>d1</span></div>
<div>Prompt onset<samp>&lt;BOS&gt;Key → directory</samp></div>
<div class="fc-metric">Log position <b>r = −0.42</b> · Entropy <b>r = +0.46</b></div>
</div>
<div class="fc-axis" style="--axis:#a74a1a">
<div class="fc-name">Phrase boundaries</div>
<div>Bare space<samp>the␠ → maple</samp></div>
<div class="fc-node"><span>d2</span></div>
<div>Before punctuation<samp>in Europe → .</samp></div>
<div class="fc-metric">Next punctuation <b>0.845 AUROC</b> · Bare space <b>0.806 AUROC</b></div>
</div>
<div class="fc-axis" style="--axis:#34608e">
<div class="fc-name">Sentence and phrase starts</div>
<div>Sentence reset<samp>. Therefore</samp></div>
<div class="fc-node"><span>d3</span></div>
<div>Within a phrase<samp>Turing machine</samp></div>
<div class="fc-metric">Sentence start <b>0.856 AUROC</b> · Entropy <b>r = −0.46</b></div>
</div>
<figcaption>Read each row from low to high. The examples illustrate the two ends of each coordinate. An arrow separates context from the next token, and ␠ marks a space. The labels summarize associations in this corpus.</figcaption>
</figure>

<p><strong>The surprise was how closely <code>d0</code> tracked our <a href="#gate">confidence gate</a>.</strong> The gate compares the two highest vocabulary scores. We can read <code>d0</code> before Inkling even computes those scores, yet it correlates with their gap at <strong>r = +0.72</strong>. On its own, it predicts a Cycle 2 gain of more than 0.05 nats with <strong>0.789 AUROC</strong>. Using all four brings that to <strong>0.805</strong>.</p>

<p>The four directions account for just <strong>7.7% of the variance</strong> leaving Layer 17. A linear fit using those four numbers explains <strong>56% of the variation in the gap</strong> (R² = 0.559) and <strong>55% of the variation in output entropy</strong> (R² = 0.545). As we saw in the funnel, uncertainty can also precede a large loss.</p>

<details class="mb-summary">
<summary class="mb-summary-kicker">More measurements from the four coordinates</summary>
<ul>
<li><b>Register.</b> Mean <code>d0</code> was +0.87σ in code and −1.28σ in prose. Together, <code>d0</code> and <code>d1</code> identified code at 0.934 AUROC and prose at 0.901 AUROC.</li>
<li><b>Position.</b> The position measure was <code>log(1 + position)</code>. Factual recall averaged +0.46σ on <code>d1</code>, which also ran high on open word stems.</li>
<li><b>Boundaries.</b> We counted periods, commas, semicolons and colons as punctuation. <code>d2</code> also correlated with residual norm (r = +0.43). For <code>d3</code>, a sentence start meant the beginning of the sequence or a position after a period.</li>
</ul>
</details>

<p>To send these values back to Layer 6, the 4 × 4 bridge rotates the <code>(d0, d1)</code> plane by 22.3° and reflects the <code>(d2, d3)</code> plane. Cycle 2 still has the original input with a blend weight of 0.70 and the frozen KV memory. That gives it two other ways to recover content like “Tokyo” or a variable name.</p>

<aside class="mb-note is-teal">
<b>Does Cycle 2 use these signals?</b>
Our working hypothesis is that the bridge tells Cycle 2 something about <em>how Cycle 1 went</em>. The same coordinates could also carry information about particular words, entities or facts. To test whether confidence actually changes the next pass, we’d hold the input, frozen memory and other three coordinates fixed, vary <code>d0</code> alone, and measure how Cycle 2’s predictions change.
</aside>

<h2 class="xb-section" id="scorecard"><span>05</span>Full RTX 4090 scorecard</h2>

<p>Putting Frozen Cycle-1 memory, the 4-number bridge, and the live GPU confidence funnel head-to-head on clean base Inkling-2-Mini (128K context, greedy decoding, RTX 4090) across GSM8K math (30q), unit-tested Python MBPP (30q), 8K+24K 4-hop strict-JSON tool calls (8 tasks), 16K/48K exact needle retrieval, WikiText-2, and 520 multiple-choice questions:</p>

<figure class="ap-plate" id="fig-scorecard">
<div class="xb-heading"><span>Fig. 05 &nbsp; / &nbsp; RTX 4090 benchmark scorecard: Frozen Cycle-1 KV, 4-number bridge, and Live GPU Funnel</span><a href="media/frozen-channel/championship-scorecard.svg">Full size ↗</a></div>
<a class="xb-image" href="media/frozen-channel/championship-scorecard.svg"><img src="media/frozen-channel/championship-scorecard.svg" width="1000" height="512" loading="lazy" alt="Horizontal scorecard comparing Stock 3x, Old Dense 6x (+792 MiB), Frozen 6x r=4 (+244 MiB), Frozen 9x r=4 (+513 MiB), Live Funnel 9x r=4 (85.5 tok/s, 20/30 Python, 8/8 JSON tasks), and Frozen 12x r=256 across extra VRAM, live decode speed, GSM8K, MBPP, and 8K+24K multi-hop JSON."></a>
<figcaption>Frozen Cycle-1 memory + a 4-number bridge beats both stock 3-pass and old separate-KV 6-pass for a third of the extra memory—and adding the live CUDA confidence funnel at 9× runs faster than uniform 6× (85.5 vs. 80.0 tok/s) while hitting the top score on unit-tested Python (20/30) and 8/8 on 8K+24K multi-hop JSON.</figcaption>
</figure>

<div class="xb-table" tabindex="0" role="region" aria-label="Full championship benchmark table on RTX 4090">
<table>
<caption>Clean base Inkling-2-Mini (128K context, RTX 4090) · Complete scorecard</caption>
<thead>
<tr>
  <th scope="col">Configuration</th>
  <th scope="col" class="num">ΔVRAM</th>
  <th scope="col" class="num">Decode</th>
  <th scope="col" class="num">MMLU-320</th>
  <th scope="col" class="num">ARC-200</th>
  <th scope="col" class="num">16K / 48K</th>
  <th scope="col" class="num">GSM8K (30)</th>
  <th scope="col" class="num">MBPP (30)</th>
  <th scope="col" class="num">8K+24K JSON (8)</th>
</tr>
</thead>
<tbody>
<tr>
  <th scope="row"><code>Stock 3×</code> (baseline)</th>
  <td class="num">+0 MiB</td>
  <td class="num"><strong>135.8 t/s</strong></td>
  <td class="num">62.5%</td>
  <td class="num">92.5%</td>
  <td class="num">OK / OK</td>
  <td class="num">29/30</td>
  <td class="num">18/30</td>
  <td class="num">8/8</td>
</tr>
<tr>
  <th scope="row"><code>Old Dense 6×</code> (sep KV, r=256)</th>
  <td class="num">+792 MiB</td>
  <td class="num">~76 t/s</td>
  <td class="num">62.5%</td>
  <td class="num"><strong>93.0%</strong></td>
  <td class="num">OK / OK</td>
  <td class="num"><strong>30/30</strong></td>
  <td class="num">17/30</td>
  <td class="num">7/8</td>
</tr>
<tr>
  <th scope="row"><code>In-Place 6×</code> (overwrite KV, r=256)</th>
  <td class="num">+245 MiB</td>
  <td class="num">~80 t/s</td>
  <td class="num">62.5%</td>
  <td class="num">92.5%</td>
  <td class="num">OK / OK</td>
  <td class="num">28/30</td>
  <td class="num">17/30</td>
  <td class="num">8/8</td>
</tr>
<tr class="hi">
  <th scope="row"><code>Frozen 6× · r=4</code> (uniform) ★</th>
  <td class="num"><strong>+244 MiB</strong></td>
  <td class="num">80.0 t/s</td>
  <td class="num"><strong>63.8%</strong></td>
  <td class="num">91.0%</td>
  <td class="num"><strong>OK / OK</strong></td>
  <td class="num"><strong>30/30</strong></td>
  <td class="num">19/30</td>
  <td class="num"><strong>8/8</strong></td>
</tr>
<tr class="hi">
  <th scope="row"><code>Frozen 9× · r=4</code> (uniform) ★</th>
  <td class="num">+513 MiB</td>
  <td class="num">57.1 t/s</td>
  <td class="num"><strong>64.4%</strong></td>
  <td class="num">89.0%</td>
  <td class="num"><strong>OK / OK</strong></td>
  <td class="num"><strong>30/30</strong></td>
  <td class="num">19/30</td>
  <td class="num"><strong>8/8</strong></td>
</tr>
<tr>
  <th scope="row"><code>Frozen 12× · r=256</code> (uniform)</th>
  <td class="num">+742 MiB</td>
  <td class="num">44.0 t/s</td>
  <td class="num"><strong>63.8%</strong></td>
  <td class="num">90.0%</td>
  <td class="num"><strong>OK / OK</strong></td>
  <td class="num"><strong>30/30</strong></td>
  <td class="num">19/30</td>
  <td class="num"><strong>8/8</strong></td>
</tr>
<tr class="hi">
  <th scope="row"><code>Live Funnel 6× · r=4</code> (τ=3.5)</th>
  <td class="num">+280 MiB</td>
  <td class="num"><strong>99.7 t/s</strong></td>
  <td class="num">—*</td>
  <td class="num">—*</td>
  <td class="num"><strong>OK / OK</strong></td>
  <td class="num">29/30</td>
  <td class="num"><strong>20/30</strong></td>
  <td class="num">7/8</td>
</tr>
<tr class="hi">
  <th scope="row"><code>Live Funnel 9× · r=4</code> (τ=3.5) ★</th>
  <td class="num">+545 MiB</td>
  <td class="num"><strong>85.5 t/s</strong></td>
  <td class="num">—*</td>
  <td class="num">—*</td>
  <td class="num"><strong>OK / OK</strong></td>
  <td class="num">29/30</td>
  <td class="num"><strong>20/30</strong></td>
  <td class="num"><strong>8/8</strong></td>
</tr>
<tr>
  <th scope="row"><code>Live Funnel 12× · r=4</code> (τ=3.0)</th>
  <td class="num">+787 MiB</td>
  <td class="num"><strong>86.4 t/s</strong></td>
  <td class="num">—*</td>
  <td class="num">—*</td>
  <td class="num"><strong>OK / OK</strong></td>
  <td class="num">29/30</td>
  <td class="num">18/30</td>
  <td class="num">7/8</td>
</tr>
</tbody>
</table>
</div>

<p>On this RTX 4090 I’d start with the <strong>nine-pass cap at τ = 3.5</strong> for mixed workloads. It reached 85.5 tokens/s and passed all eight JSON tasks. Uniform frozen nine solved one more math problem (30 vs. 29), while the funnel solved one more Python problem (20 vs. 19). I’d put more weight on the 50% throughput gain over uniform nine than on either one-problem difference.</p>

<p><small><strong>*Reading the scorecard.</strong> The funnel runs during decode. Single-token multiple-choice tasks run during prefill, so they do not measure adaptive routing. JSON combines four 8K and four 24K tasks. Throughput comes from a separate speed sweep. Memory deltas are relative to stock within each run and vary slightly across runs. The uniform 12-pass scorecard uses rank 256, while the speed sweep uses rank 4.</small></p>

<h2 class="xb-section" id="implications"><span>06</span>Two dead ends, and what this means</h2>

<p>Two things we tested in the same session <strong>did not work</strong>, and both are instructive:</p>

<div class="mb-cards" aria-label="Negative results and honest boundaries">
<div class="mb-card is-fail">
  <div class="mb-card-head"><span class="mb-card-title">1 · Rotating inside the SAE basis</span><span class="mb-badge fail">Hurt error</span></div>
  <div class="mb-card-meta">SAE-basis bridge: 1.258 vs. PCA bridge: 1.242</div>
  <p>We tried building the bridge directly from Inkling’s 16K concept dictionary so we could selectively loop named concepts. It failed because that dictionary was trained on Layer 17’s <em>exit</em> frame—rotated nearly 80° away from Layer 6’s <em>entry</em> frame.</p>
</div>
<div class="mb-card is-warn">
  <div class="mb-card-head"><span class="mb-card-title">2 · Linear hidden-state gate</span><span class="mb-badge warn">0.66 AUROC</span></div>
  <div class="mb-card-meta">Linear gate 6×: 1.243 vs. Uniform 6×: 1.238</div>
  <p>A tiny linear probe trained on Layer 17’s hidden state to scale the bridge per token only reached 0.66 AUROC—much weaker than the nonlinear top-2 confidence gap (0.86) or internal feature clarity (0.72)—and trailed uniform 6×.</p>
</div>
<div class="mb-card is-warn">
  <div class="mb-card-head"><span class="mb-card-title">3 · One architecture so far</span><span class="mb-badge warn">Open test</span></div>
  <div class="mb-card-meta">Inkling-2-Mini (clean base, RTX 4090)</div>
  <p>Every measurement here comes from one 3-pass looped model. Testing whether frozen memory, ultra-low-rank steering, and confidence funnels hold on other recurrent transformers (like Choir, Ouro, or Huginn) is the next critical experiment.</p>
</div>
</div>

<p>Put all three results together and a bigger picture emerges—one with real implications for how recurrent models should be built and run:</p>

<ol>
<li><b>Stopping is a decision under uncertainty.</b> The gap flags positions where another pass can matter. A better gate would predict the expected reduction in loss per unit of compute, including the risk of making a good prediction worse.</li>
<li><b>Memory and iterative thinking can be cleanly decoupled.</b> Writing long-context KV memory once in Cycle 1 and locking it read-only eliminates the KV cache hole problem that normally breaks token-level early exit, saves memory and keeps the long-context keys and values fixed across cycles.</li>
<li><b>The update may be much smaller than the state.</b> To test that idea, we could shuffle the four coefficients between tokens while keeping the anchor and cache fixed. Would the second cycle still help if it received a real update from the wrong token?</li>
</ol>

<h2 class="xb-section" id="try-it"><span>07</span>Try it inside Autobrane</h2>

<p><strong>Frozen Cycle-1 Shared-KV</strong>, <strong>instant bridge rank truncation</strong> (<code>r4 / r16 / r256</code>), and the <strong>live CUDA-conditional Breath-1 Token Funnel</strong> are all built directly into Autobrane’s Inkling runner—accessible via the Studio Inkling card (<code>KV: SHARED B1</code>, <code>FUNNEL 3.5 / 4.0</code>, <code>r4</code>) or <code>autobrane-ctl</code>:</p>

<pre class="mb-code"><code># 1) Recommended sweet spot: 9-pass 3-tier funnel (~85.5 tok/s, 20/30 MBPP, 8/8 JSON tasks):
autobrane-ctl loop-set inkling 9 --breath 3 --beta 0.30 --kv-share frozen --rank 4 --funnel 3.5
&#10;# 2) Six-pass adaptive loop (6-pass, ~100 tok/s) or deepest 4-tier cascade (12-pass, ~86 tok/s):
autobrane-ctl loop-set inkling 6 --breath 3 --beta 0.30 --kv-share frozen --rank 4 --funnel 3.5
autobrane-ctl loop-set inkling 12 --breath 3 --beta 0.30 --kv-share frozen --rank 4 --funnel 3.0
&#10;# 3) Inspect live GPU exit counts &amp; average passes per token:
autobrane-ctl loop inkling</code></pre>

<h2 class="xb-section" id="addendum"><span>08</span>Addendum: what if we partially unfreeze the memory?</h2>

<p>Right after publishing the first draft, a natural follow-up came up: freezing all 16 full-context heads after Cycle 1 eliminated KV cache holes and cut extra VRAM by 69%, <strong>but shouldn’t some small fraction of memory still update on later cycles?</strong></p>

<p>To test that cleanly, we separated each full-context attention head into its two halves: <strong>Keys</strong> (the index queries match against—<em>where</em> to look) and <strong>Values</strong> (the payload returned once matched—<em>what</em> a token concludes). Running clean separate-KV ablations at six passes with the rank-four bridge across all 3,472 tokens split the two halves sharply:</p>

<div class="xb-table" tabindex="0" role="region" aria-label="Separate-KV Keys vs Values partial unfreezing attribution on 3,472 tokens">
<table>
<caption>Clean separate-KV attribution (6×, rank-4 bridge, 3,472 tokens; lower NLL is better)</caption>
<thead>
<tr>
  <th scope="col">What updates in Cycle 2</th>
  <th scope="col" class="num">Train NLL</th>
  <th scope="col" class="num">Held-out Test NLL</th>
  <th scope="col" class="num">All NLL</th>
  <th scope="col" class="num">Δ vs. All-Frozen</th>
</tr>
</thead>
<tbody>
<tr>
  <th scope="row">Nothing (<code>all frozen</code>)</th>
  <td class="num">1.17388</td>
  <td class="num">1.23393</td>
  <td class="num">1.19790</td>
  <td class="num">0.00000</td>
</tr>
<tr>
  <th scope="row"><strong>Keys only</strong> (all 16 Keys unfrozen, all Values frozen)</th>
  <td class="num">1.17666</td>
  <td class="num">1.23626</td>
  <td class="num">1.20050</td>
  <td class="num">+0.00260</td>
</tr>
<tr class="hi">
  <th scope="row"><strong>Values only</strong> (all 16 Keys frozen, all Values unfrozen)</th>
  <td class="num">1.17089</td>
  <td class="num">1.23003</td>
  <td class="num">1.19454</td>
  <td class="num"><strong>−0.00335</strong></td>
</tr>
<tr class="hi">
  <th scope="row"><strong>1 Value head only</strong> (<code>L11 Head 5</code> V-only · 1/32 of KV)</th>
  <td class="num">1.16822</td>
  <td class="num">1.23305</td>
  <td class="num">1.19415</td>
  <td class="num"><strong>−0.00375</strong></td>
</tr>
<tr>
  <th scope="row">1 Key head only (<code>L11 Head 5</code> K-only, control)</th>
  <td class="num">1.17425</td>
  <td class="num">1.23372</td>
  <td class="num">1.19804</td>
  <td class="num">+0.00014</td>
</tr>
<tr>
  <th scope="row">Everything (<code>all unfrozen</code>, full dense separate KV)</th>
  <td class="num">1.16891</td>
  <td class="num">1.23009</td>
  <td class="num">1.19338</td>
  <td class="num">−0.00452</td>
</tr>
<tr class="hi">
  <th scope="row"><strong>Top-8 Values</strong> (all Keys frozen · ranked on train)</th>
  <td class="num">1.16711</td>
  <td class="num">1.22914</td>
  <td class="num">1.19192</td>
  <td class="num"><strong>−0.00597</strong></td>
</tr>
<tr class="hi">
  <th scope="row"><strong>Top-8 K+V</strong> (50% of KV · ranked on train)</th>
  <td class="num">1.16615</td>
  <td class="num"><strong>1.22698</strong></td>
  <td class="num"><strong>1.19048</strong></td>
  <td class="num"><strong>−0.00742</strong></td>
</tr>
</tbody>
</table>
</div>

<p>The division of labor is stark: <strong>Keys are an immutable address book; Values are editable working notes.</strong> Unfreezing Keys alone strictly hurt both training and held-out error (<code>+0.00260</code>). Unfreezing <strong>just one Value head</strong>—<code>L11 Head 5</code>, 3.1% of the full-context cache—cut error by <code>−0.00375</code>, beating all 16 Values unfrozen together, while unfreezing Layer 11’s Values alone beat full dense separate-KV on held-out test (<code>1.22898</code> vs. <code>1.23009</code>).</p>

<h3>Letting a sparse optimizer pick the fraction at +0 MiB VRAM</h3>

<p>To keep partial unfreezing compatible with our zero-VRAM early-exit token funnel (zero extra cache and zero KV holes), we added a per-head soft in-place blend knob <code>α ∈ [0, 1]</code> to every Key and Value head in Cycle 1’s cache—<code>slot ← (1 − α) · Cycle1 + α · CycleN</code>—and ran L1-penalized coordinate descent over all 32 scalars (16 Keys + 16 Values) strictly on the 18 training prompts.</p>

<p>Given zero prior bias between Keys and Values, the optimizer snapped <strong>15 of 16 Key weights straight to 0.0</strong> and selected <strong>6 of 16 Value heads</strong> (<code>L11 H5: 1.0</code>, <code>L17 H1: 1.0</code>, <code>L11 H7: 0.65</code>, <code>L17 H4: 0.65</code>, <code>L11 H2: 0.20</code>, <code>L17 H7: 0.20</code>—an effective <strong>11.6%</strong> of the cache). Zeroing its single remaining Key (<code>L17 H6</code>) to pure <code>K = 0</code> V-only actually <em>improved</em> both held-out test (<code>1.23033</code> vs. <code>1.23051</code>; overall <code>1.19062</code>, <code>Δ = −0.00728</code>) and zero-shot 9-pass transfer (<code>1.19262</code> vs. all-frozen 9× <code>1.20051</code>, <code>Δ = −0.00790</code>—beating dense separate-KV 6× at <strong>+0 MiB</strong> extra memory).</p>

<h3>520-question MC &amp; live 9× funnel decode: soft 50/50 Value blending</h3>

<p>Testing those zero-VRAM Value-update modes on 520 multiple-choice questions and live inside the CUDA-conditional <code>Live Funnel 9× (r=4, τ=3.5)</code> uncovered one more surprise: <strong>you don’t even need a per-head mask—a single uniform 50/50 Value blend with all Keys frozen (<code>α_K = 0, α_V = 0.50</code>) beat hard <code>α = 1.0</code> overwrites on both MC and Python coding.</strong></p>

<div class="xb-table" tabindex="0" role="region" aria-label="Downstream MC and live 9x funnel benchmarks for zero-VRAM partial Value unfreezing">
<table>
<caption>Zero-VRAM in-place Value unfreezing (<code>r=4</code>, <code>+0 MiB</code> vs. all-frozen · RTX 4090)</caption>
<thead>
<tr>
  <th scope="col">Configuration</th>
  <th scope="col" class="num">MMLU-320</th>
  <th scope="col" class="num">ARC-200</th>
  <th scope="col" class="num">520q Total</th>
  <th scope="col" class="num">Live 9× Decode</th>
  <th scope="col" class="num">GSM8K</th>
  <th scope="col" class="num">MBPP</th>
  <th scope="col" class="num">JSON (8)</th>
</tr>
</thead>
<tbody>
<tr>
  <th scope="row"><code>All-Frozen 6×</code> (baseline)</th>
  <td class="num">62.81%</td>
  <td class="num">91.00%</td>
  <td class="num">73.65% (383)</td>
  <td class="num">—</td>
  <td class="num">—</td>
  <td class="num">—</td>
  <td class="num">—</td>
</tr>
<tr>
  <th scope="row"><code>Sparse-32 Fit 6×</code> (+0 MiB)</th>
  <td class="num"><strong>64.69%</strong></td>
  <td class="num">89.00%</td>
  <td class="num">74.04% (385)</td>
  <td class="num">—</td>
  <td class="num">—</td>
  <td class="num">—</td>
  <td class="num">—</td>
</tr>
<tr class="hi">
  <th scope="row"><code>Soft V-only 50/50 6×</code> (<code>α_K=0, α_V=0.50</code>) ★</th>
  <td class="num"><strong>64.38%</strong></td>
  <td class="num"><strong>91.50%</strong></td>
  <td class="num"><strong>74.81% (389)</strong></td>
  <td class="num">—</td>
  <td class="num">—</td>
  <td class="num">—</td>
  <td class="num">—</td>
</tr>
<tr>
  <th scope="row"><code>All-Frozen 9×</code> + Live Funnel 9×</th>
  <td class="num">63.75%</td>
  <td class="num">90.50%</td>
  <td class="num">74.04% (385)</td>
  <td class="num">85.5 t/s</td>
  <td class="num">29/30</td>
  <td class="num"><strong>20/30</strong></td>
  <td class="num"><strong>8/8</strong></td>
</tr>
<tr>
  <th scope="row"><code>Sparse V-only 9×</code> (<code>α=1.0</code> on H5/H1, all 3 passes)</th>
  <td class="num">61.88%</td>
  <td class="num">91.00%</td>
  <td class="num">73.08% (380)</td>
  <td class="num">86.4 t/s</td>
  <td class="num"><strong>30/30</strong></td>
  <td class="num">17/30</td>
  <td class="num"><strong>8/8</strong></td>
</tr>
<tr>
  <th scope="row"><code>Sparse V-only 9×</code> (anchor-safe LD2 passes 1–2 only)</th>
  <td class="num"><strong>64.38%</strong></td>
  <td class="num">89.50%</td>
  <td class="num">74.04% (385)</td>
  <td class="num">78.7 t/s</td>
  <td class="num">29/30</td>
  <td class="num">19/30</td>
  <td class="num">7/8</td>
</tr>
<tr class="hi">
  <th scope="row"><code>Soft V-only 50/50 9×</code> (<code>α_K=0, α_V=0.50</code>)* ★</th>
  <td class="num"><strong>64.06%</strong></td>
  <td class="num">90.50%</td>
  <td class="num"><strong>74.23% (386)</strong></td>
  <td class="num"><strong>87.1 t/s</strong></td>
  <td class="num">29/30</td>
  <td class="num"><strong>20/30</strong></td>
  <td class="num"><strong>8/8</strong></td>
</tr>
</tbody>
</table>
</div>

<p><small>*For <code>Soft V-only 50/50 9×</code>, MC scores use anchor-safe passes 1–2 only (<code>pm=6</code>, leaving Pass 0’s TQ4 quantization anchor untouched; touching the anchor dipped 9× MMLU to 62.81%), while live 9× decode used all three passes (<code>pm=7</code>, averaging 83.2% Breath-1 exit on JSON and 4.84–5.37 passes overall).</small></p>

<aside class="mb-note is-teal">
<b>The honest catch with in-place Value updates:</b>
Because an in-place update writes back into Cycle 1’s slot, Token <em>t+1</em>’s first cycle reads Token <em>t</em>’s refined Cycle-2/3 Value. Hard <code>α = 1.0</code> overwrites on <code>L11 H5</code> recovered 30/30 on GSM8K but dropped MBPP from 20/30 to 17/30. Soft 50/50 Value blending eliminated the MBPP drop (20/30 at 87.1 tok/s, 8/8 JSON, and our highest 6× MC score at 389/520) and kept the 48K needle clean (<code>COBALT-8834</code>), but still introduced a double-echo on the 16K needle (<code>ZIRCON-7491ZIRCON-7491</code>). Keeping a tiny separate Value-only buffer for just 1–4 heads (~17–68 MiB)—or staying all-frozen when strict EOS cleanliness matters most—avoids that cross-breath feedback completely.
</aside>

<h3>Companion posts</h3>

<p>This post builds directly on <a href="macro-breath-looping.html">Macro-Breath Looping</a>, which introduced the three-pass breathing cycle and the 79.3° rotation bridge. Our cross-architecture replication—testing Frozen Keys, the Section 06 token-shuffle control, and a pre-coda Nine-Muse consensus gate on a second recurrent model—lives in <a href="let-the-choir-cook.html">Let the Choir Cook: Nine Voices, Frozen Keys, and Four Numbers</a>. The RTX 4090 Inkling-2-Mini engine lives in <a href="../projects/squidling.html">Squidling</a>, the 16K concept-dictionary probing stack is documented in <a href="autobranes-and-xenobranes.html">Autobranes and Xenobranes</a>, and our from-scratch looped transformer experiments live in <a href="choir-and-the-toroid-transformer.html">Choir and the Toroid Transformer</a>.</p>

<script type="application/json" id="fc-data">{"live9":{"Python":{"counts":[10873,2348,6572],"passes":5.348},"Math":{"counts":[7086,1386,3343],"passes":5.05},"JSON":{"counts":[3901,225,587],"passes":3.891}},"sweep":{"all":[{"threshold":0.0,"sent":0,"total":3472,"gain":0,"loss":0,"nll":1.02194},{"threshold":0.25,"sent":231,"total":3472,"gain":109,"loss":91,"nll":1.02106},{"threshold":0.5,"sent":405,"total":3472,"gain":202,"loss":153,"nll":1.01956},{"threshold":0.75,"sent":580,"total":3472,"gain":271,"loss":231,"nll":1.02063},{"threshold":1.0,"sent":733,"total":3472,"gain":346,"loss":290,"nll":1.0191},{"threshold":1.25,"sent":837,"total":3472,"gain":392,"loss":329,"nll":1.01646},{"threshold":1.5,"sent":961,"total":3472,"gain":446,"loss":378,"nll":1.01531},{"threshold":1.75,"sent":1080,"total":3472,"gain":494,"loss":416,"nll":1.01394},{"threshold":2.0,"sent":1163,"total":3472,"gain":519,"loss":447,"nll":1.01355},{"threshold":2.25,"sent":1234,"total":3472,"gain":546,"loss":460,"nll":1.011},{"threshold":2.5,"sent":1314,"total":3472,"gain":571,"loss":490,"nll":1.00961},{"threshold":2.75,"sent":1397,"total":3472,"gain":588,"loss":522,"nll":1.01046},{"threshold":3.0,"sent":1469,"total":3472,"gain":604,"loss":539,"nll":1.01014},{"threshold":3.25,"sent":1551,"total":3472,"gain":615,"loss":559,"nll":1.0095},{"threshold":3.5,"sent":1622,"total":3472,"gain":628,"loss":571,"nll":1.00754},{"threshold":3.75,"sent":1683,"total":3472,"gain":630,"loss":574,"nll":1.00735},{"threshold":4.0,"sent":1746,"total":3472,"gain":634,"loss":586,"nll":1.00749},{"threshold":4.25,"sent":1821,"total":3472,"gain":635,"loss":597,"nll":1.00825},{"threshold":4.5,"sent":1884,"total":3472,"gain":637,"loss":603,"nll":1.00898},{"threshold":4.75,"sent":1956,"total":3472,"gain":638,"loss":605,"nll":1.00906},{"threshold":5.0,"sent":2014,"total":3472,"gain":640,"loss":607,"nll":1.00841},{"threshold":5.25,"sent":2068,"total":3472,"gain":640,"loss":608,"nll":1.00847},{"threshold":5.5,"sent":2122,"total":3472,"gain":640,"loss":608,"nll":1.00849},{"threshold":5.75,"sent":2181,"total":3472,"gain":640,"loss":608,"nll":1.0085},{"threshold":6.0,"sent":2226,"total":3472,"gain":640,"loss":608,"nll":1.00852},{"threshold":6.25,"sent":2288,"total":3472,"gain":640,"loss":608,"nll":1.00854},{"threshold":6.5,"sent":2339,"total":3472,"gain":640,"loss":608,"nll":1.00856},{"threshold":6.75,"sent":2399,"total":3472,"gain":640,"loss":608,"nll":1.00858},{"threshold":7.0,"sent":2451,"total":3472,"gain":640,"loss":608,"nll":1.00858},{"threshold":7.25,"sent":2522,"total":3472,"gain":640,"loss":608,"nll":1.0086},{"threshold":7.5,"sent":2590,"total":3472,"gain":640,"loss":609,"nll":1.00863},{"threshold":7.75,"sent":2653,"total":3472,"gain":640,"loss":609,"nll":1.00863},{"threshold":8.0,"sent":2716,"total":3472,"gain":641,"loss":609,"nll":1.00848}],"test":[{"threshold":0.0,"sent":0,"total":1410,"gain":0,"loss":0,"nll":1.0046},{"threshold":0.25,"sent":92,"total":1410,"gain":45,"loss":35,"nll":1.00547},{"threshold":0.5,"sent":159,"total":1410,"gain":78,"loss":63,"nll":1.00744},{"threshold":0.75,"sent":224,"total":1410,"gain":107,"loss":87,"nll":1.00492},{"threshold":1.0,"sent":281,"total":1410,"gain":138,"loss":108,"nll":1.00209},{"threshold":1.25,"sent":326,"total":1410,"gain":159,"loss":121,"nll":0.99787},{"threshold":1.5,"sent":378,"total":1410,"gain":180,"loss":140,"nll":0.99274},{"threshold":1.75,"sent":431,"total":1410,"gain":202,"loss":155,"nll":0.99044},{"threshold":2.0,"sent":467,"total":1410,"gain":213,"loss":169,"nll":0.99009},{"threshold":2.25,"sent":495,"total":1410,"gain":226,"loss":175,"nll":0.98838},{"threshold":2.5,"sent":519,"total":1410,"gain":236,"loss":182,"nll":0.98629},{"threshold":2.75,"sent":557,"total":1410,"gain":244,"loss":195,"nll":0.98707},{"threshold":3.0,"sent":587,"total":1410,"gain":252,"loss":202,"nll":0.98696},{"threshold":3.25,"sent":610,"total":1410,"gain":256,"loss":204,"nll":0.98611},{"threshold":3.5,"sent":636,"total":1410,"gain":259,"loss":209,"nll":0.98681},{"threshold":3.75,"sent":662,"total":1410,"gain":259,"loss":209,"nll":0.98688},{"threshold":4.0,"sent":690,"total":1410,"gain":260,"loss":217,"nll":0.98776},{"threshold":4.25,"sent":718,"total":1410,"gain":261,"loss":220,"nll":0.98795},{"threshold":4.5,"sent":743,"total":1410,"gain":262,"loss":225,"nll":0.98988},{"threshold":4.75,"sent":769,"total":1410,"gain":263,"loss":227,"nll":0.99006},{"threshold":5.0,"sent":791,"total":1410,"gain":263,"loss":228,"nll":0.99073},{"threshold":5.25,"sent":813,"total":1410,"gain":263,"loss":229,"nll":0.9908},{"threshold":5.5,"sent":835,"total":1410,"gain":263,"loss":229,"nll":0.99078},{"threshold":5.75,"sent":857,"total":1410,"gain":263,"loss":229,"nll":0.99077},{"threshold":6.0,"sent":876,"total":1410,"gain":263,"loss":229,"nll":0.99081},{"threshold":6.25,"sent":893,"total":1410,"gain":263,"loss":229,"nll":0.99082},{"threshold":6.5,"sent":918,"total":1410,"gain":263,"loss":229,"nll":0.99084},{"threshold":6.75,"sent":941,"total":1410,"gain":263,"loss":229,"nll":0.99086},{"threshold":7.0,"sent":960,"total":1410,"gain":263,"loss":229,"nll":0.99086},{"threshold":7.25,"sent":983,"total":1410,"gain":263,"loss":229,"nll":0.99088},{"threshold":7.5,"sent":1007,"total":1410,"gain":263,"loss":230,"nll":0.99094},{"threshold":7.75,"sent":1036,"total":1410,"gain":263,"loss":230,"nll":0.99093},{"threshold":8.0,"sent":1059,"total":1410,"gain":263,"loss":230,"nll":0.99094}]},"auroc":{"all":{"gain":0.86034,"loss":0.82275,"anyGain":0.5281},"test":{"gain":0.86704,"loss":0.82162,"anyGain":0.53612}},"method":"Separate KV, 3 vs 6, lower margin predicts positive class. Strict 0.05 nat gain or loss, ties in AUROC receive half credit. Offline threshold selects six-pass NLL for gaps below threshold. Live exits use frozen KV, rank 4, cap 9, threshold 3.5. Counts ordered by exit at 3, 6, 9."}</script>
<script defer src="../frozen-channel/cook.js"></script>
