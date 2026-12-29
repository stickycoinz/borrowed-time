// Borrowed Time · GOALS, SECRETS AND ACHIEVEMENTS AT THE FAIR. Only what they are: Goals.js does the work, and lends its tools.
// A secret's id and an achievement's id begin with f. so that a save from either place keeps both.
export function fairGoals({ got, alive, thing, said, out }) {
  const prize = (title, pay, say, ...ids) => ({ title, pay, say, look: (g) => ({ done: ids.some((i) => typeof i === 'string' ? got(g, i) : Object.entries(i).some(([id, not]) => got(g, id) && !g.E.on.some((s) => s.shape?.twist === not))) }) });
  const twist = (g, id) => g.story(id)?.shape.twist, V = (g) => g.L.vault.v, mine = (g) => g.L.interaction.lootCollected.has('Fair.vault.counting') && !V(g).robbed;
  const worth = (g) => g.E.on.filter((s) => s.id !== 'side').flatMap((s) => s.things).filter((x) => x.value > 100 && (x.holder === 'you' || g.sold(x))).length;
  const cast = (g) => g.E.on.filter((s) => !['side', 'quarrel'].includes(s.id)).flatMap((s) => Object.values(s.people).filter((p) => !p.n.dead).map((p) => s.id + '|' + p.key + '|' + p.full)), named = (g, k) => { const [s, key] = k.split('|'); return g.story(s)?.people[key]; };

  // can: whether it can be dealt tonight. look: { done, failed, line }.
  const GOALS = {
    number: { title: 'The whole number', pay: 1900, say: 'Open the treasury vault without forcing it.', can: () => true, look: (g) => { const v = V(g); return { done: !!v.open && v.open !== 'forced', failed: v.open === 'forced', line: v.open ? v.open === 'forced' ? 'you forced it' : '' : (v.a ? 1 : 0) + (v.b ? 1 : 0) + ' of 2 halves' }; } },
    takings: { title: 'Tonight’s takings', pay: 1600, say: 'Leave with the gate receipts. They are in the vault, unless somebody gets there before you.', can: () => true, look: (g) => ({ done: mine(g) || got(g, 'bag') > 0, line: V(g).robbed && !got(g, 'bag') ? 'somebody else has them' : '' }) },
    quiet: { title: 'Nobody saw a thing', pay: 1300, say: 'Six thefts in a row without being seen.', can: () => true, look: (g) => { g.best = Math.max(g.best, g.L.style.book.streak); return { done: g.best > 5, line: g.best > 5 ? '' : g.L.style.book.streak + ' of 6' }; } },
    ducks: { title: 'Six out of six', pay: 1100, say: 'Miss nothing at the shooting stall on the Midway.', can: () => true, look: (g) => { const n = g.L.run.stall?.best || 0; return { done: n > 5, line: n && n < 6 ? 'best so far ' + n : '' }; } },
    ears: { title: 'Two secrets', pay: 1200, say: 'Overhear two things that somebody at the Fair would pay to keep quiet.', can: () => true, look: (g) => ({ done: g.tonight.size > 1, line: Math.min(2, g.tonight.size) + ' of 2' }) },
    two: { title: 'Any two of them', pay: 1700, say: 'Four things worth stealing change hands tonight. Leave with two.', can: () => true, look: (g) => { const n = worth(g); return { done: n > 1, line: Math.min(2, n) + ' of 2' }; } },
    oblige: { title: 'Much obliged', pay: 1200, say: 'Finish three side quests.', can: (g) => (g.story('side')?.count()[1] || 0) > 3, look: (g) => { const n = g.story('side')?.count()[0] || 0; return { done: n > 2, line: Math.min(3, n) + ' of 3' }; } },
    steamer: { title: 'The last way out', pay: 1300, say: 'Leave on the lake steamer, after the train has gone.', can: () => true, look: (g) => ({ done: g.L.run.exit === 'Lake steamer' && g.L.run.fairSec >= 1005, line: g.how ? '' : 'not yet' }) },
    crane: { title: 'Three went up', pay: 1500, say: 'Somebody means Julian Crane to go up the great wheel and not come down. See that he lives.', can: (g) => twist(g, 'wheel') === 'two', look: (g) => alive(g, 'wheel', 'crane', (s) => ['spared', 'spoiled', 'done'].includes(s.stage)) },
    clara: { title: 'A yard thick', pay: 1500, say: 'There is a room in Englewood that locks from the outside. Clara Dunning is going to be shown it. See that she lives.', can: (g) => ['shut', 'sister', 'quill'].includes(twist(g, 'guest')), look: (g) => alive(g, 'guest', 'clara', (s) => !!s.saved || ['warned', 'freed', 'spoiled', 'done'].includes(s.stage)) },
    kill: { title: 'One visitor fewer', pay: 1400, say: '% must not leave the Fair. How is your affair. Listen for the name.', can: (g) => cast(g).length > 0, who: (g, roll) => { const all = cast(g); return all[Math.floor(roll() * all.length)]; }, name: (k) => k.split('|')[2], look: (g, k) => { const p = named(g, k); return { done: !!p?.n.dead, failed: !p?.n.dead && !!p?.n.stashed, line: p?.n.stashed && !p.n.dead ? 'got away' : '' }; } },
  };
  // What a story offers instead, once you know somebody in it.
  const SWAPS = {
    wheel: prize('Eleven letters', 1900, 'Leave with Adele Hart’s letters, or with what she was to pay for them.', { letters: 'bluff' }, 'purse'),
    parcel: prize('What goes round', 2000, 'Leave with the parcel, or with whatever its owner ran away with.', { parcel: 'warning' }, 'savings'),
    coat: prize('What he carries about with him', 2000, 'Leave with the treasurer’s half of the number, or with what it opened.', { card: 'bait' }, 'real', 'bag'),
    guest: prize('What the policy paid', 2100, 'Leave with the money that changes hands at the hotel.', 'fee', 'money'),
  };
  // heard: any one of these. in: [story, part, who they are on another night]. gives: half the vault's number, or when nobody stands outside it.
  const DIRT = [
    { id: 'f.pell', who: 'Osgood Pell', what: 'paid to have the lights put out', in: ['coat', 'pell'], pays: 900, gives: 'half', heard: ['coat:They will go at eleven minutes past. I have paid for it.'] },
    { id: 'f.emil', who: 'Emil Brandt', what: 'sold a number out of a customer’s coat', in: ['coat', 'emil'], pays: 450, gives: 'half', heard: ['coat:It is half of the only number that matters.'] },
    { id: 'f.cole', who: 'Delia Cole', what: 'bought half the vault’s number', in: ['coat', 'cole'], pays: 600, gives: 'half', heard: ['coat:Four figures. I know a man who can guess the rest.'] },
    { id: 'f.clerk', who: 'Arthur Finch', what: 'emptied the vault while the treasurer was at supper', in: ['coat', 'finch'], pays: 750, gives: 'half', heard: ['coat:Nine o’clock, he said. It is not even half past eight.'] },
    { id: 'f.hugh', who: 'Hugh Hart', what: 'drugged a man two hundred and fifty feet up', in: ['wheel', 'hugh'], pays: 700, gives: 'watch', heard: ['wheel:Sit still, Addie. He is only having a sleep. There are two of us in this car.', 'wheel:Our friend is going round again. He likes the view.'] },
    { id: 'f.crane', who: 'Julian Crane', what: 'was paid to die, and did not', in: ['wheel', 'crane'], pays: 600, gives: 'watch', heard: ['wheel:You died beautifully. She has given me the house to keep quiet about it.'] },
    { id: 'f.gus', who: 'Gus Adler', what: 'kept a parcel that was meant to go round', in: ['parcel', 'gus'], pays: 500, gives: 'watch', heard: ['parcel:No. I do not think I will.'] },
    { id: 'f.vera', who: 'Vera Stone', what: 'is a Pinkerton', in: ['parcel', 'vera'], pays: 550, gives: 'watch', heard: ['parcel:Pinkerton’s, Mr Adler. The real one is a brunette.'] },
    { id: 'f.thorne', who: 'Dr Marcus Thorne', what: 'has a room that locks from the outside', in: ['guest', 'thorne'], pays: 900, gives: 'half', heard: ['guest:You may knock. The walls are a yard thick.', 'guest:This is the strong room. It is the quietest place in Chicago.', 'guest:Ah. Then you will want to see where she left her trunk.'] },
    { id: 'f.clara', who: 'Clara Dunning', what: 'shut a doctor in the quietest place in Chicago', in: ['guest', 'clara'], pays: 700, gives: 'watch', heard: ['guest:Good night, Doctor. Edith Carrow sends you her love.'] },
    { id: 'f.quill', who: 'Amos Quill', what: 'knows what the walls are packed with', in: ['guest', 'quill'], pays: 600, gives: 'watch', heard: ['guest:It is no use knocking. He had it packed with ashes, so that he would not have to listen.'] },
    { id: 'f.fred', who: 'Fred Tully', what: 'is afraid of a balloon', in: ['quarrel', 'a', 'Fred Tully'], pays: 300, gives: 'watch', heard: ['quarrel:Then go up in your balloon. I will watch from down here and hold the hat.', 'quarrel:It was one glass, Ivy. It was one very large glass.'] },
    { id: 'f.coyle', who: 'Ben Coyle', what: 'has borrowed on a horse that has not come in', in: ['quarrel', 'b', 'Ben Coyle'], pays: 300, gives: 'watch', heard: ['quarrel:It is a pickle, Otis. Nobody stole your idea of a pickle.', 'quarrel:I said I would pay you back, and I will. When my horse comes in.'] },
    { id: 'f.novak', who: 'Josef Novak', what: 'built a room with no handle on the inside', in: ['side', 'josef'], pays: 500, gives: 'watch', heard: ['side:novak'] },
  ];
  const T = 'The White City · Thieves', S = 'The White City · Storytellers', E = 'The White City · Everybody', been = (d) => (g) => g.tally.decks.has(d), by = (w) => (g) => out(g) && g.L.run.exit === w;
  const ACHIEVEMENTS = [
    ['f.open', T, 'By the numbers', 'Open the treasury vault with the whole of its number', (g) => V(g).open === 'known'],
    ['f.ear', T, 'Half by ear', 'Open the vault with half its number and a good ear', (g) => V(g).open === 'ear'],
    ['f.loud', T, 'They heard that in Milwaukee', 'Force the vault', (g) => V(g).open === 'forced'],
    ['f.all', T, 'Nothing left but the boards', 'Take everything there is in the vault in one evening', (g) => g.L.vault.taken().length > 8 && !V(g).robbed],
    ['f.late', T, 'Before you, gentlemen', 'Empty the vault before the man who had planned to', (g) => said(g, 'too late')],
    ['f.eight', T, 'The Columbian haul', 'Get out of the Fair with $8,000', (g) => out(g) && g.L.run.carried >= 8000],
    ['f.keys', T, 'Out of uniform', 'Lift the keys off a man of the Guard', (g) => !!g.L.run.guardKeys],
    ['f.win', T, 'He pays, and does not enjoy it', 'Win at the shooting stall', (g) => !!g.L.run.stall?.won],
    ['f.six', T, 'Six out of six', 'Miss nothing at the shooting stall', (g) => g.L.run.stall?.best > 5],
    ['f.letters', S, 'Not one page', 'Have Adele Hart’s letters in your pocket', (g) => { const x = thing(g, 'letters'); return x?.holder === 'you' && x.value > 100; }],
    ['f.fourth', S, 'Room for a fourth', 'Get into the car with three people who wanted to be alone', (g) => said(g, 'nobody does anything with you in the car')],
    ['f.slow', S, 'Is this the slow side?', 'Be given a parcel that was meant for somebody else', (g) => said(g, 'somebody else is given the parcel')],
    ['f.coat', S, 'It was only hanging there', 'Get the treasurer’s half of the number out of his own pocket', (g) => !!g.L.run.fairHalf],
    ['f.clara', S, 'You are the first who knocked back', 'Let Clara Dunning out of the strong room', (g) => said(g, 'Clara Dunning is let out')],
    ['f.trap', S, 'The quietest place in Chicago', 'Be shut in the strong room, and get out again', (g) => { const s = g.story('guest'); return !!s?.trapped && !s.trap && !g.how; }],
    ['f.four', S, 'All four of them', 'Learn a name from all four of tonight’s stories', (g) => ['wheel', 'parcel', 'coat', 'guest'].every((s) => g.met.has(s))],
    ['f.wheel', E, 'Once around', 'Ride the great wheel all the way round', (g) => { const r = g.L.wheel?.riders.get('you'); return !!r && (!!r.home || (r.turns || 0) > 0); }],
    ['f.rail', E, 'Above it all', 'Ride the elevated railway', been('Intramural')],
    ['f.hotel', E, 'A room for the night', 'Go up to the third floor of the hotel', been('Castle3')],
    ['f.cellar', E, 'What is under the drugstore', 'Go down to the hotel’s cellar', been('CastleCellar')],
    ['f.out', E, 'An evening at the Fair', 'Get out of the Fair alive', (g) => out(g)],
    ['f.ten', E, 'A season ticket', 'Get out of the Fair alive ten times', (g) => g.stat('fairs') >= 10],
    ['f.cabs', E, 'Cottage Grove, and do not spare the horse', 'Leave by the cabs', by('Cab rank')],
    ['f.train', E, 'The evening train', 'Leave by the evening train', by('Evening train')],
    ['f.boat', E, 'Off the end of the pier', 'Leave by the lake steamer', by('Lake steamer')],
    ['f.first', E, 'Never liked fireworks', 'Get out within a minute of the lights failing', (g) => out(g) && g.L.run.fairSec < 540],
    ['f.smoke', E, 'Smoke in your hair', 'Get out in the last half minute', (g) => out(g) && g.L.run.fairSec >= 1050],
    ['f.burned', E, 'It was only plaster', 'Still be there when the Fair is gone', (g) => g.how === 'burned'],
  ];
  return { GOALS, SWAPS, DIRT, ACHIEVEMENTS };
}
/** The ship's achievements that her own decks, boats and people are needed for. The rest can be earned in either place. */
export const ABOARD = new Set(['ear', 'locks', 'stone', 'heavy', 'order', 'warrant', 'doctor', 'pike', 'paul', 'silver', 'four', 'word', 'card', 'last', 'living', 'gold', 'tiara', 'egg', 'king', 'cards', 'over', 'jailrun', 'decks', 'below', 'air', 'alive', 'alive10', 'early', 'drown', 'ten']);
