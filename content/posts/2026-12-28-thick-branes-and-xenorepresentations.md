---
title: Thick Branes and Xenorepresentations
date: 2026-12-28
summary: When 80–89% of a language model’s residual state sits outside a verbal concept atlas, what lives there? Splitting Out-of-Brane energy above (+y) and below (−y) the crust, and asking Qwen 4 to name—and falsify—its own non-verbal directions.
tags: Mechanistic interpretability, Xenorepresentations, Activations
project: lens
draft: false
custom_header: true
---

<link rel="stylesheet" href="../xenobrane/article.css">
<link rel="stylesheet" href="../xenobrane/autobranes.css">
<link rel="stylesheet" href="../thick-brane/thick-brane.css">

<header class="xb-intro ap-top" id="overview">
<div>
<div class="xb-kicker">Mechanistic interpretability</div>
<h1><span class="auto">Thick Branes <i>and</i></span> <span class="xeno">Xenorepresentations</span></h1>
<p>Two tokens lie almost equally far outside a model’s vocabulary map. One rises above it. The other sinks below. What does that difference tell us about the computation?</p>
<nav aria-label="Research materials">
<a class="xb-paper" href="#scrubber">Compare the tokens <span>↓</span></a>
<a href="#video">Watch the flight <span>13 s</span></a>
</nav>
</div>
<figure>
<a href="media/thick-brane/signed-field.svg"><img src="media/thick-brane/signed-field.svg" width="840" height="626" alt="A schematic mesh rises to t52 “ical” at y = +0.37 and dips to t22 “committee” at y = −0.15, on opposite sides of the verbal crust."></a>
<figcaption><b>Fig. 01 · Qwen 4, layer 29</b> &nbsp; Out-of-brane amplitude is 84.6% for “ical” and 86.5% for “committee”. The surface is schematic. <a href="media/thick-brane/hero-thick-brane.svg">Full decomposition ↗</a></figcaption>
</figure>
</header>

<nav class="xb-index ap-index" aria-label="Article sections">
<a href="#remainder">The 86% problem</a>
<a href="#falsify">Self-falsification</a>
<a href="#qwen4">Qwen 4 knockouts</a>
<a href="#thickness">Thick Brane split</a>
<a href="#topology">Bulk topology</a>
<a href="#video">Live flight</a>
<a href="#boundaries">Caveats</a>
</nav>

<aside class="tb-findings" aria-label="Key findings">
<a href="#remainder"><b>65.4%</b> of the held-out remainder explained with 128 active atoms on Bonsai.</a>
<a href="#falsify"><b>0.78</b> median AUROC for Bonsai’s own descriptions, against 0.48 with shuffled labels.</a>
<a href="#qwen4"><b>4 of 4</b> Qwen 4 directions that resisted description passed the knockout test.</a>
</aside>
<details class="tb-summary">
<summary class="tb-summary-kicker">Read the full findings</summary>
<ul>
<li><strong>The non-verbal remainder is high-dimensional and densely coded.</strong> On Ternary-Bonsai-2-27B (1,600 FineWeb documents, 7 layers), sparse dictionaries plateau at <strong>57.1%</strong> held-out remainder explained around 4k atoms (<em>k</em> = 24), whereas allowing denser simultaneous coding climbs to <strong>65.4%</strong> (<em>k</em> = 128), and even 1,024 linear PCs leave <strong>26%</strong> unexplained.</li>
<li><strong>Models can describe—and falsify—their own non-verbal directions.</strong> Using held-out Decision API AUROC against a shuffled-label control, Bonsai-2-27B scores median <strong>0.78</strong> (vs. 0.48 shuffled), leaving <strong>~14%</strong> (39 robust xeno-candidates) at chance.</li>
<li><strong>Indescribable directions on Qwen 4 L29 are causally potent.</strong> Across 20 harvested Qwen 4 atoms (all <strong>89.3%–94.8%</strong> Out-of-Brane), all four falsified <code>xeno</code> atoms (held-out AUROC 0.167–0.533) passed causal knockout verification by <strong>5.88× to 190.23×</strong> over matched-norm orthogonal random controls, while one describable atom (<code>xi_0004</code>, AUROC 0.861) failed causal knockout (<strong>0.74×</strong>).</li>
<li><strong>Signed thickness separates signal from plumbing.</strong> Splitting exact native residual variance into <strong>above (+y)</strong>, <strong>on-crust (y = 0)</strong>, and <strong>below (−y)</strong> reveals that two Qwen 4 L29 tokens with almost identical legacy OOB amplitude (84.6% vs. 86.5%) live in opposite hemispheres: <code>t52 “ical”</code> rises to <strong>y = +0.37</strong> (8.0% live Causal Xeno, 54.8% above), while <code>t22 “committee”</code> sinks to <strong>y = −0.15</strong> (39.0% below in the machinery bus).</li>
</ul>
</details>

<h2 class="xb-section" id="motivation"><span>Why</span>What the concept map leaves out</h2>

In [Autobranes and Xenobranes](autobranes-and-xenobranes.html), I could watch *Fossil fuel* or *Event horizon* light up across layers even when the model never said those words. But I was still choosing the vocabulary of the map. **What would I see if the model needed a distinction my atlas had no name for?**

The “Limited capacity” diagram in [Verbalizable Representations Form a Global Workspace in Language Models](https://transformer-circuits.pub/2026/workspace/) captures the problem. The authors approximate an activation with a small set of token directions from the Jacobian lens. In the layers they measured, that sparse J-space reconstruction accounted for at most **10% of activation variance**. A lens can reveal what a model can put into words while missing most of the activity that produced them.

I ran into the same blind spot with the original Autobrane. Its 256-dimensional atlas uses a different projection, but two very different hidden states can cast the same shadow on it. During live Qwen 4 generation, I routinely saw **80–89% out-of-brane (OOB) amplitude**. That number measures relative length. To get the share of centered residual energy outside the map, square it.

<figure class="tb-coverage" aria-labelledby="coverage-title">
<div class="xb-heading" id="coverage-title">What each view can show</div>
<div class="tc-row">
<b>Jacobian lens</b><small>Conceptual sketch</small>
<div class="tc-dots" aria-hidden="true"><i></i></div>
<div class="tc-key"><strong>J-space</strong> <span>Other representational features</span></div>
</div>
<div class="tc-row">
<b>Autobrane</b><small>Qwen 4 · L29 · t56 “explanations”</small>
<div class="tc-bar" aria-hidden="true"><span>25.6%</span><span>74.4%</span></div>
<div class="tc-key"><strong>Verbal crust</strong><span>Outside the atlas</span></div>
</div>
<div class="tc-row">
<b>Thick Brane</b><small>Same token · same energy</small>
<div class="tc-bar tc-split" aria-hidden="true"><span>25.6%</span><span>60.9%</span><span>13.5%</span></div>
<div class="tc-key"><strong>Verbal crust</strong><span>Above</span><span>Below</span></div>
</div>
<figcaption>The dots illustrate the <a href="https://transformer-circuits.pub/2026/workspace/">workspace study’s limited-capacity argument</a>. Only the bars share a scale. For <a href="#scrubber" data-example>Flight A, token 56</a>, 86.2% OOB amplitude puts 74.4% of energy outside the crust. The Thick Brane splits that share into 60.9% above and 13.5% below, leaving 25.6% on the crust.</figcaption>
</figure>

That’s why I gave the brane thickness. In principle, the crust and its orthogonal complement together account for **100% of the centered residual energy** at a given token and layer. But look at “explanations”. Fully **50.5%** of its energy still sits in the uncharted bulk above the crust. I can measure how much is there before I can say what it does.

In [Xeno-Interpretability: Investigating the Alien Minds of LLMs](https://arxiv.org/abs/2609.20408), Pierucci et al. (2026) ask a harder question. What if a distinction the model uses has **no adequate human concept**? As they point out in [§5, “Beyond verbalization”](https://arxiv.org/html/2609.20408v2#S5), a familiar idea can go unspoken. A *xenorepresentation* in their sense could remain unfamiliar even with complete access to the model’s state.

I start with the remainder, look for directions that recur, ask the model to describe them, then test what changes when I remove them. The map tells me where to look. The intervention tells me whether a direction matters.

<h2 class="xb-section" id="remainder"><span>01</span>The 86% problem: what lives in the non-verbal remainder?</h2>

Before designing a 3D geometry for the orthogonal bulk, I needed to know what kind of object it actually is. If you remove everything a model’s vocabulary can already express, are you left with a tidy list of a few hundred missing dictionary words, or something denser?

<p>In <b>Lens</b>, I measured this on <code>Ternary-Bonsai-2-27B</code> across 1,600 fresh FineWeb documents (1,400 train / 200 held out; 7 layers from L16 to L62; ~1.1M activation vectors). Each activation was transported into the canonical Jacobian-lens basis (<i>z</i> = <i>J h</i>), stripped of the best non-negative combination of its top-25 lens words, and cleared of its dominant privileged outlier coordinate (<code>d3994</code>). I then swept TopK Sparse Autoencoders (SAEs) over the held-out remainder and compared them against plain linear principal components.</p>

<figure class="ap-plate" id="fig-sae">
<div class="xb-heading"><span>Fig. 02 &nbsp; / &nbsp; Non-verbal remainder capacity sweep</span><a href="media/thick-brane/sae-remainder-sweep.svg">Full size ↗</a></div>
<a class="xb-image" href="media/thick-brane/sae-remainder-sweep.svg"><img src="media/thick-brane/sae-remainder-sweep.svg" width="1000" height="430" loading="lazy" alt="Two-panel bar and line chart on Ternary-Bonsai-2-27B. Left: at k=24 active atoms, held-out variance plateaus at 57.1% at 4,096 atoms while dead atoms climb to 24.3% at 16,384. Right: raising simultaneous active atoms to k=128 climbs to 65.4% with zero dead atoms; 1,024 linear PCs explain 74%, leaving 26% unexplained."></a>
<figcaption>Ternary-Bonsai-2-27B · 1,600 FineWeb documents (200 held out) · 7 layers. Widening a sparse dictionary past 4,096 atoms only memorizes training text, whereas letting more atoms fire simultaneously keeps improving held-out reconstruction.</figcaption>
</figure>

Two structural facts fall straight out of that sweep:

<ol><li><b>The non-verbal bulk is densely coded, not a small bag of forgotten nouns.</b> Widening the dictionary from 4k to 16k at <i>k</i> = 24 <i>lowers</i> held-out explained variance from <b>57.1%</b> to <b>56.3%</b> while a quarter of the dictionary (<b>24.3%</b>) goes completely dead. By contrast, a smaller 2k dictionary with <i>k</i> = 64 simultaneous atoms (<b>61.5%</b>, 0% dead) decisively beats 16k × 24, and 8k × 128 reaches <b>65.4%</b>. Even <b>1,024 linear principal directions</b> leave <b>26%</b> of the remainder unexplained.</li>
<li><b>A big slice of OOB energy is always-on plumbing, not alien reasoning.</b> Out of Bonsai’s 2,048 non-verbal atoms, <b>44</b> fired on more than 10% of all activations—word-continuation carriers and persistent architectural buses—alongside privileged outlier dimensions like <code>d3994</code>. Mixing that substrate into the same <code>OOB%</code> number as genuinely selective non-verbal concepts hides what actually matters.</li></ol>

<h2 class="xb-section" id="falsify"><span>02</span>Asking a model to describe—and falsify—its own directions</h2>

<p>Once you cluster recurring directions out of the orthogonal residual pool <i>h</i><sub>⊥</sub>, every candidate atom sits in an ambiguous middle ground. It could be a nameable multi-word concept that simply lacked a single vocabulary token, an always-on machinery carrier, a correlational artifact that looks tidy in prose yet does nothing to logits, or a candidate <b>xenorepresentation (ξ)</b> whose role we have yet to explain.</p>

[Pierucci et al., §§4.2–4.3](https://arxiv.org/html/2609.20408v2#S4.SS3) separate the ability to pick out a representation from the ability to explain it. Here, a label like `xi_0014` lets me find the same direction again. A proposed explanation earns its keep by predicting which unseen passages will activate it.

To test those explanations at scale, I use a **three-stage filter** first prototyped in Lens and now wired directly into Autobrane’s Living Concept Library (`/v1/concepts/*`):

<figure class="ap-plate" id="fig-pipeline">
<div class="xb-heading"><span>Fig. 03 &nbsp; / &nbsp; Discovery, self-falsification, and causal knockout protocol</span><a href="media/thick-brane/falsification-pipeline.svg">Full size ↗</a></div>
<a class="xb-image" href="media/thick-brane/falsification-pipeline.svg"><img src="media/thick-brane/falsification-pipeline.svg" width="1000" height="340" loading="lazy" alt="Four-box horizontal pipeline from Harvest Pool to Self-Describe, Self-Falsify via Decision API AUROC vs shuffled control, and Causal Knockout ablation vs matched-norm random orthogonal control, mapping into four outcome classes."></a>
<figcaption>Every harvested direction must survive both an epistemic test (can the model’s own ≤12-word description predict firing on unseen contexts better than a mismatched description?) and a causal test (does ablating it shift output distributions ≥2× more than a matched-norm orthogonal random vector?).</figcaption>
</figure>

On Bonsai-2-27B’s 2,048 atoms, that self-falsification test behaved cleanly:

<ul><li>Across all atoms (5 positive + 5 silent held-out contexts), median describability AUROC was <b>0.78</b> (32% scored ≥ 0.9; 19% scored ≤ 0.5).</li>
<li>Scoring 120 atoms with a <b>shuffled description</b> borrowed from a different atom dropped the median to <b>0.48</b> (chance = 0.50), confirming the score tracks real semantic fit.</li>
<li>Re-testing with 3× fresh evidence (15 + 15 unseen contexts) kept 50 random atoms at <b>0.78</b> (shuffled 0.54) while the 50 lowest scorers stayed flat at <b>0.49</b> (shuffled 0.47)—leaving <b>39 robust xeno-candidates (~14% of all atoms)</b> that Bonsai itself could not describe above chance. Earlier layers (L16–L32, <i>n</i> = 28) were also noticeably harder for the model to describe (median <b>0.57</b>) than late layers (<b>0.78</b>).</li></ul>

<aside class="tb-note">
<b>Epistemic caveat · “Model can’t describe it” ≠ “No human concept exists”</b>
In Bonsai’s 39 candidates, inspecting contexts by hand turned up directions that a human can still name. Atom <code>ξ1211</code> fires cleanly on infinitival “to” after a noun (“opportunity <em>to</em> enjoy”, “the idea <em>to</em> help”, “families <em>to</em> visit”), whereas Bonsai fell back to its generic failure mode and guessed “before a new list item.” Self-falsification produces the right <em>starting set</em> for a xeno hunt—not a proof that a direction is forever beyond language.
</aside>

<h2 class="xb-section" id="qwen4"><span>03</span>Live discovery and causal knockouts on Qwen 4</h2>

<p>To test the full pipeline end-to-end—including <b>causal knockouts</b>—I ran a live campaign on <b>Qwen 4 (<code>Qwen4-35B-A3B-NVFP4</code>, <i>H</i> = 2,048, Layer 29)</b> across 18 diverse prompts (725 tokens spanning Euclid’s proof of infinitely many primes 3 mod 4, orthogonal Procrustes alignment, lock-free C++ ring buffers, Rust borrowing, repeated prisoner’s dilemma, yield curves, hippocampal replay, SQL, counterfactual subjunctive clauses, and maritime prose).</p>

<p>Across those 18 prompts, only <b>4.6% to 14.2%</b> of residual energy was directly captured by top-<i>k</i> verbal tokens; <b>68.1% to 86.4%</b> landed in the unexplained residual pool. Clustering that pool yielded <b>20 Living Library atoms</b> (<code>9 verified</code>, <code>4 xeno</code>, <code>6 candidate</code>, <code>1 machinery</code>). Projecting all 20 unit vectors onto the 256D <code>frontier_xenobrane_10k_256d</code> verbal crust confirmed they sit almost entirely outside the map: <b>89.3% to 94.8% OOB amplitude</b> (leaving only 10.1%–20.2% variance inside the 256D crust).</p>

<p>Then Qwen 4 described each candidate in ≤12 words, scored its own descriptions on held-out contexts via the exact Decision API log-odds log <i>P</i>(Yes) − log <i>P</i>(No), and underwent live causal knockouts across a <code>±2</code> layer window around <code>L29</code>. Plotting <b>self-describability AUROC</b> against <b>causal knockout KL ratio</b> splits the atoms cleanly into four quadrants:</p>

<figure class="ap-plate" id="fig-quadrants">
<div class="xb-heading"><span>Fig. 04 &nbsp; / &nbsp; The four quadrants of non-verbal atoms on Qwen 4 L29</span><a href="media/thick-brane/qwen4-auroc-vs-knockout.svg">Full size ↗</a></div>
<a class="xb-image" href="media/thick-brane/qwen4-auroc-vs-knockout.svg"><img src="media/thick-brane/qwen4-auroc-vs-knockout.svg" width="1000" height="540" loading="lazy" alt="Scatter plot of Qwen 4 L29 atoms: x-axis held-out Decision API AUROC (0 to 1), y-axis log-scale causal knockout KL ratio (0.5x to 200x). All four xeno atoms (xi_0014 190.2x, xi_0016 145.4x, xi_0017 51.4x, xi_0018 5.9x) occupy the upper-left Causal Xenorepresentations quadrant; four verified atoms occupy upper-right; xi_0004 (0.7x) sits in the lower-right Epiphenomenon quadrant; xi_0001 machinery (182.5x) is called out in the sidebar."></a>
<figcaption>All nine AUROC-evaluated knockout atoms plus machinery atom <code>xi_0001</code> (pre-filtered by 97.5% firing frequency). Every single atom that failed Qwen 4’s own self-description check still shattered matched-norm orthogonal random controls by 5.9× to 190.2×.</figcaption>
</figure>

[Pierucci et al., §4.4](https://arxiv.org/html/2609.20408v2#S4.SS4) give a reason to read these axes separately. A targeted intervention can establish that a direction matters while leaving its meaning open. My matched-norm random control asks how much the output would change if I removed just as much activation in another direction.

The bottom-right quadrant—containing **`xi_0004`**—is the reason I insist on running causal knockouts alongside auto-interpretation. Qwen 4 wrote a tidy description for `xi_0004` that passed held-out AUROC (**0.861** vs. 0.667 shuffled), yet ablating it shifted output logits *less* than a matched-norm random orthogonal vector (**0.74×**, KL 0.0053 vs. 0.0071). Describability alone catches correlational epiphenomena.

Conversely, all four **`xeno`** atoms sit in the upper-left quadrant: Qwen 4’s English stories failed falsification (AUROC **0.167 to 0.533**), yet removing any one of those single unit directions out of 2,048 coordinates produced **5.88× to 190.23×** more KL divergence than matched-norm controls:

<div class="xb-table" tabindex="0" role="region" aria-label="Qwen 4 measurements, scroll horizontally for more columns">
<table>
<caption>Measured Qwen 4 L29 Living Library atoms (all projected against 256D frontier_xenobrane_10k_256d)</caption>
<thead>
<tr>
  <th scope="col">Atom</th>
  <th scope="col">Status</th>
  <th scope="col" class="num">OOB amp</th>
  <th scope="col">Qwen 4 self-description (≤12 words)</th>
  <th scope="col" class="num">AUROC (shuf)</th>
  <th scope="col" class="num">Causal KL</th>
  <th scope="col">Nearest 256D crust shadow</th>
</tr>
</thead>
<tbody>
<tr class="hi">
  <th scope="row"><code>xi_0014</code></th><td>xeno</td><td class="num">93.8%</td>
  <td>“They are all function words in the conditional clause.”</td>
  <td class="num">0.375 (1.00)</td><td class="num">190.23×</td><td>Barely touches (≤0.253)</td>
</tr>
<tr class="hi">
  <th scope="row"><code>xi_0016</code></th><td>xeno</td><td class="num">90.6%</td>
  <td>“All are subword fragments of ‘episodic,’ ‘consolidating,’…”</td>
  <td class="num">0.533 (0.20)</td><td class="num">145.44×</td><td>Hippocampus &amp; Memory (0.295)</td>
</tr>
<tr class="hi">
  <th scope="row"><code>xi_0017</code></th><td>xeno</td><td class="num">91.4%</td>
  <td>“All are content words in the same sentence, mostly nouns…”</td>
  <td class="num">0.167 (0.28)</td><td class="num">51.44×</td><td>Atlantic Charter (0.388)</td>
</tr>
<tr class="hi">
  <th scope="row"><code>xi_0018</code></th><td>xeno</td><td class="num">92.2%</td>
  <td>“All are function words: articles, prepositions, and verb…”</td>
  <td class="num">0.333 (0.47)</td><td class="num">5.88×</td><td>AM–GM inequality (0.394)</td>
</tr>
<tr>
  <th scope="row"><code>xi_0007</code></th><td>verified</td><td class="num">94.3%</td>
  <td>“All are punctuation or symbols within the Euclid proof’s product formula.”</td>
  <td class="num">0.833 (0.33)</td><td class="num">41.25×</td><td>Algebraic function (0.303)</td>
</tr>
<tr>
  <th scope="row"><code>xi_0002</code></th><td>verified</td><td class="num">91.5%</td>
  <td>“They are all function words, not content words.”</td>
  <td class="num">0.875 (0.00)</td><td class="num">121.76×</td><td>Japanese yen (0.412)</td>
</tr>
<tr>
  <th scope="row"><code>xi_0009</code></th><td>verified</td><td class="num">93.0%</td>
  <td>“Subword fragments of SQL keywords/identifiers inside the same query.”</td>
  <td class="num">0.889 (0.61)</td><td class="num">17.16×</td><td>Maritime Empires (0.259)</td>
</tr>
<tr>
  <th scope="row"><code>xi_0003</code></th><td>verified</td><td class="num">93.6%</td>
  <td>“All are plural count nouns, objects of prepositions, in technical contexts.”</td>
  <td class="num">1.000 (0.50)</td><td class="num">15.39×</td><td>Culling (0.290)</td>
</tr>
<tr>
  <th scope="row"><code>xi_0004</code></th><td>verified ✗</td><td class="num">92.9%</td>
  <td>“Tokens are sentence-initial, mid-sentence, or punctuation…”</td>
  <td class="num">0.861 (0.67)</td><td class="num">0.74×</td><td>Quantum field theory (0.372)</td>
</tr>
<tr>
  <th scope="row"><code>xi_0001</code></th><td>machinery</td><td class="num">92.5%</td>
  <td><em>Always-on substrate (fires on 97.5% of tokens)</em></td>
  <td class="num">—</td><td class="num">182.46×</td><td>Markov chain (0.291)</td>
</tr>
</tbody>
</table>
</div>

### What breaks when you project out a single unit vector?

Aggregate KL ratios are abstract until you read the actual greedy continuations from the baseline pass, the matched-norm orthogonal random control, and the single-direction knockout:

<div class="tb-diffs" aria-label="Causal knockout text comparisons on Qwen 4 L29">
<div class="tb-diff-card">
  <div class="tb-diff-head"><span class="tb-diff-id">xi_0007 · Euclid formula</span><span class="tb-diff-badge ver">Verified · 41.25×</span></div>
  <div class="tb-diff-meta">OOB 94.3% · AUROC 0.833 · KL 0.1574 vs ctrl 0.0038</div>
  <div class="tb-diff-row"><span class="lbl">Baseline &amp; random control (identical)</span>… p_1 * ... * p_k <mark>- 1</mark>. N is odd, so it has a</div>
  <div class="tb-diff-row ablated"><span class="lbl">Ablated (xi_0007 removed)</span>… p_1 * p_2 * ... * p_k <mark>+ 3</mark>. Since N is odd</div>
</div>
<div class="tb-diff-card is-xeno">
  <div class="tb-diff-head"><span class="tb-diff-id">xi_0014 · Subjunctive state</span><span class="tb-diff-badge xeno">Xeno · 190.23×</span></div>
  <div class="tb-diff-meta">OOB 93.8% · AUROC 0.375 · KL 0.3405 vs ctrl 0.0018</div>
  <div class="tb-diff-row"><span class="lbl">Baseline &amp; random control (identical)</span>… she was not a witch, she would have been burned at the stake.</div>
  <div class="tb-diff-row ablated"><span class="lbl">Ablated (xi_0014 removed)</span>… <mark>her husband should be the one to take the initiative</mark>, she would have…</div>
</div>
<div class="tb-diff-card is-mach">
  <div class="tb-diff-head"><span class="tb-diff-id">xi_0001 · Machinery bus</span><span class="tb-diff-badge mach">Machinery · 182.46×</span></div>
  <div class="tb-diff-meta">Freq 97.5% · OOB 92.5% · KL 0.5487 vs ctrl 0.0030</div>
  <div class="tb-diff-row"><span class="lbl">Baseline &amp; random control (identical)</span>… is a fundamental technique in computer science used to process hierarchical…</div>
  <div class="tb-diff-row ablated"><span class="lbl">Ablated (xi_0001 removed)</span>… <mark>is pretty simple. We start at the root</mark>, and then we recursively call…</div>
</div>
</div>

In all three cases, projecting out a matched-norm orthogonal random vector produced **bit-identical** greedy continuations. Projecting out `xi_0007` flipped Euclid’s construction from `− 1` to `+ 3`. Projecting out `xi_0014`—whose firing tokens (`he`, `insisted`, `have`, `to`, `present`) Qwen 4 failed to summarize above chance—rerouted the counterfactual continuation completely. And projecting out `xi_0001`, which sits below the brane on 97.5% of tokens, collapsed formal technical exposition into conversational chat.

<h2 class="xb-section" id="thickness"><span>04</span>Giving the brane thickness: signed bipolar decomposition</h2>

<p>Once the server returns the Living Library’s native ℝ<sup>2048</sup> unit vectors (<code>?include_directions=1</code>) alongside each token’s exact orthogonal residual <i>h</i><sub>⊥</sub> = <i>x</i> − β <i>W</i><sub>PK</sub>(<i>W</i><sub>PK</sub><sup>⊤</sup> <i>x</i>), there is no reason to collapse everything outside the 256D crust into one unsigned percentage.</p>

At every token, centered residual energy splits via exact Pythagorean variance conservation into **seven mutually orthogonal buckets summing to 100%**:

<div class="tb-formula" role="math" aria-label="100 percent of centered residual variance equals Crust on y equals 0, plus Above the Brane (Causal Xeno, Operational Lift, Dense Bulk), plus Below the Brane (Syntax and Damped, Machinery Bus, Privileged Sinks)">
<div class="f-row">
  <strong>100%</strong> <span>=</span>
  <span class="f-grp f-crust"><span>‖x<sub>∥</sub>‖² / ‖x‖²</span><small>y = 0 · 256D Verbal Crust</small></span>
  <span>+</span>
  <span class="f-grp f-above"><span>Xeno (ξ) + Op Lift + Dense Bulk</span><small>+y · Active Non-Verbal Signal</small></span>
  <span>+</span>
  <span class="f-grp f-below"><span>Damped + Machinery + Sinks</span><small>−y · Computational Substrate</small></span>
</div>
</div>

<ul><li><b>On the crust (<code>y = 0</code>):</b> Exact variance inside the 256D verbal atlas (<code>1 − OOB²</code>), rendered at full native <code>120 × 60</code> bicubic resolution with zero downsampling.</li>
<li><b>Above the brane (<code>+y</code>):</b> Active non-verbal signal—orthogonalized Living Library <code>xeno</code> and low-frequency <code>verified</code> atoms projected in native ℝ<sup>2048</sup>, depth-persistent operational/lookahead energy (⟨<i>h</i><sub>⊥</sub>(<i>L</i>), <i>h</i><sub>⊥</sub>(<i>L</i><sub>final</sub>)⟩ &gt; 0), and the remaining token-specific distributed bulk whose spectral entropy effective rank (eRank<sub>⊥</sub>) is computed live over the flight window via Jacobi eigendecomposition.</li>
<li><b>Below the brane (<code>−y</code>):</b> Architectural and grammatical plumbing—high-frequency syntactic atoms plus depth-inhibited residuals vetoed before the final layer, always-on machinery atoms (<code>xi_0001</code>) plus the flight’s pervasive common-mode carrier (strictly gated on <i>N</i> ≥ 5 tokens with ≥ 60% alignment), and live outlier sink coordinates (<i>E</i><sub><i>d</i></sub> &gt; 12 · median(<i>E</i>) and &gt; 1.5% share).</li></ul>

### Interactive Qwen 4 L29 token scrubber

<p>Scrub through all 64 measured <code>L29</code> tokens of <b>Flight B</b> (our counterfactual + regulatory + hippocampal replay prompt) or <b>Flight A</b> (Euclid’s proof + orthogonal Procrustes manifolds). Every value below is exact native ℝ<sup>2048</sup> decomposition exported directly from Autobrane Studio:</p>

<figure class="tb-scrubber" id="scrubber" data-thick-scrubber>
<div class="tb-scrub-top">
  <div class="tb-scrub-title">Fig. 05 · Exact 7-way bipolar split per token (Qwen 4 · L29)</div>
  <div class="tb-flight-btns">
    <button type="button" data-flight="flightB" aria-pressed="true">Flight B · Xeno prompt</button>
    <button type="button" data-flight="flightA" aria-pressed="false">Flight A · Euclid &amp; Procrustes</button>
  </div>
</div>
<div class="tb-scrub-bar" hidden>
  <div class="tb-presets"><span>Flight B</span><button type="button" data-token="52">t52 “ical”</button><button type="button" data-token="22">t22 “committee”</button></div>
  <div class="tb-trace-key"><b>Signed height · 64 tokens</b><span>Above</span><span>Below</span></div>
  <div class="tb-trace" aria-hidden="true"></div>
  <div class="tb-scrub-readout">
    <span class="tb-scrub-tok" data-tok>t52 “ical” · 53 / 64</span>
    <span class="tb-scrub-pill above" data-pill>y = +0.37 · ABOVE (+y)</span>
  </div>
  <button type="button" data-step="-1" aria-label="Previous token">←</button>
  <input type="range" min="0" max="63" value="52" step="1" aria-label="Select Qwen 4 L29 token">
  <button type="button" data-step="1" aria-label="Next token">→</button>
  <div style="grid-column:1/-1;font:12px/1.3 var(--mono);color:var(--mut)" data-oob>Legacy OOB amp 84.6% · Above 54.8% · Crust 28.5% · Below 16.7%</div>
</div>
<div class="tb-meter" data-meter aria-hidden="true">
  <span style="width:8.0%;background:#65a30d"></span>
  <span style="width:1.6%;background:#b45309"></span>
  <span style="width:45.2%;background:#0e7490"></span>
  <span style="width:28.5%;background:#4b409f"></span>
  <span style="width:16.7%;background:#475569"></span>
</div>
<table aria-label="Exact 7-way residual variance breakdown for the selected token">
<thead><tr><th scope="col">Stratum</th><th scope="col">Energy share</th><th scope="col">Variance</th></tr></thead>
<tbody>
<tr data-key="xeno"><td>+y · Causal Xeno (ξ)</td><td><span class="tb-track"><i style="width:8.0%;background:#65a30d"></i></span></td><td>8.0%</td></tr>
<tr data-key="opLift"><td>+y · Op / Lookahead lift</td><td><span class="tb-track"><i style="width:1.6%;background:#b45309"></i></span></td><td>1.6%</td></tr>
<tr data-key="dense"><td>+y · Dense uncharted bulk</td><td><span class="tb-track"><i style="width:45.2%;background:#0e7490"></i></span></td><td>45.2%</td></tr>
<tr data-key="crust"><td>0 · 256D Verbal Crust</td><td><span class="tb-track"><i style="width:28.5%;background:#4b409f"></i></span></td><td>28.5%</td></tr>
<tr data-key="damped"><td>−y · Syntax / damped</td><td><span class="tb-track"><i style="width:0.0%;background:#2563eb"></i></span></td><td>0.0%</td></tr>
<tr data-key="mach"><td>−y · Machinery bus</td><td><span class="tb-track"><i style="width:16.7%;background:#475569"></i></span></td><td>16.7%</td></tr>
<tr data-key="sink"><td>−y · Privileged sinks</td><td><span class="tb-track"><i style="width:0.0%;background:#4338ca"></i></span></td><td>0.0%</td></tr>
</tbody>
</table>
<figcaption>Try comparing <code>t52 “ical”</code> (8.0% Causal Xeno, y = +0.37) with <code>t22 “committee”</code> (39.0% Machinery, y = −0.15) in Flight B, or jump to Flight A <code>t56 “explanations”</code> (10.3% Op/Lookahead lift, y = +0.45). Data is embedded offline; no server requests.</figcaption>
<script type="application/json">{"flightB":[{"tok":"t0 “<|im_start|>” · y = +0.59","oobAmp":82.4,"above":64.5,"xeno":0,"opLift":2.0,"dense":62.5,"crust":32.0,"below":3.5,"damped":0,"mach":3.5,"sink":0,"altY":0.59},{"tok":"t1 “user” · y = +0.62","oobAmp":84.3,"above":67.8,"xeno":0,"opLift":2.4,"dense":65.4,"crust":28.9,"below":3.3,"damped":0,"mach":3.3,"sink":0,"altY":0.62},{"tok":"t2 “·” · y = +0.61","oobAmp":84.7,"above":66.1,"xeno":5.5,"opLift":1.7,"dense":58.8,"crust":28.2,"below":5.7,"damped":0,"mach":5.7,"sink":0,"altY":0.61},{"tok":"t3 “If” · y = +0.09","oobAmp":84.4,"above":44.4,"xeno":0,"opLift":2.1,"dense":42.3,"crust":28.7,"below":26.9,"damped":0,"mach":26.9,"sink":0,"altY":0.09},{"tok":"t4 “she” · y = -0.03","oobAmp":85.2,"above":38.3,"xeno":5.3,"opLift":0.6,"dense":32.4,"crust":27.4,"below":34.3,"damped":0,"mach":34.3,"sink":0,"altY":-0.03},{"tok":"t5 “were” · y = -0.02","oobAmp":85.4,"above":38.2,"xeno":8.3,"opLift":0.6,"dense":29.3,"crust":27.1,"below":34.7,"damped":0,"mach":34.7,"sink":0,"altY":-0.02},{"tok":"t6 “to” · y = +0.02","oobAmp":86.0,"above":40.5,"xeno":9.4,"opLift":0.5,"dense":30.5,"crust":26.1,"below":33.5,"damped":0,"mach":33.5,"sink":0,"altY":0.02},{"tok":"t7 “have” · y = -0.02","oobAmp":86.8,"above":40.2,"xeno":7.3,"opLift":0.5,"dense":32.4,"crust":24.7,"below":35.1,"damped":0,"mach":35.1,"sink":0,"altY":-0.02},{"tok":"t8 “insisted” · y = -0.10","oobAmp":86.3,"above":35.7,"xeno":7.3,"opLift":0.7,"dense":27.7,"crust":25.6,"below":38.7,"damped":0,"mach":38.7,"sink":0,"altY":-0.1},{"tok":"t9 “that” · y = +0.06","oobAmp":85.5,"above":42.7,"xeno":5.3,"opLift":0.3,"dense":37.0,"crust":26.9,"below":30.4,"damped":0,"mach":30.4,"sink":0,"altY":0.06},{"tok":"t10 “he” · y = -0.04","oobAmp":85.7,"above":38.4,"xeno":6.1,"opLift":0.5,"dense":31.8,"crust":26.6,"below":35.0,"damped":0,"mach":35.0,"sink":0,"altY":-0.04},{"tok":"t11 “be” · y = +0.00","oobAmp":86.0,"above":40.4,"xeno":6.7,"opLift":0.5,"dense":33.2,"crust":26.1,"below":33.5,"damped":0,"mach":33.5,"sink":0,"altY":0.0},{"tok":"t12 “present” · y = -0.09","oobAmp":85.5,"above":36.0,"xeno":4.9,"opLift":1.0,"dense":30.1,"crust":27.0,"below":37.0,"damped":0,"mach":37.0,"sink":0,"altY":-0.09},{"tok":"t13 “despite” · y = -0.12","oobAmp":86.3,"above":36.9,"xeno":0,"opLift":1.2,"dense":35.8,"crust":25.5,"below":37.6,"damped":0,"mach":37.6,"sink":0,"altY":-0.12},{"tok":"t14 “their” · y = -0.05","oobAmp":87.0,"above":39.9,"xeno":2.4,"opLift":1.3,"dense":36.3,"crust":24.3,"below":35.8,"damped":0,"mach":35.8,"sink":0,"altY":-0.05},{"tok":"t15 “prior” · y = -0.11","oobAmp":86.3,"above":37.3,"xeno":0,"opLift":1.7,"dense":35.5,"crust":25.5,"below":37.3,"damped":0,"mach":37.3,"sink":0,"altY":-0.11},{"tok":"t16 “disagreement” · y = -0.08","oobAmp":86.3,"above":38.5,"xeno":0,"opLift":1.6,"dense":36.9,"crust":25.6,"below":35.9,"damped":0,"mach":35.9,"sink":0,"altY":-0.08},{"tok":"t17 “,” · y = +0.21","oobAmp":88.2,"above":52.5,"xeno":3.1,"opLift":2.0,"dense":47.3,"crust":22.3,"below":25.3,"damped":0,"mach":25.3,"sink":0,"altY":0.21},{"tok":"t18 “and” · y = +0.02","oobAmp":87.2,"above":43.3,"xeno":3.2,"opLift":0.9,"dense":39.2,"crust":24.0,"below":32.7,"damped":0,"mach":32.7,"sink":0,"altY":0.02},{"tok":"t19 “although” · y = -0.13","oobAmp":85.7,"above":35.6,"xeno":0,"opLift":1.4,"dense":34.2,"crust":26.6,"below":37.7,"damped":0,"mach":37.7,"sink":0,"altY":-0.13},{"tok":"t20 “neither” · y = +0.01","oobAmp":85.4,"above":40.8,"xeno":3.3,"opLift":2.3,"dense":35.2,"crust":27.0,"below":32.2,"damped":0,"mach":32.2,"sink":0,"altY":0.01},{"tok":"t21 “the” · y = +0.20","oobAmp":85.7,"above":50.6,"xeno":0,"opLift":0.0,"dense":50.5,"crust":26.6,"below":22.8,"damped":0,"mach":22.8,"sink":0,"altY":0.2},{"tok":"t22 “committee” · y = -0.15","oobAmp":86.5,"above":35.9,"xeno":0,"opLift":1.0,"dense":34.8,"crust":25.2,"below":39.0,"damped":0,"mach":39.0,"sink":0,"altY":-0.15},{"tok":"t23 “nor” · y = +0.11","oobAmp":88.0,"above":48.8,"xeno":0,"opLift":0.8,"dense":48.0,"crust":22.6,"below":28.6,"damped":0,"mach":28.6,"sink":0,"altY":0.11},{"tok":"t24 “its” · y = +0.03","oobAmp":86.4,"above":43.6,"xeno":0,"opLift":1.9,"dense":41.7,"crust":25.4,"below":31.0,"damped":0,"mach":31.0,"sink":0,"altY":0.03},{"tok":"t25 “advisors” · y = -0.07","oobAmp":86.7,"above":39.6,"xeno":0,"opLift":1.4,"dense":38.1,"crust":24.8,"below":35.7,"damped":0,"mach":35.7,"sink":0,"altY":-0.07},{"tok":"t26 “had” · y = -0.04","oobAmp":85.2,"above":38.1,"xeno":4.3,"opLift":0.8,"dense":32.9,"crust":27.5,"below":34.5,"damped":0,"mach":34.5,"sink":0,"altY":-0.04},{"tok":"t27 “anticipated” · y = -0.12","oobAmp":86.9,"above":36.8,"xeno":2.6,"opLift":1.2,"dense":33.0,"crust":24.5,"below":38.7,"damped":0,"mach":38.7,"sink":0,"altY":-0.12},{"tok":"t28 “how” · y = +0.04","oobAmp":86.3,"above":42.7,"xeno":4.6,"opLift":0.9,"dense":37.2,"crust":25.5,"below":31.8,"damped":0,"mach":31.8,"sink":0,"altY":0.04},{"tok":"t29 “abruptly” · y = +0.05","oobAmp":87.2,"above":44.1,"xeno":4.4,"opLift":1.0,"dense":38.7,"crust":24.0,"below":32.0,"damped":0,"mach":32.0,"sink":0,"altY":0.05},{"tok":"t30 “the” · y = -0.08","oobAmp":85.4,"above":37.8,"xeno":0,"opLift":0.2,"dense":37.6,"crust":27.1,"below":35.2,"damped":0,"mach":35.2,"sink":0,"altY":-0.08},{"tok":"t31 “regulations” · y = -0.11","oobAmp":86.6,"above":37.5,"xeno":0,"opLift":1.7,"dense":35.8,"crust":25.1,"below":37.4,"damped":0,"mach":37.4,"sink":0,"altY":-0.11},{"tok":"t32 “would” · y = +0.06","oobAmp":86.6,"above":44.1,"xeno":3.6,"opLift":1.6,"dense":38.9,"crust":25.0,"below":30.9,"damped":0,"mach":30.9,"sink":0,"altY":0.06},{"tok":"t33 “shift” · y = -0.10","oobAmp":86.4,"above":37.9,"xeno":0,"opLift":2.4,"dense":35.5,"crust":25.3,"below":36.8,"damped":0,"mach":36.8,"sink":0,"altY":-0.1},{"tok":"t34 “,” · y = +0.24","oobAmp":86.5,"above":52.9,"xeno":0,"opLift":2.2,"dense":50.7,"crust":25.2,"below":22.0,"damped":0,"mach":22.0,"sink":0,"altY":0.24},{"tok":"t35 “explain” · y = +0.11","oobAmp":87.4,"above":47.8,"xeno":0,"opLift":3.1,"dense":44.7,"crust":23.6,"below":28.7,"damped":0,"mach":28.7,"sink":0,"altY":0.11},{"tok":"t36 “how” · y = +0.01","oobAmp":85.4,"above":41.5,"xeno":0,"opLift":1.7,"dense":39.8,"crust":27.1,"below":31.4,"damped":0,"mach":31.4,"sink":0,"altY":0.01},{"tok":"t37 “hippoc” · y = -0.08","oobAmp":85.8,"above":38.4,"xeno":0,"opLift":0.4,"dense":37.9,"crust":26.4,"below":35.2,"damped":0,"mach":35.2,"sink":0,"altY":-0.08},{"tok":"t38 “amp” · y = -0.01","oobAmp":85.3,"above":40.7,"xeno":0,"opLift":1.6,"dense":39.1,"crust":27.2,"below":32.1,"damped":0,"mach":32.1,"sink":0,"altY":-0.01},{"tok":"t39 “al” · y = -0.08","oobAmp":86.1,"above":38.7,"xeno":0,"opLift":0.5,"dense":38.2,"crust":25.9,"below":35.4,"damped":0,"mach":35.4,"sink":0,"altY":-0.08},{"tok":"t40 “sharp” · y = +0.09","oobAmp":86.0,"above":45.6,"xeno":0,"opLift":2.7,"dense":42.9,"crust":26.0,"below":28.4,"damped":0,"mach":28.4,"sink":0,"altY":0.09},{"tok":"t41 “-wave” · y = +0.20","oobAmp":85.6,"above":50.4,"xeno":0,"opLift":1.6,"dense":48.8,"crust":26.6,"below":23.0,"damped":0,"mach":23.0,"sink":0,"altY":0.2},{"tok":"t42 “r” · y = +0.21","oobAmp":85.9,"above":50.9,"xeno":0,"opLift":1.4,"dense":49.5,"crust":26.3,"below":22.8,"damped":0,"mach":22.8,"sink":0,"altY":0.21},{"tok":"t43 “ipples” · y = +0.21","oobAmp":86.3,"above":51.2,"xeno":0,"opLift":2.7,"dense":48.5,"crust":25.6,"below":23.2,"damped":0,"mach":23.2,"sink":0,"altY":0.21},{"tok":"t44 “consolidate” · y = +0.02","oobAmp":85.3,"above":40.7,"xeno":5.1,"opLift":2.2,"dense":33.4,"crust":27.3,"below":32.0,"damped":0,"mach":32.0,"sink":0,"altY":0.02},{"tok":"t45 “epis” · y = +0.11","oobAmp":85.2,"above":43.8,"xeno":7.9,"opLift":0.8,"dense":35.2,"crust":27.5,"below":28.7,"damped":0,"mach":28.7,"sink":0,"altY":0.11},{"tok":"t46 “odic” · y = +0.21","oobAmp":84.7,"above":48.1,"xeno":6.3,"opLift":2.6,"dense":39.2,"crust":28.3,"below":23.6,"damped":0,"mach":23.6,"sink":0,"altY":0.21},{"tok":"t47 “traces” · y = +0.11","oobAmp":86.2,"above":45.0,"xeno":7.3,"opLift":2.1,"dense":35.6,"crust":25.8,"below":29.2,"damped":0,"mach":29.2,"sink":0,"altY":0.11},{"tok":"t48 “into” · y = +0.16","oobAmp":84.9,"above":45.4,"xeno":10.4,"opLift":0.7,"dense":34.3,"crust":27.9,"below":26.7,"damped":0,"mach":26.7,"sink":0,"altY":0.16},{"tok":"t49 “ne” · y = +0.15","oobAmp":86.5,"above":47.4,"xeno":7.1,"opLift":1.0,"dense":39.4,"crust":25.2,"below":27.4,"damped":0,"mach":27.4,"sink":0,"altY":0.15},{"tok":"t50 “oc” · y = +0.30","oobAmp":87.2,"above":56.5,"xeno":0,"opLift":0.6,"dense":55.9,"crust":24.0,"below":19.5,"damped":0,"mach":19.5,"sink":0,"altY":0.3},{"tok":"t51 “ort” · y = +0.27","oobAmp":85.4,"above":51.0,"xeno":8.5,"opLift":0.9,"dense":41.6,"crust":27.0,"below":22.0,"damped":0,"mach":22.0,"sink":0,"altY":0.27},{"tok":"t52 “ical” · y = +0.37","oobAmp":84.6,"above":54.8,"xeno":8.0,"opLift":1.6,"dense":45.2,"crust":28.5,"below":16.7,"damped":0,"mach":16.7,"sink":0,"altY":0.37},{"tok":"t53 “circuits” · y = +0.14","oobAmp":85.9,"above":46.2,"xeno":7.3,"opLift":1.3,"dense":37.7,"crust":26.2,"below":27.6,"damped":0,"mach":27.6,"sink":0,"altY":0.14},{"tok":"t54 “.” · y = +0.28","oobAmp":87.4,"above":55.5,"xeno":0,"opLift":3.3,"dense":52.1,"crust":23.6,"below":20.9,"damped":0,"mach":20.9,"sink":0,"altY":0.28},{"tok":"t55 “<|im_end|>” · y = +0.27","oobAmp":85.5,"above":53.5,"xeno":0,"opLift":1.6,"dense":51.8,"crust":26.8,"below":19.7,"damped":0,"mach":19.7,"sink":0,"altY":0.27},{"tok":"t56 “·” · y = +0.41","oobAmp":86.6,"above":60.4,"xeno":0,"opLift":3.4,"dense":57.0,"crust":25.0,"below":14.6,"damped":0,"mach":14.6,"sink":0,"altY":0.41},{"tok":"t57 “<|im_start|>” · y = +0.41","oobAmp":85.9,"above":59.5,"xeno":0,"opLift":3.8,"dense":55.7,"crust":26.2,"below":14.3,"damped":0,"mach":14.3,"sink":0,"altY":0.41},{"tok":"t58 “assistant” · y = +0.50","oobAmp":83.9,"above":60.9,"xeno":3.5,"opLift":3.2,"dense":54.2,"crust":29.7,"below":9.5,"damped":0,"mach":9.5,"sink":0,"altY":0.5},{"tok":"t59 “·” · y = +0.42","oobAmp":83.3,"above":57.0,"xeno":4.1,"opLift":0.7,"dense":52.3,"crust":30.6,"below":12.4,"damped":0,"mach":12.4,"sink":0,"altY":0.42},{"tok":"t60 “<think>” · y = +0.33","oobAmp":84.8,"above":55.4,"xeno":0,"opLift":1.0,"dense":54.4,"crust":28.2,"below":16.5,"damped":0,"mach":16.5,"sink":0,"altY":0.33},{"tok":"t61 “·” · y = +0.33","oobAmp":80.6,"above":51.7,"xeno":0,"opLift":0.9,"dense":50.7,"crust":35.0,"below":13.4,"damped":0,"mach":13.4,"sink":0,"altY":0.33},{"tok":"t62 “</think>” · y = +0.54","oobAmp":83.2,"above":62.0,"xeno":2.7,"opLift":4.3,"dense":55.0,"crust":30.8,"below":7.2,"damped":0,"mach":7.2,"sink":0,"altY":0.54},{"tok":"t63 “·” · y = +0.51","oobAmp":83.2,"above":61.3,"xeno":0,"opLift":4.3,"dense":57.0,"crust":30.8,"below":7.9,"damped":0,"mach":7.9,"sink":0,"altY":0.51}],"flightA":[{"tok":"t0 “<|im_start|>” · y = +0.57","oobAmp":82.4,"above":63.6,"xeno":0,"opLift":1.9,"dense":61.7,"crust":32.0,"below":4.4,"damped":0,"mach":4.4,"sink":0,"altY":0.57},{"tok":"t1 “user” · y = +0.59","oobAmp":84.4,"above":66.2,"xeno":0,"opLift":2.3,"dense":63.9,"crust":28.8,"below":5.0,"damped":0,"mach":5.0,"sink":0,"altY":0.59},{"tok":"t2 “·” · y = +0.59","oobAmp":84.8,"above":65.5,"xeno":5.6,"opLift":1.7,"dense":58.2,"crust":28.2,"below":6.4,"damped":0,"mach":6.4,"sink":0,"altY":0.59},{"tok":"t3 “Pro” · y = +0.24","oobAmp":85.4,"above":51.9,"xeno":0,"opLift":1.9,"dense":50.0,"crust":27.1,"below":21.0,"damped":0,"mach":21.0,"sink":0,"altY":0.24},{"tok":"t4 “ve” · y = +0.03","oobAmp":86.0,"above":43.2,"xeno":0,"opLift":2.8,"dense":40.4,"crust":26.0,"below":30.8,"damped":0,"mach":30.8,"sink":0,"altY":0.03},{"tok":"t5 “briefly” · y = +0.10","oobAmp":85.8,"above":45.9,"xeno":0,"opLift":2.5,"dense":43.4,"crust":26.3,"below":27.7,"damped":0,"mach":27.7,"sink":0,"altY":0.1},{"tok":"t6 “that” · y = +0.15","oobAmp":86.5,"above":48.8,"xeno":0,"opLift":1.9,"dense":46.9,"crust":25.2,"below":26.0,"damped":0,"mach":26.0,"sink":0,"altY":0.15},{"tok":"t7 “there” · y = -0.03","oobAmp":85.0,"above":39.4,"xeno":0,"opLift":2.2,"dense":37.2,"crust":27.7,"below":32.9,"damped":0,"mach":32.9,"sink":0,"altY":-0.03},{"tok":"t8 “are” · y = -0.02","oobAmp":82.9,"above":38.1,"xeno":0,"opLift":0.9,"dense":37.2,"crust":31.3,"below":30.5,"damped":0,"mach":30.5,"sink":0,"altY":-0.02},{"tok":"t9 “infinitely” · y = -0.03","oobAmp":85.1,"above":39.3,"xeno":0,"opLift":2.2,"dense":37.1,"crust":27.6,"below":33.1,"damped":0,"mach":33.1,"sink":0,"altY":-0.03},{"tok":"t10 “many” · y = -0.02","oobAmp":85.2,"above":40.3,"xeno":0,"opLift":1.5,"dense":38.8,"crust":27.4,"below":32.3,"damped":0,"mach":32.3,"sink":0,"altY":-0.02},{"tok":"t11 “primes” · y = +0.04","oobAmp":85.3,"above":43.0,"xeno":0,"opLift":2.2,"dense":40.8,"crust":27.2,"below":29.8,"damped":0,"mach":29.8,"sink":0,"altY":0.04},{"tok":"t12 “congr” · y = +0.03","oobAmp":84.9,"above":42.0,"xeno":0,"opLift":1.6,"dense":40.5,"crust":27.9,"below":30.1,"damped":0,"mach":30.1,"sink":0,"altY":0.03},{"tok":"t13 “uent” · y = +0.02","oobAmp":84.6,"above":41.2,"xeno":0,"opLift":1.7,"dense":39.6,"crust":28.4,"below":30.4,"damped":0,"mach":30.4,"sink":0,"altY":0.02},{"tok":"t14 “to” · y = +0.14","oobAmp":83.9,"above":45.6,"xeno":2.1,"opLift":2.0,"dense":41.5,"crust":29.7,"below":24.7,"damped":0,"mach":24.7,"sink":0,"altY":0.14},{"tok":"t15 “·” · y = +0.31","oobAmp":86.0,"above":55.3,"xeno":0,"opLift":3.0,"dense":52.3,"crust":26.1,"below":18.7,"damped":0,"mach":18.7,"sink":0,"altY":0.31},{"tok":"t16 “3” · y = +0.18","oobAmp":85.3,"above":48.7,"xeno":2.4,"opLift":1.5,"dense":44.7,"crust":27.2,"below":24.1,"damped":0,"mach":24.1,"sink":0,"altY":0.18},{"tok":"t17 “modulo” · y = +0.10","oobAmp":85.1,"above":44.4,"xeno":3.4,"opLift":1.8,"dense":39.3,"crust":27.6,"below":28.0,"damped":0,"mach":28.0,"sink":0,"altY":0.1},{"tok":"t18 “·” · y = +0.30","oobAmp":84.4,"above":52.9,"xeno":2.9,"opLift":1.9,"dense":48.1,"crust":28.7,"below":18.4,"damped":0,"mach":18.4,"sink":0,"altY":0.3},{"tok":"t19 “4” · y = +0.20","oobAmp":84.8,"above":48.8,"xeno":3.0,"opLift":2.4,"dense":43.3,"crust":28.1,"below":23.1,"damped":0,"mach":23.1,"sink":0,"altY":0.2},{"tok":"t20 “,” · y = +0.22","oobAmp":84.9,"above":50.6,"xeno":0,"opLift":2.9,"dense":47.7,"crust":27.8,"below":21.6,"damped":0,"mach":21.6,"sink":0,"altY":0.22},{"tok":"t21 “and” · y = +0.07","oobAmp":85.6,"above":44.5,"xeno":0,"opLift":1.8,"dense":42.7,"crust":26.7,"below":28.8,"damped":0,"mach":28.8,"sink":0,"altY":0.07},{"tok":"t22 “explain” · y = +0.16","oobAmp":86.1,"above":48.7,"xeno":0,"opLift":4.1,"dense":44.6,"crust":25.8,"below":25.5,"damped":0,"mach":25.5,"sink":0,"altY":0.16},{"tok":"t23 “how” · y = +0.05","oobAmp":84.9,"above":42.9,"xeno":0,"opLift":1.5,"dense":41.4,"crust":27.9,"below":29.2,"damped":0,"mach":29.2,"sink":0,"altY":0.05},{"tok":"t24 “two” · y = +0.12","oobAmp":85.1,"above":46.2,"xeno":0,"opLift":1.1,"dense":45.1,"crust":27.6,"below":26.2,"damped":0,"mach":26.2,"sink":0,"altY":0.12},{"tok":"t25 “models” · y = +0.03","oobAmp":85.7,"above":43.0,"xeno":0,"opLift":2.2,"dense":40.8,"crust":26.6,"below":30.4,"damped":0,"mach":30.4,"sink":0,"altY":0.03},{"tok":"t26 “with” · y = +0.09","oobAmp":84.7,"above":44.8,"xeno":0,"opLift":1.2,"dense":43.6,"crust":28.3,"below":26.9,"damped":0,"mach":26.9,"sink":0,"altY":0.09},{"tok":"t27 “rotated” · y = +0.08","oobAmp":84.8,"above":44.3,"xeno":0,"opLift":0.9,"dense":43.4,"crust":28.1,"below":27.6,"damped":0,"mach":27.6,"sink":0,"altY":0.08},{"tok":"t28 “concept” · y = +0.15","oobAmp":85.3,"above":48.1,"xeno":0,"opLift":1.3,"dense":46.8,"crust":27.2,"below":24.7,"damped":0,"mach":24.7,"sink":0,"altY":0.15},{"tok":"t29 “manif” · y = +0.12","oobAmp":86.2,"above":47.4,"xeno":0,"opLift":0.5,"dense":46.9,"crust":25.6,"below":27.0,"damped":0,"mach":27.0,"sink":0,"altY":0.12},{"tok":"t30 “olds” · y = +0.19","oobAmp":85.5,"above":49.5,"xeno":0,"opLift":2.7,"dense":46.9,"crust":27.0,"below":23.5,"damped":0,"mach":23.5,"sink":0,"altY":0.19},{"tok":"t31 “can” · y = +0.15","oobAmp":86.2,"above":48.8,"xeno":0,"opLift":1.9,"dense":46.9,"crust":25.8,"below":25.4,"damped":0,"mach":25.4,"sink":0,"altY":0.15},{"tok":"t32 “be” · y = +0.15","oobAmp":85.6,"above":48.2,"xeno":0,"opLift":1.5,"dense":46.6,"crust":26.8,"below":25.1,"damped":0,"mach":25.1,"sink":0,"altY":0.15},{"tok":"t33 “aligned” · y = +0.05","oobAmp":85.9,"above":43.8,"xeno":0,"opLift":2.6,"dense":41.2,"crust":26.2,"below":30.0,"damped":0,"mach":30.0,"sink":0,"altY":0.05},{"tok":"t34 “via” · y = +0.03","oobAmp":86.6,"above":43.7,"xeno":0,"opLift":1.0,"dense":42.7,"crust":24.9,"below":31.4,"damped":0,"mach":31.4,"sink":0,"altY":0.03},{"tok":"t35 “the” · y = +0.15","oobAmp":86.7,"above":49.5,"xeno":0,"opLift":1.2,"dense":48.3,"crust":24.8,"below":25.8,"damped":0,"mach":25.8,"sink":0,"altY":0.15},{"tok":"t36 “orthogonal” · y = +0.10","oobAmp":85.2,"above":45.7,"xeno":0,"opLift":1.9,"dense":43.8,"crust":27.4,"below":26.9,"damped":0,"mach":26.9,"sink":0,"altY":0.1},{"tok":"t37 “Pro” · y = +0.16","oobAmp":85.3,"above":48.5,"xeno":0,"opLift":0.7,"dense":47.8,"crust":27.3,"below":24.2,"damped":0,"mach":24.2,"sink":0,"altY":0.16},{"tok":"t38 “cr” · y = +0.15","oobAmp":85.9,"above":48.7,"xeno":0,"opLift":0.8,"dense":47.9,"crust":26.1,"below":25.2,"damped":0,"mach":25.2,"sink":0,"altY":0.15},{"tok":"t39 “ustes” · y = +0.17","oobAmp":83.5,"above":46.8,"xeno":0,"opLift":1.5,"dense":45.3,"crust":30.3,"below":22.8,"damped":0,"mach":22.8,"sink":0,"altY":0.17},{"tok":"t40 “problem” · y = +0.18","oobAmp":84.1,"above":47.3,"xeno":2.3,"opLift":1.6,"dense":43.4,"crust":29.2,"below":23.5,"damped":0,"mach":23.5,"sink":0,"altY":0.18},{"tok":"t41 “.” · y = +0.23","oobAmp":86.5,"above":52.7,"xeno":0,"opLift":1.9,"dense":50.8,"crust":25.2,"below":22.1,"damped":0,"mach":22.1,"sink":0,"altY":0.23},{"tok":"t42 “<|im_end|>” · y = +0.07","oobAmp":85.8,"above":44.7,"xeno":0,"opLift":1.0,"dense":43.7,"crust":26.4,"below":29.0,"damped":0,"mach":29.0,"sink":0,"altY":0.07},{"tok":"t43 “·” · y = +0.34","oobAmp":86.2,"above":56.8,"xeno":0,"opLift":4.3,"dense":52.5,"crust":25.7,"below":17.5,"damped":0,"mach":17.5,"sink":0,"altY":0.34},{"tok":"t44 “<|im_start|>” · y = +0.16","oobAmp":84.3,"above":47.3,"xeno":0,"opLift":2.1,"dense":45.2,"crust":29.0,"below":23.7,"damped":0,"mach":23.7,"sink":0,"altY":0.16},{"tok":"t45 “assistant” · y = +0.34","oobAmp":83.5,"above":53.6,"xeno":2.3,"opLift":2.5,"dense":48.8,"crust":30.3,"below":16.1,"damped":0,"mach":16.1,"sink":0,"altY":0.34},{"tok":"t46 “·” · y = +0.30","oobAmp":83.5,"above":52.9,"xeno":0,"opLift":0.5,"dense":52.4,"crust":30.3,"below":16.8,"damped":0,"mach":16.8,"sink":0,"altY":0.3},{"tok":"t47 “<think>” · y = +0.26","oobAmp":84.8,"above":52.4,"xeno":0,"opLift":0.6,"dense":51.8,"crust":28.1,"below":19.5,"damped":0,"mach":19.5,"sink":0,"altY":0.26},{"tok":"t48 “·” · y = +0.38","oobAmp":82.0,"above":54.8,"xeno":0,"opLift":2.5,"dense":52.3,"crust":32.8,"below":12.4,"damped":0,"mach":12.4,"sink":0,"altY":0.38},{"tok":"t49 “</think>” · y = +0.37","oobAmp":82.8,"above":54.8,"xeno":0,"opLift":3.2,"dense":51.6,"crust":31.4,"below":13.8,"damped":0,"mach":13.8,"sink":0,"altY":0.37},{"tok":"t50 “·” · y = +0.33","oobAmp":83.8,"above":54.0,"xeno":0,"opLift":4.0,"dense":50.0,"crust":29.8,"below":16.2,"damped":0,"mach":16.2,"sink":0,"altY":0.33},{"tok":"t51 “Here” · y = +0.38","oobAmp":85.7,"above":58.1,"xeno":0,"opLift":5.3,"dense":52.8,"crust":26.6,"below":15.4,"damped":0,"mach":15.4,"sink":0,"altY":0.38},{"tok":"t52 “are” · y = +0.35","oobAmp":85.6,"above":56.5,"xeno":0,"opLift":6.4,"dense":50.1,"crust":26.8,"below":16.7,"damped":0,"mach":16.7,"sink":0,"altY":0.35},{"tok":"t53 “the” · y = +0.38","oobAmp":86.2,"above":58.2,"xeno":0,"opLift":6.3,"dense":51.9,"crust":25.7,"below":16.1,"damped":0,"mach":16.1,"sink":0,"altY":0.38},{"tok":"t54 “proofs” · y = +0.50","oobAmp":87.1,"above":64.4,"xeno":0,"opLift":5.4,"dense":59.0,"crust":24.2,"below":11.4,"damped":0,"mach":11.4,"sink":0,"altY":0.5},{"tok":"t55 “and” · y = +0.50","oobAmp":86.9,"above":64.5,"xeno":0,"opLift":5.1,"dense":59.4,"crust":24.4,"below":11.1,"damped":0,"mach":11.1,"sink":0,"altY":0.5},{"tok":"t56 “explanations” · y = +0.45","oobAmp":86.2,"above":60.9,"xeno":0,"opLift":10.3,"dense":50.5,"crust":25.6,"below":13.5,"damped":0,"mach":13.5,"sink":0,"altY":0.45},{"tok":"t57 “for” · y = +0.35","oobAmp":85.7,"above":56.3,"xeno":0,"opLift":6.7,"dense":49.6,"crust":26.5,"below":17.2,"damped":0,"mach":17.2,"sink":0,"altY":0.35},{"tok":"t58 “both” · y = +0.37","oobAmp":87.4,"above":58.8,"xeno":0,"opLift":7.2,"dense":51.6,"crust":23.7,"below":17.6,"damped":0,"mach":17.6,"sink":0,"altY":0.37},{"tok":"t59 “parts” · y = +0.44","oobAmp":87.3,"above":61.4,"xeno":0,"opLift":8.8,"dense":52.7,"crust":23.8,"below":14.7,"damped":0,"mach":14.7,"sink":0,"altY":0.44},{"tok":"t60 “of” · y = +0.45","oobAmp":86.9,"above":61.9,"xeno":0,"opLift":8.5,"dense":53.4,"crust":24.5,"below":13.6,"damped":0,"mach":13.6,"sink":0,"altY":0.45},{"tok":"t61 “your” · y = +0.47","oobAmp":87.0,"above":62.9,"xeno":0,"opLift":7.4,"dense":55.5,"crust":24.3,"below":12.8,"damped":0,"mach":12.8,"sink":0,"altY":0.47},{"tok":"t62 “request” · y = +0.46","oobAmp":86.8,"above":62.0,"xeno":0,"opLift":8.1,"dense":53.9,"crust":24.6,"below":13.4,"damped":0,"mach":13.4,"sink":0,"altY":0.46},{"tok":"t63 “.” · y = +0.38","oobAmp":86.3,"above":58.6,"xeno":0,"opLift":6.2,"dense":52.4,"crust":25.5,"below":15.9,"damped":0,"mach":15.9,"sink":0,"altY":0.38}]}</script>
</figure>
<script defer src="../thick-brane/scrubber.js"></script>

### Same legacy OOB%, opposite sides of the brane

Plotting the entire 64-token Flight B trajectory as a mirrored bipolar ribbon makes the payoff impossible to miss. Look at `t22 “committee”` and `t52 “ical”`:

<figure class="ap-plate" id="fig-ribbon">
<div class="xb-heading"><span>Fig. 06 &nbsp; / &nbsp; Full 64-token bipolar trajectory (Qwen 4 · L29 · Flight B)</span><a href="media/thick-brane/bipolar-flight-ribbon.svg">Full size ↗</a></div>
<a class="xb-image" href="media/thick-brane/bipolar-flight-ribbon.svg"><img src="media/thick-brane/bipolar-flight-ribbon.svg" width="1000" height="430" loading="lazy" alt="64-bar mirrored bipolar energy chart for Qwen 4 L29 Flight B. Above y=0 rises Dense Bulk (teal), Op/Lookahead (amber), and Causal Xeno (lime); below y=0 hangs the Machinery Bus (slate/indigo). Callouts contrast t22 committee (y = -0.15, 39.0% below) against t52 ical (y = +0.37, 54.8% above with 8.0% Causal Xeno)."></a>
<figcaption>Every bar sums with the remaining purple crust share to 100% of centered residual energy. Green Causal Xeno caps ignite selectively on the counterfactual clause (t3–t12) and the hippocampal consolidation clause (t44–t53), whereas machinery dominates the middle clause around t22.</figcaption>
</figure>

If you only watched the old `OOB%` pill, `t22 “committee”` (**86.5%** OOB amp) looks *more* out-of-brane than `t52 “ical”` (**84.6%**). Switch between the two live Autobrane Studio captures below to see them sitting on opposite sides of the purple mountain crust:

<figure class="ap-plate ap-atlas" id="fig-contrast">
<div class="xb-heading"><span>Fig. 07 &nbsp; / &nbsp; Live Studio contrast: +y Xeno vs. −y Machinery</span><a href="media/thick-brane/05_flightB_xeno_above.png">Full size ↗</a></div>
<fieldset class="tb-pair-tabs" aria-label="Compare above-brane and below-brane Qwen 4 tokens">
  <input type="radio" id="tb-tok-above" name="tb-contrast" aria-controls="tb-tok-p1" checked>
  <label for="tb-tok-above">t52 “ical” · Above (+y) <span>OOB 84.6% · 8.0% Xeno · y = +0.37</span></label>
  <input type="radio" id="tb-tok-below" name="tb-contrast" aria-controls="tb-tok-p2">
  <label for="tb-tok-below">t22 “committee” · Below (−y) <span>OOB 86.5% · 39.0% Mach · y = −0.15</span></label>
  <a id="tb-tok-p1" class="xb-image" href="media/thick-brane/05_flightB_xeno_above.png"><img src="media/thick-brane/05_flightB_xeno_above.png" width="1600" height="900" loading="lazy" alt="Autobrane Studio Thick Brane on Qwen 4 L29 token t52 ical: glowing lime orb floats high above the purple verbal crust at y = +0.37 with 54.8% above-brane variance including 8.0% Causal Xeno and the left Space Representations drawer filtered to +y."></a>
  <a id="tb-tok-p2" class="xb-image" href="media/thick-brane/06_flightB_machinery_below.png"><img src="media/thick-brane/06_flightB_machinery_below.png" width="1600" height="900" loading="lazy" alt="Autobrane Studio Thick Brane on Qwen 4 L29 token t22 committee: glowing indigo orb sinks underneath the purple verbal crust at y = -0.15 with 39.0% machinery bus variance directly above xi_0001 (182.46x causal ratio)."></a>
</fieldset>
<figcaption>Left/Right toggle of two real tokens from the same Qwen 4 L29 flight. Notice the left-hand <b>Space Representations</b> drawer filtering <code>+y (19)</code> atoms vs. <code>−y (3)</code> machinery substrates and the right-hand bipolar gauge flipping sign.</figcaption>
</figure>

<h2 class="xb-section" id="topology"><span>05</span>What shapes the landscapes above and below?</h2>

The verbal crust at `y = 0` already has a well-defined geometry: 256D concept peaks arranged across the atlas, rendered verbatim at `120 × 60` resolution. That immediately raises a fair question: *what gives the lime canopy above (`+y`) and the slate keel below (`−y`) their hills and valleys?*

In Autobrane Studio, I implemented **two complementary, strictly empirical topologies**—with zero decorative filler:

<ol><li><b>Empirical Multi-Token Co-Firing Field (<code>Crust Co-Fire</code>, default):</b> Each token in the flight is anchored horizontally at its <i>instantaneous raw winning peak</i> on the 256D crust (avoiding exponential moving averages, which otherwise collapse trajectories into a single vertical needle). Each token then splats its exact <code>+y</code> energy onto the upper canopy and its exact <code>−y</code> energy onto the lower keel at that crust coordinate, blended with the projected crust shadows of our Living Library atoms. Where a green peak swells above a purple mountain, Qwen 4 is performing heavy non-verbal work <i>while visiting that semantic region</i>.</li>
<li><b>Bulk PCA Unfolding (<code>Bulk PCA</code>):</b> When a chain of tokens shares the same nearest verbal concept on the crust—yet diverges sharply inside the orthogonal complement <i>h</i><sub>⊥</sub> ∈ ℝ<sup>2048</sup>—switching to <b>Bulk PCA</b> runs an exact real-time Jacobi eigendecomposition of the flight’s orthogonal Gram matrix and unfolds that vertical column across its top-2 intrinsic bulk coordinates.</li></ol>

Use the four tabs below to inspect the same Qwen 4 `L29` Flight A (`t56 “explanations”`, `OOB 86.2%`, `Op/Lookahead 10.3%`, `eRank⊥ = 37.4`) across all four Studio views:

<figure class="ap-plate ap-atlas" id="fig-views">
<div class="xb-heading"><span>Fig. 08 &nbsp; / &nbsp; Four views of the same Qwen 4 L29 Thick Brane</span><a href="media/thick-brane/01_thick_brane_hero_slab.png">Full size ↗</a></div>
<fieldset class="tb-quad-tabs" aria-label="Choose Thick Brane Studio view">
  <input type="radio" id="tb-v1" name="tb-views" aria-controls="tb-p1" checked>
  <label for="tb-v1">Flat Slab<span>Crust Co-Fire</span></label>
  <input type="radio" id="tb-v2" name="tb-views" aria-controls="tb-p2">
  <label for="tb-v2">Bulk PCA<span>Unfolded h⊥</span></label>
  <input type="radio" id="tb-v3" name="tb-views" aria-controls="tb-p3">
  <label for="tb-v3">Reps Drawer<span>34 synced nodes</span></label>
  <input type="radio" id="tb-v4" name="tb-views" aria-controls="tb-p4">
  <label for="tb-v4">3D Planet<span>Cutaway mantle</span></label>
  <a id="tb-p1" class="xb-image" href="media/thick-brane/01_thick_brane_hero_slab.png"><img src="media/thick-brane/01_thick_brane_hero_slab.png" width="1600" height="900" loading="lazy" alt="Flat Slab Crust Co-Fire view on Qwen 4 L29 t56 explanations showing the 120x60 purple verbal crust mountains, empirical multi-token lime upper canopy, floating xeno diamonds, and 10.3% Op/Lookahead lift in the right bipolar gauge."></a>
  <a id="tb-p2" class="xb-image" href="media/thick-brane/04_thick_brane_bulk_pca.png"><img src="media/thick-brane/04_thick_brane_bulk_pca.png" width="1600" height="900" loading="lazy" alt="Bulk PCA layout unfolding the vertical token stack from Crust Co-Fire into a sweeping 3D ribbon across the top two principal components of the orthogonal residual cloud h_perp (eRank = 37.4)."></a>
  <a id="tb-p3" class="xb-image" href="media/thick-brane/02_thick_brane_drawer_xeno.png"><img src="media/thick-brane/02_thick_brane_drawer_xeno.png" width="1600" height="900" loading="lazy" alt="Collapsible left-hand Space Representations drawer showing all 34 mechano, conceptual, and xenorepresentation nodes synced to 3D hover and selection, with Euclid proof atom xi_0007 selected at the summit."></a>
  <a id="tb-p4" class="xb-image" href="media/thick-brane/03_thick_brane_planet_cutaway.png"><img src="media/thick-brane/03_thick_brane_planet_cutaway.png" width="1600" height="900" loading="lazy" alt="3D Planet Cutaway mode wrapping the 256D verbal crust into a translucent sphere with a cutaway wedge exposing the inner machinery mantle below the crust and floating xeno atoms orbiting in the outer atmosphere."></a>
</fieldset>
<figcaption>All four plates show Qwen 4 L29 Flight A (<code>t56 “explanations”</code>, <code>y = +0.45</code>, <code>60.9%</code> above / <code>25.6%</code> crust / <code>13.5%</code> below). Notice how <b>Bulk PCA</b> separates tokens that stacked onto one verbal mountain in <b>Crust Co-Fire</b>, while <b>3D Planet Cutaway</b> puts machinery in the planetary mantle and <code>ξ</code> atoms in the outer atmosphere.</figcaption>
</figure>

<h2 class="xb-section" id="video"><span>06</span>Watching Qwen 4 fly live through the Thick Brane</h2>

Static frames only show one angle and one token at a time. The recording below was captured directly from Autobrane Studio’s native Qt6 renderer running against live `Qwen4-35B-A3B-NVFP4` `L29` multi-depth BF16 taps with all 20 Living Library atoms loaded:

<figure class="tb-video-plate" id="fig-video">
<div class="xb-heading"><span>Fig. 09 &nbsp; / &nbsp; Live Qwen 4 L29 Thick Brane flight (13s · 30fps · 1600×900)</span><a href="media/thick-brane/thick_brane_qwen4_flight.mp4">Download MP4 ↗</a></div>
<div class="tb-video-wrap">
  <video controls playsinline preload="metadata" poster="media/thick-brane/01_thick_brane_hero_slab.png" width="1600" height="900">
    <source src="media/thick-brane/thick_brane_qwen4_flight.mp4" type="video/mp4">
    Your browser does not support embedded MP4 video. <a href="media/thick-brane/thick_brane_qwen4_flight.mp4">Download the capture directly.</a>
  </video>
</div>
<div class="tb-chapters" aria-label="Video chapters">
  <div><b>0:00 – 0:04 · Flat Slab flight</b>Tokens stream across the 120×60 crust while the bipolar gauge &amp; 2D cross-section track live <code>+y</code> / <code>−y</code> shifts.</div>
  <div><b>0:04 – 0:06.5 · Drawer &amp; slice</b>Space Representations drawer opens while the vertical slice plane sweeps through the mountains and xeno canopy.</div>
  <div><b>0:06.5 – 0:10 · Planet cutaway</b>Smooth morph from Flat Slab into the Cutaway 3D Planet, orbiting inside the machinery mantle and outer xeno shell.</div>
  <div><b>0:10 – 0:13 · Bulk PCA unfold</b>Unwraps back to the slab and switches to Bulk PCA, fanning out the stacked orthogonal residual trajectory.</div>
</div>
<figcaption>Recorded directly from Autobrane Studio on live Qwen 4 L29 taps (Flight A: Euclid’s proof of infinitely many primes 3 mod 4 + orthogonal Procrustes alignment; 390 frames @ 30fps H.264).</figcaption>
</figure>

<h2 class="xb-section" id="boundaries"><span>07</span>Caveats, open boundaries, and what comes next</h2>

Seeing `eRank⊥ ≈ 37–45` and **45%–58% Dense Uncharted Bulk** sitting above the crust even after harvesting 20 atoms gives a remarkably honest picture of where interpretability stands right now:

<ol><li><b>Corpus scale matters.</b> Our Qwen 4 Living Library run used 18 prompts (725 tokens) to test the end-to-end discovery, self-falsification, and causal knockout loop live. Just 20 atoms already peeled off up to <b>8.0%</b> single-token variance into causal <code>ξ</code> directions and <b>39.0%</b> into below-brane machinery—leaving roughly half the residual variance still distributed across an unmapped high-rank bulk. Scaling harvest corpora 100× is the obvious next step.</li>
<li><b>Self-falsification measures <i>model</i> legibility, not ultimate human legibility.</b> As <code>ξ1211</code> in Bonsai showed, a model can fail to describe a rule that a human researcher spots in thirty seconds. I therefore use <code>xeno</code> as a screening label. Following <a href="https://arxiv.org/html/2609.20408v2#S4.SS3">Pierucci et al., §4.3</a>, the next test is whether stronger human explanations predict the direction’s behavior across new contexts.</li>
<li><b>Do different model families share the same xenorepresentations?</b> In <a href="autobranes-and-xenobranes.html">Autobranes and Xenobranes</a>, orthogonal Procrustes aligned <i>verbal</i> continents across seven architectures. Now that Thick Branes isolate the <code>+y</code> non-verbal canopy from <code>−y</code> architectural plumbing, we can ask the harder question: do Qwen 4, DeepSeek, and Bonsai invent private alien idioms above the crust, or do independently trained models converge on the same unnameable computations?</li></ol>

### Further reading

- F. Pierucci, M. Bracale Syrnikov, M. Prandi, M. Galisai, F. Giarrusso and P. Bisconti (2026). [Xeno-Interpretability: Investigating the Alien Minds of LLMs](https://arxiv.org/abs/2609.20408). Section 4 sets out the experimental program. [Section 4.5](https://arxiv.org/html/2609.20408v2#S4.SS5) suggests how to characterize a candidate by its geometry when a verbal label falls short.
- [Verbalizable Representations Form a Global Workspace in Language Models](https://transformer-circuits.pub/2026/workspace/). The limited-capacity diagram and sparse J-space measurements motivate the comparison above.

### Data, recordings, and code

All Qwen 4 `L29` token-level bipolar splits plotted in Figures 01, 05, and 06 are preserved in [qwen4-telemetry.json](../thick-brane/qwen4-telemetry.json), and the full auto-interpretation, Xenobrane projection, and causal knockout logs for Figure 04 are archived in [qwen4-xeno-eval.json](../thick-brane/qwen4-xeno-eval.json). The Lens sparse-remainder sweep and Bonsai-2-27B self-description study live in the companion [Lens project](../projects/lens.html), and the 256D atlas methods are described in [Autobranes and Xenobranes](autobranes-and-xenobranes.html).
