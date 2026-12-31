---
title: Xeno-Training Choir: Hunting Unvoiced Circuits with Qwen 4
date: 2026-12-31
summary: Can a cross-model map choose what a smaller model should read next? We used Qwen 4 to select passages, SmolLM2 to teach Choir, and a shuffled exam to catch a misleading gain.
tags: Architecture, Distillation, Plural Models, Mechanistic interpretability, Sparse Autoencoders, CUDA
project: toroid
draft: false
custom_header: true
---

<link rel="stylesheet" href="../xenobrane/article.css">
<link rel="stylesheet" href="../xenobrane/autobranes.css">
<link rel="stylesheet" href="../macro-breath/macro-breath.css">
<link rel="stylesheet" href="../frozen-channel/cook.css">
<link rel="stylesheet" href="../xeno-training/xeno-explorer.css">

<header class="xb-intro ap-top" id="overview">
<div>
<div class="xb-kicker">From Xenobranes to training &nbsp; / &nbsp; Choir XT</div>
<h1><span class="auto">Xeno-Training</span> <em>Choir</em></h1>
<p>Could we use a Xenobrane to choose what Choir should read next? We tried it with 14,438 features from Qwen 4 and a single RTX 4090.</p>
<nav aria-label="Article shortcuts">
<a class="xb-paper" href="#explorer">Compare seven runs <span>↓</span></a>
<a href="#pilot">The pilot</a>
<a href="#trap">The failed run</a>
</nav>
</div>
<figure class="fc-orbits">
<a href="media/xeno-training/xeno-pipeline.svg"><img src="media/xeno-training/xeno-pipeline.svg" width="920" height="660" fetchpriority="high" alt="Six distributions of Base Choir’s ability to predict Qwen features. Of 14,438 features, 4,271 were weak, 8,577 partial and 1,590 matched."></a>
<figcaption>Each ridge shows how well Choir predicts a group of Qwen features. The orange tails are where we went looking for training data.</figcaption>
</figure>
</header>

<nav class="xb-index ap-index" aria-label="Article sections">
<a href="#telescope">The map</a><a href="#pilot">Four arms</a><a href="#trap">The exam</a><a href="#kd-leap">Two teachers</a><a href="#muses">Nine Muses</a><a href="#explorer">Run explorer</a><a href="#ceiling">Results</a>
</nav>

<aside class="mb-findings" aria-label="Key findings">
<a href="#pilot"><small>Passage selection</small><b>+75 answers</b><span>against random selection on 9,165 questions. Just one more than the untouched trunk.</span></a>
<a href="#trap"><small>Shuffled options</small><b>−5.26 points</b><span>on MMLU for the checkpoint with our highest seven-task average. We discarded it.</span></a>
<a href="#explorer"><small>Weak matches</small><b>4,271 → 3,109</b><span>Qwen features below our correlation cutoff, from Base to XT.</span></a>
</aside>

<p>In <a href="choir-and-the-toroid-transformer.html#answers">the first Choir post</a>, I asked the model a question about feedback loops. Halfway through this training run, I asked it again.</p>

<figure class="xt-quote">
<div>Prompt</div>
<blockquote>“When two feedback loops lock into resonance, how do you tell harmony from runaway failure?”</blockquote>
<div>Choir R2 &nbsp; / &nbsp; opening lines</div>
<blockquote>“A) Look at the top of the head. If the two adjacent triangles touch, the guitar is locked into resonance.<br> B) Look at the bottom of the head. If the two adjacent triangles do not touch, the guitar is locked into non-resonant resonance.”</blockquote>
</figure>

<p>I hadn’t asked for an exam. I hadn’t mentioned a guitar. And this checkpoint had just posted the <em>best</em> multiple-choice average we’d seen. To explain how we got there, I need to go back to the map.</p>

<h2 class="xb-section" id="telescope"><span>01</span>Can a map choose the next passage?</h2>

<p>In <a href="autobranes-and-xenobranes.html#pair">Autobranes and Xenobranes</a>, we gave different models the same prompts and used those shared landmarks to compare their internal representations. The original Xenobrane aligned several models into a common reference. For training, I wanted a more directional question. <strong>When a feature lights up in Qwen 4, can we predict that response from Choir?</strong></p>

<p>We started with <a href="choir-and-the-toroid-transformer.html">Choir-1.15B</a>, pretrained on 11.4 billion tokens. Its shared trunk feeds nine parallel voices called Muses. We had a 24 GB RTX 4090 for the next stage. Every passage we chose meant skipping another.</p>

<p>We fed both models the same 2,400 passages. On Qwen’s side, a sparse autoencoder (SAE) at layer 29 keeps the 48 strongest activations out of 16,384 features per token. On Choir’s side, we recorded the trunk, each Muse and the merged output. We fitted a linear predictor for each eligible Qwen feature and scored it on 480 held-out passages.</p>

<p>Look at three features that fire around Rust’s <code>cfg</code> attribute. Similar-looking text can give us very different results.</p>

<figure class="xt-samples">
<div class="xb-heading"><span>Base Choir &nbsp; / &nbsp; Rust examples</span><span>Held-out r</span></div>
<div class="xt-sample"><span>#4424</span><samp>#[cfg(any(target_os =</samp><b>0.1814</b></div>
<div class="xt-sample"><span>#2729</span><samp>cfg(any(target_os = "macos",</samp><b>0.3450</b></div>
<div class="xt-sample"><span>#731</span><samp>cfg(test)] mod tests {</samp><b>0.6835</b></div>
<figcaption>Excerpts from high-activation contexts. Feature 4424 fired in only 12 passages and feature 731 in 257. Frequency alone can affect how reliably we estimate a correlation.</figcaption>
</figure>

<p>We called a feature <em>unvoiced</em> when the correlation between predicted and observed activation fell below 0.25. That gave us 4,271 candidates. A low score means our probe struggled to recover the feature. Choir might still represent the same idea elsewhere, or in a form a linear probe misses.</p>

<figure class="xt-cut" hidden>
<div class="xb-heading">Move the cutoff &nbsp; / &nbsp; Base Choir</div>
<div class="xt-controls"><label for="xt-limit">Weak if r &lt; <output for="xt-limit">0.25</output></label>
<select aria-label="Feature domain"><option value="all">All six domains</option><option value="cosmopedia">Cosmopedia</option><option value="fineweb">FineWeb-Edu</option><option value="gutenberg">Gutenberg</option><option value="finemath">FineMath</option><option value="code">Code</option><option value="wikipedia">Wikipedia</option></select></div>
<input type="range" min="5" max="55" value="25" id="xt-limit">
<div class="xt-ticks"><span>0.05</span><button type="button">Reset to 0.25</button><span>0.55</span></div>
<div class="xt-stack" aria-hidden="true"><i></i><i></i><i></i></div>
<div class="xt-reading" aria-live="polite"></div>
<figcaption>Only the label changes. The probe and the strong-match cutoff of 0.55 stay fixed. Exploratory counts use saved correlations rounded to four decimal places. At 0.25 and 0.55 we use the original classifications.</figcaption>
</figure>

<details class="xt-method">
<summary>How we measured 14,438 features</summary>
<p>We kept features active in at least 12 passages overall, at least three validation passages and at most 45% of all passages. For each passage, the target was <code>log(1 + peak activation)</code>. The predictor used the concatenated means of Choir’s 2,048-dimensional trunk and merged states. We fitted ridge regression on 1,920 passages and measured Pearson’s <i>r</i> on the remaining 480. We also tested all eleven states individually.</p>
<p>Mean correlation was 0.3433, compared with −0.0038 for a shuffled control. We counted 8,577 partial matches (0.25 ≤ <i>r</i> &lt; 0.55) and 1,590 strong matches (<i>r</i> ≥ 0.55). The opening ridges show smoothed distributions normalized within each feature’s strongest domain. Orange dots mark 0.25.</p>
<p>We reused this reference to guide later rounds. The 480 passages were held out from fitting the probes, but repeated checks made them part of model development. We also evaluated downstream tasks and open-ended generation.</p>
</details>

<figure class="ap-plate" id="fig-sae">
<div class="xb-heading"><span>Fig. 01 &nbsp; / &nbsp; The same probe before and after training</span><a href="media/xeno-training/sae-recovery-and-efficiency.svg">Full size ↗</a></div>
<a class="xb-image" href="media/xeno-training/sae-recovery-and-efficiency.svg"><picture><source media="(max-width: 640px)" srcset="../media/xeno-training/domains-mobile.svg"><img src="media/xeno-training/sae-recovery-and-efficiency.svg" width="840" height="490" loading="lazy" alt="The weak share fell in all six domains. Textbooks fell from 41.2% to 30.4% and Wikipedia from 18.6% to 13.1%."></picture></a>
<figcaption>We assign each feature to the domain where it has the highest mean response. The largest declines came in Cosmopedia textbooks and FineWeb-Edu. These are changes in the share of weak features, measured in percentage points.</figcaption>
</figure>

<h2 class="xb-section" id="pilot"><span>02</span>Choose the text or copy the activation?</h2>

<p>We could use Qwen’s features twice. First, rank passages by how strongly they activate the weakly matched features. Then, while Choir reads those passages, ask it to reproduce Qwen’s feature vector. Which step actually helps?</p>

<p>We scored 5,000 passages by summing the log-scaled peak activations of the 4,271 weak features. One arm read 2,500 passages drawn at random. The other three read the highest-scoring half. Each started from the same trunk and trained a rank-32 adapter for two epochs. The last two arms read the same selected text, but one received feature targets shuffled between passages. We then scored all five models on the same 9,165 questions.</p>

<figure class="xt-pilot">
<div class="xb-heading"><span>Correct answers</span><span>Change from baseline</span></div>
<div class="xt-arm"><span>Untouched trunk</span><b>3,789</b><i style="--delta:0.000%"></i><strong>0</strong></div>
<div class="xt-arm"><span>Random text</span><b>3,715</b><i style="--delta:80.475%"></i><strong>-74</strong></div>
<div class="xt-arm"><span>Selected text</span><b>3,790</b><i style="--delta:1.088%"></i><strong>+1</strong></div>
<div class="xt-arm"><span>Selected + shuffled targets</span><b>3,778</b><i style="--delta:11.963%"></i><strong>-11</strong></div>
<div class="xt-arm"><span>Selected + real targets</span><b>3,777</b><i style="--delta:13.050%"></i><strong>-12</strong></div>
<figcaption>Combined accuracy across SciQ, OpenBookQA, ARC-Easy, ARC-Challenge, MMLU and WinoGrande. The bars show change in correct answers relative to the untouched trunk.</figcaption>
</figure>

<p><strong>Selected text beat random text by 75 answers.</strong> On 313 questions selection turned a miss into a hit. On 238 it did the reverse (two-sided McNemar <i>p</i> = 0.0016). WikiText-103 improved from 1.1071 to 1.1007 bits per byte. The untouched trunk puts that result in perspective. Most of the gap came from avoiding the damage the random run did.</p>

<p>Real feature targets finished one answer behind shuffled targets (<i>p</i> = 1.0). We saw no extra accuracy from this particular mean-squared-error loss on pooled features. We kept using the SAE to select text.</p>

<h2 class="xb-section" id="trap"><span>03</span>The checkpoint that wrote its own exam</h2>

<p>Our first scaled run, R1, added 27 million tokens of selected prose and explanatory essays. Mean feature correlation rose from 0.3433 to 0.3744. The weak count fell by 953. Average accuracy across seven tasks rose from 47.62% to 48.48%.</p>

<p>In R2 we spent another 40 million tokens, this time mixing in 25% synthetic multiple-choice material. Avg-7 reached <strong>49.79%</strong>. Then we got that answer about a guitar.</p>

<p>We shuffled the choices on MMLU and updated the answer key. The question and the four possible answers stayed the same. Accuracy fell from <strong>29.30% to 24.04%</strong>. Changing the wrapper on ARC-Challenge also cost four points, from 34.2% to 30.2%.</p>

<figure class="ap-plate" id="fig-trap">
<div class="xb-heading"><span>Fig. 02 &nbsp; / &nbsp; How much did the format matter?</span><a href="media/xeno-training/anti-benchmax-trap.svg">Full size ↗</a></div>
<a class="xb-image" href="media/xeno-training/anti-benchmax-trap.svg"><picture><source media="(max-width: 640px)" srcset="../media/xeno-training/format-mobile.svg"><img src="media/xeno-training/anti-benchmax-trap.svg" width="840" height="490" loading="lazy" alt="R2 lost 5.26 percentage points when MMLU options were reordered. XT still lost 2.45 points."></picture></a>
<figcaption>The numeric condition also shuffles the options and changes the wrapper. Its repeated 24.21% warrants checking the individual predictions. The simpler shuffle isolates answer order. Even XT shows some sensitivity.</figcaption>
</figure>

<p>Other signals were moving in the wrong direction too. Mean feature correlation slipped to 0.3736, the weak count rose from 3,318 to 3,330 and WikiText worsened from 1.0833 to 1.0853 bits per byte. We discarded R2 and went back to R1.</p>

<p>For the next runs we excluded exam templates and screened passages for eight-token overlaps with the benchmark and probe corpora. Our evaluation grew to cover five questions. Could we recover the reference features? Did gains survive a format change? Did they carry to other tasks? Could Choir still answer in prose? And were the nine Muses still doing different work?</p>

<h2 class="xb-section" id="kd-leap"><span>04</span>One model picks the text. Another teaches.</h2>

<p>Qwen could tell us where to look. Its tokenizer made it awkward to compare next-token probabilities with Choir’s. SmolLM2-1.7B shares Choir’s 49,152-token vocabulary, so we could compare the two distributions directly.</p>

<p>Consider a sentence with several plausible endings. Ordinary next-token training tells Choir which ending the author chose. A teacher distribution also tells it which alternatives were close. We used forward KL divergence to bring Choir’s predictions closer to SmolLM2’s, alongside the ordinary next-token loss.</p>

<figure class="xt-branch">
<div class="xb-heading"><span>Two branches from R1</span><span>3,318 weak features</span></div>
<div class="xt-fork"><div><b>R3 · Next-token loss</b><span>32.8M trunk tokens</span><strong>43 fewer</strong><span>1.31 per million</span></div><div><b>KD1 · Distillation</b><span>16.4M trunk tokens</span><strong>171 fewer</strong><span>10.43 per million</span></div></div>
<figcaption>We subtract each branch’s final count from R1’s and divide by millions of trunk training tokens. The denominator excludes the later Muse training phases and teacher computation.</figcaption>
</figure>

<p>That’s about <strong>eight times the net reduction per million trunk tokens</strong>. KD1 also compressed WikiText better than R3 (1.0719 versus 1.0987 bits per byte), and BoolQ accuracy held up when we switched to True/False (60.2% to 60.0%). The two branches differed in their training mix and Muse routing too. We can’t assign the whole eightfold difference to the loss function.</p>

<h3>At 2:30 a.m., the wrong metric was winning</h3>

<p>In the overnight KD3 run, we tried matching the teacher’s hidden state just before the vocabulary projection. By step 1,100, cosine similarity had climbed from 0.738 to 0.899. Meanwhile WikiText deteriorated from 1.077 to 1.109 bits per byte and LAMBADA perplexity jumped from 28 to 42. We stopped the run.</p>

<p>We removed the hidden-state loss and tested three settings. At the same learning rate, forward KL scored 48.83% on Avg-7 versus 48.64% for skewed Jensen–Shannon divergence. A higher learning rate with forward KL reached 48.97%, though the lower rate still led on the combined score. For the final run we used forward KL and let the hidden states move freely.</p>

<h2 class="xb-section" id="muses"><span>05</span>Who gets to study which passage?</h2>

<p>Choir’s nine voices share a trunk. They can exchange information, and a learned router called MuseMerge decides how much each contributes. In R3, the Muses saw mostly mixed text and we penalized departures from the trunk. Urania’s mean weight on physics and math fell from 51.3% to 48.7%.</p>

<p>In KD1 we let the router choose material for each Muse. Of 55,491 passages, Urania was the first choice for 12,397. Clio led on 13,686. Polyhymnia led on only 1,327. Training on those counts directly would give some voices ten times the practice of others.</p>

<p>We capped each set at 9,000 passages and filled smaller ones to 4,500 using the strongest remaining affinities for that Muse. A passage could appear in more than one set. We used the source labels to inspect the resulting sets.</p>

<figure class="ap-plate" id="fig-muses">
<div class="xb-heading"><span>Fig. 03 &nbsp; / &nbsp; The nine curricula</span><a href="media/xeno-training/muse-self-routing-and-pareto.svg">Full size ↗</a></div>
<a class="xb-image" href="media/xeno-training/muse-self-routing-and-pareto.svg"><picture><source media="(max-width: 640px)" srcset="../media/xeno-training/muses-mobile.svg"><img src="media/xeno-training/muse-self-routing-and-pareto.svg" width="900" height="630" loading="lazy" alt="Urania’s set was 82.6% math, Terpsichore’s 70.9% code and Thalia’s 71.6% textbooks. Melpomene drew similar shares from textbooks, educational web text and Wikipedia."></picture></a>
<figcaption>Each row shows the mix within one Muse’s training set. The full-size matrix includes placement counts. A dash means zero. Textbook, Web and Books refer to Cosmopedia, FineWeb-Edu and Project Gutenberg.</figcaption>
</figure>

<p>Urania got 7,431 math passages and just ten from Gutenberg. Clio got 3,235 from Gutenberg and thirteen from math. Melpomene was the interesting exception, splitting almost evenly across textbooks, educational web pages and Wikipedia.</p>

<p>After solo practice we trained the coupled model again. In XT, Urania’s physics and math weight reached 57.2%. Pairwise cosine similarities between the nine weight updates ranged from −0.00145 to +0.00220, averaging −0.00002. The updates point in nearly perpendicular directions. To find out which voices the answers depend on, we’d need to intervene on the voices themselves.</p>

<h2 class="xb-section" id="explorer"><span>06</span>Follow the runs from Base to XT</h2>

<p>Try comparing R2 with R1. Then jump from KD2 to XT. The checkpoint with the fewest weak features didn’t win on every measure.</p>

<figure class="xt-lineage">
<a href="media/xeno-training/checkpoint-lineage.svg"><img src="media/xeno-training/checkpoint-lineage.svg" width="780" height="235" loading="lazy" alt="Base led to R1. R2, R3 and KD1 branched from R1. KD1 and its successor KD2 were averaged to initialize XT."></a>
<figcaption>R2 and R3 ended on their own branches. Only the KD1 branch continued to the released model.</figcaption>
</figure>

<figure class="xt-explorer" id="run-explorer" hidden>
<div class="xb-heading"><span>Training runs</span><span>Coupled Choir · 14,438 features</span></div>
<div class="xt-tabs" role="group" aria-label="Select training run"></div>
<div class="xt-head">
  <div class="xt-title" data-xt-title aria-live="polite"></div>
  <span class="xt-badge ok" data-xt-badge></span>
</div>
<div class="xt-kpis">
  <div class="xt-kpi"><small></small><b></b><span></span></div>
  <div class="xt-kpi"><small></small><b></b><span></span></div>
  <div class="xt-kpi"><small></small><b></b><span></span></div>
  <div class="xt-kpi"><small></small><b></b><span></span></div>
</div>
<div class="xt-manifold">
  <div class="xt-manifold-lbl" data-xt-manifold-lbl></div>
  <div class="xt-stack" aria-hidden="true"><i></i><i></i><i></i></div>
</div>
<div class="xt-legend">Weak features by domain · 0–50% scale · vertical mark shows Base</div><div class="xt-doms"></div>
<div class="xt-note" data-xt-note></div>
</figure>

<p>R2, R3 and KD1 all branched from R1. KD2 continued from KD1 and refreshed the feature audit midway. For KD3 we averaged the KD1 and KD2 weights, then trained for another 101.7 million tokens across the trunk and Muse phases. That 6.6-hour run became Choir XT. We then fine-tuned a separate chat version.</p>

<h2 class="xb-section" id="ceiling"><span>07</span>What survived the overnight run?</h2>

<p>Across the same 14,438 features, mean correlation rose from <strong>0.3433 to 0.3836</strong>. The weak group shrank by 27.2% and the strong group grew by 42.7%, from 1,590 to 2,269. These are net changes in group sizes. They don’t tell us how many distinct concepts Choir learned.</p>

<p>On the seven-task comparison below, the coupled model went from 47.62% to 49.25%. The trunk alone went from 47.02% to 49.23%. XT Chat reached 49.41%, close to Pythia-1.4B’s 49.53%. Pythia still compressed WikiText substantially better. A comparison of student token counts also leaves out the cost of training and running both teachers.</p>

<div class="xb-table" tabindex="0" role="region" aria-label="Benchmark comparison for Choir-1.15b-XT and open-weight baselines">
<table>
<caption>Seven-task accuracy and selected checks · pareto_12task evaluation</caption>
<thead>
<tr>
  <th scope="col">Checkpoint</th>
  <th scope="col" class="num">Avg-7</th>
  <th scope="col" class="num">ARC-E</th>
  <th scope="col" class="num">ARC-C</th>
  <th scope="col" class="num">PIQA</th>
  <th scope="col" class="num">Wino</th>
  <th scope="col" class="num">Hella</th>
  <th scope="col" class="num">BoolQ</th>
  <th scope="col" class="num">MMLU</th>
  <th scope="col" class="num">SciQ</th>
  <th scope="col" class="num">WT103 BPB</th>
</tr>
</thead>
<tbody>
<tr>
  <th scope="row"><code>Pythia-1.4B</code> (25B)</th>
  <td class="num">43.41%</td>
  <td class="num">45.4</td>
  <td class="num">26.0</td>
  <td class="num">65.2</td>
  <td class="num">51.0</td>
  <td class="num">32.4</td>
  <td class="num">59.8</td>
  <td class="num">24.04</td>
  <td class="num">49.4</td>
  <td class="num">1.0503</td>
</tr>
<tr>
  <th scope="row"><code>OLMo2-1B</code> (21B)</th>
  <td class="num">46.29%</td>
  <td class="num">51.8</td>
  <td class="num">25.2</td>
  <td class="num">68.0</td>
  <td class="num">51.6</td>
  <td class="num">40.2</td>
  <td class="num">61.8</td>
  <td class="num">25.44</td>
  <td class="num">51.4</td>
  <td class="num">1.0808</td>
</tr>
<tr>
  <th scope="row"><code>Choir-1.15B Base</code> · Trunk (11.4B)</th>
  <td class="num">47.02%</td>
  <td class="num">56.0</td>
  <td class="num">29.8</td>
  <td class="num">69.4</td>
  <td class="num">54.4</td>
  <td class="num">43.2</td>
  <td class="num">52.8</td>
  <td class="num">23.51</td>
  <td class="num">54.0</td>
  <td class="num">1.0848</td>
</tr>
<tr>
  <th scope="row"><code>Choir-1.15B Base</code> · Choir (11.4B)</th>
  <td class="num">47.62%</td>
  <td class="num">57.4</td>
  <td class="num">30.6</td>
  <td class="num">69.6</td>
  <td class="num">55.6</td>
  <td class="num">42.6</td>
  <td class="num">54.2</td>
  <td class="num">23.33</td>
  <td class="num">56.8</td>
  <td class="num">1.0671</td>
</tr>
<tr>
  <th scope="row"><code>Choir-1.15B Base-Chat</code> (11.4B)</th>
  <td class="num">47.88%</td>
  <td class="num">58.2</td>
  <td class="num">30.0</td>
  <td class="num">68.0</td>
  <td class="num">56.8</td>
  <td class="num">42.8</td>
  <td class="num">54.8</td>
  <td class="num">24.56</td>
  <td class="num">56.2</td>
  <td class="num">1.0796</td>
</tr>
<tr class="hi">
  <th scope="row"><code>Choir-1.15b-XT</code> · Trunk</th>
  <td class="num"><strong>49.23%</strong></td>
  <td class="num"><strong>59.6</strong></td>
  <td class="num">30.2</td>
  <td class="num"><strong>69.8</strong></td>
  <td class="num">56.8</td>
  <td class="num">43.6</td>
  <td class="num">58.8</td>
  <td class="num">25.79</td>
  <td class="num">60.4</td>
  <td class="num">1.0765</td>
</tr>
<tr class="hi">
  <th scope="row"><code>Choir-1.15b-XT</code> · Choir</th>
  <td class="num"><strong>49.25%</strong></td>
  <td class="num">59.2</td>
  <td class="num">30.6</td>
  <td class="num">69.0</td>
  <td class="num">58.0</td>
  <td class="num">42.4</td>
  <td class="num">59.6</td>
  <td class="num">25.96</td>
  <td class="num">59.0</td>
  <td class="num"><strong>1.0634</strong></td>
</tr>
<tr class="hi">
  <th scope="row"><code>Choir-1.15b-XT-chat</code> · Choir</th>
  <td class="num"><strong>49.41%</strong></td>
  <td class="num">58.8</td>
  <td class="num"><strong>32.2</strong></td>
  <td class="num">69.6</td>
  <td class="num"><strong>58.2</strong></td>
  <td class="num">42.8</td>
  <td class="num">57.8</td>
  <td class="num"><strong>26.49</strong></td>
  <td class="num">60.2</td>
  <td class="num">1.0753</td>
</tr>
<tr>
  <th scope="row"><code>Pythia-1.4B</code> (300B)</th>
  <td class="num">49.53%</td>
  <td class="num">55.4</td>
  <td class="num">27.6</td>
  <td class="num">68.0</td>
  <td class="num">58.2</td>
  <td class="num">50.2</td>
  <td class="num">64.0</td>
  <td class="num">23.33</td>
  <td class="num">57.0</td>
  <td class="num">0.9136</td>
</tr>
<tr>
  <th scope="row"><code>SmolLM2-360M</code> (4T)</th>
  <td class="num">54.14%</td>
  <td class="num">68.4</td>
  <td class="num">37.8</td>
  <td class="num">69.4</td>
  <td class="num">59.6</td>
  <td class="num">54.6</td>
  <td class="num">63.2</td>
  <td class="num">25.96</td>
  <td class="num">77.0</td>
  <td class="num">0.9645</td>
</tr>
<tr>
  <th scope="row"><code>SmolLM2-1.7B</code> (11T · KD teacher)</th>
  <td class="num">64.02%</td>
  <td class="num">—</td>
  <td class="num">—</td>
  <td class="num">—</td>
  <td class="num">—</td>
  <td class="num">—</td>
  <td class="num">—</td>
  <td class="num">—</td>
  <td class="num">83.0</td>
  <td class="num">0.8351</td>
</tr>
</tbody>
</table>
</div>

<p>KD2 still edged XT on Avg-7 (49.30% versus 49.25%) and WikiText (1.0598 versus 1.0634). XT reduced the weak count by another six. That’s a small return for an overnight run. I’d like to try the selection rule earlier in pretraining, when the map is changing fastest.</p>

<p>The test I want next is simple. Start two runs from the same checkpoint, give them the same teacher and token budget, and match their passages by source and length. Let the feature map choose one set and sample the other at random. Evaluate both on fresh passages and a second reference model. That would tell us how much the map adds beyond picking a better mix of text.</p>

<h3>Open weights &amp; companion posts</h3>

<p>Both released checkpoints—<a href="https://huggingface.co/Multiqueue/Choir-1.15b-XT"><code>Multiqueue/Choir-1.15b-XT</code></a> and <a href="https://huggingface.co/Multiqueue/Choir-1.15b-XT-chat"><code>Multiqueue/Choir-1.15b-XT-chat</code></a>—are public on Hugging Face and wired directly into Autobrane Studio’s one-click Choir switcher.</p>

<p>This post bridges our original architecture writeup <a href="choir-and-the-toroid-transformer.html">Choir and the Toroid Transformer</a>, our sparse-autoencoder probing stack in <a href="autobranes-and-xenobranes.html">Autobranes and Xenobranes</a>, and our test-time selective recurrence study on these exact checkpoints in <a href="let-the-choir-cook.html">Let the Choir Cook: Nine Voices, Frozen Keys, and Four Numbers</a>.</p>

<script type="application/json" id="xt-data">{"runs":[{"id":"base","short":"Base","name":"Base","tokens":"11.4B tokens","badge":"Pretraining","status":"base","sae_r":0.3433,"sae_delta":"Baseline","sae_cls":"neu","matched":1590,"unvoiced":4271,"unv_delta":"Baseline","unv_cls":"neu","avg7":47.62,"avg7_delta":"Baseline","avg7_cls":"neu","wt103":1.0671,"wt_delta":"Baseline","wt_cls":"neu","domains":{"cosmopedia":41.2,"fineweb":35.8,"gutenberg":31.9,"finemath":26.4,"code":24.1,"wikipedia":18.6},"note":"Starting point for the map. The scorecard uses the same pareto_12task comparison throughout this explorer."},{"id":"r1","short":"R1","name":"R1","tokens":"27.0M tokens from Base","badge":"Selected prose","status":"ok","sae_r":0.3744,"sae_delta":"+0.0311 vs Base","sae_cls":"pos","matched":2076,"unvoiced":3318,"unv_delta":"−953 vs Base","unv_cls":"pos","avg7":48.48,"avg7_delta":"+0.86 pp vs Base","avg7_cls":"pos","wt103":1.0833,"wt_delta":"+0.0162 vs Base","wt_cls":"neg","domains":{"cosmopedia":32.3,"fineweb":26.6,"gutenberg":25.2,"finemath":20.3,"code":19.4,"wikipedia":13.5},"note":"953 fewer weak matches. The drop is larger than in any later branch."},{"id":"r2","short":"R2","name":"R2","tokens":"40.0M tokens from R1","badge":"Rejected","status":"fail","sae_r":0.3736,"sae_delta":"+0.0303 vs Base","sae_cls":"pos","matched":2042,"unvoiced":3330,"unv_delta":"−941 vs Base","unv_cls":"pos","avg7":49.79,"avg7_delta":"+2.17 pp vs Base","avg7_cls":"pos","wt103":1.0853,"wt_delta":"+0.0182 vs Base","wt_cls":"neg","domains":{"cosmopedia":32.4,"fineweb":26.2,"gutenberg":25.4,"finemath":20.3,"code":19.7,"wikipedia":13.6},"note":"The multiple-choice mix raised Avg-7 while the weak count rose by 12. MMLU fell 5.26 points after shuffling."},{"id":"r3","short":"R3","name":"R3","tokens":"32.8M trunk tokens from R1","badge":"Prose and code","status":"warn","sae_r":0.3771,"sae_delta":"+0.0338 vs Base","sae_cls":"pos","matched":2136,"unvoiced":3275,"unv_delta":"−996 vs Base","unv_cls":"pos","avg7":48.33,"avg7_delta":"+0.71 pp vs Base","avg7_cls":"pos","wt103":1.0987,"wt_delta":"+0.0316 vs Base","wt_cls":"neg","domains":{"cosmopedia":32.2,"fineweb":26.1,"gutenberg":25.1,"finemath":20.2,"code":18.6,"wikipedia":13.7},"note":"43 fewer weak matches than R1. BoolQ fell from 59.2% to 53.2% with a True/False wrapper."},{"id":"kd1","short":"KD1","name":"KD1","tokens":"16.4M trunk tokens from R1","badge":"Distillation","status":"ok","sae_r":0.382,"sae_delta":"+0.0387 vs Base","sae_cls":"pos","matched":2230,"unvoiced":3147,"unv_delta":"−1,124 vs Base","unv_cls":"pos","avg7":48.59,"avg7_delta":"+0.97 pp vs Base","avg7_cls":"pos","wt103":1.0719,"wt_delta":"+0.0048 vs Base","wt_cls":"neg","domains":{"cosmopedia":30.8,"fineweb":25.1,"gutenberg":23.7,"finemath":19.4,"code":18.2,"wikipedia":13.0},"note":"171 fewer weak matches than R1. The vocabulary teacher and the Muse training mix both changed."},{"id":"kd2","short":"KD2","name":"KD2","tokens":"157M tokens from KD1","badge":"Lowest BPB","status":"ok","sae_r":0.3829,"sae_delta":"+0.0396 vs Base","sae_cls":"pos","matched":2258,"unvoiced":3115,"unv_delta":"−1,156 vs Base","unv_cls":"pos","avg7":49.3,"avg7_delta":"+1.68 pp vs Base","avg7_cls":"pos","wt103":1.0598,"wt_delta":"−0.0073 vs Base","wt_cls":"pos","domains":{"cosmopedia":30.5,"fineweb":25.2,"gutenberg":23.5,"finemath":19.2,"code":17.7,"wikipedia":13.1},"note":"We refreshed the feature audit midway. This run had the lowest WikiText bits per byte of the seven."},{"id":"xt","short":"XT","name":"Choir XT","tokens":"101.7M tokens from the KD1 / KD2 merge","badge":"Released","status":"ok","sae_r":0.3836,"sae_delta":"+0.0403 vs Base","sae_cls":"pos","matched":2269,"unvoiced":3109,"unv_delta":"−1,162 vs Base","unv_cls":"pos","avg7":49.25,"avg7_delta":"+1.63 pp vs Base","avg7_cls":"pos","wt103":1.0634,"wt_delta":"−0.0037 vs Base","wt_cls":"pos","domains":{"cosmopedia":30.4,"fineweb":25.3,"gutenberg":23.5,"finemath":19.3,"code":17.5,"wikipedia":13.1},"note":"Six fewer weak matches than KD2. Avg-7 dipped by 0.05 percentage points. The separate chat checkpoint scored 49.41%."}],"thresholds":{"all":[14438,[286,346,430,541,659,805,942,1087,1258,1463,1648,1860,2067,2306,2543,2784,3085,3374,3676,3969,4271,4607,4968,5302,5664,6022,6367,6745,7121,7467,7830,8185,8501,8822,9163,9476,9780,10065,10318,10559,10846,11104,11342,11575,11800,12011,12213,12381,12541,12692,12848]],"cosmopedia":[2796,[59,77,94,130,158,203,239,277,335,388,432,485,546,612,687,766,857,937,1014,1096,1152,1243,1331,1404,1483,1566,1642,1716,1795,1859,1939,2009,2082,2148,2218,2268,2337,2384,2424,2457,2501,2531,2555,2584,2610,2637,2663,2685,2700,2710,2719]],"fineweb":[1468,[41,50,62,72,79,94,106,126,144,164,185,209,240,274,297,325,363,400,446,486,526,573,631,674,731,781,833,900,936,978,1024,1062,1087,1128,1159,1200,1228,1249,1277,1296,1321,1343,1360,1376,1393,1405,1411,1418,1422,1431,1438]],"gutenberg":[2341,[49,56,70,89,107,135,157,180,207,250,284,315,350,402,437,478,525,581,631,681,747,802,861,909,966,1032,1096,1160,1225,1291,1347,1414,1465,1519,1575,1628,1672,1714,1743,1789,1843,1895,1939,1963,1986,2021,2055,2079,2101,2120,2151]],"finemath":[2734,[54,63,82,102,129,147,170,197,224,269,298,337,367,401,439,473,531,570,619,663,721,784,841,897,962,1024,1089,1159,1234,1305,1360,1437,1487,1548,1624,1695,1753,1813,1867,1918,1980,2034,2085,2140,2201,2241,2283,2315,2349,2386,2422]],"code":[3190,[61,74,86,106,129,160,194,219,249,279,316,358,388,429,474,523,561,616,666,719,770,823,882,954,1012,1064,1124,1188,1260,1314,1381,1445,1514,1577,1637,1689,1753,1817,1878,1931,1987,2042,2106,2167,2227,2281,2335,2386,2440,2480,2524]],"wikipedia":[1909,[22,26,36,42,57,66,76,88,99,113,133,156,176,188,209,219,248,270,300,324,355,382,422,464,510,555,583,622,671,720,779,818,866,902,950,996,1037,1088,1129,1168,1214,1259,1297,1345,1383,1426,1466,1498,1529,1565,1594]]}}</script>
<script defer src="../xeno-training/xeno-explorer.js"></script>
