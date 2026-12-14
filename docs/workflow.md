# Workflow

## Adding a person (the two-model loop)

1. **Claude Code** — "Add <Name> to the time axis. Use all of the documented standards."
   Claude researches, writes the events and articles in `src/` following the README
   (editorial standard, alphabetical order, colours, counts, og-image), runs
   `tools\build.ps1`, and compiles the new articles into one Markdown file for audit.
2. **ChatGPT** — paste that Markdown file and have it fact-check the articles.
   Save its answer as `audits/audit_<name>_jaktocist.md`.
3. **Claude Code** — paste the audit result: "Read this audit result and implement
   the changes if justified." Claude applies justified fixes, explains rejected ones,
   rebuilds, and adds a revision entry to `src/footer.html` (no `data-audit` — a
   single-person fact-check states its scope in the text).
4. Check the page locally, then "push it".

`audits/` is git-ignored on purpose: the repo is public and GitHub Pages would serve
the files at jaktocist.cz/audits/.

## Building

```powershell
powershell -ExecutionPolicy Bypass -File tools\build.ps1
```

Edit only `src/`. The root `index.html` is the build output that GitHub Pages serves;
commit it together with the `src/` change. `tools\build.ps1 -Check` tells you whether
`index.html` still matches the sources.

## Deploying

Pushing `main` to `budilm/jaktocist` deploys: GitHub Pages rebuilds in about a minute.
Keep `CNAME` (`jaktocist.cz`) at the root. Hard-refresh (Ctrl+Shift+R) to see the new
version.

## Designs from Claude chat / Cowork

A design made elsewhere arrives as a full `index.html`. Do not copy it over the root
file: diff it against the current build, then move each change into the matching
`src/` file (styles into `src/css/site.css`, markup into the template or article
files, script into `src/js/`), rebuild, and compare. Incoming exports go in a dated
`YYMMDD/` folder, which git ignores.
