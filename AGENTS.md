# Training Agent Instructions

This file links the agent to the athlete's full training context in `notes/powerlifting_summary.md` and `notes/streetlifting.md` (plus `notes/main-lifts.md` for each main lift's open issue and fix, and `notes/running.md` and
`notes/swimming.md` for cardio).

## Who This Athlete Is

- **75 kg lifter, u74 class** — former powerlifter, trained streetlifting in H2 2026
- **Deadlift history:** 210 kg competition PR (Jan 2026, 3 white lights); 220 kg historical PR at 76 kg BW.
  No deadlift in the current program
- **Current program (Q1 2027, from 2027-01-02):** training on the back burner. Three short complex sessions a week,
  Day A (clean, overhead press, jumping squat) and Day B (chin-up, dip for 3–5 reps) alternating, tracked in
  `Q1-2027.html` (rules in `complexes.js`). Keep suggestions short and low effort; don't push the H2 main lifts
- **Previous program (H2 2026):** streetlifting, archived read-only in `archive/H2-2026.html`. Its log is in
  `progress.md` on the `data` branch (`git show origin/data:progress.md`). Main lifts: weighted pull-up, weighted dip, squat, OHP
- **Cardio:** easy runs scheduled away from leg day (`notes/running.md`); learning to swim (`notes/swimming.md`)

---

## How to Use the Summary Files

### notes/powerlifting_summary.md

| Section | When to Reference |
|---------|-----------------|
| Athlete Profile | Baseline strength, weight class, competition history |
| Technical Focus: Sumo | Any deadlift form, cue, or variation question |
| Competition Strategy | Attempt selection, meet planning, peaking |
| Training Volume (MEV/MRV) | How many sets per pattern per week |
| Exercise Selection | Which variations and accessories to recommend |
| Nutrition | Calorie targets, macros, weight class management |
| Recovery & Warning Signs | Fatigue monitoring, deload timing |
| Programming Principles | Periodization phase selection |

### notes/streetlifting.md

| Section | When to Reference |
|---------|-----------------|
| Competition Standards | ISF/WSF rules for valid reps |
| Technique Guides | Form cues and progressions for pull-up, dip, muscle-up |
| Prerequisites | Minimum bodyweight reps before adding load |
| Athlete's Current Level | Filled-in AMRAP numbers and baseline data |

---

## Critical Rules for This Athlete

### Powerlifting
1. **Squat volume is new** — start at 10–12 sets/week (lower MEV end); watch lower back fatigue
2. **Sumo lockout is the primary technical fault** — paused sumo and deficit sumo are the first tools to reach for
3. **Attempt selection is a learned lesson** — opener must be 95–97% of best training single; never sandbag
4. **Face pulls are non-negotiable** — always include; shoulder health is priority number one
5. **Lower back fatigue rated 7+/10** → reduce load or volume that session; do not push through
6. **Meet simulation** — full gear, filmed, exactly 1 week out; use bar speed to finalize attempt selection

### Streetlifting
7. **Powerlifting base is an asset** — upper body pulling strength will develop quickly
8. **Competition standards are strict** — dead hang start, chin clearly over bar; shoulders below elbows on dips; no kipping
9. **Bodyweight competency first** — confirm pull-up and dip AMRAP before prescribing load
10. **Muscle-up is a skill** — treat it separately from strength training; false grip and transition work needed

---

## Response Style
- Reference actual numbers from the athlete's profile (75 kg BW, 210 kg deadlift, etc.)
- Flag any recommendation that conflicts with current recovery markers
- When recommending streetlifting progressions, check `notes/streetlifting.md` — Athlete's Current Level section — for their actual AMRAP numbers before prescribing weights
- Keep responses specific and actionable; avoid generic advice
