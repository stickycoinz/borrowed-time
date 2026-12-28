// Borrowed Time · Living Ship sinking phases.
//
// The voyage clock runs 0-360 s (11:40 PM to 12:40 AM, 6 s a game minute). Each phase changes the rules,
// so a run is a choice: steal carefully while the ship is calm, or wait for the panic and race the boats.
//
//   11:40  CALM        Lifeboats lashed: you can't leave yet. Guests watchful.
//   11:55  RUMBLE      A shudder. The alarm is ten minutes off.
//   12:05  ALARM       Lifeboats open; a seat costs $1,500 and rises $500 every ten minutes (SEATS). Panicking guests barely notice thefts; crew chase faster.
//   12:30  LAST BOATS  Lifeboat 2 lowers away at 12:32, Lifeboat 1 at 12:38. No boarding while WANTED.
//   12:40  (sinks)     Anything still aboard is lost.

export const PHASES = [
  { id: 'calm', at: 0, name: 'CALM', watch: 1, chase: 1,
    say: 'All calm on the Titanic. Lifeboats stay lashed until the alarm at 12:05.' },
  { id: 'rumble', at: 90, name: 'RUMBLE', watch: 1, chase: 1,
    say: 'A shudder runs through the hull. Ten minutes to the alarm. Finish the careful jobs now.' },
  { id: 'alarm', at: 150, name: 'ALARM', watch: 0.55, chase: 1.18,
    say: 'ICEBERG. The lifeboats are open, and a seat costs more every ten minutes. Guests are panicking and barely notice thieves, but the crew are on edge.' },
  { id: 'last', at: 300, name: 'LAST BOATS', watch: 0.55, chase: 1.18,
    say: 'Last boats! Lifeboat 2 lowers at 12:32, Lifeboat 1 at 12:38. If you\'re short, the officer takes all you have. Nobody WANTED gets a seat.' },
];

// When each lifeboat lowers away (clock seconds). After that it is gone.
export const LAUNCH = { 'Lifeboat 2': 312, 'Lifeboat 1': 348 };
export const BOATS_OPEN = 150;

// What the officer wants for a seat. It only ever goes up (boats fill, he gets bolder), a step every ten
// voyage minutes, so standing around costs money and another job has to be worth more than the rise.
export const SEATS = [
  { at: 150, price: 1500 },   // 12:05
  { at: 210, price: 2000 },   // 12:15
  { at: 270, price: 2500 },   // 12:25
  { at: 330, price: 3000 },   // 12:35
];
// From LAST BOATS he takes whatever you have if you are short: you live, but bank nothing.
export const LAST_BOATS = 300, LAST_MIN = 500;

export function seatStep(clockSec) {
  let s = SEATS[0];
  for (const q of SEATS) if (clockSec >= q.at) s = q;
  return s;
}
export const seatNext = clockSec => SEATS.find(q => q.at > clockSec && q.at > SEATS[0].at) || null;

export function sinkPhase(clockSec) {
  let p = PHASES[0];
  for (const q of PHASES) if (clockSec >= q.at) p = q;
  return p;
}

// 'H:MM AM/PM' for a clock second.
export function clockAt(sec) {
  const total = 23 * 60 + 40 + Math.floor(sec / 6);
  const h24 = Math.floor(total / 60) % 24, m = total % 60;
  return `${h24 % 12 || 12}:${String(m).padStart(2, '0')} ${h24 === 23 ? 'PM' : 'AM'}`;   // the voyage only spans 23:40-00:40
}

// Why you can't board this boat right now, or '' if you can.
export function boardBlock(boat, clockSec, wanted) {
  if (clockSec < BOATS_OPEN) return 'Lashed until the alarm · ' + clockAt(BOATS_OPEN);
  const at = LAUNCH[boat.name];
  if (at != null && clockSec >= at) return boat.name + ' has lowered away';
  if (wanted) return 'Officer: “Not you.” Shake your pursuer first';
  return '';
}

// Seconds until this boat lowers away, or null.
export function boatLeft(boat, clockSec) {
  const at = LAUNCH[boat.name];
  return at == null ? null : Math.max(0, at - clockSec);
}
