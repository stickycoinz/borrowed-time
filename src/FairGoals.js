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
    lamp: prize('Tuesday’s lightning', 1900, 'Leave with the drawings of Ada Voss’s lamp, or with what somebody was paid for them.', { drawings: 'fake' }, 'price', 'lampfee'),
    maze: prize('Something in her sleeve', 1800, 'Leave with whatever Rosalind Lacey is carrying tonight.', 'bonds', 'gift', 'widow'),
    clock: prize('To the minute', 1900, 'Leave with the Geneva prize watch. The real one.', 'watch'),
    lion: prize('Under the lion', 2000, 'Leave with the Whitcomb rubies. They are in the straw.', 'rubies', 'price'),
    liar: prize('For the cause', 1800, 'Leave with the strike fund, whoever has been trusted with it.', 'fund'),
    hand: prize('Next, please', 1700, 'Leave with something from the Governor’s queue: the medal, or what his bodyguard was paid.', 'medal', 'bribe'),
    lost: prize('Unclaimed', 1700, 'Leave with the purse she will not open, or with what is in it by then.', 'purse', 'haul'),
    balloon: prize('The Midway payroll', 1900, 'Leave with the Midway payroll, whoever has it by then.', 'payroll'),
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
    { id: 'f.leon', who: 'Leon Marsh', what: 'sold his partner’s lamp from under his coat', in: ['lamp', 'leon'], pays: 500, gives: 'watch', heard: ['lamp:Let her talk. When the lamp goes out, the drawings will be under my coat.', 'lamp:She will read it in the newspapers.'] },
    { id: 'f.ada', who: 'Ada Voss', what: 'had a partner, and knows which wire it was', in: ['lamp', 'ada'], pays: 900, gives: 'half', heard: ['lamp:Accidents happen around electricity, Mr Crosby. It is so very new.', 'lamp:The one whose name he never troubled to learn.'] },
    { id: 'f.rose', who: 'Rosalind Lacey', what: 'has a husband she would rather lose', in: ['maze', 'rose'], pays: 700, gives: 'watch', heard: ['maze:In my sleeve. Fourteen hundred dollars of him.', 'maze:An hour of me, at five dollars. And his bonds for the rest of my life.', 'maze:He will be the tall one, shouting my name.'] },
    { id: 'f.silas', who: 'Silas Crowe', what: 'waits in corners for other women’s husbands', in: ['maze', 'silas'], pays: 800, gives: 'half', heard: ['maze:The last corner on the left. Nobody looks there. They are all looking at themselves.', 'maze:He asked which one of me was real.'] },
    { id: 'f.abel', who: 'Abel Fournier', what: 'stole his own prize watch', in: ['clock', 'abel'], pays: 700, gives: 'half', heard: ['clock:Thirty years I have wound it for other people. Now they will all be looking for a thief.'] },
    { id: 'f.tess', who: 'Tess Malloy', what: 'took a watch from under a bell in twenty seconds', in: ['clock', 'tess'], pays: 500, gives: 'watch', heard: ['clock:It goes beautifully. So do we.'] },
    { id: 'f.doyle', who: 'Captain Ames Doyle', what: 'will cut his own rope for two hundred dollars', in: ['balloon', 'doyle'], pays: 500, gives: 'watch', heard: ['balloon:Men in a hurry pay extra. Two hundred, and I keep my knife sharp.'] },
    { id: 'f.kate', who: 'Kate Sayle', what: 'sent her husband over the lake with a newspaper', in: ['balloon', 'kate'], pays: 700, gives: 'half', heard: ['balloon:He has yesterday’s newspaper. Good night, Captain.'] },
    { id: 'f.otto', who: 'Otto Kranz', what: 'kept a lady’s rubies under a lion', in: ['lion', 'otto'], pays: 600, gives: 'watch', heard: ['lion:And in three weeks nobody has looked there. Would you?', 'lion:He has eaten them, Jem.'] },
    { id: 'f.augusta', who: 'Augusta Whitcomb', what: 'is wearing the rubies she was paid for losing', in: ['lion', 'augusta'], pays: 1000, gives: 'half', heard: ['lion:I have them on, Miss Lund. Under my collar. Nobody has noticed.'] },
    { id: 'f.max', who: 'Max Roth', what: 'runs a very good plot with nobody in it', in: ['liar', 'max'], pays: 600, gives: 'half', heard: ['liar:There is a very good plot. There is nobody in it.', 'liar:I am from the Treasury. ... Then who has been writing the pamphlets?'] },
    { id: 'f.dan', who: 'Dan Corrigan', what: 'was paid to look at a ceiling', in: ['hand', 'dan'], pays: 900, gives: 'half', heard: ['hand:For two thousand dollars I would count the angels.', 'hand:I was looking at the ceiling. God forgive me, I was looking at the ceiling.'] },
    { id: 'f.lyle', who: 'Lyle Betts', what: 'admires ceilings', in: ['hand', 'lyle'], pays: 800, gives: 'watch', heard: ['hand:It is a very fine ceiling, Mr Corrigan. A man might look up at it for a whole minute.'] },
    { id: 'f.anna', who: 'Anna Reece', what: 'remembers perfectly well', in: ['lost', 'anna'], pays: 700, gives: 'half', heard: ['lost:I remembered him at the door. I remembered all of it. Please do not write that down.', 'lost:Nineteen purses and a wooden leg. She went to fetch me a glass of water.'] },
    { id: 'f.victor', who: 'Victor Nash', what: 'marries women for as long as it takes to carry a purse', in: ['lost', 'victor'], pays: 600, gives: 'watch', heard: ['lost:Good gloves, no name, and a purse she holds with both hands. Well, now.', 'lost:Always. Wait here, my dear. I shall find us a cab.'] },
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
    ['f.lamp', S, 'Going once, going twice', 'Make two people bid against each other for Ada Voss’s drawings', (g) => (g.story('lamp')?.bids?.n || 0) > 0 && g.sold(thing(g, 'drawings') || {})],
    ['f.nine', S, 'Nine of him', 'See that Edwin Lacey stays out of the last corner', (g) => said(g, 'Edwin Lacey is warned')],
    ['f.watch', S, 'To the minute', 'Take the prize watch while the bell is off it', (g) => { const x = thing(g, 'watch'); return x?.holder === 'you' && x.had?.includes('hidden'); }],
    ['f.lion', S, 'While he is at the other end', 'Take the rubies out of the lion’s cage yourself', (g) => { const x = thing(g, 'rubies'); return x?.holder === 'you' && x.had?.includes('hidden'); }],
    ['f.name', S, 'One of four', 'Give Max Roth the right name', (g) => { const s = g.story('liar'); return !!s?.name_ && s.name_ === s.it_ && s.tw !== 'all'; }],
    ['f.letter', S, 'Make him read it', 'Talk Walter Pruitt into using the letter', (g) => said(g, 'Walter Pruitt is asked to give him the letter')],
    ['f.eyes', S, 'Without looking', 'See that Anna Reece does not go home with a stranger', (g) => said(g, 'Prudence Webb is warned about a husband')],
    ['f.rope', S, 'Men in a hurry', 'Cut the balloon’s rope before anybody else can', (g) => said(g, 'somebody else cuts the rope')],
    ['f.four', S, 'All four of them', 'Learn a name from all four of tonight’s stories', (g) => { const on = g.E.on.filter((s) => !['side', 'quarrel'].includes(s.id)); return on.length > 3 && on.every((s) => g.met.has(s.id)); }],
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
