// Borrowed Time · Living Ship jobs.
//
// Each run has three jobs. The first is the Reception strongbox; whose it is changes (Tale.js). The other two are rolled: a prize in a locked B, C or D Deck cabin, and a
// passenger on D Deck who carries that cabin's key.
//
// A cabin job moves through four stages:
//   unknown  you don't know it exists yet
//   known    a rumour or a Study told you who holds which key        -> lift it on D Deck
//   key      the key is in your pocket                               -> open the cabin, take the prize
//   done     the prize is in your haul

// What each kind of prize is worth. Generic caches pay far less (see LivingSlice.lootValue).
export const PRIZES = {
  'Jewel case at the back of the wardrobe': 2000,
  'Pearl necklace in a hat box': 1800,
  'Diamond brooch pinned inside a coat': 1600,
  'Letters of credit in a locked dispatch box': 1500,
  'Banknotes in a travelling writing case': 1200,
  'Gold pocket watch left on the washstand': 1000,
  'Gold cufflinks in the dresser drawer': 900,
  'A purse tucked under the pillow': 700,
};

// Short names for the job list and rumours.
const SHORT = {
  'Jewel case at the back of the wardrobe': 'a jewel case',
  'Pearl necklace in a hat box': 'a pearl necklace',
  'Diamond brooch pinned inside a coat': 'a diamond brooch',
  'Letters of credit in a locked dispatch box': 'letters of credit',
  'Banknotes in a travelling writing case': 'a case of banknotes',
  'Gold pocket watch left on the washstand': 'a gold pocket watch',
  'Gold cufflinks in the dresser drawer': 'gold cufflinks',
  'A purse tucked under the pillow': 'a purse',
};

const SURNAMES = ['Hale', 'Whitcombe', 'Penrose', 'Calloway', 'Fairfax', 'Thorne', 'Ellery', 'Marlow',
  'Brandt', 'Vane', 'Ashby', 'Quill', 'Hartley', 'Lockwood', 'Pemberton', 'Sinclair'];
const DRESSES = /gown|tea-dress|beaded|stewardess/i;

export function prizeName(job) { return SHORT[job.marker.label] || 'a valuable'; }

// 'C.fore2in02' -> 'cabin C23'. The numbers are on the doors (CabinKit.js numberCabins).
let numbers = new Map();
export function useCabinNumbers(rooms) { numbers = new Map(rooms.filter(r => r.cabinNo).map(r => [r.id, r.cabinNo])); }
export function cabinName(room) {
  if (numbers.has(room)) return 'cabin ' + numbers.get(room);
  const [deck, id] = room.split('.');
  const m = /^(fore|aft)(\d)(in|out|p|s)(\d+)$/.exec(id || '');
  if (!m) return `${deck} Deck, cabin ${id}`;
  const side = { in: 'in', out: 'out', p: 'port', s: 'stbd' }[m[3]];
  return `${deck} Deck, ${m[1] === 'fore' ? 'forward' : 'aft'} cabin ${m[2]}-${side}-${m[4]}`;
}

function shuffle(a, rand) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// Roll the cabin jobs for a run.
//   markers, portals  ship data
//   holders           D Deck passengers free to carry a key (cast already removed)
export function rollJobs({ markers, portals, holders, count = 2, rand = Math.random, avoid = new Set() }) {
  const doors = new Map();
  for (const p of portals) if (p.locked && p.key && p.key === p.b) doors.set(p.b, p);
  const prizes = shuffle(markers.filter(m => m.kind === 'loot' && PRIZES[m.label] && doors.has(m.room) && /^(B|C|D)\./.test(m.room)), rand);
  prizes.sort((a, b) => avoid.has(a.room) - avoid.has(b.room));   // last voyage's cabins only if there is nothing else
  const people = shuffle(holders.slice(), rand);
  const surnames = shuffle(SURNAMES.slice(), rand);
  const jobs = [];
  const usedRooms = new Set();
  for (const marker of prizes) {
    if (jobs.length >= count || !people.length) break;
    if (usedRooms.has(marker.room)) continue;
    usedRooms.add(marker.room);
    const holder = people.pop();
    const title = (holder.bt29 ? holder.bt29.tpl.female : DRESSES.test(holder.rig || '')) ? (rand() < 0.5 ? 'Mrs.' : 'Miss') : (rand() < 0.7 ? 'Mr.' : 'Colonel');
    jobs.push({
      id: 'job' + jobs.length,
      marker,
      room: marker.room,
      door: doors.get(marker.room),
      holder,
      holderName: title + ' ' + surnames[jobs.length % surnames.length],
      originalName: holder.name,
      value: Math.round(PRIZES[marker.label] * (0.8 + rand() * 0.45) / 50) * 50,
      stage: 'unknown',
    });
  }
  for (const j of jobs) { j.holder.name = j.holderName; j.marker.value = j.value; j.marker.job = j; }
  return jobs;
}

// Undo a run's jobs: names back, prize values off, so the next roll starts clean.
export function clearJobs(jobs) {
  for (const j of jobs || []) {
    if (j.holder?.name === j.holderName) j.holder.name = j.originalName;
    delete j.marker.value;
    delete j.marker.job;
  }
}

// The rumour a passenger lets slip about a job.
export function rumour(job) {
  return `${job.holderName} keeps the key to ${cabinName(job.room)} on them. ${cap(prizeName(job))} is in there, worth about $${job.value.toLocaleString('en-US')}.`;
}

// One line for the job list in the HUD.
// sinking = the 12:05 alarm has gone. The people with keys climb to Boat Deck near the end and take them along.
export function jobLine(job, sinking = false) {
  const v = '$' + job.value.toLocaleString('en-US');
  switch (job.stage) {
    case 'unknown': return sinking ? '??? · Ask passengers, D Deck or Boat Deck (tap E)' : '??? · Talk to passengers on D Deck (tap E)';
    case 'known': return job.keyGone ? `Somebody else has the key to ${cabinName(job.room)} · Pick the lock · ${prizeName(job)} · ${v}` : `Lift ${job.holderName}'s key on ${job.holder?.deck || 'D'} Deck · ${prizeName(job)} · ${v}`;
    case 'key': return `Key in hand · ${cabinName(job.room)} · ${v}`;
    case 'done': return `Done · ${prizeName(job)} · ${v}`;
    case 'lost': return `Gone · Somebody was quicker to ${prizeName(job)}`;
  }
  return '';
}

function cap(s) { return s[0].toUpperCase() + s.slice(1); }
