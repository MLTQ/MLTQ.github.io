# export-frc.js

Exports the saved 20 mT FRC field/current viewer without running or modifying the
research solver. Run from any directory with an absolute FRC checkout argument.
The website build consumes the checked-in export and never needs the FRC checkout.

Selects every tenth of 351 original states, including both endpoints (36 states,
0–3.5 µs). Gzip compression is lossless and round-tripped before writing; source
SHA-256 hashes go into `static/frc/provenance.json`. Physical arrays, times, extrema,
and model caveats remain intact. The new 100 ns display target is distinct from
the unchanged 0.875 ns integration step. No physics or temporal interpolation.

Copies the upstream shell, WebGL2 renderer, and linked Canvas2D viewer. Site-only
changes: external modules/styles, relative back link, 96 field lines by default,
5 frames/s playback, compressed assets, and pause on hidden tab. The loader patch
fails explicitly if upstream code changes. The imported viewer owns a five-frame
cache and one-neighbor prefetch. Local research checkpoint panels are not exported.

`data-loader.js` and companion documentation are maintained directly in this repo.
Review and remove stale frame assets if a future export selects different files.
