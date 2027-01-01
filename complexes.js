/* Short complexes for Q1-2027.html: two days (A and B) that alternate, three sessions a week.
   One set = every movement in the complex for the target reps, back to back. Day A is a barbell
   complex (weight = the bar); day B is chin-ups and dips (added: true, weight = added belt weight,
   0 = bodyweight). Each day has its own starting weight and rep range.
   Sets are open-ended (as many as there is time for) and decide the progression:
     more than SETS_TO_BEAT sets  -> +1 rep next time; at repCap reps -> +INC kg and back to repStart
     otherwise                    -> same weight and reps again
   Nothing is stored besides the session log in progress.md ("Complex A" / "Complex B" rows, Result
   "4 × 10 @ 20 kg" or "4 × 3 @ +0 kg"): the next target is worked out from that day's newest row. So
   undo is just removing the row, and a save from an H2 page still open somewhere (it drops working
   sets it doesn't know) can't lose it.
   Pure functions, loaded as a plain <script> in the page and with require() in the node tests. */
(function(root){
'use strict';

const BAR = 20, SETS_TO_BEAT = 3, INC = 2.5;
const PER_WEEK = 3;

const COMPLEXES = {
  a: {
    name: 'Day A', log: 'Complex A', focus: 'Legs, shoulders, upper back',
    weight: BAR, repStart: 10, repCap: 12, added: false,
    moves: [
      {name: 'Clean', muscles: 'Glutes, hamstrings, traps', cue: 'From the hang, drive with the hips, catch on the shoulders'},
      {name: 'Overhead press', muscles: 'Shoulders, triceps', cue: 'Strict, ribs down, full lockout'},
      {name: 'Jumping squat', muscles: 'Quads, glutes, calves', cue: 'Bar on the upper back, held tight; land soft and reset each rep'},
    ],
  },
  b: {
    name: 'Day B', log: 'Complex B', focus: 'Back, chest, arms',
    weight: 0, repStart: 3, repCap: 5, added: true,
    moves: [
      {name: 'Chin-up', muscles: 'Lats, biceps', cue: 'Dead hang start, chin clearly over the bar'},
      {name: 'Dip', muscles: 'Chest, triceps, shoulders', cue: 'Shoulders below elbows, full lockout'},
    ],
  },
};

function round2(x){ return Math.round(x*100)/100; }

/* a day's Result cell <-> {sets, reps, weight}; null when a hand edit isn't in that shape */
function resultText(day, r){ return `${r.sets} × ${r.reps} @ ${COMPLEXES[day].added ? '+' : ''}${r.weight} kg`; }
function parseResult(text){
  const m = /^(\d+) × (\d+) @ \+?(\d+(?:\.\d+)?) kg$/.exec(String(text == null ? '' : text).trim());
  return m ? {sets: Number(m[1]), reps: Number(m[2]), weight: Number(m[3])} : null;
}

function succeeded(sets){ return sets > SETS_TO_BEAT; }
/* {weight, reps} for a day's session after one of `sets` sets at target t */
function advance(day, t, sets){
  const c = COMPLEXES[day];
  if(!succeeded(sets)) return {weight: t.weight, reps: t.reps};
  if(t.reps < c.repCap) return {weight: t.weight, reps: t.reps + 1};
  return {weight: round2(t.weight + INC), reps: c.repStart};
}

function dayOf(exercise){ return Object.keys(COMPLEXES).find(id => COMPLEXES[id].log === exercise) || null; }
/* every readable complex session, oldest first: [{index, day, date, sets, reps, weight}] */
function sessions(history){
  const out = [];
  history.forEach((h, index) => {
    const day = dayOf(h.exercise), r = day && parseResult(h.result);
    if(r) out.push({index, day, date: h.date, ...r});
  });
  return out;
}
/* {weight, reps} to do next on a day: its starting weight and reps until it has been logged */
function target(history, day){
  const last = sessions(history).filter(s => s.day === day).pop();
  return last ? advance(day, last, last.sets) : {weight: COMPLEXES[day].weight, reps: COMPLEXES[day].repStart};
}
/* the day to do next: the other one from the last session, starting with A */
function nextDay(history){
  const last = sessions(history).pop();
  return last && last.day === 'a' ? 'b' : 'a';
}
/* complex sessions since Monday 00:00 local time */
function thisWeek(history, now = new Date()){
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (now.getDay() + 6) % 7);
  return sessions(history).filter(s => new Date(s.date) >= monday).length;
}
/* the session-log row for `sets` sets of a day's current target */
function logRow(history, day, sets, now = new Date()){
  const t = target(history, day);
  return {
    date: now.toISOString(), exercise: COMPLEXES[day].log, result: resultText(day, {...t, sets}),
    outcome: succeeded(sets) ? 'normal' : 'hold', weight: t.weight, volume: null, before: {...t},
  };
}

/* "20 kg", "+2.5 kg" or "Bodyweight" */
function loadText(day, weight){
  if(!COMPLEXES[day].added) return `${weight} kg`;
  return weight ? `+${weight} kg` : 'Bodyweight';
}
/* what to load: "empty bar", "1.25 kg per side", "on the belt", or nothing at bodyweight */
function plates(day, weight){
  if(COMPLEXES[day].added) return weight ? 'on the belt' : '';
  return weight <= BAR ? 'empty bar' : `${round2((weight - BAR) / 2)} kg per side`;
}
/* what `sets` sets at t leads to, e.g. "11 reps next time" */
function nextText(day, t, sets){
  const n = advance(day, t, sets), load = loadText(day, n.weight);
  if(n.weight !== t.weight) return `+${INC} kg: ${load} × ${n.reps} next time`;
  if(n.reps !== t.reps) return `+1 rep: ${load} × ${n.reps} next time`;
  return `Same again next time: ${load} × ${n.reps}`;
}

const api = {
  BAR, SETS_TO_BEAT, INC, PER_WEEK, COMPLEXES,
  resultText, parseResult, succeeded, advance, dayOf, sessions, target, nextDay, thisWeek, logRow, loadText, plates, nextText,
};
if(typeof module !== 'undefined' && module.exports) module.exports = api;
else root.Complexes = api;
})(typeof window !== 'undefined' ? window : globalThis);
