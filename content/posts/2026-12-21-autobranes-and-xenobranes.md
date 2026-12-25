---
title: Autobranes and Xenobranes
date: 2026-12-21
summary: What is a language model “thinking” about that it never says out loud? Follow a concept across layers and use replay to test whether it shaped the answer.
tags: Mechanistic interpretability, Activations, Inference
project: choir
draft: false
custom_header: true
---

<link rel="stylesheet" href="../xenobrane/article.css">
<link rel="stylesheet" href="../xenobrane/autobranes.css">
<header class="xb-intro ap-top" id="overview">
<div>
<div class="xb-kicker">Mechanistic interpretability</div>
<h1><span class="auto">Autobranes</span> <span class="xeno"><i>and</i> Xenobranes</span></h1>
<p>What is a language model “thinking” about that it never says out loud?</p>
<nav aria-label="Research materials">
<a class="xb-paper" href="../xenobrane/autobranes-and-xenobranes.pdf">Methods paper <span>PDF</span></a>
<a href="#profile">Trace a concept <span>↓</span></a>
<a href="../xenobrane/index.html">3D viewer <span>↗</span></a>
</nav>
</div>
<figure>
<a href="media/xenobrane/depth.svg"><img src="media/xenobrane/depth.svg" width="900" height="778" alt="Six violet activation surfaces above a green atlas. The same Event horizon direction ranks 47, 45, 22, 180, 169 and 1 in order of increasing depth."></a>
<figcaption>Fig. 01 · Follow the orange dots up through six blocks of NemoChonk-95B. With the text held fixed, “Event horizon” rises from 169th at B32 to first at B39. Each surface is scaled separately.</figcaption>
</figure>
</header>

<nav class="xb-index ap-index" aria-label="Article sections">
<a href="#pair">Two maps</a>
<a href="#state">Live states</a>
<a href="#profile">Depth profile</a>
<a href="#stability">Reliability</a>
<a href="#naming">SelfIE</a>
<a href="#replay">Replay</a>
</nav>

Ask a model for the capital of the state that contains Dallas. It answers with one word, *Austin*.

**Where did Texas go?**

Neither the question nor the answer names the state. Yet in [a circuit-tracing study of Claude 3.5 Haiku](https://transformer-circuits.pub/2025/attribution-graphs/biology.html), researchers found features associated with Texas. When they suppressed those features and activated ones associated with California, the same prompt elicited *Sacramento*. An idea the model never put into words helped shape the answer.

That’s what I want to see when I pause a model mid-sentence. I originally built these maps to choose training data. Now I can hold one token still and look through the layers beneath it. Each layer has its own **Autobrane**. A peak tells me that the model’s state at that depth resembles a concept on a shared map, the **Xenobrane**.

It’s tempting to call the lower layers the model’s “subconscious.” I use that as a metaphor for **pre-verbal processing**. The model can work with an idea before it has settled on a word, and it may never say that word at all. This can happen at any depth, even close to the output.

A peak gives me a candidate for that unspoken step. To find out whether it mattered, I can ask the model to describe the peak with SelfIE, then [replay the same prefix](#replay) with the direction weakened and compare it with an unaltered replay. If weakening that direction changes the answer more consistently than weakening unrelated directions, I have evidence that it mattered.

The opening figure shows why I keep those questions separate. In a recording of *near a black hole event horizon*, “Event horizon” ranks first at the final block. I can make it fall to 86th without changing a word or a model weight. All I have to do is change how I read the activations.

<h2 class="xb-section" id="pair"><span>01</span>What belongs to the model?</h2>

Imagine giving a model a thousand short passages, one per concept. Pick a layer and save a vector for each passage. Now take the vector for Newtonian gravitation and compare it to all the others. Which concepts end up nearby?

That row of similarities is one view of an **Autobrane**. The name means that the relationships come from the model itself. I can repeat the measurement at every layer, at different checkpoints, or on successive visits to a block with shared weights.

A **Xenobrane** gives me a reference. I give several model families the same set of prompts. Their hidden states have different widths, and there’s no reason coordinate 42 in one model should mean the same thing in another. I use the shared prompts as landmarks. I reduce each cloud of points to the same number of dimensions, rotate the clouds to line up corresponding landmarks, and average them. Then I freeze the reference.

### One pair you can check

In Choir at step 80,000, the cosine between *Newtonian gravitation* and *orbital mechanics* is 0.529. In a reference made from seven other model families, it’s 0.579. Subtract the second from the first and you get **−0.050**. That’s a local difference in how strongly the two concepts are related.

<figure class="ap-plate" id="fig-geometry">
<div class="xb-heading"><span>Fig. 02 &nbsp; / &nbsp; A row of the map</span><a href="media/xenobrane/geometry.svg">Full size ↗</a></div>
<a class="xb-image" href="media/xenobrane/geometry.svg"><img src="media/xenobrane/geometry.svg" alt="Eight signed differences between Choir and the seven-model reference. Orbital mechanics is 0.050 lower in Choir. Gravity pulls things down is 0.072 higher." width="1000" height="453" loading="lazy"></a>
<figcaption>Each row pairs a different concept with Newtonian gravitation. Circles show Choir, squares show the reference. All eight examples use the same checkpoint and the same set of 1,000 probes.</figcaption>
</figure>

The sign matters. *Gravity pulls things down* sits closer to the anchor in Choir than in the reference. If I averaged all the differences first, the two effects could cancel. Looking at the individual relationships gives me a concrete follow-up. Does Choir have more trouble explaining orbits than explaining why a dropped object falls?

I would test that on new questions. The distance alone can’t tell me whether the model knows the answer. In [An fMRI for LLMs](an-fmri-for-llms.html#selection), I used gaps like these to choose training documents and compared the result with a uniform sample.

<h2 class="xb-section" id="state"><span>02</span>What changes as the model writes?</h2>

For a live answer, I replace the first member of the pair. I take the hidden state at a particular token and layer, map it into the shared space, and compare it to each concept direction. That gives me a new Autobrane for that position at that depth.

<div class="xb-formula" role="math" aria-label="Concept score equals the dot product of the projected state and a fixed atlas direction">
<span class="auto">Projected state</span> · <span class="xeno">Atlas direction</span> = score
</div>

The projection is called **Plato’s Key** in the code. Each instrumented layer can have its own key. In the live NemoChonk setup, the incoming vector has 3,072 coordinates and the atlas readout has 64. That compression makes it cheap to compare a state with 10,000 directions. It also throws information away.

The reference in this view uses six families and includes NemoChonk. It gives us a convenient coordinate system. If I want to measure how well a model agrees with *other* families, I have to leave it out when constructing the reference, as I did with Choir above.

### Where concepts land

Find *Event horizon* at pin 07 on the globe. Now flip to the other hemisphere and look for *Ocean acidification* at pin 13. I can come back to either point at any word in a prompt, at any layer of the model. What changes is the score at that point.

<figure class="ap-plate ap-atlas" id="fig-atlas">
<div class="xb-heading"><span>Fig. 03 &nbsp; / &nbsp; The Xenobrane</span><a href="../xenobrane/concept-atlas.pdf">All plates · PDF ↗</a></div>
<fieldset class="ap-globe" aria-label="Visible hemisphere">
<input type="radio" id="globe-a" name="hemisphere" aria-controls="map-a" checked><label for="globe-a">Hemisphere A <span>01–12</span></label>
<input type="radio" id="globe-b" name="hemisphere" aria-controls="map-b"><label for="globe-b">Hemisphere B <span>13–24</span></label>
<a id="map-a" class="xb-image" href="media/xenobrane/atlas-01a-xenobrane.webp"><img src="media/xenobrane/atlas-01a-xenobrane.webp" width="2400" height="1260" loading="lazy" alt="Hemisphere A shows 5,506 concepts. Fossil fuel is pin 02 on the upper left and Event horizon is pin 07 on the upper right. Open full size."></a>
<a id="map-b" class="xb-image" href="media/xenobrane/atlas-01b-xenobrane.webp"><img src="media/xenobrane/atlas-01b-xenobrane.webp" width="2400" height="1260" loading="lazy" alt="Hemisphere B shows the remaining 4,494 concepts. Ocean acidification sits in a dense band on the upper left. The Starry Night lies near the center. Open full size."></a>
</fieldset>
<figcaption>Each dot marks one of 10,000 concepts. Darker green means more dots per unit area on the sphere. The globe uses just three atlas coordinates, so two dots can look close even when their directions differ in the full space. Select a map to enlarge it.</figcaption>
</figure>

### Where the surface comes from

To draw an Autobrane over this globe, I score each point using all 64 coordinates. The viewer smooths nearby scores into a surface and rescales each mesh so I can see its relief. In the opening figure, the green mesh at the bottom shows how similar each concept is to its 25 nearest neighbors. The vertical gaps between layers are just spacing for the eye.

<h2 class="xb-section" id="profile"><span>03</span>Follow one concept through the stack</h2>

Here’s the recording behind the opening diagram. Keep *Event horizon* fixed and move through the prompt. Each row is a different block. Each column uses a different way of gathering the state from the same forward evaluation.

<figure class="ap-profile" data-depth-profile>
<div class="ap-label">Event horizon · Score by block</div>
<div class="ap-scrub" hidden>
<output for="word" aria-live="polite">horizon · 14 / 24</output>
<button type="button" aria-label="Previous display position">←</button>
<input id="word" aria-label="Position in the Hawking radiation prompt" type="range" min="1" max="24" value="14" step="1">
<button type="button" aria-label="Next display position">→</button>
</div>
<table aria-label="Event horizon scores for the selected position">
<thead><tr><th scope="col">Block</th><th scope="col">Cumulative</th><th scope="col">Single word</th></tr></thead>
<tbody>
<tr><th scope="row">B39</th><td><div><span aria-hidden="true"><i style="left:22.222%;width:74.322%"></i></span><b>0.669</b></div></td><td><div><span aria-hidden="true"><i style="left:22.222%;width:50.578%"></i></span><b>0.455</b></div></td></tr>
<tr><th scope="row">B32</th><td><div><span aria-hidden="true"><i style="left:22.222%;width:57.517%"></i></span><b>0.518</b></div></td><td><div><span aria-hidden="true"><i style="left:22.222%;width:43.299%"></i></span><b>0.390</b></div></td></tr>
<tr><th scope="row">B26</th><td><div><span aria-hidden="true"><i style="left:22.222%;width:35.298%"></i></span><b>0.318</b></div></td><td><div><span aria-hidden="true"><i style="left:22.222%;width:23.853%"></i></span><b>0.215</b></div></td></tr>
<tr><th scope="row">B20</th><td><div><span aria-hidden="true"><i style="left:22.222%;width:66.280%"></i></span><b>0.597</b></div></td><td><div><span aria-hidden="true"><i style="left:22.222%;width:41.629%"></i></span><b>0.375</b></div></td></tr>
<tr><th scope="row">B14</th><td><div><span aria-hidden="true"><i style="left:22.222%;width:66.921%"></i></span><b>0.602</b></div></td><td><div><span aria-hidden="true"><i style="left:22.222%;width:45.537%"></i></span><b>0.410</b></div></td></tr>
<tr><th scope="row">B8</th><td><div><span aria-hidden="true"><i style="left:22.222%;width:63.447%"></i></span><b>0.571</b></div></td><td><div><span aria-hidden="true"><i style="left:22.222%;width:40.252%"></i></span><b>0.362</b></div></td></tr>
</tbody>
</table>
<figcaption>NemoChonk-95B · Hawking radiation. The profile starts at “horizon,” position 14 of 24. The vertical ticks mark zero on a shared scale from −0.2 to 0.7.</figcaption>
<script type="application/json">{"cumulative":[[0.072543,0.120562,0.208451,0.275383,0.346916,0.363692,0.38608,0.41199,0.443972,0.488914,0.528287,0.542339,0.562786,0.57102,0.570087,0.562434,0.554703,0.533046,0.5164,0.499231,0.490343,0.477811,0.462179,0.459201],[0.129755,0.156854,0.221831,0.301858,0.37785,0.408714,0.432651,0.471751,0.504239,0.535738,0.565234,0.578554,0.59677,0.602287,0.605354,0.595664,0.587377,0.56891,0.553759,0.539596,0.530145,0.518515,0.499341,0.49324],[0.172186,0.201652,0.273209,0.352606,0.430741,0.466243,0.495648,0.534583,0.555777,0.577057,0.589502,0.596755,0.598896,0.596522,0.593535,0.585065,0.575935,0.562677,0.551073,0.536771,0.523257,0.51133,0.497123,0.490002],[-0.071199,-0.067095,0.02393,0.133505,0.244643,0.300958,0.320466,0.324228,0.31881,0.321382,0.32695,0.325258,0.319102,0.317679,0.316749,0.309621,0.305167,0.297043,0.295332,0.294925,0.292154,0.289105,0.282026,0.279519],[0.005595,0.018288,0.108458,0.222853,0.372674,0.439758,0.476109,0.500302,0.509033,0.510086,0.51502,0.52038,0.517941,0.517649,0.514601,0.506256,0.498671,0.488603,0.481635,0.478324,0.474147,0.469229,0.457551,0.451681],[-0.144716,-0.136027,-0.066086,0.035774,0.24923,0.401266,0.498196,0.60041,0.615331,0.637474,0.652794,0.659005,0.661555,0.668897,0.674535,0.665261,0.659555,0.650479,0.644398,0.640063,0.632994,0.625184,0.615963,0.618689]],"instant":[[0.072543,0.117684,0.140108,0.237181,0.306639,0.168143,0.269179,0.199287,0.291222,0.31748,0.395944,0.313673,0.346571,0.362266,0.234009,0.249734,0.213602,0.176644,0.029928,0.059567,0.130522,0.0957,0.119379,0.185755],[0.129755,0.142693,0.231102,0.326668,0.433111,0.295719,0.316116,0.306893,0.351897,0.401939,0.535263,0.453132,0.421759,0.409829,0.372951,0.314121,0.265071,0.23137,0.140131,0.110865,0.185337,0.108444,0.07308,0.206879],[0.172186,0.221352,0.343522,0.429227,0.48351,0.37441,0.393827,0.3636,0.382608,0.367021,0.456697,0.422817,0.392229,0.374659,0.316005,0.303157,0.262608,0.244103,0.185952,0.12911,0.19938,0.126225,0.08961,0.170897],[-0.071199,-0.104092,0.102606,0.20474,0.321313,0.259155,0.200935,0.184594,0.167786,0.213703,0.268772,0.193662,0.17682,0.214678,0.183232,0.163749,0.140472,0.13974,0.166182,0.156153,0.146703,0.100106,0.068807,0.097794],[0.005595,-0.045732,0.201031,0.351393,0.471776,0.443492,0.402179,0.396478,0.37468,0.432205,0.424424,0.407657,0.418818,0.389688,0.381958,0.366165,0.348092,0.34654,0.325161,0.316792,0.290913,0.242721,0.224224,0.301485],[-0.144716,-0.155768,-0.063444,0.250872,0.425098,0.48151,0.455811,0.430655,0.25994,0.42812,0.44253,0.36353,0.373017,0.455205,0.486076,0.439618,0.359721,0.310159,0.370409,0.266325,0.317819,0.184145,0.252619,0.386463]],"words":["To","derive","Hawking","radiation,","combine","Einstein's","curved","spacetime","near","a","black","hole","event","horizon","with","quantum","field","theory","vacuum","fluctuations","and","Boltzmann","thermodynamic","entropy."]}</script>
</figure>
<script defer src="../xenobrane/profile.js"></script>

At position 14, look across the last block, B39. With **Cumulative**, I average the hidden states up to that point before projecting. *Event horizon* scores 0.669 and wins. With **Single word**, I project only the sampled position. The same entry scores 0.455 and ranks 86th. The winner is *Convex set*.

There are two useful cautions here. The recording has 33 model positions and 24 displayed words. The exporter spaces the word markers along the trajectory, so “horizon” is a navigation label. And both columns use the viewer’s default smoothing of 0.45. Even the single-position readout retains a contribution from the preceding display step.

<figure class="ap-plate" id="fig-trace">
<div class="xb-heading"><span>Fig. 04 &nbsp; / &nbsp; Event horizon over time</span><a href="media/xenobrane/trace.svg">Full size ↗</a></div>
<a class="xb-image" href="media/xenobrane/trace.svg"><img src="media/xenobrane/trace.svg" alt="Two six-by-24 grids compare the Event horizon score across the Hawking radiation prompt. At position 14 the final block scores 0.669 with prefix averaging and 0.455 in single-position mode." width="1000" height="613" loading="lazy"></a>
<figcaption>Read a row to follow one layer across the prompt. Read the orange column to compare all six blocks at one position. Both grids use the same color scale.</figcaption>
</figure>

### Why the highest peak can fool you

Where would you put the pin for *Event horizon*? Take the cumulative readout at B39 and zoom in. The highest-scoring concept lands halfway down a slope.

<figure class="ap-plate ap-atlas" id="fig-horizon">
<div class="xb-heading"><span>Fig. 05 &nbsp; / &nbsp; At the event horizon</span><a href="media/xenobrane/atlas-02-autobrane.webp">Full size ↗</a></div>
<a class="xb-image" href="media/xenobrane/atlas-02-autobrane.webp"><img src="media/xenobrane/atlas-02-autobrane.webp" width="2400" height="1260" loading="lazy" alt="Pin 02 marks Event horizon on a slope, with a score of 0.669. Degenerate matter scores 0.650 on the taller ridge to its right."></a>
<figcaption>The foot of each pin marks a concept. The gold ridge picks up contributions from several neighbors. <i>Event horizon</i> has the highest individual score, even though its pin lands on a violet slope.</figcaption>
</figure>

To try this in the [3D layer viewer](../xenobrane/index.html), choose NemoChonk-95B and Hawking Radiation. Select *horizon* in the word strip, move the layer slider, then switch the pooling mode. **Full stack** shows all the recorded surfaces together. The slider interpolates between samples.

The live runner can record all 40 blocks. This browser recording contains six. When I checked the original projection files, I found that four of those blocks borrow the nearest available calibration. For example, B32 uses a key fitted at B29. That makes the display useful for exploration, but I’d fit each block directly before attributing a difference to that layer alone.

### Two concepts the prompt never names

Pause the photosynthesis recording at *climate* in “forest ecosystems, and global climate feedback cycles.” Now follow two points from the [globe](#fig-atlas), pin 02 on hemisphere A and pin 13 on hemisphere B. Read from the bottom layer up.

<figure class="ap-plate ap-atlas" id="fig-climate">
<div class="xb-heading"><span>Fig. 06 &nbsp; / &nbsp; One word, three depths</span><a href="media/xenobrane/atlas-03-depth.webp">Full size ↗</a></div>
<a class="xb-image" href="media/xenobrane/atlas-03-depth.webp"><img src="media/xenobrane/atlas-03-depth.webp" width="2400" height="1260" loading="lazy" alt="At blocks 8, 26 and 39, Fossil fuel ranks 221st, 118th and third. Ocean acidification ranks first, 11th and 170th. The two dashed lines track fixed concept locations."></a>
<figcaption>At display position 20, the three surfaces share one height scale. The pins follow <i>Fossil fuel</i> and <i>Ocean Acidification &amp; Marine Carbonate Chemistry</i>. Figures 05 and 06 use cumulative pooling with smoothing set to 0.45.</figcaption>
</figure>

From B8 to B26, *Fossil fuel* climbs from 221st to 118th even as its score falls from 0.454 to 0.347. By B39 it ranks third. Over the same three blocks, *Ocean acidification* goes from first to 170th.

Neither phrase occurs anywhere in the prompt. This is the kind of unspoken association I wanted to be able to see. To find out whether it shaped the next word, I’d [replay the prefix with an intervention](#replay).

<h2 class="xb-section" id="stability"><span>04</span>How often does the title change?</h2>

I ran the same comparison over every saved NemoChonk prompt, including passages on Fourier analysis, photosynthesis and navigation. Six prompts give me 142 displayed positions. At six blocks per position, that’s 852 chances for the two readouts to pick the same title.

They agreed **180 times out of 852**, or **21.1%**. The two top-ten lists shared 3.28 entries on average. Turning off temporal smoothing dropped first-place agreement to 14.1%.

<figure class="ap-plate" id="fig-agreement">
<div class="xb-heading"><span>Fig. 07 &nbsp; / &nbsp; Sensitivity to pooling</span><a href="media/xenobrane/agreement.svg">Full size ↗</a></div>
<a class="xb-image" href="media/xenobrane/agreement.svg"><img src="media/xenobrane/agreement.svg" alt="At smoothing 0.45 the modes agree most at B26, with 51 matches in 142 positions. They agree least at B39, with 11 matches." width="1000" height="359" loading="lazy"></a>
<figcaption>Gray bars show the unsmoothed replay. Violet bars use the default setting. The number beside each pair is the value for the violet bar. Each block contributes 142 comparisons.</figcaption>
</figure>

At the very first position of a prompt, both modes have only one state to work with. That gives them 36 automatic matches. Remove those and agreement at the default setting falls to 17.6%. These are repeated measurements along six passages. They tell me how sensitive the display is to a choice I made in the software. They don’t measure whether a title is correct.

For that reason, when I see a surprising jump I pin the concept and follow its own score. A change in the winner can happen because a competitor moved. I want to know which one did.

<h2 class="xb-section" id="naming"><span>05</span>Ask the model to name the peak</h2>

An atlas can offer *human consciousness*. It has a harder time with *an assistant explaining that it has no subjective experience*. This is where I use [SelfIE](https://arxiv.org/abs/2403.10949) and [Patchscopes](https://arxiv.org/abs/2401.06102).

In the desktop viewer I can pause on a token and hover over a peak. A separate prompt asks the running model for a short description. The code replaces the state at a placeholder in that prompt, matching its scale to the surrounding residual stream. What I’m asking the model to describe depends on where I point.

- **A primary peak at an early or middle block** can use the full state. The atlas helped me find it, but the labeling prompt can receive all 3,072 coordinates.
- **A late state** can be translated through the 64-dimensional atlas and back into a middle block’s coordinates. That translation is lossy.
- **A separate local peak** uses the concept cluster under the pointer, blended with the live context. In that case I’ve already supplied part of the subject matter in my choice of peak.

I treat the generated description as a suggestion for what to test. The third route especially needs care. A label that repeats the atlas title may be reflecting what I put into the prompt.

<h2 class="xb-section" id="replay"><span>06</span>Change one thing and replay the answer</h2>

Suppose I’m reading an explanation of the English Civil War. I stop at the first mention of Parliament. If I damp the direction associated with monarchy at that point, does the rest of the answer give a different account of why the war started?

I can select an atlas entry or extract a direction from a phrase. Dragging a handle previews a change to the surface. A replay is the step that actually changes the computation. The server keeps the text through the selected token, recomputes that token with the intervention, and generates a new continuation. The original path stays on screen.

<figure class="ap-plate" id="fig-fork">
<div class="xb-heading"><span>Fig. 08 &nbsp; / &nbsp; Branching from a shared prefix</span><a href="media/xenobrane/fork.svg">Full size ↗</a></div>
<a class="xb-image" href="media/xenobrane/fork.svg"><img src="media/xenobrane/fork.svg" alt="Three branches resample without a pin, apply one impulse at the fork, or sustain the direction at each step." width="1000" height="336" loading="lazy"></a>
<figcaption>A filled circle marks a direct intervention. An impulse lasts one step, but later tokens can still change because they depend on everything that came before.</figcaption>
</figure>

I’d clear any locked directions first. A lock persists across prompts. In the [desktop capture](an-fmri-for-llms.html#live-stack), the Pirate direction is locked at +1.0 even though the output panel says “unsteered resample.” That branch added no extra pin. It still inherited the lock.

For a useful comparison I’d replay the same prefix with no pin, the monarchy direction and an unrelated direction of the same strength. I’d match seeds and temperature, repeat the runs, and ask someone who doesn’t know which is which to score accuracy and coherence. A second prompt about photosynthesis would tell me whether I’d also made it harder to explain a leaf.

That’s the question I want this tool to help me ask. When I can see a concept, name it and change it, which part of the answer actually depends on it?

### Paper, data and tools

The [methods paper](../xenobrane/autobranes-and-xenobranes.pdf) gives the definitions, measured examples and replay protocol. The [four concept plates](../xenobrane/concept-atlas.pdf) are also available as a standalone PDF. The [recorded measurements](../xenobrane/replay.json) and [Python analysis](../xenobrane/measure.py) reproduce the comparison from the [browser viewer](../xenobrane/index.html). For live labeling and steering, see the [LeChatonFat implementation](https://github.com/MLTQ/LeChatonFat). The browser demo replays saved states and never sends a prompt to a model.
