# jaktocist.cz — Paralelní životy

Comparative timeline of Czech political figures, live at https://jaktocist.cz
(GitHub Pages from `main` of budilm/jaktocist). Content is in Czech.

- **Edit only `src/`.** The root `index.html` is assembled by `tools\build.ps1`
  (byte-for-byte `<!-- @include -->` substitution plus data checks). Never hand-edit
  it; rebuild and commit it together with the source change.
- `README.md` (Czech) is the standard: editorial rules, adding a person (10 steps),
  alphabetical order by surname (Czech collation), footer revision log, search filter.
- `docs/workflow.md`: the add-a-person loop with the external ChatGPT fact-check,
  deploying, and merging designs made in Claude chat / Cowork.
- No third-party requests: fonts are local, no analytics, no CDN, no embeds.
- `og-image.png` must be redrawn when people or counts change (PowerShell
  System.Drawing; Python is not installed).
- `audits/` holds the external fact-checks; git-ignored because the repo is public.
- Pushing `main` deploys the live site: commit locally, push only when the user says so.
