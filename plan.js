/* Today Plan maths for archive/H2-2026.html: warm-up ladders, working sets, and how long ago each
   movement was trained. Pure functions of the working sets (STATE) and the session log (HISTORY),
   so the node tests can check them. Loaded as a plain <script> in the page and with require() in
   the node tests. */
(function(root){
'use strict';

const DAY_MS = 86400000;
/* trained within FRESH_DAYS = green, within DUE_DAYS = amber, older (or never) = red */
const FRESH_DAYS = 7, DUE_DAYS = 14;
const BAR = 20;
const DAYS = ['push', 'pull', 'legs'];

const Rules = root.Rules || require('./rules.js');
const Movements = root.Movements || require('./movements.js');

/* the equipment each movement uses, which sets its warm-up ladder: belt = weighted calisthenics
   (load is added weight), squat = competition squat, barbell = other barbell lifts, accessory =
   dumbbell/cable. How its working sets are prescribed and progressed is its rule (rules.js). */
const KIND = {
  pullup:'belt', dip:'belt', squat:'squat', ohp:'barbell', frontsquat:'barbell',
  latpulldown:'accessory', invertedrow:'accessory', bicepcurl:'accessory', facepull:'accessory', shoulderfly:'accessory', chestfly:'accessory', tricepext:'accessory',
  latpulldownboth:'accessory', invertedrowboth:'accessory', bicepcurlboth:'accessory', shoulderflysingle:'accessory', chestflyboth:'accessory', tricepextsingle:'accessory',
  frontsquatsingle:'accessory', pullhold:'belt', latprayer:'accessory',
};
/* a movement's kind: the program's, or the load kind a custom movement was added with (movements.js) */
function kindOf(key){
  if(Object.hasOwn(KIND, key)) return KIND[key];
  const m = Movements.MOVEMENTS[key];
  return m && m.custom ? m.kind : null;
}
function round2(x){ return Math.round(x*100)/100; }
function roundTo(x, inc){ return round2(Math.round(x/inc)*inc); }
/* backoff load = pct% (default 80) of top-set weight, rounded to the nearest loadable increment */
function backoffOf(weight, inc, pct){ return roundTo(weight*(pct==null ? 80 : pct)/100, inc); }
/* the rule a movement follows when the caller doesn't pass one: its default */
function ruleOf(key, rule){ return rule || Rules.DEFAULT_RULES[key]; }

/* ---------- warm-up ladders ---------- */
/* weighted pull-up / dip: bodyweight, then 2-3 evenly spaced belt loads below the top set */
function calWarmups(belt){
  if(!belt) return [];
  const n = Math.min(3, Math.max(2, Math.floor(belt/3)));
  const pts = [];
  for(let i=1;i<=n;i++) pts.push(Math.round(belt*i/(n+1)/1.25)*1.25);
  return [0,...pts];
}
/* squat: empty bar, then roughly even 5 kg jumps toward the top set */
function squatWarmups(working){
  if(working<=BAR+10) return [BAR];
  const step = Math.max(5, Math.round((working-BAR)/3/5)*5);
  const pts = [];
  for(let s=BAR;s<working;s+=step) pts.push(s);
  return pts;
}
/* other barbell lifts: empty bar, then ~50/70/85% with at least 5 kg between jumps */
function barbellWarmups(working){
  if(working<=BAR) return [];
  const pts = [BAR];
  for(const p of [0.5, 0.7, 0.85]){
    const w = roundTo(working*p, 2.5);
    if(w >= pts[pts.length-1]+5 && w < working) pts.push(w);
  }
  return pts;
}
/* dumbbell / cable: one feeler set at about half the working weight */
function accessoryWarmups(working){
  return working >= 5 ? [roundTo(working*0.5, 1.25)] : [];
}
/* a cue on a movement's bodyweight warm-up set: pull-ups pause at the top (weak lockout, 2026-11-09) */
const WARMUP_CUES = {pullup: 'pause 2–3 s at the top'};
/* a lockout hold at the top-set weight between the top set and the backoff sets, for a top-set lift
   (dips: getting used to heavy loads, 2026-11-09). A checklist chip only, like the top set. */
const HOLDS = {dip: '10–15 s'};

/* fewer reps as the ramp gets heavier: 5, 3, 2, then singles */
function rampReps(i){ return [5, 3, 2][i] || 1; }

/* [{load, reps, cue?}] for a movement's warm-up; load is added belt weight for belt lifts (0 = BW,
   which carries the movement's WARMUP_CUES cue) */
function warmups(key, s){
  switch(kindOf(key)){
    case 'belt':    return calWarmups(s.weight).map((load,i)=>({load, reps: rampReps(i), ...(load===0 && WARMUP_CUES[key] ? {cue: WARMUP_CUES[key]} : {})}));
    case 'squat':   return squatWarmups(s.weight).map((load,i)=>({load, reps: rampReps(i)}));
    case 'barbell': return barbellWarmups(s.weight).map((load,i)=>({load, reps: rampReps(i)}));
    case 'accessory': return accessoryWarmups(s.weight).map(load=>({load, reps: 10}));
    default: return [];
  }
}

/* the working part of a movement under its rule: an optional top set (working weight × reps, with
   hold = how long to hold the lockout at that weight afterwards, when the movement has one), then
   the tappable sets. target is how many tapped sets count as success; sets past it are bonus sets
   (a top-set lift's backoffs past its target). */
function workingSets(key, s, rule){
  rule = ruleOf(key, rule);
  if(rule.scheme==='topset'){
    const load = backoffOf(s.weight, rule.backoffRound, rule.backoffPct);
    return {
      top: {load: s.weight, reps: s.reps, ...(HOLDS[key] ? {hold: HOLDS[key]} : {})},
      sets: Array.from({length: rule.backoffMax}, (_,i)=>({load, reps: rule.backoffReps, bonus: i>=rule.backoffSets})),
      target: rule.backoffSets,
    };
  }
  return {
    top: null,
    sets: Array.from({length: s.sets}, ()=>({load: s.weight, reps: s.reps, bonus: false})),
    target: s.sets,
  };
}
function isAdded(key){ return kindOf(key)==='belt'; }

/* a session log's Result cell with n working sets ticked, in a shape volume.js counts:
   "3 reps top @ +25 kg, 2×5 backoff @ +20 kg" ("3 reps top @ +25 kg RPE 8, …" when the top set's RPE
   was logged), or "2 × 15 @ 12.5 kg" for straight sets (which log all the prescribed sets: a hold
   still did them, short of the target reps) */
function resultText(key, s, rule, n, rpe){
  const ws = workingSets(key, s, rule);
  const plus = isAdded(key) ? '+' : '';
  if(ws.top){
    const r = ws.top.reps;
    return `${r} ${r===1?'rep':'reps'} top @ ${plus}${s.weight} kg${rpe!=null ? ` RPE ${rpe}` : ''}, ${n}×${ws.sets[0].reps} backoff @ ${plus}${ws.sets[0].load} kg`;
  }
  return `${s.sets} × ${s.reps} @ ${plus}${s.weight} kg`;
}

/* ---------- arm variants ---------- */
/* starting working set for an arm variant that has none yet, from its sibling's (the other arm
   variant's) working set: same reps and sets, about half the load for single arm or double for
   both arms, rounded to 1.25 kg. startWeight and startReps, when given, are used instead. */
function seedVariant(sibling, arms, startWeight, startReps){
  const weight = startWeight != null ? startWeight
    : roundTo(arms === 'single' ? sibling.weight / 2 : sibling.weight * 2, 1.25);
  return {...sibling, weight, ...(startReps != null ? {reps: startReps} : {})};
}

/* ---------- cardio ---------- */
/* a cardio session is a session-log row whose Result holds everything: "5 km in 27:30 (5:30/km) · run"
   (distance, time, pace, and the optional note saying what it was). Pace is always min/km. */
const NOTE_MAX = 40;
/* mm:ss or h:mm:ss -> seconds; null when it is neither or is zero */
function parseDuration(text){
  const m = /^(?:(\d{1,2}):([0-5]\d)|(\d{1,3})):([0-5]\d)$/.exec(String(text == null ? '' : text).trim());
  if(!m) return null;
  const seconds = (Number(m[1] || 0)*60 + Number(m[2] || m[3]))*60 + Number(m[4]);
  return seconds > 0 ? seconds : null;
}
function pad2(n){ return String(n).padStart(2, '0'); }
/* seconds -> "27:30", or "1:05:00" from an hour up */
function formatDuration(seconds){
  const h = Math.floor(seconds/3600), m = Math.floor(seconds%3600/60), s = seconds%60;
  return h ? `${h}:${pad2(m)}:${pad2(s)}` : `${m}:${pad2(s)}`;
}
/* a note as stored: no | or control characters (it goes in a table cell), single spaces, at most 40 characters */
function cleanNote(note){
  return String(note == null ? '' : note).replace(/[|\u0000-\u001f\u007f-\u009f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, NOTE_MAX).trim();
}
function cardioResult(km, seconds, note){
  const pace = Math.round(seconds/km);
  const text = `${km} km in ${formatDuration(seconds)} (${Math.floor(pace/60)}:${pad2(pace%60)}/km)`;
  const n = cleanNote(note);
  return n ? `${text} · ${n}` : text;
}
/* {km, seconds, note} from a Result cell, or null when it isn't in that shape (a hand edit) */
function parseCardioResult(text){
  const m = /^(\d+(?:\.\d+)?) km in (\d+(?::\d\d){1,2}) \(\d+:\d\d\/km\)(?: · (.*))?$/.exec(String(text == null ? '' : text).trim());
  if(!m) return null;
  const km = Number(m[1]), seconds = parseDuration(m[2]);
  return km > 0 && seconds ? {km, seconds, note: m[3] || ''} : null;
}
/* what the card's inputs ({km, time, note}, as typed) amount to: {empty: true} when distance and
   time are both blank (not done today, whatever the note says), {error} when they can't be logged,
   else {km, seconds, note, result} */
function readCardio(form){
  const kmText = String(form.km == null ? '' : form.km).trim(), timeText = String(form.time == null ? '' : form.time).trim();
  if(!kmText && !timeText) return {empty: true};
  if(!kmText || !timeText) return {error: 'Enter both distance and time, or clear both to skip cardio today.'};
  const km = /^(\d+([.,]\d*)?|[.,]\d+)$/.test(kmText) ? round2(Number(kmText.replace(',', '.'))) : NaN;
  if(!(km > 0 && km <= 1000)) return {error: 'Distance must be a number of km above 0, at most 1000.'};
  const seconds = parseDuration(timeText);
  if(!seconds) return {error: 'Time must be mm:ss or h:mm:ss, for example 27:30 or 1:05:00.'};
  const note = cleanNote(form.note);
  return {km, seconds, note, result: cardioResult(km, seconds, note)};
}
/* the inputs to start from: the newest cardio session that can be read, as the card shows it */
function lastCardioForm(history){
  for(let i=history.length-1;i>=0;i--){
    const c = history[i].exercise === 'Cardio' ? parseCardioResult(history[i].result) : null;
    if(c) return {km: String(c.km), time: formatDuration(c.seconds), note: c.note};
  }
  return {km: '', time: '', note: ''};
}

/* ---------- freshness ---------- */
/* ISO date of the newest log for key, or null. keyOf maps an exercise name to its key. */
function lastTrained(history, key, keyOf){
  for(let i=history.length-1;i>=0;i--) if(keyOf(history[i].exercise)===key) return history[i].date;
  return null;
}
/* {days, level}: level is fresh / due / stale / never */
function freshness(lastIso, now){
  if(!lastIso) return {days: null, level: 'never'};
  const days = Math.max(0, Math.floor((now - new Date(lastIso).getTime())/DAY_MS));
  return {days, level: days<=FRESH_DAYS ? 'fresh' : days<=DUE_DAYS ? 'due' : 'stale'};
}
function ageLabel(days){
  if(days==null) return 'never';
  if(days===0) return 'today';
  if(days<14) return days + ' d ago';
  return Math.floor(days/7) + ' wk ago';
}

/* the Today Plan presets (2026-11-14): a six-session rotation, prime then secondary for push, pull
   and legs. Accessories repeat across sessions, so each session's first key is its anchor, which the
   suggestion goes by. day is the program day whose added (custom) exercises join the preset. */
const PRESETS = {
  pushprime: {name: 'Push prime',     day: 'push', keys: ['dip', 'tricepext', 'shoulderfly', 'chestfly']},
  pullprime: {name: 'Pull prime',     day: 'pull', keys: ['pullup', 'invertedrow', 'bicepcurl', 'facepull']},
  legsprime: {name: 'Legs prime',     day: 'legs', keys: ['squat']},
  pushsec:   {name: 'Push secondary', day: 'push', keys: ['ohp', 'tricepext', 'shoulderfly', 'chestfly']},
  pullsec:   {name: 'Pull secondary', day: 'pull', keys: ['pullhold', 'latprayer', 'bicepcurl', 'facepull']},
  legssec:   {name: 'Legs secondary', day: 'legs', keys: ['frontsquat']},
};
/* a preset's movement keys (base keys): its own, then the current custom exercises on its day */
function presetKeys(id){
  const p = PRESETS[id];
  if(!p) return [];
  return [...p.keys, ...Movements.movementsFor(p.day).filter(k=>Movements.isCustom(k) && !p.keys.includes(k))];
}
/* the preset whose anchor was trained longest ago (never-trained first); ties go to preset order */
function suggestPreset(history, keyOf){
  let best = null, bestT = Infinity;
  for(const [id, p] of Object.entries(PRESETS)){
    const d = lastTrained(history, p.keys[0], keyOf);
    const t = d ? new Date(d).getTime() : -Infinity;
    if(t < bestT){ best = id; bestT = t; }
  }
  return best;
}

/* chips before the working sets (warm-ups, then the top set and its hold), which are a checklist only */
function checklistLength(key, s, rule){
  const top = workingSets(key, s, rule).top;
  return warmups(key, s).length + (top ? 1 + (top.hold ? 1 : 0) : 0);
}
/* Finish logs only planned movements with at least one chip ticked; the rest are skipped, so
   their working set and freshness stay as they were. ticked(key) = number of ticked chips. */
function splitFinish(plan, ticked){
  const log = [], skip = [];
  plan.forEach(key=>(ticked(key) > 0 ? log : skip).push(key));
  return {log, skip};
}

const api = {
  DAYS, KIND, WARMUP_CUES, HOLDS, kindOf, FRESH_DAYS, DUE_DAYS, backoffOf, calWarmups, squatWarmups, barbellWarmups, accessoryWarmups,
  warmups, workingSets, resultText, isAdded, lastTrained, freshness, ageLabel, PRESETS, presetKeys, suggestPreset, checklistLength, splitFinish,
  seedVariant, parseDuration, formatDuration, cleanNote, cardioResult, parseCardioResult, readCardio, lastCardioForm,
};
if(typeof module !== 'undefined' && module.exports) module.exports = api;
else root.Plan = api;
})(typeof window !== 'undefined' ? window : globalThis);
