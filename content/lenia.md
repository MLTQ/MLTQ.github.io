# lenia.js

## Purpose
Permanent project-to-species assignments for all 33 archive projects. Each record is an unmodified single-channel species from Bert Chan's original Lenia catalog, with its own seed and kernel/growth parameters. The homepage keeps its Orbium colony.

## Provenance
- https://github.com/Chakazul/Lenia/blob/master/Python/animals.json (retrieved 2026-09-05)
- Copyright (c) 2018 Bert Chan; MIT license retained in `static/lenia/LICENSE.txt`.
- Parameters and RLE were copied intact. All selected species use polynomial kernel/growth and survived 1,000 steps in a 96² periodic numerical check before integration.
- Physical Gong Sim uses `3ECv`, Circoechinium ventilans, from the same previously checked catalog. Existing assignments are preserved.
- LENS uses `2D10rb`, Decadentium rotans bioculi, copied intact from the same catalog (a local copy of `animals.json`). It kept its mass (885 → 880) and about 13% occupancy over 1,000 steps in the same 96² periodic check, run with this repository's `seedSpecimen` and `specimenKernel`.

## Contracts
`project-lenia.js` embeds only the requested project's record. Each slug and species code must be unique. Preserve assignments when adding/reordering projects: these also define the archive's static 2D footprints. Do not assign by list position or randomly per visit.

FRC uses `C0v`, Circium ventilans, copied intact from the local original catalog.
A 1,000-step 96² FFT convolution check with this repository’s seed/kernel and
polynomial growth retained mass 146.36 → 146.40 (minimum 135.14), with 1.63%
final occupancy. Existing project assignments remain unchanged.

Squidling, Choir, and Scuttle were copied intact from the same local catalog and
checked over 1,000 steps on a 96² periodic grid with this repository’s
`seedSpecimen` and `specimenKernel`:
- Squidling uses `1P4cp`, Paracaudopteryx cavus pedes (mass 389.38 → 391.39, minimum 385.69, 7.94% final occupancy).
- Choir uses `H5s`, Pentahelicium solidus (mass 561.95 → 561.19, minimum 558.88, 9.57% final occupancy).
- Scuttle uses `S4v`, Tetrascutium valvatus (mass 545.09 → 542.77, minimum 526.64, 9.67% final occupancy).
- Toroid Transformer (`toroid`) uses `K4t`, Kronium tardus (mass 255.65 → 259.52, minimum 247.35, 3.48% final occupancy), copied intact from the official catalog and checked over 1,000 steps on a 96² periodic grid.
