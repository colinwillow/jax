# WORKERS: when to start a fresh one, and how to hand over

> **THE BIG PUSH IS OVER (Colin, Dec 25).** The weekly limit was used up and he pressed the reset. From now on usage is spent carefully: nobody has free rein any more, neither the orchestrator nor a worker. A worker finishes the job it was given, reports, and then WAITS for a message. No next item, no extra pass, no new job without Colin's go.

A worker re-reads its whole history on every step it takes, so a long history makes every small step cost more. (Colin, Dec 23 2026: workers get an "expiration date".)

## The rule (the orchestrator checks it BEFORE handing out a job)
Read the worker with `get_session`: `context_usage.used_tokens` and `last_served_model`.

| what it shows | do |
|---|---|
| on an older model than the current one | start a fresh worker for the job |
| over 250k tokens | start a fresh worker for the job |
| 150k to 250k | the same worker only if the job continues what it just built; a different job = a fresh one |
| under 150k | keep it |

- NEVER in the middle of a job: it finishes and pushes first. A half-done piece handed over costs more than it saves.
- A fresh worker pays for reading the code again, so a small follow-up fix goes to whoever built the piece, even over the line.
- One area per worker; the title says the area, so it can be found.
- A retired worker is left idle, not deleted: it can still answer a question.

## The handover (the retiring worker, as the last step of its last job)
Everything it knows that the code does not say goes in its area's doc in `docs/` (about one page): what the piece is, which files and switches, the numbers that matter, what was tried and dropped, what is still open, which test proves it. No diary.

## What every new worker is told
- Pull `origin/main`; read this file and the area's doc first.
- `git push origin HEAD:main`, no branches, no pull requests. One change per build: `bash tools/bump.sh`, `bash tools/check.sh`, commit, merge `origin/main`, push. No merge markers. Never `git stash`.
- New source parts go in BOTH `src/PARTS.txt` and `index.html`'s PARTS.
- Switches and tuning steps go in the debug perf panel, never on the HUD.
- The orchestrator deploys; "pushed" is not live. Report: build number, what changed, frames in `images/feedback/`, what was NOT checked.
- Look: subtle self-light on everything; right at day, evening, night and dream; no glow balls, no flat 2-D rings, no camera shake, no CSS filters. Enemies cyan, ours pink. Laser sounds only for energy weapons.
- Packages installed in `tools/` (`npm i`) wake the texture shrinker inside `tools/ship.sh`: it rewrites other workers' `textures/*`. Look at `git status` before you ship, or move `tools/node_modules/@gltf-transform` aside.
- iPhone: at most 16 textures per shader, no non-constant uniform array indexing, no "free it and rebuild it" memory tricks. LOW budget in the street: 160 draws / 220k triangles. Put something into `?sb=street`? `bash tools/check.sh --street` before the push (3 min): it fails at +3 MB of textures or +10 draws in a view.
- Short tests, one headless browser at a time.

## Motions: we have nearly all of Mixamo
Colin's `retarget-anims` repo holds about 2,300 Mixamo motions (`library/CATALOG.md` = searchable list, `library/clips/<Stem>.glb`). Never say a motion is missing and never ask him to download one before that list has been searched. If you can't reach the repo, send the orchestrator the Mixamo name or a description; it converts the clip with `tools/dance/lib2dance.mjs` into `models/characters/dance_<key>.json` (played on every hero through 07 `danceSrc` / `danceAttach`). Pick a clip by looking at what its hands, hips and feet do over time, not by its name.
