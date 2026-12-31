---
title: Macro-Breath Looping
date: 2026-12-29
summary: Inkling-2-Mini solved 5 of 18 tasks when we stretched its three-pass loop to nine passes. With a bridge between three-pass cycles it solved all 18. How the bridge works, what it costs, and where extra depth stops helping.
tags: Architecture, Inference, Looped Transformers, CUDA, Mechanistic interpretability
project: squidling
draft: false
custom_header: true
---

<link rel="stylesheet" href="../xenobrane/article.css">
<link rel="stylesheet" href="../xenobrane/autobranes.css">
<link rel="stylesheet" href="../macro-breath/macro-breath.css">

<header class="xb-intro ap-top" id="overview">
<div>
<div class="xb-kicker">Recurrent inference &nbsp; / &nbsp; Inkling-2-Mini</div>
<h1><span class="auto">Macro-Breath</span> <span class="xeno">Looping</span></h1>
<p>Run Inkling-2-Mini straight through nine passes and it solves 5 of 18 tasks. Split those same passes into three cycles with a bridge between them and it solves all 18. What does the bridge do?</p>
<nav aria-label="Article shortcuts">
<a class="xb-paper" href="#explorer">Explore the depths <span>↓</span></a>
<a href="#geometry">See the pass sweep</a>
</nav>
</div>
<figure>
<a href="media/macro-breath/paired-cycles.svg"><img src="media/macro-breath/paired-cycles.svg" width="900" height="640" alt="Two three-pass cycles. Each runs inhale, refine and exhale through the same trunk. A rotation and prompt anchor connect the cycles."></a>
<figcaption><b>Fig. 01 · Six passes, two breaths.</b> The bridge rotates the first cycle’s output and blends it with the original input before the same twelve layers run again. <a href="media/macro-breath/hero-breathing-cycle.svg">Phase geometry ↗</a></figcaption>
</figure>
</header>

<nav class="xb-index ap-index" aria-label="Article sections">
<a href="#why">Pass four</a>
<a href="#geometry">Phase gap</a>
<a href="#architecture">Architecture</a>
<a href="#flow">Three spaces</a>
<a href="#pareto">Benchmarks</a>
<a href="#explorer">Depth explorer</a>
<a href="#failures">Where it breaks</a>
</nav>

<aside class="mb-findings" aria-label="Key findings">
<a href="#geometry"><small>Geometry</small><b>79.3°</b><span>Angle between the states leaving and entering the shared layers.</span></a>
<a href="#pareto"><small>Six passes</small><b>+5.94 pp</b><span>MMLU-Hard accuracy rose from 54.06% to 60.00% on 320 questions.</span></a>
<a href="#explorer" data-jump="mb_4x3"><small>Twelve passes</small><b>30 / 30</b><span>GSM8K problems solved, with 33 fewer thinking tokens on average than stock.</span></a>
</aside>
<details class="mb-summary">
<summary class="mb-summary-kicker">Read the full experimental summary</summary>
<ul>
<li><strong>Inkling-2-Mini’s 3-pass loop has an intrinsic period-3 breathing cycle.</strong> Sweeping naive pass counts <code>P = 3…9</code> exposes a sharp sawtooth: mid-breath cutoffs at <code>P = 5</code> and <code>P = 8</code> spike hidden-state cosine drift to <strong>0.528</strong> and <strong>0.489</strong> (NLL 1.585 / 1.583), whereas multiples of three (<code>P = 6, 9</code>) dip back toward phase alignment (0.199 / 0.230), and every pass’s <code>L17</code> CKA correlates higher with <code>p + 3</code> than with <code>p + 2</code>.</li>
<li><strong>A 79.3° geometric phase twist prevents clean continuation across breaths.</strong> The exhale landmark <code>E[2]</code> exits <code>L17</code> nearly orthogonal to the inhale landmark <code>B1</code> entering <code>L6</code> (<code>cos = 0.185</code>). Fitting a closed-form <strong>rank-256 Orthogonal Procrustes</strong> rotation on just <strong>6,793 train-only tokens</strong> (~10 seconds on an RTX 4090, zero backprop) raises held-out alignment to <strong>0.762</strong> and clamps the breath-boundary Jacobian from <strong>σ₁ = 1.925 → 0.057</strong>.</li>
<li><strong>Halpern anchoring + fresh per-breath <code>TQ4</code> KV anchors unlock 6× to 15× depth in CUDA graphs.</strong> Blending <code>(1 − β) B̂1₀ + β Q_proc(Ê[p−1])</code> inside a single fused kernel (<code>apply_breath_bridge_f32</code>, &lt;20 µs, bit-exact identity at <code>β = 0</code> to <code>8.9 × 10⁻¹⁶</code>) produces shrinking steps over 5 observed breaths (<code>15×</code>) and lifts verifiable 18-task generation from <strong>5/18</strong> (naive <code>9×</code>) and <strong>7/18</strong> (naive <code>15×</code>) to <strong>18/18</strong> and <strong>17/18</strong>.</li>
<li><strong>Real benchmark Pareto shift on clean base Inkling (<code>lora_scale = 0.0</code>).</strong> On held-out zero-CoT <strong>MMLU-Hard-320</strong>, <code>6× (2×3, β = 0.30)</code> leaps from <strong>54.06% → 60.00% (+5.94 pp, McNemar +26/−7, exact p = 0.0013)</strong>, beating base on 7 of 8 STEM/CS/Logic subjects at <strong>75.8 tok/s</strong> and <strong>+0.80 GiB</strong> VRAM. At <code>12× (4×3, β = 0.30)</code>, Macro-Breath beats or ties base on every Part 2 benchmark: <strong>30/30 GSM8K</strong> (388 vs. 420 tokens), <strong>20/30 MBPP CoT</strong>, <strong>21/30 MBPP Direct</strong>, <strong>9/9 needles (4K–32K)</strong>, and <strong>8/8 4-hop strict-JSON tool calls (8K–24K)</strong>.</li>
<li><strong>Honest boundaries &amp; failure modes.</strong> Letting unrotated orthogonal residual leak through (<code>α_id = 1.0</code>) crashes <code>12×</code> MMLU-Hard to <strong>46.56% (−7.50 pp, p = 0.0009)</strong>; iterating a static bridge past <code>6×</code> gently over-smooths zero-CoT scores (<code>60.0% → 58.1% → 56.6% → 55.9%</code>); and bridges are LoRA-specific—applying a base bridge onto an active LoRA hurts MMLU by −3.1 pp until recalibrated with the LoRA active.</li>
</ul>
</details>

<h2 class="xb-section" id="why"><span>01</span>Why does a fourth pass hurt?</h2>

<p>A looped transformer reuses the same layers. In principle, that lets us spend more compute on a hard prompt without loading another set of weights. In <a href="choir-and-the-toroid-transformer.html">Choir and the Toroid Transformer</a>, we built that recurrence directly into a 1.15B model from scratch. In <a href="../projects/squidling.html">Squidling</a>, we ported <strong>Inkling-2-Mini</strong>—a 24-layer, 128-expert top-8 MoE (<code>H = 2,304</code>, <code>200,058</code> vocabulary) whose middle twelve layers (<code>L6–L17</code>) were post-trained to run for exactly <strong>3 passes</strong>—onto a single consumer RTX 4090 inside <strong>Autobrane</strong>.</p>

<p>On Inkling, the fourth and fifth passes made things worse. Even with our earlier Cholesky weight stabilization (<code>fp_solve_loop</code>) helping 4-pass survival, simply incrementing the pass counter causes perplexity to climb, hidden states to drift off-manifold, and long generations to fall into repetition or derailment. By <code>P = 9</code> naive passes, Inkling-2-Mini’s score on our 18-task verifiable math, code, and logic suite collapses from <strong>18/18 (100%)</strong> down to <strong>5/18 (27.8%)</strong>.</p>

<p>Watching the hidden states in Autobrane gave us a hypothesis we could test before fine-tuning.</p>

<aside class="mb-note is-teal">
<b>The Period-3 Breathing Hypothesis</b>
If a 3-pass looped trunk learned three distinct functional phases—<em>inhale</em> (<code>p0</code>, un-gated context read), <em>refine</em> (<code>p1</code>, first cross-pass message update), and <em>exhale</em> (<code>p2</code>, final synthesis formatted for the <code>L18–L23</code> coda)—then stopping at <code>P = 4</code> or <code>P = 5</code> cuts the computation off mid-breath. Instead of stretching one breath out to 4, 5, or 9 passes, we should test multiples of the natural cycle (<code>6 = 2×3</code>, <code>9 = 3×3</code>, <code>12 = 4×3</code>, <code>15 = 5×3</code>) and inspect whether <code>6</code> is intrinsically more stable than <code>5</code>, and <code>9</code> more stable than <code>7</code> or <code>8</code>.
</aside>

<p>To test that prediction before writing a single line of bridge code, we ran <strong>Test 1</strong>: an automated live pass-sweep from <code>P = 3</code> through <code>P = 9</code> across 24 multi-domain probes (math, code, formal logic, prose) while recording exact layer landmarks (<code>B1</code>, <code>B2[p]</code>, <code>L17[p]</code>, <code>E[last]</code>) at every pass.</p>

<h2 class="xb-section" id="geometry"><span>02</span>The three-pass rhythm and the 79.3° gap</h2>

<p>The breathing hypothesis showed up immediately in the raw numbers—even under completely unmodified naive unrolling. Look at the sawtooth in both negative log-likelihood and final-trunk cosine drift relative to stock <code>P = 3</code>:</p>

<figure class="mb-sweep" hidden>
<div class="xb-heading">Where the loop stops</div>
<div role="group" aria-label="Pick a stopping pass" data-sweep></div>
<output aria-live="polite"></output>
<figcaption>Each point is the mean negative log-likelihood across 24 prompts. Lower is better. Select a pass to compare it with the trained three-pass baseline. The dips at six and nine suggest a rhythm, even though both still trail the baseline.</figcaption>
</figure>

<div class="xb-table" tabindex="0" role="region" aria-label="Test 1 naive pass sweep P=3 to P=9">
<table>
<caption>Test 1 · Naive pass sweep (P = 3…9, 24-prompt probe suite, unmodified trunk)</caption>
<thead>
<tr>
  <th scope="col">Passes (P)</th>
  <th scope="col">Phase (P mod 3)</th>
  <th scope="col" class="num">Mean NLL ↓</th>
  <th scope="col" class="num">Perplexity ↓</th>
  <th scope="col" class="num">E_last cos_dist vs P=3</th>
  <th scope="col" class="num">Mahalanobis ratio</th>
  <th scope="col" class="num">eRank(E_last)</th>
</tr>
</thead>
<tbody>
<tr class="hi">
  <th scope="row"><code>P = 3</code> (1×3)</th><td>Exhale (trained)</td><td class="num">1.4295</td><td class="num">4.177</td><td class="num">0.0000</td><td class="num">1.000×</td><td class="num">313.7</td>
</tr>
<tr>
  <th scope="row"><code>P = 4</code></th><td>Mid-breath (+1)</td><td class="num">1.5277</td><td class="num">4.607</td><td class="num">0.2603</td><td class="num">1.643×</td><td class="num">318.2</td>
</tr>
<tr>
  <th scope="row"><code>P = 5</code></th><td>Mid-breath (+2) ✗</td><td class="num"><strong>1.5852</strong></td><td class="num"><strong>4.880</strong></td><td class="num"><strong>0.5275</strong></td><td class="num"><strong>1.762×</strong></td><td class="num">333.1</td>
</tr>
<tr class="hi">
  <th scope="row"><code>P = 6</code> (2×3)</th><td>Complete cycle ✓</td><td class="num">1.5117</td><td class="num">4.535</td><td class="num">0.1993</td><td class="num">1.531×</td><td class="num">305.1</td>
</tr>
<tr>
  <th scope="row"><code>P = 7</code></th><td>Mid-breath (+1)</td><td class="num">1.5413</td><td class="num">4.671</td><td class="num">0.3423</td><td class="num">1.726×</td><td class="num">360.9</td>
</tr>
<tr>
  <th scope="row"><code>P = 8</code></th><td>Mid-breath (+2) ✗</td><td class="num"><strong>1.5826</strong></td><td class="num"><strong>4.867</strong></td><td class="num"><strong>0.4893</strong></td><td class="num"><strong>1.764×</strong></td><td class="num">311.2</td>
</tr>
<tr class="hi">
  <th scope="row"><code>P = 9</code> (3×3)</th><td>Complete cycle ✓</td><td class="num">1.5468</td><td class="num">4.696</td><td class="num">0.2299</td><td class="num">1.578×</td><td class="num">301.7</td>
</tr>
</tbody>
</table>
</div>

<p>Three observations guided the design.</p>

<ol>
<li><b>A repeating three-pass pattern inside <code>L17</code>.</b> Not only do <code>P = 6</code> and <code>P = 9</code> drop sharply back down from the <code>P = 5</code> and <code>P = 8</code> spikes (cutting cosine drift by more than half, from <code>0.528 → 0.199</code> and <code>0.489 → 0.230</code>), the cross-pass Centered Kernel Alignment (CKA) matrix across passes <code>p0…p8</code> shows a period-3 resonance ridge: <code>CKA(p2, p5) = 0.844 &gt; CKA(p2, p4) = 0.816</code>, <code>CKA(p3, p6) = 0.883 &gt; CKA(p3, p5) = 0.848</code>, and <code>CKA(p5, p8) = 0.922</code>. Every pass looks more like the state three passes later than two passes later.</li>
<li><b>Anti-phase oscillation when undamped.</b> Measuring consecutive residual steps inside the loop gives a median step contraction ratio of <code>r = 0.972</code> with adjacent step cosine <code>cos(Δh_t, Δh_{t−1}) = −0.342</code>. Successive unrolled passes literally push against each other; offline Krasnoselskij damping predicted that damping down to <code>β ≈ 0.30–0.35</code> flips the step cosine positive (<code>+0.074</code>) and drops the contraction factor to <code>0.866</code>.</li>
<li><b>The 79.3° geometric twist between exhale and inhale.</b> Why do even <code>P = 6</code> and <code>P = 9</code> still slowly degrade (NLL <code>1.430 → 1.512 → 1.547 → 1.591 → 1.604</code> at <code>15×</code>) and collapse during generation? Because <code>E[2]</code> (the exhale leaving <code>L17</code> after pass 2) and <code>B1</code> (the inhale entering <code>L6</code> on pass 0) do <em>not</em> live in the same basis. Across held-out tokens, their raw cosine similarity is only <strong><code>0.1849</code></strong>—an angle of <strong><code>arccos(0.1849) = 79.3°</code></strong>. Meanwhile, naive continuation pushes across an explosive boundary Jacobian (<strong><code>σ₁(B2_p2 → B2_p3) = 1.925</code></strong>) while writing 2-bit <code>LoopDelta-TQ</code> KV residuals against an increasingly stale pass-0 anchor.</li>
</ol>

<p>That single measurement—<code>cos(E[2], B1) = 0.185</code>—explains why naive unrolling breaks, and immediately tells us what is missing. If you feed <code>E[2]</code> straight back into <code>L6</code> as an inhale state, you are injecting a vector rotated nearly 80 degrees away from what layer 6’s input weights expect. But if that twist is a structured subspace rotation rather than chaotic noise, we should be able to solve for the inverse rotation in closed form.</p>

<h2 class="xb-section" id="architecture"><span>03</span>How the bridge restarts the loop</h2>

<p>Instead of asking Inkling-2-Mini to hold one stretched-out breath for 9 or 12 passes, we redesigned the runtime loop plan in Autobrane (<code>MAX_PASSES = 18</code>, <code>MAX_BREATH_RANK = 256</code>) so the trunk takes <strong><code>k</code> complete 3-pass breaths</strong> (<code>6 = 2×3</code>, <code>9 = 3×3</code>, <code>12 = 4×3</code>, <code>15 = 5×3</code>), separated by a lightweight geometric re-entry bridge.</p>

<figure class="ap-plate" id="fig-arch">
<div class="xb-heading"><span>Fig. 02 &nbsp; / &nbsp; Architecture: naive pass unrolling vs. CUDA-graph-safe Macro-Breath</span><a href="media/macro-breath/architecture-macro-breath.svg">Full size ↗</a></div>
<a class="xb-image" href="media/macro-breath/architecture-macro-breath.svg"><img src="media/macro-breath/architecture-macro-breath.svg" width="1000" height="568" loading="lazy" alt="Two-tier architecture diagram comparing naive 9-pass unrolling (top, drifting against stale B1 and stale TQ4 anchors) against the Architecture (bottom), where B1_0 is saved after Prelude L0-L5, each 3-pass breath resets local_p=0 and mints fresh 4-bit TQ4 anchors at L11 and L17, and fused CUDA kernel apply_breath_bridge_f32 rotates E[p-1] back into B1_new between breaths."></a>
<figcaption>Macro-Breath keeps every single pass inside Inkling’s trained <code>local_p ∈ {0, 1, 2}</code> regime. At every breath boundary (<code>p ∈ {3, 6, 9, 12}</code>), the engine resets to an un-gated <code>p0</code> pass, mints fresh 4-bit <code>TQ4</code> anchors in LoopDelta-TQ KV space, and blends the Procrustes-rotated exhale <code>E[p−1]</code> back against the saved prompt anchor <code>B1₀</code>.</figcaption>
</figure>

<p>Four concrete engineering decisions made this work at full RTX 4090 speed without retraining a single model weight:</p>

<ol>
<li><b>Snapshot the prompt anchor <code>B1₀</code> once.</b> At visit <code>L6p0</code>, right after the 6-layer prelude finishes, we copy the untouched entry residual into a dedicated buffer <code>Buffers::B1_0</code>. No matter how many breaths the model takes, it never loses its lossless mooring to the raw prompt.</li>
<li><b>Reset <code>local_p = p % 3</code> and refresh <code>LoopDelta-TQ</code> anchors every breath.</b> In stock Inkling, pass 0 runs un-gated (no cross-pass message queries) and writes 4-bit <code>TQ4</code> anchors (528 B/tok) at full-attention layers <code>L11</code> and <code>L17</code>, while passes 1 and 2 write 2-bit closed-loop <code>LD2</code> residuals (288 B/tok) relative to those anchors. Under Macro-Breath, every breath boundary restarts <code>local_p = 0</code> with fresh <code>TQ4</code> anchors and maps ablation/tap hooks cleanly via local phase <code>{0, 1, 2}</code>. That costs only <strong>~800 MiB (+0.78 GiB) of VRAM per extra breath at 128K context</strong>—and zero error accumulation across breaths.</li>
<li><b>Fit a closed-form Rank-256 Orthogonal Procrustes bridge in 10 seconds.</b> Running stock <code>P = 3</code> over 40 strictly train-only prompts (<strong>6,793 tokens</strong> from WikiText-2 train, MBPP train, GSM8K train, and 6 synthetic log/JSON snippets—zero test overlap), we collect paired unit-normalized activations <code>(Ê[2], B̂1)</code>. Taking the top-256 shared SVD basis <code>V ∈ ℝ²⁵⁶ˣ²³⁰⁴</code> and solving the exact Orthogonal Procrustes problem <code>Q_proc = U_p V_pᵀ</code> maximizes cosine alignment inside the shared 256D subspace while preserving exact Euclidean norms—raising held-out <code>cos(T(E[2]), B1)</code> from <strong>0.185 → 0.762</strong>.</li>
<li><b>Keep every parameter in fixed GPU buffers so CUDA graphs never re-capture.</b> Inside <code>apply_breath_bridge_f32</code>, scalar hyperparameters (<code>β</code>, <code>α_id</code>, <code>rank</code>, <code>mode</code>, optional sigmoid gate <code>gate_w, gate_b</code>) and factored bridge matrices (<code>A = V</code>, <code>B_T = (Q_proc − α_id I)ᵀ V</code>, both <code>256 × 2304</code> FP32) live at fixed device pointers uploaded via <code>POST /v1/loop</code>. Swapping bridges, toggling <code>β = 0 → 0.30</code>, or comparing null controls takes milliseconds with zero graph re-capture, and at <code>β = 0.0</code> the kernel short-circuits to a bit-exact copy of <code>B1₀</code> (verified against stock <code>P = 3</code> to <strong><code>max_abs_diff = 8.88 × 10⁻¹⁶</code></strong> at <code>6×</code> and <code>9×</code>, and <strong><code>2.22 × 10⁻¹⁶</code></strong> at <code>15×</code>).</li>
</ol>

<h2 class="xb-section" id="flow"><span>04</span>Information flow: three spaces, one bridge</h2>

<p>When people ask <em>why</em> a looped model can improve without weight updates—and <em>why</em> seemingly small choices like <code>α_id = 0</code> versus <code>α_id = 1</code> make a 10-point difference—the answer lives in how three distinct representation spaces couple across a breath boundary: the <strong>prompt-anchor stream (<code>B1₀</code>)</strong>, the <strong>recurrent exhale stream (<code>E[p−1]</code>)</strong>, and the <strong>KV-cache memory (<code>LoopDelta-TQ</code>)</strong>.</p>

<figure class="ap-plate" id="fig-flow">
<div class="xb-heading"><span>Fig. 03 &nbsp; / &nbsp; Information flow inside apply_breath_bridge_f32</span><a href="media/macro-breath/information-flow-bridge.svg">Full size ↗</a></div>
<a class="xb-image" href="media/macro-breath/information-flow-bridge.svg"><img src="media/macro-breath/information-flow-bridge.svg" width="1000" height="506" loading="lazy" alt="Information flow diagram tracing B1_0, E[p-1], and LoopDelta-TQ KV memory into the fused CUDA kernel apply_breath_bridge_f32, splitting x_c into the rotated 256D Procrustes subspace (cos 0.185 to 0.762) and the orthogonal 2048D complement gated by alpha_id, blending on the hypersphere with B1_0, and feeding both L6p0 and fresh TQ4 KV anchors."></a>
<figcaption>Each token’s residual splits cleanly at the breath boundary. Setting <code>α_id = 0</code> blocks unrotated high-frequency components from leaking across the 79.3° phase twist, while the Halpern term <code>(1 − β) B̂1₀</code> supplies 70% verbatim prompt fidelity—preserving <code>9/9</code> literal 32K UUID needles.</figcaption>
</figure>

<p>Mathematically, the fused CUDA kernel executes two clean operations per token in shared memory (256 threads per token, under 20 microseconds total):</p>

<div class="mb-formula" role="math" aria-label="Transported unit direction u equals normalize of mu_B plus V transpose Q_proc V x_c plus alpha_id P_perp x_c; new inhale B1_new equals norm of B1_0 times normalize of (1 minus beta_eff) B1_0_hat plus beta_eff u">
<div class="f-row">
  <span class="f-grp f-rot"><span>û = norm( μ<sub>B</sub> + V<sup>⊤</sup>Q<sub>proc</sub>V x<sub>c</sub> + α<sub>id</sub> P<sub>⊥</sub> x<sub>c</sub> )</span><small>Subspace Procrustes Transport</small></span>
  <span>→</span>
  <span class="f-grp f-out"><span>B1<sub>new</sub> = ‖B1<sub>0</sub>‖ · norm( (1 − β<sub>eff</sub>) B̂1<sub>0</sub> + β<sub>eff</sub> û )</span><small>RMS-Matched Halpern Re-Entry</small></span>
</div>
<div class="f-sub">where <code>x<sub>c</sub> = E[p−1]/‖E[p−1]‖ − μ<sub>E</sub></code>, <code>P<sub>⊥</sub> = I − V<sup>⊤</sup>V</code>, and <code>β<sub>eff</sub> = β · σ(w<sup>⊤</sup>x<sub>c</sub> + b)</code> (constant <code>β</code> when gate is off).</div>
</div>

<p>Two mathematical details inside that equation turned out to matter enormously:</p>

<ul>
<li><b>Why <code>α_id = 0</code> beats <code>α_id = 1</code> (subspace filtering vs. full-rank passthrough).</b> Passing the 2,048-dimensional orthogonal complement <code>P_⊥ x_c</code> through unrotated (<code>α_id = 1.0</code>) looks tempting if you worry about losing verbatim token details in a 256D projection. In reality, <code>B1₀</code> at weight <code>1 − β = 0.70</code> <em>already</em> carries 100% of the verbatim prompt and exact UUID memory. Meanwhile, <code>P_⊥ x_c</code> is still sitting in <code>E[2]</code>’s twisted coordinate frame! Setting <code>α_id = 0.0</code> acts as a low-pass phase filter: only the 256D semantic subspace that we accurately rotated into <code>B1</code>’s frame crosses the bridge.</li>
<li><b>How the two anchors behaved over five cycles.</b> In fixed-point theory, <em>Mann iteration</em> blends each step with the <em>previous</em> breath’s input (<code>B1_{b−1}</code>), whereas <em>Halpern iteration</em> always anchors back to the original prompt state <code>B1₀</code>. Across five consecutive breaths (<code>15×</code>), Halpern Procrustes contracts monotonically at both <code>B1</code> (<code>‖ΔB1‖/‖B1‖ = 0.328 → 0.078 → 0.049 → 0.044</code>, adjacent cosine <code>0.9969</code>) and <code>L17</code> (contraction ratios <code>0.630 → 0.900 → 0.926 &lt; 1</code>). Unanchored Mann iteration starts drifting at <code>L17</code> by breath 3 (contraction ratio climbs to <code>1.014 → 1.044 &gt; 1</code>, cosine to <code>B1₀</code> falling to <code>0.902</code>).</li>
</ul>

<h3>Null controls and 18-task generation recovery</h3>

<p>Before running full benchmarks, we ran strict <strong>null controls</strong> in Test 2 and a <strong>5-breath (<code>15×</code>) stress test</strong> to test whether smoothing or a constant bias could explain the gain.</p>

<figure class="ap-plate" id="fig-resonance">
<div class="xb-heading"><span>Fig. 04 &nbsp; / &nbsp; Period-3 sawtooth, null controls, measured contraction &amp; 18-task recovery</span><a href="media/macro-breath/period3-resonance-and-contraction.svg">Full size ↗</a></div>
<a class="xb-image" href="media/macro-breath/period3-resonance-and-contraction.svg"><img src="media/macro-breath/period3-resonance-and-contraction.svg" width="1000" height="460" loading="lazy" alt="Two-panel evidence chart. Left: naive passes P=3..15 show period-3 sawtooth spikes at P=5 (1.585) and P=8 (1.583) and worsen to 1.604 at 15x, while Macro-Breath Procrustes drops below stock 3x across 6x, 9x, 12x, and 15x (1.361-1.371) and decisively beats random orthogonal and mean-only null controls. Right: Halpern B1 and L17 step norms contract strictly across 5 breaths while Mann L17 drifts (r=1.044), and 18-task verifiable generation jumps from 5/18 naive 9x to 18/18 Macro-Breath 9x."></a>
<figcaption>Left: 24-prompt probe suite (LoRA active during initial Test 1/2 discovery) confirming both the period-3 sawtooth and Macro-Breath’s defeat of stock <code>3×</code> and both null controls (<code>random_orth</code> and <code>mu_b_only</code>). Right: 5-breath fixed-point contraction and 18-task verifiable generation (math, executable Python, logic).</figcaption>
</figure>

<p>Notice two decisive mechanistic checks from Figure 04. First, both null controls—replacing <code>Q_proc</code> with a random orthogonal matrix (<code>1.514</code> NLL) or discarding <code>E[2]</code> and injecting only the mean vector <code>μ_B</code> (<code>1.454</code> NLL, boundary Jacobian <code>σ₁ = 0.000</code>)—perform strictly <em>worse</em> than stock <code>3×</code> (<code>1.430</code>), whereas Procrustes drops to <strong><code>1.361</code></strong> at <code>9×</code> (held-out OOD-8: <code>1.661 → 1.608</code>) with a clean, damped boundary Jacobian (<strong><code>σ₁ = 0.057</code></strong> vs. naive’s explosive <strong><code>1.925</code></strong>) that cuts off-manifold drift <code>E_last cos_dist</code> by <strong>3.1×</strong> (<code>0.199 → 0.064</code>). Second, on real autoregressive generation across 18 verifiable math, Python, and logic tasks, naive <code>9×</code> collapses to <strong>5/18</strong> (45% stop rate) and naive <code>15×</code> to <strong>7/18</strong> (40% stop rate), whereas Macro-Breath restores <strong>18/18 (100% stop rate)</strong> at <code>9×</code> and <strong>17/18</strong> at <code>15×</code>—a <strong>5× depth extension</strong> with coherent reasoning and zero repetition collapse.</p>

<h2 class="xb-section" id="pareto"><span>05</span>Shifting Inkling-2-Mini’s Pareto frontier</h2>

<p>Proving stability on probe perplexity and 18 stress tasks is only half the story. The real question for local agentic work is tougher: <strong>on clean, unmodified base Inkling-2-Mini (<code>lora_scale = 0.0</code>), using a bridge calibrated strictly on train splits, does Macro-Breath actually beat stock <code>3×</code> on standard benchmarks and 32K–48K long-context tasks?</strong></p>

<p>We ran a two-part evaluation suite directly on an RTX 4090 (<code>128K max_ctx</code>, <code>LoopDelta-TQ</code>, greedy decoding, zero test leakage):</p>

<ul>
<li><b>Part 1 (Zero-CoT Reasoning &amp; Raw LM):</b> <code>WikiText-2</code> (12 held-out test documents), <strong><code>MMLU-Hard-320</code></strong> (320 held-out test questions across 8 hard STEM/CS/Logic subjects scored strictly via 0-CoT next-token log-probabilities), <strong><code>ARC-Challenge-200</code></strong> (200 held-out test questions), and <code>LAMBADA-200</code>.</li>
<li><b>Part 2 (Multi-Step Generation &amp; High-Context Agentic Gauntlet):</b> <strong><code>GSM8K-30</code></strong> (official test split, exact numeric match), <strong><code>MBPP-30</code></strong> (official executable Python test suite run in isolated subprocesses—evaluated both <em>with CoT</em> and <em>Direct zero-CoT</em> via <code>enable_thinking: false</code>), <strong>9 literal alphanumeric UUID needles</strong> across <code>4K</code>, <code>16K</code>, and <code>32K</code> context (depths 15%, 50%, 85%), <strong>8 four-hop agentic SRE codebase/log tool calls</strong> requiring strict raw JSON output at <code>8K</code> and <code>24K</code> context, and steady-state latency/VRAM telemetry up to <strong><code>48K</code></strong> tokens.</li>
</ul>

<figure class="ap-plate" id="fig-pareto">
<div class="xb-heading"><span>Fig. 05 &nbsp; / &nbsp; Inkling-2-Mini accuracy–latency Pareto frontier shift (clean base, RTX 4090)</span><a href="media/macro-breath/pareto-frontier-inkling.svg">Full size ↗</a></div>
<a class="xb-image" href="media/macro-breath/pareto-frontier-inkling.svg"><img src="media/macro-breath/pareto-frontier-inkling.svg" width="1000" height="506" loading="lazy" alt="Two-panel Pareto frontier shift chart on clean base Inkling-2-Mini. Panel A plots MMLU-Hard-320 accuracy against measured RTX 4090 decode latency (ms/token), showing 6x Macro-Breath jumping +5.94 percentage points from 54.06% to 60.00% (p=0.0013) at 75.8 tok/s while alpha=1.0 crashes to 46.6%. Panel B shows 12x Macro-Breath beating or tying stock 3x across all five Part 2 generative and high-context benchmarks while shortening GSM8K and MBPP thinking chains."></a>
<figcaption>Clean base Inkling-2-Mini (<code>lora_scale = 0.0</code>) with train-only Procrustes bridge. <b>Left:</b> <code>6× (2×3, β = 0.30)</code> creates a sharp new Pareto knee for zero-CoT reasoning (+5.94 pp for +0.80 GiB VRAM). <b>Right:</b> <code>12× (4×3, β = 0.30)</code> wins or ties every Part 2 generative &amp; 32K agentic test while compressing CoT length by 24–33 tokens.</figcaption>
</figure>

<p>Two complementary sweet spots emerge cleanly from the Pareto frontier—and they explain each other:</p>

<ol>
<li><b>For single-pass / zero-CoT reasoning, <code>6× (2×3, β = 0.30)</code> is the new Pareto knee.</b> Taking just <em>one</em> extra complete breath vaults zero-CoT MMLU-Hard from <strong>54.06% → 60.00% (+5.94 pp; paired McNemar +26 gained / −7 lost, exact two-sided binomial <code>p = 0.0013</code>)</strong>, winning on <strong>7 of 8 hard STEM/CS/Logic subjects simultaneously</strong> (including <code>+12.5 pp</code> on Formal Logic and <code>+7.5 pp</code> each on College CS, College Physics, Computer Security, and Electrical Engineering). Raw WikiText-2 perplexity barely budges (<code>6.582 → 6.640</code>, +0.009 nats), <code>ARC-C</code> holds flat (<code>89.5% → 89.0%</code>, <code>p = 1.0</code>), VRAM rises by only <strong>+0.80 GiB</strong> (<code>20.35 → 21.17 GiB</code> at 128K context), and steady decode stays brisk at <strong>75.8 tok/s</strong>.</li>
<li><b>For multi-step generative &amp; high-context agentic work, <code>12× (4×3, β = 0.30)</code> sweeps Part 2 cleanly.</b> Across all five Part 2 benchmarks, <code>12×</code> beats or ties stock <code>3×</code> everywhere: <strong>30/30 (100%) GSM8K-30</strong> (vs. 29/30), <strong>20/30 MBPP CoT</strong> (vs. 19/30), <strong>21/30 MBPP Direct</strong> (vs. 20/30), <strong>9/9 literal UUID needles up to 32K</strong>, and <strong>8/8 strict-JSON 4-hop codebase tool calls up to 24K</strong>. Even better, look at the token counts: <code>12×</code> solved GSM8K in <strong>387.7 tokens</strong> vs. stock’s <strong>420.4 tokens</strong> (<code>−32.7</code> fewer thinking tokens) and MBPP CoT in <strong>619.5</strong> vs. <strong>643.1 tokens</strong> (<code>−23.6</code> tokens). Extra latent depth literally substitutes for a fraction of explicit chain-of-thought verbosity.</li>
</ol>

<div class="xb-table" tabindex="0" role="region" aria-label="Full Part 1 and Part 2 benchmark comparison on clean base Inkling">
<table>
<caption>Clean base Inkling-2-Mini (lora_scale = 0.0) · Complete Part 1 + Part 2 comparison (RTX 4090, 128K max_ctx)</caption>
<thead>
<tr>
  <th scope="col">Config</th>
  <th scope="col" class="num">WT2 PPL</th>
  <th scope="col" class="num">MMLU-320 (0-CoT)</th>
  <th scope="col" class="num">ARC-200</th>
  <th scope="col" class="num">GSM8K-30</th>
  <th scope="col" class="num">MBPP CoT / Dir</th>
  <th scope="col" class="num">Needles 32K</th>
  <th scope="col" class="num">4-Hop JSON</th>
  <th scope="col" class="num">Decode · 48K TTFT</th>
</tr>
</thead>
<tbody>
<tr>
  <th scope="row"><code>base_p3</code> (3×)</th>
  <td class="num"><strong>6.582</strong></td>
  <td class="num">54.06% (173)</td>
  <td class="num"><strong>89.5%</strong></td>
  <td class="num">29/30 (420t)</td>
  <td class="num">19 / 20</td>
  <td class="num">9/9</td>
  <td class="num">8/8</td>
  <td class="num"><strong>132.0 t/s</strong> · 7.5s</td>
</tr>
<tr class="hi">
  <th scope="row"><code>mb_2x3</code> (6×, β=.30)</th>
  <td class="num">6.640</td>
  <td class="num"><strong>60.00% (+5.94)</strong></td>
  <td class="num">89.0%</td>
  <td class="num">—</td>
  <td class="num">—</td>
  <td class="num">5/6*</td>
  <td class="num">—</td>
  <td class="num">75.8 t/s · 13.1s</td>
</tr>
<tr>
  <th scope="row"><code>mb_3x3</code> (9×, β=.30)</th>
  <td class="num">6.634</td>
  <td class="num"><strong>58.13% (+4.06)</strong></td>
  <td class="num">89.0%</td>
  <td class="num"><strong>30/30</strong> (399t)</td>
  <td class="num">18 / 20</td>
  <td class="num"><strong>9/9</strong></td>
  <td class="num"><strong>8/8</strong></td>
  <td class="num">54.0 t/s · 18.8s</td>
</tr>
<tr>
  <th scope="row"><code>mb_3x3</code> (9×, β=.50)</th>
  <td class="num">6.964</td>
  <td class="num">57.19% (+3.13)</td>
  <td class="num">88.5%</td>
  <td class="num"><strong>30/30</strong> (433t)</td>
  <td class="num">19 / 20</td>
  <td class="num"><strong>9/9</strong></td>
  <td class="num">7/8†</td>
  <td class="num">~54 t/s · 18.7s</td>
</tr>
<tr class="hi">
  <th scope="row"><code>mb_4x3</code> (12×, β=.30)</th>
  <td class="num">6.646</td>
  <td class="num">56.56% (+2.50)</td>
  <td class="num">88.0%</td>
  <td class="num"><strong>30/30</strong> (388t)</td>
  <td class="num"><strong>20 / 21</strong></td>
  <td class="num"><strong>9/9</strong></td>
  <td class="num"><strong>8/8</strong></td>
  <td class="num">41.7 t/s · 24.6s</td>
</tr>
<tr>
  <th scope="row"><code>mb_5x3</code> (15×, β=.30)</th>
  <td class="num">6.644</td>
  <td class="num">55.94% (+1.88)</td>
  <td class="num">87.0%</td>
  <td class="num">—</td>
  <td class="num">—</td>
  <td class="num">6/6*</td>
  <td class="num">—</td>
  <td class="num">33.9 t/s · 30.3s</td>
</tr>
</tbody>
</table>
</div>

<p><small>*In Part 1’s quick 4K+16K needle check (<code>max_tokens = 512</code>), every single miss (<code>5/6</code> at 6×/9×, <code>4/6</code> at 12×) had <code>in_think = True</code>—the model retrieved the exact UUID inside <code>&lt;think&gt;</code> and hit the 512-token cap before closing it. Giving <code>max_tokens = 768</code> in Part 2 lifted every tested depth to <strong>9/9</strong> up to 32K. †Likewise, <code>9× β = 0.50</code>’s lone 8K agentic miss hit the 768-token cutoff right after opening <code>{"tool":"patch_service",</code>; its 24K split scored 4/4.</small></p>

<h2 class="xb-section" id="explorer"><span>06</span>What do extra passes buy?</h2>

<p>Choose a depth to compare accuracy, decode speed and memory on the clean base model. Each group of three passes shares a fresh KV anchor. Black ticks mark the stock score in each subject.</p>

<figure class="mb-explorer" id="fig-explorer" data-mb-explorer>
<div class="mb-exp-top">
  <div class="mb-exp-title">Fig. 06 &nbsp; / &nbsp; Inkling-2-Mini · RTX 4090</div>
  <div class="mb-depth-btns" role="group" aria-label="Choose Inkling Macro-Breath depth">
    <button type="button" data-cfg="base_p3" aria-pressed="false">3× Stock</button>
    <button type="button" data-cfg="mb_2x3" data-peak="true" aria-pressed="true">6× (2×3)</button>
    <button type="button" data-cfg="mb_3x3" aria-pressed="false">9× (3×3)</button>
    <button type="button" data-cfg="mb_4x3" aria-pressed="false">12× (4×3)</button>
    <button type="button" data-cfg="mb_5x3" aria-pressed="false">15× (5×3)</button>
  </div>
</div>
<div class="mb-exp-panel" hidden>
  <div class="mb-pipeline" data-pipe></div>
  <div class="mb-kpis" data-kpis></div>
  <div class="mb-subj-grid" data-subjs></div>
  <div class="mb-exp-note" aria-live="polite" data-note></div>
</div>
<div class="mb-scroll" role="region" tabindex="0" aria-label="Depth comparison table">
<table class="mb-fallback" aria-label="Clean base Macro-Breath scaling ladder 3x to 15x">
<thead>
<tr>
  <th scope="col">Depth</th>
  <th scope="col" class="num">MMLU-320</th>
  <th scope="col" class="num">ARC-200</th>
  <th scope="col" class="num">WT2 PPL</th>
  <th scope="col" class="num">Decode</th>
  <th scope="col" class="num">48K TTFT</th>
  <th scope="col" class="num">128K VRAM</th>
</tr>
</thead>
<tbody>
<tr data-cfg="base_p3"><th scope="row">3× Stock</th><td class="num">54.06%</td><td class="num">89.5%</td><td class="num">6.582</td><td class="num">132.0 t/s</td><td class="num">7.51s</td><td class="num">19.87 GiB</td></tr>
<tr data-cfg="mb_2x3" class="is-active"><th scope="row">6× (2×3)</th><td class="num">60.00%</td><td class="num">89.0%</td><td class="num">6.640</td><td class="num">75.8 t/s</td><td class="num">13.12s</td><td class="num">20.67 GiB</td></tr>
<tr data-cfg="mb_3x3"><th scope="row">9× (3×3)</th><td class="num">58.13%</td><td class="num">89.0%</td><td class="num">6.634</td><td class="num">54.0 t/s</td><td class="num">18.82s</td><td class="num">21.45 GiB</td></tr>
<tr data-cfg="mb_4x3"><th scope="row">12× (4×3)</th><td class="num">56.56%</td><td class="num">88.0%</td><td class="num">6.646</td><td class="num">41.7 t/s</td><td class="num">24.60s</td><td class="num">22.23 GiB</td></tr>
<tr data-cfg="mb_5x3"><th scope="row">15× (5×3)</th><td class="num">55.94%</td><td class="num">87.0%</td><td class="num">6.644</td><td class="num">33.9 t/s</td><td class="num">30.27s</td><td class="num">23.01 GiB</td></tr>
</tbody>
</table>
</div>
<figcaption>All five rows are measured directly on the same RTX 4090 (<code>enable_thinking: false</code> 128-token steady decode, 45,851-token prefill for 48K TTFT, <code>128K max_ctx</code>). Data is embedded offline; click any depth pill or table row to compare subjects.</figcaption>
<script type="application/json">{"configs":[{"id":"base_p3","passes":3,"beta":0.0,"mmlu_acc":54.06,"mmlu_correct":173,"mcnemar":"baseline","arc_acc":89.5,"wt2_ppl":6.5824,"lambada_ppl":16.231,"decode_tps":131.96,"ms_per_tok":7.58,"vram_mib":20346,"ttft_48k":7.506,"prefill_48k":6108.9,"by_subject":{"abstract_algebra":40.0,"college_computer_science":70.0,"college_mathematics":30.0,"college_physics":50.0,"computer_security":75.0,"electrical_engineering":65.0,"formal_logic":42.5,"machine_learning":60.0},"part2_summary":"GSM8K 29/30 \u00b7 MBPP 19/20 \u00b7 Needles 9/9 \u00b7 JSON 8/8","note":"Stock 3-pass Inkling-2-Mini (clean base, lora_scale=0.0). Fastest decode and lowest raw WikiText-2 PPL, with 54.06% zero-CoT MMLU-Hard and 29/30 GSM8K."},{"id":"mb_2x3","passes":6,"beta":0.3,"mmlu_acc":60.0,"mmlu_correct":192,"mcnemar":"+26/-7, p=0.0013","arc_acc":89.0,"wt2_ppl":6.6403,"lambada_ppl":16.416,"decode_tps":75.83,"ms_per_tok":13.19,"vram_mib":21168,"ttft_48k":13.116,"prefill_48k":3495.8,"by_subject":{"abstract_algebra":35.0,"college_computer_science":77.5,"college_mathematics":35.0,"college_physics":57.5,"computer_security":82.5,"electrical_engineering":72.5,"formal_logic":55.0,"machine_learning":65.0},"part2_summary":"Part 1 Needles 5/6 (512-tok cap)","note":"Peak zero-CoT reasoning sweet spot: +5.94 pp MMLU-Hard (+26/-7, exact p=0.0013), winning 7 of 8 STEM/CS/Logic subjects for just +0.80 GiB VRAM and 75.8 tok/s steady decode."},{"id":"mb_3x3","passes":9,"beta":0.3,"mmlu_acc":58.13,"mmlu_correct":186,"mcnemar":"+22/-9, p=0.0294","arc_acc":89.0,"wt2_ppl":6.6344,"lambada_ppl":16.46,"decode_tps":53.99,"ms_per_tok":18.52,"vram_mib":21960,"ttft_48k":18.818,"prefill_48k":2436.6,"by_subject":{"abstract_algebra":32.5,"college_computer_science":77.5,"college_mathematics":30.0,"college_physics":55.0,"computer_security":85.0,"electrical_engineering":67.5,"formal_logic":55.0,"machine_learning":62.5},"part2_summary":"GSM8K 30/30 \u00b7 MBPP 18/20 \u00b7 Needles 9/9 \u00b7 JSON 8/8","note":"3 full breaths (9\u00d7): +4.06 pp MMLU-Hard (+22/-9, p=0.0294), 30/30 GSM8K (-21 tok vs base), 9/9 4K\u201332K needles, and 8/8 strict-JSON 4-hop tool calls at 8K\u201324K."},{"id":"mb_4x3","passes":12,"beta":0.3,"mmlu_acc":56.56,"mmlu_correct":181,"mcnemar":"+19/-11, p=0.2005","arc_acc":88.0,"wt2_ppl":6.6458,"lambada_ppl":16.484,"decode_tps":41.71,"ms_per_tok":23.98,"vram_mib":22762,"ttft_48k":24.595,"prefill_48k":1864.2,"by_subject":{"abstract_algebra":30.0,"college_computer_science":75.0,"college_mathematics":32.5,"college_physics":52.5,"computer_security":77.5,"electrical_engineering":70.0,"formal_logic":55.0,"machine_learning":60.0},"part2_summary":"GSM8K 30/30 \u00b7 MBPP 20/21 \u00b7 Needles 9/9 \u00b7 JSON 8/8","note":"4 full breaths (12\u00d7): beat or tied stock 3\u00d7 on EVERY Part 2 task (30/30 GSM8K in 388 tok, 20/30 MBPP CoT, 21/30 MBPP Direct, 9/9 needles, 8/8 JSON) while still +2.50 pp on MMLU-Hard."},{"id":"mb_5x3","passes":15,"beta":0.3,"mmlu_acc":55.94,"mmlu_correct":179,"mcnemar":"+15/-9, p=0.3075","arc_acc":87.0,"wt2_ppl":6.644,"lambada_ppl":16.493,"decode_tps":33.92,"ms_per_tok":29.48,"vram_mib":23566,"ttft_48k":30.271,"prefill_48k":1514.7,"by_subject":{"abstract_algebra":30.0,"college_computer_science":77.5,"college_mathematics":32.5,"college_physics":52.5,"computer_security":80.0,"electrical_engineering":67.5,"formal_logic":50.0,"machine_learning":57.5},"part2_summary":"Part 1 Needles 6/6 (512-tok cap)","note":"5 full breaths (15\u00d7): remains coherent and +1.88 pp above base on MMLU-Hard with flat WT2 PPL (6.644) and shrinking steps across the five measured cycles \u2014 though static-bridge over-smoothing nudges ARC-C down to 87.0%."}]}</script>
</figure>
<script defer src="../macro-breath/explorer.js"></script>

<h2 class="xb-section" id="failures"><span>07</span>Where the bridge breaks</h2>

<p>Any result that looks like a free lunch deserves an aggressive attempt to break it. Alongside the wins above, our sweep mapped five concrete failure modes and boundaries—and each one teaches us something structural about looped transformers:</p>

<figure class="ap-plate" id="fig-failures">
<div class="xb-heading"><span>Fig. 07 &nbsp; / &nbsp; Subject deltas, the α_id orthogonal noise cliff &amp; LoRA calibration boundary</span><a href="media/macro-breath/subject-diff-and-failure-map.svg">Full size ↗</a></div>
<a class="xb-image" href="media/macro-breath/subject-diff-and-failure-map.svg"><img src="media/macro-breath/subject-diff-and-failure-map.svg" width="1000" height="474" loading="lazy" alt="Three-panel analysis. Left: MMLU-Hard per-subject deltas at 6x show 7 of 8 subjects rising (+5 to +12.5 pp) while Abstract Algebra falls -5 pp. Top right: sweeping alpha_id from 0 to 1 crashes MMLU-Hard monotonically down to 46.6% at 12x. Bottom right: applying a base bridge onto an active LoRA drops MMLU from 62.8% to 59.7%, while recalibrating a LoRA-matched bridge recovers to 61.9% (9x) and 63.4% (12x)."></a>
<figcaption><b>Left:</b> 6× wins broadly across symbolic logic, CS, physics, security, and engineering, while monotonically eroding Abstract Algebra. <b>Top right:</b> never leak unrotated <code>P_⊥</code> across the 79.3° twist. <b>Bottom right:</b> bridges are LoRA-specific and partially overlap with LoRA fine-tuning gains.</figcaption>
</figure>

<div class="mb-cards" aria-label="Primary failure modes of Macro-Breath looping">
<div class="mb-card is-fail">
  <div class="mb-card-head"><span class="mb-card-title">1 · Orthogonal leak (α_id)</span><span class="mb-badge fail">−7.5 pp @ 12×</span></div>
  <div class="mb-card-meta">MMLU: 57.2% → 55.3% → 51.6% → 49.7% (9×) · 46.6% (12×)</div>
  <p>Letting unrotated <code>P_⊥ x_c</code> cross the breath boundary injects 80°-misaligned high-frequency directions straight into <code>L6</code>. Keep <code>α_id = 0.0</code> (or ≤ 0.25); <code>B1₀</code> already preserves exact literal memory.</p>
</div>
<div class="mb-card is-warn">
  <div class="mb-card-head"><span class="mb-card-title">2 · Static over-smoothing</span><span class="mb-badge warn">Peaks at 6×</span></div>
  <div class="mb-card-meta">MMLU: 60.0% (6×) → 58.1% (9×) → 56.6% (12×) → 55.9% (15×)</div>
  <p>Iterating one static rank-256 Procrustes matrix contracts toward its calibration subspace. After breath 1’s jump, further breaths gently erode <code>ARC-C</code> (89.5 → 87.0%) and <code>abstract_algebra</code> (40 → 30%).</p>
</div>
<div class="mb-card is-warn">
  <div class="mb-card-head"><span class="mb-card-title">3 · LoRA geometry shift</span><span class="mb-badge warn">Recalibrate (10s)</span></div>
  <div class="mb-card-meta">Base bridge on LoRA: −3.1 pp · Matched LoRA 12×: +0.63 pp</div>
  <p>A LoRA shifts the <code>E[2] ↔ B1</code> twist, so a base bridge hurts when the LoRA is active (62.8% → 59.7%). Recalibrating with the LoRA active restores stability (63.4% at 12×), but gains partially overlap because the LoRA itself already lifted base MMLU from 54.1% to 62.8%.</p>
</div>
</div>

<p>Two additional systems boundaries round out the honest picture:</p>

<ul>
<li><b>Compute &amp; VRAM scaling (not literally free, just zero-training).</b> Each additional 3-pass breath adds roughly <strong>+0.78 GiB</strong> of LoopDelta-TQ KV cache at 128K <code>max_ctx</code> and scales prefill/decode latency linearly (<code>6×</code> ≈ 1.7× slower, <code>9×</code> ≈ 2.5×, <code>12×</code> ≈ 3.2×, <code>15×</code> ≈ 4.0×). Pushing to <code>18× (6×3)</code> exceeds 24 GiB VRAM at 128K context on an RTX 4090 without shrinking <code>max_ctx</code> or offloading KV to the sidecar GPU. On <code>MBPP-Direct</code>, stock <code>3×</code> stopped cleanly on 30/30 prompts (100%), whereas <code>9×</code> and <code>12×</code> each had 1/30 hit the 512-token cap with an unclosed code block (97% stop rate).</li>
<li><b>Multi-client hot-swap caution.</b> During an earlier uninterrupted run, an external client evicted Inkling for Qwen 4 mid-benchmark and triggered one <code>cudaErrorIllegalAddress</code> upon immediate reload into 9-pass Macro-Breath; isolated reload repros and 30+ subsequent minutes of Part 1 and Part 2 benchmarks ran with zero errors, so the race is rare, but worth auditing across cross-model VRAM eviction paths.</li>
</ul>

<h3>What comes next</h3>

<p>Three follow-ups fall straight out of this work—and half the CUDA machinery is already compiled into Autobrane:</p>

<ol>
<li><b>Adaptive per-token breathing via the built-in sigmoid gate.</b> Notice <code>apply_breath_bridge_f32</code> already accepts a per-token linear gate <code>g(x_c) = σ(wᵀx_c + b)</code> so <code>β_eff = β · g</code>. Fitting a tiny gate—or conditioning <code>β</code> on token entropy / residual norm—lets routine syntactic tokens pass through at <code>β ≈ 0</code> (preserving exact <code>3×</code> perplexity and preventing <code>abstract_algebra</code> / <code>ARC-C</code> over-smoothing) while opening <code>β ≈ 0.30–0.40</code> selectively on hard reasoning tokens.</li>
<li><b>Benchmarking <code>6× (2×3)</code> on full generative suites and LoRA-matched checkpoints.</b> We discovered the <code>6×</code> zero-CoT peak (<code>60.00%</code>) <em>after</em> Part 2 had already focused on <code>9×</code> and <code>12×</code>; running Part 2 and a LoRA-matched <code>6×</code> sweep will tell us whether <code>2×3</code> is the universal daily-driver default.</li>
<li><b>Breath-specific bridges (<code>Q_proc^{(1)} ≠ Q_proc^{(2)}</code>).</b> Right now breaths 1, 2, 3, and 4 all reuse the same static <code>E[2] → B1</code> rotation. Allowing a second lightweight rank-256 matrix specialized for <code>E[5] → B1</code> could turn the gentle post-<code>6×</code> decay into a true monotonic multi-breath climb.</li>
</ol>

<h3>Try it yourself inside Autobrane</h3>

<p>Macro-Breath looping and native GPU Procrustes calibration are built directly into Autobrane’s Inkling runner—with zero Python dependencies—accessible from <strong>Autobrane Studio</strong> (the Inkling card’s <code>LOOP PASSES</code> / <code>MACRO-BREATH</code> / <code>CALIBRATE (~10s)</code> controls), <code>autobrane-ctl</code>, <code>config.yaml</code>, or the live HTTP API:</p>

<pre class="mb-code"><code># 1) One-command native GPU Procrustes calibration + live 6x (2x3) activation:
autobrane-ctl loop-calibrate inkling --passes 6 --beta 0.30 --alpha-id 0.0

# 2) Or call the HTTP endpoint directly (saves .npz under ~/.local/share/autobrane/breath_bridges/):
curl -s http://127.0.0.1:8010/v1/loop/calibrate \
  -H "Content-Type: application/json" \
  -d '{"model":"inkling","loop_passes":6,"breath_len":3,"breath_beta":0.30,"breath_alpha_id":0.0,"rank":256}'

# 3) Live hot-swap between Stock 3x, Macro-Breath 6x/9x/12x/15x, or Naive (breath_len=0) A/B:
autobrane-ctl loop-set inkling 12 --breath 3 --beta 0.30 --alpha-id 0.0
autobrane-ctl loop-set inkling 3  --breath 0 --beta 0.0</code></pre>

<h3>Data, bridges, and companion projects</h3>

<p>All measured depth-ladder, MMLU-Hard per-subject, Part 2 generative, and RTX 4090 telemetry figures plotted in this article are archived offline in <a href="../macro-breath/inkling-breath-data.json">inkling-breath-data.json</a>. The underlying RTX 4090 Inkling-2-Mini engine and LoopDelta-TQ KV cache compression are documented in <a href="../projects/squidling.html">Squidling</a>, the activation-space probing stack is detailed in <a href="autobranes-and-xenobranes.html">Autobranes and Xenobranes</a> and <a href="thick-branes-and-xenorepresentations.html">Thick Branes and Xenorepresentations</a>, and our from-scratch multi-pass recurrent transformer study lives in <a href="choir-and-the-toroid-transformer.html">Choir and the Toroid Transformer</a>.</p>
