// Borrowed Time · WHAT YOU NOTICE ABOUT PEOPLE at the Fair before anything has happened.
//
//   Everybody in a story has something about them that you can see if you study them. If only they had, a player who knew the stories could
//   walk about for two minutes and say which four were on. So the same things are to be seen on every evening, for all sixteen: where a
//   story is not on, people who are in no story at all have them instead. (Another player may have one too.) What somebody does after the
//   quarrel is another matter: that is real.
const SETS = {   // each person: m or f, and what there may be about them
  wheel: [['m', 'Pats his breast pocket every few steps'], ['m', 'Something small in his glove', 'Waiting for somebody']],
  parcel: [['m', 'Watching the pavement, not the lake'], ['f', 'Has let three empty benches go by'], ['f', 'Has let three empty benches go by', 'Policeman’s boots, under a good dress']],
  coat: [['m', 'Ink on his cuffs, and a very good coat'], ['m', 'Policeman’s boots']],
  guest: [['m', 'Very clean hands'], ['f', 'Memorising the way back', 'A photograph, folded in her glove', 'Everything she owns is in that bag'], ['m', 'Ash on his boots']],
  lamp: [['f', 'Burnt fingertips, and proud of them'], ['m', 'New York shoes'], ['f', 'An envelope with a Berlin stamp']],
  maze: [['m', 'Counting to ten, and not for the first time'], ['f', 'Hiding a small wrapped box behind her back', 'Something stiff in one sleeve'], ['f', 'Practising somebody else’s walk', 'Pleased with a new dress'], ['m', 'Has bought two train tickets']],
  clock: [['m', 'Something heavy ticks in his waistcoat', '@', '@', '@'], ['f', 'Looks at every clock she passes'], ['m', 'Policeman’s boots', 'Has a stack of visiting cards']],
  balloon: [['m', 'Looks up more than he looks round'], ['m', 'A very sharp knife'], ['m', 'Policeman’s boots'], ['f', 'Sandwiches, in brown paper', 'Two parcels, exactly alike']],
  lion: [['m', 'Straw on both knees'], ['m', 'No patience, and three missing buttons', 'Afraid of anything with teeth'], ['f', 'New gloves. Very new gloves', 'Old scars, and no hurry'], ['f', 'Keeps touching her collar', 'Bare throat, and a hand that goes to it']],
  liar: [['m', 'Counts whoever comes in'], ['f', 'Writes something on her cuff', 'Ink on her fingers, and proud of it'], ['m', 'New boots, on a striker’s wages', 'Old boots, mended twice', 'Something in the parcel is ticking'], ['m', 'Knows the Guard by their first names', 'Crosses over when he sees a uniform']],
  hand: [['m', 'The mark on his waistcoat where a watch chain was'], ['m', 'An envelope too thick for a letter']],
  lost: [['f', 'A steamer ticket inside her glove', 'Tired, and a long way from home'], ['m', 'A man who holds other people’s elbows', 'Practising a sob', 'His boots hurt'], ['m', 'A wedding ring that is too large for him']],
  cheese: [['m', 'A long spoon down one trouser leg'], ['f', 'Something round in her glove', 'Has heard about this cheese before'], ['m', 'Pats his waistcoat, and smiles at his cheese', 'Very proud, and a little deaf']],
  tuner: [['m', 'Dark glasses, and very clean boots'], ['f', 'Rings that are not all the same size', 'Leads him by the elbow, and watches his pocket'], ['m', 'A pianist’s hands. Keeps them out of sight'], ['f', 'In black, and it is new']],
  builder: [['m', 'A long roll under his arm, and a clean collar', 'A long roll under his arm, and a box of matches', 'A long roll under his arm, and a bad temper', 'Plaster on his sleeves, and a very small smile'], ['m', 'Keys, and a list of excuses', 'A fat envelope he has not mentioned', 'Has counted the steps to the panel'], ['f', 'Ink on one finger. Counts the doors']],
  share: [['f', 'Not afraid of him at all', 'Something heavy under her shawl'], ['m', 'Guard’s boots, and a gentleman’s coat'], ['m', 'Counting on his fingers', 'Looks at the floor'], ['m', 'A pencil behind his ear']],
};
const hash = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 1540483477); return (h ^ h >>> 15) >>> 0; };
const words = (list, h) => { const t = list[1 + h % (list.length - 1)], k = h >>> 8; return '  /  ' + (t === '@' ? 'Has “' + (k & 1 ? '7:5' + (k >>> 1) % 10 : '8:0' + (k >>> 1) % 9) + '” written on his cuff' : t); };
const sex = (n) => (n.bt29?.tpl?.female ? 'f' : 'm');

/** part: whoever they are in a story, if they are in one: those have their own. */
export function strays(E, M) {
  let made = null, said = new Map(), share = 0;
  const make = () => {
    made = E.on; said = new Map(); const free = { m: [], f: [] }, all = M.npcs.filter((n) => n.role === 'passenger' && n.remote == null);
    const there = (id, p) => E.on.some((S) => S.id === id && Object.keys(S.people).some((k) => { const t = S.tells[k]?.before, r = S.people[k].n.role; return t && r === 'passenger' && (p.includes(t) || p.includes('@') && /written on his cuff/.test(t)); }));   // not everybody is in every ending
    for (const n of all) if (!E.step.of(n)) free[sex(n)].push([hash(E.seed + '|' + n.id), n.id]); for (const k in free) free[k].sort((a, b) => a[0] - b[0]);
    // Where there are not enough people to go round, it is a different story that goes without each evening.
    for (const [id, p] of Object.entries(SETS).flatMap(([id, set]) => set.map((p) => [id, p])).filter((q) => !there(...q)).sort((a, b) => hash(E.seed + a[1][1]) - hash(E.seed + b[1][1]))) { const q = free[p[0]].shift(); if (q) said.set(q[1], words(p, q[0])); }
    share = said.size / Math.max(1, all.length - E.cast.size);
  };
  return (n, part) => {
    if (!n || n.dead) return ''; if (made !== E.on) make(); if (n.remote == null) return part ? '' : said.get(n.id) || '';
    const h = hash(E.seed + '|p' + n.remote); if (h % 1000 >= share * 1000) return ''; const all = Object.values(SETS).flat().filter((p) => p[0] === sex(n)); return words(all[(h >>> 10) % all.length], h >>> 4);   // another player: as likely as anybody
  };
}
