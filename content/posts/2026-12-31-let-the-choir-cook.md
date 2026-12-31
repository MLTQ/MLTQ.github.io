---
title: Let the Choir Cook: Nine Voices, Frozen Keys, and Four Numbers
date: 2026-12-31
summary: Choir XT can choose how long to spend on a token from the weights it gives nine internal voices. We test the gate, freeze the attention cache and shuffle four numbers between tokens.
tags: Architecture, Inference, Looped Transformers, Plural Models, Mechanistic interpretability, CUDA
project: toroid
draft: false
custom_header: true
---

<link rel="stylesheet" href="../xenobrane/article.css">
<link rel="stylesheet" href="../xenobrane/autobranes.css">
<link rel="stylesheet" href="../macro-breath/macro-breath.css">
<link rel="stylesheet" href="../frozen-channel/cook.css">
<link rel="stylesheet" href="../choir-loops/choir-cook.css">

<header class="xb-intro ap-top" id="overview">
<div>
<div class="xb-kicker">Selective recurrence &nbsp; / &nbsp; Choir-1.15b-XT</div>
<h1>Let the <em>Choir</em> <span class="xeno">Cook</span></h1>
<p>We gave every token the same twelve-pass budget. Choir spent <b>5.48</b> passes on math and <b>10.10</b> on prose. How did it choose? Before predicting a word, the model already knows how much weight it gives each of its nine voices.</p>
<nav aria-label="Article shortcuts">
<a class="xb-paper" href="#gate">Try the gate <span>↓</span></a>
<a href="#kv-split">Keys &amp; values</a>
<a href="#shuffle">Shuffle control</a>
</nav>
</div>
<figure class="fc-orbits">
<a href="media/choir-loops/choir-routing.svg"><img src="media/choir-loops/choir-routing.svg" width="920" height="660" fetchpriority="high" alt="Nine Muse streams feed a gate. Of 1,421 routing decisions, 706 stopped at four passes, 251 at eight and 464 at twelve."></a>
</figure>
</header>

<nav class="xb-index ap-index" aria-label="Article sections">
<a href="#scorecard">Replication</a>
<a href="#breaths">Macro-breath</a>
<a href="#kv-split">Keys vs. Values</a>
<a href="#shuffle">Four numbers</a>
<a href="#muse-gate">Nine-Muse gate</a>
<a href="#live-cuda">RTX 4090 decode</a>
<a href="#divergences">What diverged</a>
<a href="#try-it">Try it</a>
</nav>

<aside class="mb-findings" aria-label="Key findings">
<a href="#shuffle"><small>Shuffle test</small><b>85%</b><span>of the rank-four gain over rank zero disappeared when we swapped updates between tokens.</span></a>
<a href="#kv-split"><small>Memory across breaths</small><b>3.4×</b><span>as much drift in values as in keys, averaged over six full-context layers.</span></a>
<a href="#live-cuda"><small>Live decode · RTX 4090</small><b>45.0 tok/s</b><span>with a twelve-pass cap, compared with 41.1 at a fixed eight passes and 29.1 at twelve.</span></a>

</aside>

<details class="mb-summary">
<summary class="mb-summary-kicker">The experiment in brief</summary>
<ul>
<li>Choir runs the same six layers four times. We call those four passes a <b>breath</b>. A token can take another breath before the final two layers, the <b>coda</b>, turn its state into a prediction.</li>
<li>The first breath leaves a memory every later breath can read. Four numbers carry a token-specific update into the next breath. Giving a token somebody else’s four numbers makes prediction worse.</li>
<li>The nine voices, or <b>Muses</b>, contribute different amounts to each token. When their weights spread out, we give the token more passes. This decision can happen before the expensive vocabulary projection.</li>
<li>The speed measurements come from live chat. The small improvement in prediction loss comes from a separate replay on the base model. We still need a live quality comparison at matched compute.</li>

</ul>
</details>

<figure class="fc-hero" id="token-exits">
<div class="fc-tabs" role="group" aria-label="Compare live RTX 4090 workloads" hidden>
<button aria-pressed="true">Python</button><button aria-pressed="false">Math</button><button aria-pressed="false">JSON</button><button aria-pressed="false">Prose</button>
</div>
<a href="media/choir-loops/exits-python.svg"><img src="media/choir-loops/exits-python.svg" width="840" height="492" alt="Python routing. Of 392 decisions, 187 exit at four passes, 98 at eight and 107 at twelve."></a>
<figcaption><b>Fig. 01 · Where tokens stop.</b> Band width shows the share of routing decisions at each depth. Every workload used XT Chat with the same initial threshold of 0.78. <span data-counts>187 of 392 Python decisions (47.7%) stopped at four passes.</span></figcaption>
</figure>

<h2 class="xb-section" id="scorecard"><span>01</span>Would it work with six global layers?</h2>

<p>In <a href="let-the-loops-cook.html">Let the Loops Cook</a>, we gave Inkling another trip through its recurrent core. We could reuse the attention cache and pass just four numbers between trips. Two questions bothered me. Did that work because ten of Inkling’s twelve layers only see a short window? And with the original input and the entire cache still available, did the model even use those four numbers?</p>

<p><a href="choir-and-the-toroid-transformer.html">Choir</a> gives us a way to test both questions. It also gives us a new place to decide when to stop.</p>

<ul>
<li><b>One breath.</b> Two input layers feed six core layers, which run four times before a two-layer coda. All six core layers attend to the full context, with four key/value heads apiece.</li>
<li><b>Nine voices.</b> The 520M-parameter trunk can run alone. The full model adds 625M parameters across nine parallel Muse streams. They exchange information through rank-512 MuseLink connections. A learned gate, MuseMerge, assigns the streams weights that sum to one.</li>
<li><b>What XT adds.</b> We used a cross-model sparse autoencoder audit to find features that were hard to recover from the original Choir. That guided the choice of training passages. We distilled SmolLM2-1.7B’s next-token probabilities into Choir and used Choir’s own routing weights to select material for each Muse.</li>

</ul>

<p>We reused Inkling’s 30 prompts across six domains. Choir’s tokenizer gave us <b>3,490 scored positions</b>. We fitted the bridges and routing quantiles on 18 prompts (2,042 positions), holding out 12 prompts (1,448 positions). The instrumented forward pass matched the native PyTorch output in the parity check. We report negative log likelihood (<b>NLL</b>) in nats per token. Lower means the observed next token received more probability.</p>
<details class="cc-fold"><summary>Compare all eleven findings with Inkling</summary>
<div class="xb-table" tabindex="0" role="region" aria-label="Cross-architecture replication matrix: Inkling-2-Mini vs Choir-1.15b-XT">
<table>
<caption>Inkling-2-Mini vs. Choir-1.15b-XT · Hypothesis-by-hypothesis replication scorecard</caption>
<thead>
<tr>
  <th scope="col">Finding from <em>Let the Loops Cook</em></th>
  <th scope="col">Inkling-2-Mini (3× · 2/12 global)</th>
  <th scope="col">Choir-1.15b-XT (4× · 6/6 global + 9 Muses)</th>
  <th scope="col">Verdict</th>
</tr>
</thead>
<tbody>
<tr>
  <th scope="row">Near-orthogonal exit↔entry rotation</th>
  <td>79.3°</td>
  <td><strong>75.61°</strong> (Choir) · <strong>75.13°</strong> (Trunk)</td>
  <td><strong>Replicated</strong></td>
</tr>
<tr>
  <th scope="row">~50/50 token overcooking split</th>
  <td>49.5% worse (40 w→r / 49 r→w)</td>
  <td><strong>50.3%</strong> Sep / <strong>47.1%</strong> Frozen (18 w→r / 17 r→w)</td>
  <td><strong>Replicated</strong></td>
</tr>
<tr>
  <th scope="row">Optimal depth splits all 4 breaths</th>
  <td>30.6 / 32.9 / 17.2 / 19.3%</td>
  <td><strong>35.8 / 21.4 / 21.4 / 21.4%</strong> (Choir Frozen)</td>
  <td><strong>Replicated</strong></td>
</tr>
<tr>
  <th scope="row">Macro-Breath beats naive rollout</th>
  <td>Yes</td>
  <td><strong>Yes:</strong> Euler 8× degrades (+0.0063); Frozen 8×/12× improves</td>
  <td><strong>Replicated</strong></td>
</tr>
<tr class="hi">
  <th scope="row">Keys = address book, Values = notes</th>
  <td>Keys 94–95% aligned; soft V-50 wins</td>
  <td><strong>Keys 99.60% · 3.4× mean V/K drift</strong>; soft V-50/75 wins</td>
  <td><strong>Stronger</strong></td>
</tr>
<tr class="hi">
  <th scope="row">Frozen KV + 4 numbers on Avg-7</th>
  <td>r=4 beats r=256 on NLL &amp; MC</td>
  <td><strong>r=4 leads Avg-7 in Trunk &amp; Choir</strong> (r=128 lower on raw NLL)</td>
  <td><strong>Similar ranking</strong></td>
</tr>
<tr class="hi">
  <th scope="row">Token shuffle</th>
  <td>Proposed open test</td>
  <td><strong>Passed:</strong> shuffling r=4 collapses NLL back to r=0</td>
  <td><strong>Confirmed</strong></td>
</tr>
<tr>
  <th scope="row">Top-4 axes encode boundaries/register</th>
  <td>d2 punct 0.845 · R²(ent)=0.545</td>
  <td><strong>d2 punct 0.801</strong> · d0 sent <strong>0.922</strong> · d3 prose <strong>0.970</strong> · R²(ent)=0.385</td>
  <td><strong>Replicated</strong></td>
</tr>
<tr>
  <th scope="row">Top-2 gap predicts magnitude, not sign</th>
  <td>Test AUROC: 0.87 / 0.82 / 0.54</td>
  <td>Test AUROC: <strong>0.713 / 0.737 / 0.497</strong></td>
  <td><strong>Replicated</strong></td>
</tr>
<tr>
  <th scope="row">Native SAE internal clarity gate</th>
  <td>0.72 AUROC (aligned 16K SAE)</td>
  <td>0.45–0.49 AUROC (stale pre-XT 8.3K SAE frame)</td>
  <td><strong>Diverged</strong></td>
</tr>
<tr class="hi">
  <th scope="row"><strong>Nine-Muse Entropy Funnel</strong></th>
  <td>— (single-stream model)</td>
  <td><strong>Beats 4×/8×/12×/16× &amp; Top-2 gap on test</strong></td>
  <td><strong>Choir only</strong></td>
</tr>
</tbody>
</table>
</div>
</details>
<h2 class="xb-section" id="breaths"><span>02</span>Eight passes, two ways</h2>

<p>Stretch the model’s native Euler loop from four to eight passes and prediction gets worse. On all 3,490 positions, loss rose from <b>1.78859</b> at four passes to 1.79149 at six, 1.79489 at eight and 1.79847 at twelve. Simply mixing the first breath’s output back into the original input also fell short at 1.79174.</p>

<p>What if we let Choir finish its usual four passes, then start a second breath? The exit and entry frames differ by 75.61° on coupled Choir, 75.13° on the trunk and 75.85° on XT Chat. We fitted a rotation between them using <a href="macro-breath-looping.html">polar Procrustes</a>. With the first breath’s cache frozen, two breaths scored <b>1.78732</b> and three scored <b>1.78703</b> on the full corpus. On held-out prompts alone, the native four-pass model still beat both fixed depths.</p>

<figure class="ap-plate" id="fig-scorecard">
<div class="xb-heading"><span>Fig. 02 &nbsp; / &nbsp; Depth and bridge width</span><a href="media/choir-loops/cross-arch-scorecard.svg">Full size ↗</a></div>
<a class="xb-image" href="media/choir-loops/cross-arch-scorecard.svg"><picture><source media="(max-width: 760px)" srcset="../media/choir-loops/cross-arch-scorecard-small.svg"><img src="media/choir-loops/cross-arch-scorecard.svg" width="1000" height="540" loading="lazy" alt="Loss rises with longer Euler runs. Restarting at four passes lowers full-corpus loss. Rank four gains 0.32 and 0.43 percentage points on Avg-7."></picture></a>
<figcaption><b>Loss</b> · All positions on base XT. Soft V mixes 75% new values into the cache. <b>Accuracy</b> · Seven-task mean accuracy relative to each model’s own baseline. The trunk used 3,570 questions and β = 0.10. Coupled Choir used 1,400 and β = 0.20.</figcaption>
</figure>

<p>The average hides a split. With a separate cache, 50.3% of tokens got worse on the second breath (47 wrong-to-right flips and 54 right-to-wrong). Freezing the cache brought that to 47.1% (18 and 17 flips). The lowest loss came at four passes for 35.8% of positions. Eight, twelve and sixteen each accounted for about 21.4%. Arithmetic and code structure peaked early. Prose did best at sixteen, with a small reversal at twelve.</p>
<p>On the seven-task multiple-choice suite, a frozen cache with four coordinates gave the highest observed average in both runs. For coupled Choir that meant <strong>687 correct instead of 681 out of 1,400</strong>. Six answers are worth following up. They leave plenty of room for the ranking to change on a fresh sample.</p>
<details class="cc-fold"><summary>Inspect the downstream scores by task</summary>
<div class="xb-table" tabindex="0" role="region" aria-label="Real downstream benchmark verification on Choir-1.15b-XT Trunk and Coupled 9-Muse Choir">
<table>
<caption>Downstream verification on <code>Choir-1.15b-XT</code> · Full 3,570-q Trunk suite &amp; 1,400-q Coupled 9-Muse suite</caption>
<thead>
<tr>
  <th scope="col">Mode &amp; configuration</th>
  <th scope="col" class="num">Extra KV</th>
  <th scope="col" class="num">Avg-7</th>
  <th scope="col" class="num">SR-6</th>
  <th scope="col" class="num">Wino</th>
  <th scope="col" class="num">Hella</th>
  <th scope="col" class="num">BoolQ</th>
  <th scope="col" class="num">MMLU</th>
  <th scope="col" class="num">SciQ</th>
  <th scope="col" class="num">OBQA</th>
  <th scope="col" class="num">WT103 BPB</th>
</tr>
</thead>
<tbody>
<tr>
  <th scope="row">Trunk · <code>Native 4×</code> (baseline)</th>
  <td class="num">0%</td>
  <td class="num">49.09%</td>
  <td class="num">52.23%</td>
  <td class="num">56.4</td>
  <td class="num">42.6</td>
  <td class="num">59.0</td>
  <td class="num">25.6</td>
  <td class="num">60.6</td>
  <td class="num">36.4</td>
  <td class="num"><strong>1.0765</strong></td>
</tr>
<tr>
  <th scope="row">Trunk · <code>Naive Euler 8×</code></th>
  <td class="num">+100%</td>
  <td class="num">48.99%</td>
  <td class="num">52.03%</td>
  <td class="num">57.6</td>
  <td class="num">42.8</td>
  <td class="num">58.4</td>
  <td class="num">24.6</td>
  <td class="num">60.2</td>
  <td class="num">34.8</td>
  <td class="num">1.0767</td>
</tr>
<tr>
  <th scope="row">Trunk · <code>Sep-KV 8× r=128</code></th>
  <td class="num">+100%</td>
  <td class="num">49.21%</td>
  <td class="num">52.10%</td>
  <td class="num">56.6</td>
  <td class="num">42.8</td>
  <td class="num"><strong>60.0</strong></td>
  <td class="num">25.1</td>
  <td class="num">60.2</td>
  <td class="num">35.8</td>
  <td class="num">1.0819</td>
</tr>
<tr class="hi">
  <th scope="row">Trunk · <code>Frozen 8× r=4</code> ★</th>
  <td class="num"><strong>0%</strong></td>
  <td class="num"><strong>49.41%</strong></td>
  <td class="num">52.47%</td>
  <td class="num">58.0</td>
  <td class="num">43.4</td>
  <td class="num">58.8</td>
  <td class="num">25.4</td>
  <td class="num">60.4</td>
  <td class="num">36.2</td>
  <td class="num">1.0779</td>
</tr>
<tr>
  <th scope="row">Trunk · <code>Frozen 8× r=128</code></th>
  <td class="num"><strong>0%</strong></td>
  <td class="num">49.38%</td>
  <td class="num"><strong>52.67%</strong></td>
  <td class="num"><strong>58.2</strong></td>
  <td class="num">42.4</td>
  <td class="num">58.8</td>
  <td class="num">25.3</td>
  <td class="num">60.8</td>
  <td class="num">36.0</td>
  <td class="num">1.0783</td>
</tr>
<tr>
  <th scope="row">Trunk · <code>Soft V-50 8× r=4</code></th>
  <td class="num">0%</td>
  <td class="num">49.19%</td>
  <td class="num">52.17%</td>
  <td class="num">57.2</td>
  <td class="num">43.0</td>
  <td class="num">58.8</td>
  <td class="num"><strong>26.0</strong></td>
  <td class="num">60.8</td>
  <td class="num">35.6</td>
  <td class="num">1.0791</td>
</tr>
<tr>
  <th scope="row">Trunk · <code>Frozen 12× r=128</code></th>
  <td class="num"><strong>0%</strong></td>
  <td class="num">49.18%</td>
  <td class="num">52.40%</td>
  <td class="num">57.0</td>
  <td class="num"><strong>43.8</strong></td>
  <td class="num">58.4</td>
  <td class="num">25.1</td>
  <td class="num"><strong>61.0</strong></td>
  <td class="num"><strong>36.4</strong></td>
  <td class="num">1.0782</td>
</tr>
<tr>
  <th scope="row">Choir · <code>Native 4×</code> (baseline)</th>
  <td class="num">0%</td>
  <td class="num">48.64%</td>
  <td class="num">52.08%</td>
  <td class="num"><strong>52.5</strong></td>
  <td class="num">44.5</td>
  <td class="num">62.0</td>
  <td class="num">20.0</td>
  <td class="num">63.0</td>
  <td class="num">35.5</td>
  <td class="num"><strong>1.0635</strong></td>
</tr>
<tr>
  <th scope="row">Choir · <code>Naive Euler 8×</code></th>
  <td class="num">+100%</td>
  <td class="num">48.14%</td>
  <td class="num">52.17%</td>
  <td class="num">51.5</td>
  <td class="num">44.5</td>
  <td class="num">60.0</td>
  <td class="num">20.5</td>
  <td class="num">63.5</td>
  <td class="num"><strong>37.5</strong></td>
  <td class="num">1.0643</td>
</tr>
<tr class="hi">
  <th scope="row">Choir · <code>Frozen 8× r=4</code> ★</th>
  <td class="num"><strong>0%</strong></td>
  <td class="num"><strong>49.07%</strong></td>
  <td class="num"><strong>52.42%</strong></td>
  <td class="num">52.0</td>
  <td class="num">44.0</td>
  <td class="num"><strong>63.0</strong></td>
  <td class="num"><strong>22.0</strong></td>
  <td class="num">62.5</td>
  <td class="num"><strong>37.5</strong></td>
  <td class="num">1.0668</td>
</tr>
<tr>
  <th scope="row">Choir · <code>Frozen 8× r=128</code></th>
  <td class="num">0%</td>
  <td class="num">48.64%</td>
  <td class="num">52.33%</td>
  <td class="num">52.0</td>
  <td class="num"><strong>45.0</strong></td>
  <td class="num">61.5</td>
  <td class="num">21.5</td>
  <td class="num"><strong>64.0</strong></td>
  <td class="num"><strong>37.5</strong></td>
  <td class="num">1.0683</td>
</tr>
</tbody>
</table>
</div>
</details>
<p>Cache size is easier to pin down. Nine streams × six layers × four passes × four KV heads × 128 channels × two tensors × two bytes gives <b>432 KiB per token</b> for each extra breath. At 4,096 tokens that’s 1,728 MiB for a second cache, rising to 5,184 MiB extra at sixteen passes. Reusing the first cache adds no KV storage. Every token wrote to it, including those that stopped early.</p>

<h2 class="xb-section" id="kv-split"><span>03</span>What changes when Choir rereads?</h2>

<p>Think of a key as an address and a value as the note stored there. If the addresses stay put, can we keep them and revise the notes?</p>

<p>We let the second breath build a separate cache so that we could measure how far each tensor moved. We used one minus cosine similarity as our measure of drift.</p>

<ul>
<li><b>Keys.</b> Mean cosine similarity was 0.99598 on coupled Choir and about 0.9990 on the trunk.</li>
<li><b>Values.</b> Mean similarity was 0.98632 on coupled Choir. Values moved more in every layer, by a factor of 2.6 to 4.8. The ratio of mean drifts was <b>3.4</b>, almost identical to the trunk’s 3.39.</li>

</ul>

<figure class="ap-plate" id="fig-kv-shuffle">
<div class="xb-heading"><span>Fig. 03 &nbsp; / &nbsp; What moves and what matters</span><a href="media/choir-loops/keys-values-and-shuffle.svg">Full size ↗</a></div>
<a class="xb-image" href="media/choir-loops/keys-values-and-shuffle.svg"><picture><source media="(max-width: 760px)" srcset="../media/choir-loops/keys-values-and-shuffle-small.svg"><img src="media/choir-loops/keys-values-and-shuffle.svg" width="1000" height="560" loading="lazy" alt="Values drift more than keys in every layer. Within a breath, freezing keys alone adds 0.155 nats compared with 0.397 for values alone."></picture></a>
<figcaption>Each pair of dots compares keys and values in one layer. The first intervention reuses pass one inside a breath. The second reuses a completed breath across two groups of four passes.</figcaption>
</figure>

<p>First we tried freezing parts of the cache <b>inside the native four passes</b>. Every intervention hurt. Which part we froze mattered.</p>

<ul>
<li>Freezing both added <b>0.305 nats</b> on Choir and 0.290 on the trunk.</li>
<li>Freezing values alone cost the most, adding <b>0.397</b> and 0.379.</li>
<li>Freezing keys alone roughly halved the penalty relative to freezing both, adding <b>0.155</b> and 0.157.</li>

</ul>

<p><b>Across two complete breaths</b>, we could do better. At rank four, keeping keys fixed and blending old and new values equally scored 1.78651 on the full corpus, versus 1.78862 frozen and 1.79386 separate. At rank 256, a 75% new-value blend scored 1.78424 overall and 1.79030 held out, compared with 1.79519 held out for frozen KV. The trunk scored 1.80300 with that blend versus 1.80312 with separate KV.</p>

<h2 class="xb-section" id="shuffle"><span>04</span>Give each token someone else’s update</h2>

<p>The second breath can still see the original input and the entire first cache. To isolate the bridge, we kept those paths fixed and moved each group of four coefficients together to a randomly chosen position within the same prompt. We averaged three permutations, using seeds 101, 202 and 303.</p>

<figure class="cc-shuffle" id="swap" hidden>
<div class="xb-heading"><span>Four coordinates per position</span><span>Frozen KV · 8 passes</span></div>
<div class="fc-tabs" role="group" aria-label="Bridge intervention" hidden><button aria-pressed="true">Aligned</button><button aria-pressed="false">Shuffled</button><button aria-pressed="false">Rank zero</button></div>
<div class="cc-map" hidden></div>
<div class="cc-scores" aria-live="polite"></div>
<figcaption>Illustrative routing for four positions. Scores below the paths are measured NLL for coupled Choir. P1–P4 mark token positions. Rank zero keeps the fitted center and removes the token-specific update.</figcaption>
</figure>

<ul>
<li><b>Coupled Choir.</b> Loss went from 1.78862 aligned to 1.79030 shuffled. Rank zero scored 1.79059. Shuffling removed <strong>85% of the 0.00197-nat advantage</strong> over rank zero. On held-out prompts, shuffled updates did worse than rank zero.</li>
<li><b>Trunk.</b> Aligned updates scored 1.80527, shuffled updates 1.80671 and rank zero 1.80644. The effect survives without any Muses.</li>
<li><b>Wider bridge.</b> At rank 128, shuffling raised loss by 0.00192 on Choir and 0.00131 on the trunk.</li>

</ul>

<p><strong>Which token gets the update matters.</strong> Shuffling the four numbers together leaves their individual roles open. We projected the first breath’s exit state onto the four axes, which together capture 14.2% of its variance. Punctuation showed up on <code>d2</code> in both models, with opposite signs. The sign of a fitted axis is arbitrary, and a shared index alone cannot establish a shared mechanism.</p>

<figure class="fc-axes" aria-labelledby="axis-title">
<div class="xb-heading" id="axis-title"><span>Pre-coda exit &nbsp; / &nbsp; Choir’s four bridge coordinates</span><span>3,490 tokens</span></div>
<div class="fc-poles"><span>− &nbsp; Lower values</span><span>Higher values &nbsp; +</span></div>
<div class="fc-axis" style="--axis:#5142ac">
<div class="fc-name">Sentence &amp; statement boundaries</div>
<div>Mid-expression code<samp>while lo → &lt;=</samp></div>
<div class="fc-node"><span>d0</span></div>
<div>Sentence / record onset<samp>into Alpha. → Final</samp></div>
<div class="fc-metric">Sentence start <b>0.922 AUROC</b> · Next punctuation <b>0.700 AUROC</b></div>
</div>
<div class="fc-axis" style="--axis:#007568">
<div class="fc-name">Uncertainty &amp; semantic openness</div>
<div>Locked arithmetic<samp>= 1 → 6</samp></div>
<div class="fc-node"><span>d1</span></div>
<div>Open prose continuation<samp>A tank receives → water</samp></div>
<div class="fc-metric">Vocab entropy <b>r = +0.47</b> · Prose <b>0.883 AUROC</b> · Muse H <b>r = +0.35</b></div>
</div>
<div class="fc-axis" style="--axis:#a74a1a">
<div class="fc-name">Phrase boundaries</div>
<div>Before punctuation<samp>Dock 1 → .</samp></div>
<div class="fc-node"><span>d2</span></div>
<div>Mid-operator space<samp>y = ␠ → 3</samp></div>
<div class="fc-metric">Next punctuation <b>0.801 AUROC</b> · Code <b>0.704 AUROC</b></div>
</div>
<div class="fc-axis" style="--axis:#34608e">
<div class="fc-name">Register, position &amp; Muse weights</div>
<div>Indented Python<samp>hi = → mid</samp></div>
<div class="fc-node"><span>d3</span></div>
<div>Literary prose<samp>autumn breeze, → shedding</samp></div>
<div class="fc-metric">Prose <b>0.970 AUROC</b> · Code <b>0.886 AUROC</b> · Muse H <b>r = +0.41</b> · Log pos <b>r = −0.41</b></div>
</div>
<figcaption>Real low-pole and high-pole token examples from Choir-1.15b-XT across all 3,490 corpus positions. Together these four pre-coda numbers explain 38.5% of output vocabulary entropy (R² = 0.385) and 27.4% of Nine-Muse routing entropy (R² = 0.274) before the coda or vocabulary head runs.</figcaption>
</figure>

<h2 class="xb-section" id="muse-gate"><span>05</span>Can the nine voices choose when to stop?</h2>

<p>Inkling checks the gap between the two highest vocabulary scores. If the token needs another breath, we’ve just run the coda and scored the entire vocabulary for a prediction we throw away. Choir has nine numbers available earlier.</p>

<figure class="cc-voices">
<div class="xb-heading">How much weight goes to the leading voice?</div>
<div><span>History</span><i style="--share:59.7%"></i><b>Clio · 59.7%</b></div>
<div><span>Physics / math</span><i style="--share:57.2%"></i><b>Urania · 57.2%</b></div>
<div><span>Code</span><i style="--share:29.7%"></i><b>Urania · 29.7%</b></div>
<div><span>Poetry</span><i style="--share:29.7%"></i><b>Clio · 29.7%</b></div>
<div><span>Philosophy</span><i style="--share:15.6%"></i><b>Thalia · 15.6%</b></div>
<figcaption>From the separate XT checkpoint routing audit. Code and literature have equally strong leading voices, but the remaining weight spreads differently. Normalized entropy is 0.860 for code and 0.911 for literature.</figcaption>
</figure>

<p><b>MuseMerge</b> gives every voice a weight. We measure how evenly those weights spread out using normalized entropy, <code>H = −Σ wᵢ log(wᵢ) / log(9)</code>. One voice taking all the weight gives zero. Nine equal weights give one. We let tokens with higher entropy continue. The weights tell us how the router mixes voices. They cannot tell us whether the voices would predict different words.</p>

<ol>
<li><b>Does the score predict an improvement?</b> On held-out tokens, a narrow vocabulary gap flagged large gains at 0.713 AUROC and large losses at 0.737. For any improvement it scored 0.497. High Muse entropy scored 0.549, 0.552 and 0.470 respectively. Neither score reliably predicts the sign.</li>
<li><b>Does routing by that score lower average loss?</b> In the offline replay, we used the first breath’s score to pick 4, 8, 12 or 16 passes. Cutoffs came from the 50th, 75th and 88th percentiles of the training prompts. The Muse rule used 7.36 passes per token across the corpus and scored <strong>1.79236 held out</strong>, edging out native four (1.79372) and the gap rule (1.79629).</li>

</ol>

<p>Try a simpler choice below. At 0.83, the Muse gate sends 726 held-out positions to a second breath, including 140 large gains and 117 large losses. Move the gap threshold to 1.75 for a similar budget of 737 positions. Watch the loss as well as the counts. A few large changes can outweigh many small ones.</p>

<figure class="fc-gate" id="gate" hidden>
<div class="xb-heading">Replay Breath 2 · Pre-coda Muse entropy vs. post-coda Top-2 gap</div>
<div class="fc-controls">
  <label for="cc-slider"><span data-gate-label>Loop again when Muse entropy H/ln(9) &gt;</span> <output for="cc-slider" id="cc-out">0.83</output></label>
  <div class="cc-selects">
    <select data-signal aria-label="Gate signal">
      <option value="muse">Nine-Muse Entropy (pre-coda)</option>
      <option value="gap">Top-2 Logit Gap (post-coda)</option>
    </select>
    <select data-sample aria-label="Token sample">
      <option value="all">All 3,490 tokens</option>
      <option value="test" selected>Test split · 1,448</option>
    </select>
  </div>
</div>
<input id="cc-slider" type="range" min="0" max="35" step="1" value="23">
<div class="fc-scale"><span data-scale-min>0.60 · Loop more</span><span data-scale-max>0.95 · Exit sooner</span></div>
<div data-result aria-live="polite"></div>
<div class="fc-bars" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
<div class="fc-key"><span>Improved</span><span>Worsened</span><span>Small change</span><span>Stopped at 4</span></div>
<figcaption>Base XT · Rank 256 · Frozen KV · β = 0.20. This replay chooses between four and eight passes only. Gains and losses must exceed 0.05 nats. <a href="../choir-loops/measurements.json">Download the measurements ↗</a></figcaption>
</figure>

<figure class="ap-plate" id="fig-muse-funnel">
<div class="xb-heading"><span>Fig. 04 &nbsp; / &nbsp; Two tests of the routing rule</span><a href="media/choir-loops/muse-entropy-funnel.svg">Full size ↗</a></div>
<a class="xb-image" href="media/choir-loops/muse-entropy-funnel.svg"><picture><source media="(max-width: 760px)" srcset="../media/choir-loops/muse-entropy-funnel-small.svg"><img src="media/choir-loops/muse-entropy-funnel.svg" width="1000" height="540" loading="lazy" alt="Muse routing scores 1.79236 held out on XT. On XT Chat the twelve-pass Muse cap runs at 45 tokens/s versus 29.1 for uniform twelve."></picture></a>
<figcaption>The base-model replay assigns depth once. The chat engine checks the gate after each nonfinal breath. The two panels use different checkpoints and bridge widths, so they cannot establish a single speed–quality tradeoff.</figcaption>
</figure>

<h2 class="xb-section" id="live-cuda"><span>06</span>What we saved on an RTX 4090</h2>

<p>We ported the bridge, cache sharing, in-place value blending and both gates to Autobrane’s C++/CUDA Choir engine. A continuing token skips both coda layers and the 49,152-way vocabulary projection. A stopping token runs them once to produce its prediction.</p>

<p>With a twelve-pass cap, XT Chat checks the nine weights after four passes and again after eight. At an initial cutoff of 0.78, entropy at or below 0.78 stops the first time and at or below 0.8346 stops the second time. We used rank four and greedy decoding on twelve prompts across four genres. The cache column shows calculated storage at 4K context, separate from measured throughput.</p>

<div class="xb-table" tabindex="0" role="region" aria-label="Live RTX 4090 CUDA decode benchmark on Choir-1.15b-XT-chat">
<table>
<caption>Live RTX 4090 CUDA decode telemetry (<code>Choir-1.15b-XT-chat</code> · 12 multi-genre prompts · greedy decode)</caption>
<thead>
<tr>
  <th scope="col">Decode mode</th>
  <th scope="col" class="num">4K Extra KV</th>
  <th scope="col" class="num">Decode speed</th>
  <th scope="col" class="num">vs. Uniform</th>
  <th scope="col" class="num">Avg passes</th>
  <th scope="col" class="num">Exit split (4× / 8× / 12×)</th>
</tr>
</thead>
<tbody>
<tr>
  <th scope="row"><code>Stock 4×</code> (baseline)</th>
  <td class="num">+0 MiB</td>
  <td class="num"><strong>72.4 tok/s</strong></td>
  <td class="num">—</td>
  <td class="num">4.00×</td>
  <td class="num">100% / — / —</td>
</tr>
<tr>
  <th scope="row"><code>Uniform Sep-KV 8×</code> (r=4)</th>
  <td class="num">+1,728 MiB</td>
  <td class="num">40.1 tok/s</td>
  <td class="num">0.98×</td>
  <td class="num">8.00×</td>
  <td class="num">0% / 100% / —</td>
</tr>
<tr>
  <th scope="row"><code>Uniform Frozen 8×</code> (r=4)</th>
  <td class="num"><strong>+0 MiB</strong></td>
  <td class="num">41.1 tok/s</td>
  <td class="num">1.00×</td>
  <td class="num">8.00×</td>
  <td class="num">0% / 100% / —</td>
</tr>
<tr>
  <th scope="row"><code>Soft V-Blend 8×</code> (α_V=0.50, r=4)</th>
  <td class="num"><strong>+0 MiB</strong></td>
  <td class="num">40.3 tok/s</td>
  <td class="num">0.98×</td>
  <td class="num">8.00×</td>
  <td class="num">0% / 100% / —</td>
</tr>
<tr>
  <th scope="row"><code>Live Top-2 Gap 8×</code> (τ=3.5, post-coda)</th>
  <td class="num"><strong>+0 MiB</strong></td>
  <td class="num">46.9 tok/s</td>
  <td class="num">+14%</td>
  <td class="num">6.69×</td>
  <td class="num">32.8% / 67.2% / —</td>
</tr>
<tr class="hi">
  <th scope="row"><code>Live Muse-Entropy 8×</code> (H≤0.76, pre-coda)</th>
  <td class="num"><strong>+0 MiB</strong></td>
  <td class="num"><strong>49.4 tok/s</strong></td>
  <td class="num"><strong>+20%</strong></td>
  <td class="num">6.45×</td>
  <td class="num">38.7% / 61.3% / —</td>
</tr>
<tr class="hi">
  <th scope="row"><code>Live Muse-Entropy 8×</code> (H≤0.78, pre-coda) ★</th>
  <td class="num"><strong>+0 MiB</strong></td>
  <td class="num"><strong>52.2 tok/s</strong></td>
  <td class="num"><strong>+27%</strong></td>
  <td class="num">6.05×</td>
  <td class="num">48.8% / 51.2% / —</td>
</tr>
<tr>
  <th scope="row"><code>Uniform Sep-KV 12×</code> (r=4)</th>
  <td class="num">+3,456 MiB</td>
  <td class="num">27.9 tok/s</td>
  <td class="num">0.96×</td>
  <td class="num">12.00×</td>
  <td class="num">0% / 0% / 100%</td>
</tr>
<tr>
  <th scope="row"><code>Uniform Frozen 12×</code> (r=4)</th>
  <td class="num"><strong>+0 MiB</strong></td>
  <td class="num">29.1 tok/s</td>
  <td class="num">1.00×</td>
  <td class="num">12.00×</td>
  <td class="num">0% / 0% / 100%</td>
</tr>
<tr>
  <th scope="row"><code>Live Top-2 Gap 12×</code> (τ=3.5, post-coda)</th>
  <td class="num"><strong>+0 MiB</strong></td>
  <td class="num">39.7 tok/s</td>
  <td class="num">+37%</td>
  <td class="num">8.25×</td>
  <td class="num">37.0% / 19.7% / 43.2%</td>
</tr>
<tr class="hi">
  <th scope="row"><code>Live Muse-Entropy 12×</code> (H≤0.76, pre-coda)</th>
  <td class="num"><strong>+0 MiB</strong></td>
  <td class="num"><strong>42.1 tok/s</strong></td>
  <td class="num"><strong>+45%</strong></td>
  <td class="num">7.93×</td>
  <td class="num">41.7% / 18.3% / 40.0%</td>
</tr>
<tr class="hi">
  <th scope="row"><code>Live Muse-Entropy 12×</code> (H≤0.78, pre-coda) ★</th>
  <td class="num"><strong>+0 MiB</strong></td>
  <td class="num"><strong>45.0 tok/s</strong></td>
  <td class="num"><strong>+55%</strong></td>
  <td class="num">7.32×</td>
  <td class="num">49.7% / 17.7% / 32.7%</td>
</tr>
</tbody>
</table>
</div>

<p>At a twelve-pass cap the two Muse settings delivered <b>42.1 and 45.0 tokens/s</b>, about 45% and 55% faster than fixed twelve. Both also cleared fixed eight (41.1). Native four remained fastest at 72.4. These runs change both the number of passes and the cost of making the decision.</p>

<aside class="mb-note is-teal">
<b>Same gate, different workloads</b>
At the 0.78 setting, 72.7% of math decisions stopped at four passes, compared with 47.9% for JSON, 47.7% for Python and 21.5% for prose. The engine counted 1,421 routing decisions for 1,413 generated tokens. Python accounts for the difference (392 decisions, 384 tokens). We use decisions for <a href="#token-exits">exit shares</a> and generated tokens for throughput.

</aside>

<h2 class="xb-section" id="divergences"><span>07</span>Where the comparison gets complicated</h2>

<p>The two models agree on several broad patterns. Four details make me cautious about turning them into rules.</p>

<div class="mb-cards" aria-label="Honest divergences between Inkling-2-Mini and Choir-1.15b-XT">
<div class="mb-card is-warn">
  <div class="mb-card-head"><span class="mb-card-title">1 · Which rank works best?</span><span class="mb-badge warn">r=128 vs. r=4</span></div>
  <div class="mb-card-meta">NLL min at r=128 (1.7859) · Avg-7 #1 at r=4 (49.41% / 49.07%)</div>
<p>The frozen rank sweep on the full corpus favored rank 128. Rank four led the multiple-choice averages. On the trunk the two widths were just 0.03 percentage points apart. Native four retained the best WikiText compression in both runs.</p>
</div>
<div class="mb-card is-warn">
  <div class="mb-card-head"><span class="mb-card-title">2 · One key head worth retesting</span><span class="mb-badge warn">L4 Head 2 K</span></div>
  <div class="mb-card-meta">Single-head test Δ = −0.00108 on L4_H2_K</div>
<p>Of the 48 individual key and value probes, unfreezing the key at layer 4, head 2 improved held-out loss by 0.00108. That makes it a candidate for a fresh test after screening so many heads.</p>
</div>
<div class="mb-card is-fail">
  <div class="mb-card-head"><span class="mb-card-title">3 · A dictionary trained before XT</span><span class="mb-badge fail">0.45–0.49 AUROC</span></div>
  <div class="mb-card-meta">choir-native-sae-8354.bin trained pre-XT (ΔL2 = 6.812)</div>
<p>The sparse autoencoder dictionary predates XT. Its poor showing could reflect a mismatch between checkpoints. A dictionary trained on XT would help separate that explanation from a weak routing signal.</p>
</div>
<div class="mb-card is-warn">
  <div class="mb-card-head"><span class="mb-card-title">4 · Chat and base thresholds</span><span class="mb-badge warn">0.78 vs. 0.83</span></div>
  <div class="mb-card-meta">Live chat median ≈ 0.78 · Replay median ≈ 0.83</div>
<p>The halfway point moved from about 0.83 in the base replay to 0.78 in live chat. Both the checkpoint and the inputs changed, so we can’t attribute the shift to instruction tuning alone.</p>
</div>
</div>
<aside class="mb-note is-teal"><b>What I’d test next</b>Give the Muse gate, the vocabulary gap and a random router the same pass budget on fresh prompts. Keep the checkpoint, bridge and cache identical. Then measure answer quality and latency together, and resample whole prompts to see how stable the differences are.</aside>
<h2 class="xb-section" id="try-it"><span>08</span>Try it inside Autobrane</h2>

<p>Calibrated Procrustes bridges for <code>Choir-1.15b-XT-chat</code>, <code>Choir-1.15b-XT</code>, and <code>choir-1.15b-chat-muses</code>—along with Frozen Breath-1 Shared-KV, rank truncation (<code>r4 / r128 / r256</code>), Soft V-Blend, and the live pre-coda Nine-Muse Entropy Funnel—are wired directly into Autobrane Studio (click <strong><code>Cook 8×</code></strong> on the Choir card, or toggle <code>MUSE H≤0.78</code> / <code>KV: SHARED B1</code> / <code>V-BLEND</code>) and <code>autobrane-ctl</code>:</p>

<pre class="mb-code"><code># 1) One-click Choir Cook 8× preset (Frozen B1 KV, r=4, pre-coda Nine-Muse Funnel H≤0.78, ~52.2 tok/s):
autobrane-ctl loop-cook choir --ctx 8x
&#10;# 2) Deep 3-tier pre-coda 12× cascade (~45.0 tok/s, faster than uniform 8×, 0 extra KV):
autobrane-ctl loop-cook choir --ctx 12x
&#10;# 3) Fine-grained control (e.g. 12× with deeper H≤0.76 or Soft V-Blend 50/50):
autobrane-ctl loop-set choir 12 --breath 4 --beta 0.20 --kv-share frozen --rank 4 --muse-funnel 0.76
autobrane-ctl loop-set choir 8  --breath 4 --beta 0.20 --kv-share frozen --rank 4 --v-alpha 0.50
&#10;# 4) Inspect live per-breath GPU exit counts &amp; average passes:
autobrane-ctl loop choir</code></pre>

<h3>Companion posts</h3>

<p>This post is the cross-architecture companion to <a href="let-the-loops-cook.html">Let the Loops Cook, but Don’t Get Cooked</a> and <a href="macro-breath-looping.html">Macro-Breath Looping</a>. How we distilled these exact <code>XT</code> checkpoints using Qwen 4’s 16K sparse autoencoder and exact-vocab online Logit KD is documented in <a href="xeno-training-choir.html">Xeno-Training Choir: Hunting Unvoiced Circuits with Qwen 4</a>. Choir’s 1.15B Toroid v2 + Nine-Muse architecture lives in <a href="choir-and-the-toroid-transformer.html">Choir and the Toroid Transformer</a>, with open weights on Hugging Face for <a href="https://huggingface.co/Multiqueue/Choir-1.15b-XT">Choir-1.15b-XT</a> and <a href="https://huggingface.co/Multiqueue/Choir-1.15b-XT-chat">Choir-1.15b-XT-chat</a>, and our interpretability tooling lives in <a href="autobranes-and-xenobranes.html">Autobranes and Xenobranes</a>.</p>

<script type="application/json" id="cc-data">{"live":{"Python":{"counts":[187,98,107],"passes":7.184},"Math":{"counts":[279,68,37],"passes":5.479},"JSON":{"counts":[184,73,127],"passes":7.406},"Prose":{"counts":[56,12,193],"passes":10.1}},"sweep":{"muse":{"all":[{"threshold":0.6,"sent":3263,"total":3490,"gain":548,"loss":496,"nll":1.78758},{"threshold":0.61,"sent":3240,"total":3490,"gain":543,"loss":494,"nll":1.78765},{"threshold":0.62,"sent":3211,"total":3490,"gain":540,"loss":489,"nll":1.7876},{"threshold":0.63,"sent":3188,"total":3490,"gain":538,"loss":485,"nll":1.78754},{"threshold":0.64,"sent":3150,"total":3490,"gain":535,"loss":480,"nll":1.78751},{"threshold":0.65,"sent":3116,"total":3490,"gain":531,"loss":477,"nll":1.78752},{"threshold":0.66,"sent":3069,"total":3490,"gain":525,"loss":472,"nll":1.78745},{"threshold":0.67,"sent":3032,"total":3490,"gain":520,"loss":467,"nll":1.78751},{"threshold":0.68,"sent":2994,"total":3490,"gain":516,"loss":462,"nll":1.78754},{"threshold":0.69,"sent":2959,"total":3490,"gain":510,"loss":456,"nll":1.78759},{"threshold":0.7,"sent":2925,"total":3490,"gain":505,"loss":451,"nll":1.78775},{"threshold":0.71,"sent":2881,"total":3490,"gain":499,"loss":443,"nll":1.78771},{"threshold":0.72,"sent":2829,"total":3490,"gain":492,"loss":441,"nll":1.78785},{"threshold":0.73,"sent":2774,"total":3490,"gain":487,"loss":433,"nll":1.7878},{"threshold":0.74,"sent":2724,"total":3490,"gain":480,"loss":423,"nll":1.78767},{"threshold":0.75,"sent":2664,"total":3490,"gain":473,"loss":414,"nll":1.78754},{"threshold":0.76,"sent":2578,"total":3490,"gain":462,"loss":404,"nll":1.78752},{"threshold":0.77,"sent":2483,"total":3490,"gain":448,"loss":395,"nll":1.78746},{"threshold":0.78,"sent":2385,"total":3490,"gain":432,"loss":383,"nll":1.78753},{"threshold":0.79,"sent":2267,"total":3490,"gain":414,"loss":368,"nll":1.78775},{"threshold":0.8,"sent":2150,"total":3490,"gain":399,"loss":353,"nll":1.7877},{"threshold":0.81,"sent":2040,"total":3490,"gain":386,"loss":336,"nll":1.78756},{"threshold":0.82,"sent":1903,"total":3490,"gain":370,"loss":313,"nll":1.78701},{"threshold":0.83,"sent":1770,"total":3490,"gain":353,"loss":294,"nll":1.78673},{"threshold":0.84,"sent":1673,"total":3490,"gain":340,"loss":278,"nll":1.78655},{"threshold":0.85,"sent":1551,"total":3490,"gain":322,"loss":264,"nll":1.78662},{"threshold":0.86,"sent":1448,"total":3490,"gain":311,"loss":255,"nll":1.78673},{"threshold":0.87,"sent":1371,"total":3490,"gain":295,"loss":246,"nll":1.78696},{"threshold":0.88,"sent":1247,"total":3490,"gain":272,"loss":232,"nll":1.78699},{"threshold":0.89,"sent":1137,"total":3490,"gain":250,"loss":215,"nll":1.78734},{"threshold":0.9,"sent":1031,"total":3490,"gain":231,"loss":195,"nll":1.78747},{"threshold":0.91,"sent":927,"total":3490,"gain":209,"loss":177,"nll":1.78755},{"threshold":0.92,"sent":814,"total":3490,"gain":180,"loss":156,"nll":1.78811},{"threshold":0.93,"sent":705,"total":3490,"gain":165,"loss":139,"nll":1.78805},{"threshold":0.94,"sent":566,"total":3490,"gain":130,"loss":122,"nll":1.78882},{"threshold":0.95,"sent":438,"total":3490,"gain":103,"loss":100,"nll":1.7893}],"test":[{"threshold":0.6,"sent":1331,"total":1448,"gain":217,"loss":203,"nll":1.79536},{"threshold":0.61,"sent":1315,"total":1448,"gain":212,"loss":201,"nll":1.79552},{"threshold":0.62,"sent":1300,"total":1448,"gain":211,"loss":198,"nll":1.79534},{"threshold":0.63,"sent":1289,"total":1448,"gain":209,"loss":197,"nll":1.79534},{"threshold":0.64,"sent":1273,"total":1448,"gain":209,"loss":195,"nll":1.79523},{"threshold":0.65,"sent":1251,"total":1448,"gain":206,"loss":194,"nll":1.79531},{"threshold":0.66,"sent":1224,"total":1448,"gain":201,"loss":191,"nll":1.79524},{"threshold":0.67,"sent":1206,"total":1448,"gain":200,"loss":187,"nll":1.79506},{"threshold":0.68,"sent":1186,"total":1448,"gain":197,"loss":185,"nll":1.79526},{"threshold":0.69,"sent":1171,"total":1448,"gain":196,"loss":184,"nll":1.79528},{"threshold":0.7,"sent":1149,"total":1448,"gain":192,"loss":180,"nll":1.7956},{"threshold":0.71,"sent":1136,"total":1448,"gain":191,"loss":176,"nll":1.79523},{"threshold":0.72,"sent":1114,"total":1448,"gain":185,"loss":175,"nll":1.79548},{"threshold":0.73,"sent":1093,"total":1448,"gain":182,"loss":170,"nll":1.79551},{"threshold":0.74,"sent":1072,"total":1448,"gain":178,"loss":164,"nll":1.79549},{"threshold":0.75,"sent":1050,"total":1448,"gain":175,"loss":161,"nll":1.79537},{"threshold":0.76,"sent":1023,"total":1448,"gain":171,"loss":159,"nll":1.79555},{"threshold":0.77,"sent":992,"total":1448,"gain":169,"loss":155,"nll":1.7948},{"threshold":0.78,"sent":955,"total":1448,"gain":165,"loss":150,"nll":1.79439},{"threshold":0.79,"sent":917,"total":1448,"gain":160,"loss":146,"nll":1.79459},{"threshold":0.8,"sent":876,"total":1448,"gain":158,"loss":143,"nll":1.79449},{"threshold":0.81,"sent":831,"total":1448,"gain":153,"loss":135,"nll":1.79406},{"threshold":0.82,"sent":783,"total":1448,"gain":148,"loss":127,"nll":1.79363},{"threshold":0.83,"sent":726,"total":1448,"gain":140,"loss":117,"nll":1.7931},{"threshold":0.84,"sent":687,"total":1448,"gain":134,"loss":110,"nll":1.79287},{"threshold":0.85,"sent":628,"total":1448,"gain":126,"loss":102,"nll":1.79277},{"threshold":0.86,"sent":578,"total":1448,"gain":121,"loss":98,"nll":1.79278},{"threshold":0.87,"sent":545,"total":1448,"gain":113,"loss":96,"nll":1.79339},{"threshold":0.88,"sent":484,"total":1448,"gain":99,"loss":89,"nll":1.79356},{"threshold":0.89,"sent":431,"total":1448,"gain":90,"loss":82,"nll":1.79377},{"threshold":0.9,"sent":384,"total":1448,"gain":78,"loss":77,"nll":1.7944},{"threshold":0.91,"sent":345,"total":1448,"gain":73,"loss":68,"nll":1.79364},{"threshold":0.92,"sent":297,"total":1448,"gain":60,"loss":57,"nll":1.79418},{"threshold":0.93,"sent":259,"total":1448,"gain":54,"loss":51,"nll":1.79455},{"threshold":0.94,"sent":210,"total":1448,"gain":41,"loss":47,"nll":1.79557},{"threshold":0.95,"sent":169,"total":1448,"gain":36,"loss":40,"nll":1.7956}]},"gap":{"all":[{"threshold":0.0,"sent":0,"total":3490,"gain":0,"loss":0,"nll":1.78859},{"threshold":0.25,"sent":316,"total":3490,"gain":85,"loss":86,"nll":1.78963},{"threshold":0.5,"sent":651,"total":3490,"gain":186,"loss":184,"nll":1.7896},{"threshold":0.75,"sent":907,"total":3490,"gain":273,"loss":247,"nll":1.7889},{"threshold":1.0,"sent":1150,"total":3490,"gain":340,"loss":302,"nll":1.78913},{"threshold":1.25,"sent":1349,"total":3490,"gain":391,"loss":349,"nll":1.78901},{"threshold":1.5,"sent":1533,"total":3490,"gain":437,"loss":398,"nll":1.78911},{"threshold":1.75,"sent":1712,"total":3490,"gain":480,"loss":426,"nll":1.78874},{"threshold":2.0,"sent":1856,"total":3490,"gain":496,"loss":454,"nll":1.78906},{"threshold":2.25,"sent":1986,"total":3490,"gain":522,"loss":463,"nll":1.78829},{"threshold":2.5,"sent":2118,"total":3490,"gain":538,"loss":481,"nll":1.78823},{"threshold":2.75,"sent":2218,"total":3490,"gain":547,"loss":494,"nll":1.78837},{"threshold":3.0,"sent":2320,"total":3490,"gain":562,"loss":502,"nll":1.78771},{"threshold":3.25,"sent":2417,"total":3490,"gain":569,"loss":508,"nll":1.7876},{"threshold":3.5,"sent":2496,"total":3490,"gain":574,"loss":512,"nll":1.78758},{"threshold":3.75,"sent":2580,"total":3490,"gain":577,"loss":514,"nll":1.7875},{"threshold":4.0,"sent":2648,"total":3490,"gain":577,"loss":515,"nll":1.78759},{"threshold":4.25,"sent":2736,"total":3490,"gain":581,"loss":518,"nll":1.7875},{"threshold":4.5,"sent":2808,"total":3490,"gain":583,"loss":519,"nll":1.78746},{"threshold":4.75,"sent":2881,"total":3490,"gain":586,"loss":520,"nll":1.7874},{"threshold":5.0,"sent":2953,"total":3490,"gain":588,"loss":521,"nll":1.78734},{"threshold":5.25,"sent":3009,"total":3490,"gain":589,"loss":521,"nll":1.7873},{"threshold":5.5,"sent":3071,"total":3490,"gain":589,"loss":521,"nll":1.7873},{"threshold":5.75,"sent":3116,"total":3490,"gain":589,"loss":521,"nll":1.78731},{"threshold":6.0,"sent":3172,"total":3490,"gain":589,"loss":521,"nll":1.78731},{"threshold":6.25,"sent":3217,"total":3490,"gain":589,"loss":521,"nll":1.78732},{"threshold":6.5,"sent":3254,"total":3490,"gain":589,"loss":521,"nll":1.78732},{"threshold":6.75,"sent":3289,"total":3490,"gain":589,"loss":521,"nll":1.78731},{"threshold":7.0,"sent":3323,"total":3490,"gain":589,"loss":521,"nll":1.78732},{"threshold":7.25,"sent":3345,"total":3490,"gain":589,"loss":521,"nll":1.78732},{"threshold":7.5,"sent":3362,"total":3490,"gain":589,"loss":521,"nll":1.78732},{"threshold":7.75,"sent":3375,"total":3490,"gain":589,"loss":521,"nll":1.78732},{"threshold":8.0,"sent":3398,"total":3490,"gain":589,"loss":521,"nll":1.78732}],"test":[{"threshold":0.0,"sent":0,"total":1448,"gain":0,"loss":0,"nll":1.79372},{"threshold":0.25,"sent":154,"total":1448,"gain":39,"loss":41,"nll":1.7965},{"threshold":0.5,"sent":292,"total":1448,"gain":74,"loss":83,"nll":1.7972},{"threshold":0.75,"sent":412,"total":1448,"gain":115,"loss":110,"nll":1.79686},{"threshold":1.0,"sent":503,"total":1448,"gain":137,"loss":130,"nll":1.79711},{"threshold":1.25,"sent":584,"total":1448,"gain":159,"loss":146,"nll":1.79643},{"threshold":1.5,"sent":668,"total":1448,"gain":177,"loss":168,"nll":1.79647},{"threshold":1.75,"sent":737,"total":1448,"gain":193,"loss":179,"nll":1.79649},{"threshold":2.0,"sent":792,"total":1448,"gain":201,"loss":187,"nll":1.79616},{"threshold":2.25,"sent":841,"total":1448,"gain":209,"loss":191,"nll":1.79569},{"threshold":2.5,"sent":888,"total":1448,"gain":214,"loss":199,"nll":1.79608},{"threshold":2.75,"sent":930,"total":1448,"gain":217,"loss":204,"nll":1.79664},{"threshold":3.0,"sent":968,"total":1448,"gain":225,"loss":209,"nll":1.79559},{"threshold":3.25,"sent":1005,"total":1448,"gain":229,"loss":212,"nll":1.79555},{"threshold":3.5,"sent":1035,"total":1448,"gain":231,"loss":213,"nll":1.79572},{"threshold":3.75,"sent":1064,"total":1448,"gain":232,"loss":213,"nll":1.79566},{"threshold":4.0,"sent":1095,"total":1448,"gain":232,"loss":213,"nll":1.79567},{"threshold":4.25,"sent":1129,"total":1448,"gain":235,"loss":215,"nll":1.79537},{"threshold":4.5,"sent":1160,"total":1448,"gain":236,"loss":216,"nll":1.79535},{"threshold":4.75,"sent":1196,"total":1448,"gain":238,"loss":216,"nll":1.7952},{"threshold":5.0,"sent":1228,"total":1448,"gain":238,"loss":216,"nll":1.79519},{"threshold":5.25,"sent":1250,"total":1448,"gain":238,"loss":216,"nll":1.79517},{"threshold":5.5,"sent":1277,"total":1448,"gain":238,"loss":216,"nll":1.79518},{"threshold":5.75,"sent":1298,"total":1448,"gain":238,"loss":216,"nll":1.79518},{"threshold":6.0,"sent":1315,"total":1448,"gain":238,"loss":216,"nll":1.79519},{"threshold":6.25,"sent":1331,"total":1448,"gain":238,"loss":216,"nll":1.79519},{"threshold":6.5,"sent":1343,"total":1448,"gain":238,"loss":216,"nll":1.79519},{"threshold":6.75,"sent":1353,"total":1448,"gain":238,"loss":216,"nll":1.79519},{"threshold":7.0,"sent":1367,"total":1448,"gain":238,"loss":216,"nll":1.79519},{"threshold":7.25,"sent":1379,"total":1448,"gain":238,"loss":216,"nll":1.79519},{"threshold":7.5,"sent":1391,"total":1448,"gain":238,"loss":216,"nll":1.79519},{"threshold":7.75,"sent":1396,"total":1448,"gain":238,"loss":216,"nll":1.79519},{"threshold":8.0,"sent":1406,"total":1448,"gain":238,"loss":216,"nll":1.79519}]}},"method":"Frozen Breath-1 KV, 4x vs 8x (beta=0.20, r=256), 3,490 tokens (2,042 train / 1,448 held-out test). Nine-Muse entropy H(w)/ln(9) is read pre-coda with zero lm_head computation; Top-2 logit gap is read post-coda. Strict +-0.05 nat threshold for Improved / Worsened."}</script>
<script defer src="../choir-loops/choir-cook.js"></script>
