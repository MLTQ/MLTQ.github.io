# xenobrane/ — static export of the Xenobrane 3D viewers

## Purpose
Self-contained WebGL viewers for the "An fMRI for LLMs" post
(`writing/an-fmri-for-llms.html`). Both run entirely in the
browser with no model server, no CDN scripts, and no tracking. Each file contains its own styles, controls and recorded data.

## Contents
- `autobranes-and-xenobranes.pdf` is the companion methods paper for [Autobranes and Xenobranes](../writing/autobranes-and-xenobranes.html).
- `autobranes.css` and `profile.js` display the offline, six-block Event horizon comparison. The inline numbers come from `replay.json`. Run `python measure.py index.html` with NumPy to recalculate the measurements. If the replay changes, update the inline profile and figures together.
- `index.html`: 3D Autobrane layer stack over a fixed Xenobrane across 10,000 balanced concepts (20 domains
  of human knowledge, 500 concepts per domain), with a vertical layer scrubber and
  adjacent sampled surfaces (`L-1`, `L+1`) across NemoChonk-95B, Qwen4-35B,
  Inkling-2-Mini, Braid-520M, and LFM3-1.7B.
- `evolution.html`: 35-checkpoint training evolution viewer for Braid-520M
  (Step 0 to Step 80,000) projected underneath the frozen 7-model consensus wireframe
  canopy, centered on Newtonian Gravitation by default with switching to the global
  1,000-concept map and five additional focal planes.
- `toroid-xenobrane-preprint.pdf`: public research preprint, including a guide to reading the two maps.
- `article.css`: typography, responsive figures, tables and print styles for the article.

## Contracts
- The original data exports come from the `Xenobrane` repository (`scripts/build_fhk_studio.py` and
  `scripts/build_xenosystem_unwrapped_map.py --stride 3 --default-map 304`).
- Pure native WebGL + Canvas with zero third-party JS dependencies; works directly
  from `file://` or over HTTPS.
- To refresh the data, generate a separate export and swap only the matched
  `const D = …;` record after checking the schema. Replacing the entire file
  also replaces the custom interface. Test both the embed and standalone page.
- The training map shows a subset of checkpoints. The layer stack replays
  recorded activations for six prompts across five models on a six-model
  reference. An Autobrane can be computed at every layer. This export samples six blocks for NemoChonk-95B. Live inference, SelfIE decoding and steering require the native runners.
- On compact screens the controls open from the toolbar. Drag to rotate, use
  pinch or the zoom buttons, then select a point to pin it. The timeline and
  layer range accept keyboard input.
