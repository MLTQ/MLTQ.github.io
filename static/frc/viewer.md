# viewer.js and viewer.css

Generated from the FRC `visualizations/material_fields/viewer.js` and `volume.html`
by `scripts/export-frc.js`. Do not edit generated files directly.

Linked canvases share physical camera scale and orientation. Controls select saved
states and current components; opacity, field-line copies and color scales affect
display only. Startup is paused, with 96 paths and 5 fps selected. Rendering happens
on interaction/state changes, and playback pauses when the document becomes hidden.

Compressed frames load on demand with a bounded five-frame LRU cache and one-frame
prefetch. Existing request IDs protect against stale scrub responses. Errors appear
in the status line. WebGL2 current volume falls back to the original current cloud.
Styles keep the controls wrapped and both linked scenes stacked on narrow screens.
