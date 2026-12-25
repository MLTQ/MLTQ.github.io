# projects.js

## Purpose
The archive's project ledger. Supplies the index, project routes, section membership, summaries, and fallback field notes. Page-specific prose and media belong in `projects/<slug>.md`.

## Contracts
- Slugs are unique and stable; they determine project URLs and page Markdown filenames.
- `genus` matches an ID in `site.js`; ledger order determines order within a section.
- `featured` chooses the full or compact index row. Both receive a complete project page.
- `repo: null` omits the source repository link. `historyRepos` explicitly selects one or more public repositories for a combined history; otherwise history defaults to `repo`. No verified mapping means no field.
- Counts come from `content/commit-history.json`, refreshed from the owner’s GitHub commit contributions. The build rejects missing snapshots or changed mappings until refreshed.
- Each project needs a permanent, unique species in `lenia.js`, used for its live detail-page specimen and static index footprint.
- Legacy `glyph` data remains for older consumers; the current index uses the species footprint.

## Content notes
Petridish is in STASIS as of the owner's 2026-09-09 update. Its page explains that work has moved to a private repository and places the supplied neural-network screenshot below that text.

Physical Gong Sim is filed under PHONICA with a compact row and an initial CYCLING status. The owner supplied its name; its description and field notes come from the owner's screenshot. No source repository or activity history was supplied. Its stable slug is `gong`, and its image is preserved in `static/media/gong/`.

The LENIA entry combines the distinct Lenia-Rust and Lenia-3D repositories on one page, at the existing `lenia-3d` URL. Its page Markdown separates their descriptions, original screenshots, and source links. It keeps the existing single live creature and index footprint.

NEUROVEIL is the public name of the Synchroflow project; its `synchroflow` URL and species assignment remain stable. Its page credits the team and Rui Ma's film, and uses the organizer's verified awards: the Qualcomm AI win and third place in the OpenBCI category. Team spelling follows the owner's supplied names.

Bonsai combines the Neural-Cellular-Automatar and Bonsai histories because its gallery contains both projects. LENIA combines Lenia-Rust and Lenia-3d. The project legend identifies both sources on hover; their GitHub contribution counts are summed consistently with the overall account history. Repository mappings were checked against the public MLTQ repository inventory; gong, modular, fusor, ttb, and prints remain unmapped.

LENS is filed under STRATA with a featured row. Its page links to the interactive viewer in `static/lens/`, a static export of the MLTQ/Lens viewer with five pre-rendered sentences (see `static/lens/lens.md`). Its history maps to the public MLTQ/Lens repository.

FRC (Field-Reversed Configuration) is a featured CAMPI entry immediately after
FUSOR. Its separate `static/frc/` viewer plays a bounded export of actual saved
local simulation fields. The project page has one Lenia specimen and a static
preview; the scientific GPU viewer starts only when opened. The local research
repository has no configured remote, so no source link or commit field is invented.

SQUIDLING and CHOIR are featured STRATA entries after LENS, mapped to `MLTQ/Squidling`
and `MLTQ/choir`. SCUTTLE is a featured RETIA entry after STARCHAN, cross-filed into
STRATA and mapped to `MLTQ/scuttle`, with its four benchmark figures copied verbatim
into `static/media/scuttle/`.

TOROID TRANSFORMER (`toroid`) is a featured BIOTA entry at the top of BIOTA, cross-filed
into STRATA (`repo: null`, weights and checkpoints hosted on Hugging Face under
`Multiqueue/choir-toroid-520m` and `Multiqueue/choir-toroid-520m-surgical`). It shares the
verified Xenobrane benchmark figures in `static/media/xenobrane/`.
