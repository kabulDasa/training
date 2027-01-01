# training

Streetlifting / powerlifting training notes and the current program tracker.

## Tracker

**https://kabuldasa.github.io/training/** (GitHub Pages, served from `main`)

`Q1-2027.html` is the program page (the site's front page): two alternating complexes, tap-to-log sets,
progression, charts and a session log. Progress lives in **`progress.md`** (plain Markdown tables) on the
**`data` branch** of this repo, not on `main`. The page reads it and commits every log, undo or reset
to `data` through the GitHub API, so it works the same from any device and every change is in the git
history (`Log Complex A: 4 × 10 @ 20 kg`). Logging never touches `main`, so it doesn't change
the site's code or trigger a Pages build.

### Getting the data

```bash
git fetch origin data
git show origin/data:progress.md      # current file
git log --oneline origin/data         # one commit per log
```

### Set up a device (once)

1. Create a [fine-grained token](https://github.com/settings/personal-access-tokens/new):
   repository access **Only select repositories → kabulDasa/training**, permission
   **Contents: Read and write**, nothing else. Pick an expiry you're happy to renew.
2. Open the tracker → **Settings → GitHub sync**, paste the token, **Save & reload**.

The token stays in that browser's storage on that device; it is never committed. Without one the
page is read-only. Note that every GitHub Pages site under `kabuldasa.github.io` shares that browser
storage, so only put pages you trust there. Revoke a lost device's token on GitHub.

A fine-grained token can't be limited to one branch, so `main` has a repository ruleset (pull request
required, no force pushes or deletion, no bypass) that stops the token, or anything else, from writing
the site's code directly; code changes land on `main` through pull requests only. `data` has its own
ruleset (no force pushes or deletion) so the log history can't be rewritten. The token can still
create other branches, but nothing serves them.

### Editing progress.md by hand

Work on the `data` branch, in its own worktree so your `main` checkout stays put:

```bash
git fetch origin data
git worktree add ../training-data data
```

Edit `progress.md` there, commit, `git push origin data`. Next time, `git pull` in that worktree first.
A page that was open will refuse to save over the newer file and reload. Never merge `data` into `main`.

Each Session log row's **Before** cell is the working set that log replaced (`107.5 kg`,
`12.5 kg, 18 reps, 2 sets`); undo (✕ on an exercise's newest row) puts it back. Rows logged before
that column existed have none, so their ✕ is dimmed and only explains: to undo one, delete the row
and set the load under Current working sets by hand.

## Other files

- `AGENTS.md`: training-coach instructions for AI agents
- `notes/`: athlete profile and reference notes (`powerlifting_summary.md`, `streetlifting.md`) and the cardio
  progressions (`running.md`, `swimming.md`: current stage, targets, drills), and `main-lifts.md`
  (each main lift's open issue and how it's being fixed)
- `complexes.js`: the Q1 2027 complexes and their progression (the next target comes from the session log)
- `archive/H2-2026.html`: H2 2026 streetlifting tracker, read-only. Its log (top sets, RPE, volume), last working sets
  and bodyweight are still in `progress.md`, for progression and 1RM analysis later; its features are in `QUEUE.md`.
  `plan.js` holds its Today Plan maths (warm-ups, working sets, freshness), `movements.js` the movement grouping,
  `peak.js` the Peak tab's competition taper (1RM estimate, weekly top sets, attempts),
  `rules.js` the progression rules (defaults, validation, advancing a working set; editable in Settings and
  stored in progress.md's optional `## Progression rules` table when they differ from the default)
- `intensity-app-analysis/`: compares an Intensity app export with the H2 movements
- `H2-2026.html`: forwards to the front page, because phones have that address saved
- `archive/`: also holds retired Q1–Q2 2026 material, kept for reference and not maintained (`Q2-2026.md` program notes,
  the static `Q2-2026-alt.html` and `streetlifting_program.html` pages, and `streetlifting_tests.feature`,
  the Q2 program's spec). The old `Q2-2026.html` tracker was deleted (it's in git history); H2 replaced it

## Development

No build step. Test locally with any static server, e.g. `python3 -m http.server 5210`
(the page still talks to the real GitHub repo).

```bash
node --test   # progress.md format + GitHub store tests (no network; checks origin/data if fetched)
```
