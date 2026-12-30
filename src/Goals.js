// Borrowed Time · WHAT YOU ARE WORKING TOWARDS.
//
//   GOAL          One a voyage, secret, dealt when you step aboard. It pays only if you get off the ship. Find somebody in a story and you
//                 may swap it, once, for a harder one that pays more (Y).
//   DIRT          What you overhear about somebody. You keep it however the voyage ends. On a later voyage you know them on sight, and it buys
//                 one thing: money, or a favour (a cabin key, the Red Room's word, a cheaper seat). Then it is spent.
//   ACHIEVEMENTS  For thieves, killers, storytellers and spies. Kept in the profile and shown in the hideout.
//   Nothing here changes what the stories do. It watches them: E.heard, E.log and the run. One of these for each player, when there are six.
import { savedSkills } from './Skills.js?v=20261223-wheel1';
import { savedPowers } from './Powers.js?v=20261223-wheel1';
import { Tally } from './Tally.js?v=20261223-wheel1';
import { cabinName, prizeName } from './Jobs.js?v=20261223-wheel1';
import { keyFor } from './Keys.js?v=20261223-wheel1';
import { FAIR } from './Place.js?v=20261223-wheel1';
import { fairGoals, ABOARD } from './FairGoals.js?v=20261223-wheel1';
const money = (n) => '$' + Math.round(n).toLocaleString('en-US');
const EVERY = 0.4, BANNER_AT = 5, OFFER = 60, KNOWN_AT = 6.5;      // real seconds between looks; when the goal is announced; how long an offer stands; metres
const thing = (g, id) => g.things().find((x) => x.id === id);
const got = (g, ...ids) => ids.filter((id) => { const x = thing(g, id); return x && (x.holder === 'you' || g.sold(x)); }).length;
const alive = (g, story, key, safe) => { const s = g.story(story), p = s?.people[key]; return !p ? {} : p.n.dead ? { failed: true, line: 'dead' } : { done: safe(s), line: safe(s) ? 'out of danger' : 'still in danger' }; };
const SHARE = { byrne: 'Oscar Byrne', archer: 'Hugh Archer', wood: 'Philip Wood', ward: 'Anna Ward', palmer: 'Sybil Palmer', vale: 'Lillian Vale' };

// can: whether it can be dealt tonight. look: { done, failed, line }.
const SHIP_GOALS = {
  stone: { title: 'The stone', pay: 1200, say: 'Somebody aboard is carrying a stone. Leave with it, or sell it to somebody it was meant for.', can: (g) => !!g.story('share'), look: (g) => ({ done: got(g, 'stone') > 0 }) },
  pair: { title: 'Two of the three', pay: 1500, say: 'A stone, stolen wages and a photograph change hands tonight. Take any two.', can: (g) => !!g.story('share'), look: (g) => { const n = got(g, 'stone', 'wages', 'photo'); return { done: n > 1, line: n + ' of 2' }; } },
  doors: { title: 'Three locks', pay: 1500, say: 'Empty the Reception strongbox and both cabins.', can: (g) => g.L.run.jobs.length > 1, look: (g) => { const r = g.L.run, n = (r.safeCracked ? 1 : 0) + r.jobs.filter((j) => j.stage === 'done').length; return { done: n > 2, line: n + ' of 3' }; } },
  ghost: { title: 'Nobody saw a thing', pay: 1300, say: 'Six thefts in a row without being seen.', can: () => true, look: (g) => { g.best = Math.max(g.best, g.L.style.book.streak); return { done: g.best > 5, line: g.best > 5 ? '' : g.L.style.book.streak + ' of 6' }; } },
  kill: { title: 'One passenger fewer', pay: 1400, say: '% must not leave this ship. How is your affair. Listen for the name: they are here to hand something over.', can: (g) => !!g.story('share'),
    who: (g, roll) => Object.keys(SHARE)[Math.floor(roll() * 6)], name: (k) => SHARE[k], look: (g, k) => { const p = g.story('share').people[k]; return { done: !!p.n.dead, failed: !p.n.dead && p.n.stashed, line: p.n.stashed && !p.n.dead ? 'got away' : '' }; } },
  pike: { title: 'Keep him breathing', pay: 1400, say: 'Somebody means to kill Arthur Pike tonight. See that he lives.', can: (g) => g.story('nightcap')?.shape.twist === 'kill', look: (g) => alive(g, 'nightcap', 'pike', (s) => ['done', 'freed'].includes(s.stage)) },
  dent: { title: 'The doctor lives', pay: 1400, say: 'Dr Dent will not see morning unless somebody helps him.', can: (g) => ['sister', 'wife', 'pip'].includes(g.story('nine')?.shape.twist), look: (g) => alive(g, 'nine', 'dent', (s) => s.stage === 'saved') },
  paul: { title: 'Not alone with him', pay: 1400, say: 'Paul Lyle will go somewhere quiet with the wrong man. Stop it.', can: (g) => g.story('fare')?.shape.twist === 'true', look: (g) => alive(g, 'fare', 'paul', (s) => !['before', 'table', 'walk', 'quiet'].includes(s.stage)) },
  may: { title: 'The woman behind the door', pay: 1500, say: 'Somebody aboard is shut in a cabin that is not hers. See that she walks out of it.', can: (g) => !!g.story('wax'), look: (g) => alive(g, 'wax', 'may', (s) => s.stage === 'free' || s.freed || !!s.people.may.free) },
  merriam: { title: 'He wrote it down', pay: 1400, say: 'Jack Merriam knows how many warnings there were. Somebody would rather he did not. See that he lives.', can: (g) => g.story('ice')?.shape.twist === 'silence', look: (g) => alive(g, 'ice', 'jack', (s) => ['press', 'done'].includes(s.stage)) },
  rook: { title: 'The leading lady', pay: 1400, say: 'Vivian Rook has an understudy who has waited long enough. See that she opens in New York.', can: (g) => g.story('study')?.shape.twist === 'push', look: (g) => alive(g, 'study', 'vivian', (s) => ['spoiled', 'done'].includes(s.stage)) },
  hartley: { title: 'One of his wives', pay: 1400, say: 'Rupert Hartley has married too often. See that he lives to regret it.', can: (g) => g.story('hartley')?.shape.twist === 'poison', look: (g) => alive(g, 'hartley', 'rupert', (s) => s.stage === 'done') },
  spy: { title: 'Three secrets', pay: 1200, say: 'Overhear three things that somebody aboard would pay to keep quiet.', can: () => true, look: (g) => ({ done: g.tonight.size > 2, line: Math.min(3, g.tonight.size) + ' of 3' }) },
  red: { title: 'The Red Room', pay: 1300, say: 'There is a room aboard with a password. Find the word, and get in.', can: (g) => !!g.L.oneGlass.celia, look: (g) => ({ done: g.L.oneGlass.has.has('red'), line: g.L.oneGlass.knowsWord ? 'you have the word' : '' }) },
  detective: { title: 'Two warrant cards', pay: 1300, say: 'They have detectives aboard. Name two of them.', can: () => true, look: (g) => { const n = g.L.run.unmasked || 0; return { done: n > 1, line: n + ' of 2' }; } },
};
// Any of these will do. { id: twist }: not when the story has that twist, because it is worth nothing then.
function prizes(title, pay, say, ...ids) { return { title, pay, say, look: (g) => ({ done: ids.some((i) => typeof i === 'string' ? got(g, i) : Object.entries(i).some(([id, not]) => got(g, id) && !g.E.on.some((s) => s.shape?.twist === not))) }) }; }
// What a story offers instead, once you know somebody in it.
const SHIP_SWAPS = {
  share: { title: 'All three', pay: 2600, say: 'Take the stone, the wages and the photograph.', look: (g) => { const n = got(g, 'stone', 'wages', 'photo'); return { done: n > 2, line: n + ' of 3' }; } },
  nightcap: { title: 'What her evening is worth', pay: 1900, say: 'Leave with something from Celia Venn’s evening: her comb, a pocketbook or a bank draft.', look: (g) => ({ done: g.L.oneGlass.has.has('comb') && !thing(g, 'comb') || got(g, 'comb', 'book', 'draft') > 0 }) },
  nine: { title: 'What the doctor was hiding', pay: 1900, say: 'Leave with whatever is behind the doctor’s trouble.', look: (g) => ({ done: got(g, 'ledger', 'takings', 'case') > 0 && !!g.story('nine')?.things.some((x) => ['ledger', 'takings', 'case'].includes(x.id) && (x.holder === 'you' || g.sold(x))) }) },
  wax: prizes('What the family paid', 1900, 'Leave with the recording, or with the money it was sold for.', 'voice', 'savings', 'fare'),
  register: prizes('The black register', 2100, 'Take the register that somebody’s whole life is written in.', 'register'),
  soup: prizes('Paid for a dead man', 2000, 'Take the insurance money, or the papers that say who is really dead.', 'policy', 'papers'),
  long: prizes('The twelfth hand', 2000, 'Leave with the stake from the last hand of the game.', 'roll', 'bank'),
  ledger: prizes('Every name in the book', 2000, 'Take the ledger of the room with the password.', 'names'),
  forger: prizes('Better than the real thing', 2000, 'Take the railway bonds, whoever ends up with them.', 'bonds'),
  seat: prizes('One place in the boats', 1900, 'Take the signed boat card, or the gold that was to pay for it.', 'card', 'gold'),
  hartley: prizes('What he settled on her', 2000, 'Take Rupert Hartley’s marriage settlement.', 'settle'),
  study: prizes('The leading lady’s stones', 2100, 'Leave with the emeralds. The real ones.', { emeralds: 'paste' }, 'stones'),
  ice: prizes('Do not send up', 1900, 'Take the message that nobody was meant to read.', 'wire'),
  weight: prizes('Heavier than it should be', 2100, 'Take what was in the coffin, or what it fetched.', 'silver', 'notes'),
  stow: prizes('The empty cabin', 1900, 'Take what somebody aboard has, or is offering, on the stowaway’s account.', 'signet', 'pay', 'bounty'),
  fare: { title: 'His silver watch', pay: 2000, say: 'Take the silver watch from the Return Passenger, or from whoever ends up with it.', look: (g) => ({ done: got(g, 'watch') > 0 }) },
};

// ---------------------------------------------------------------- dirt
const V = (k) => 'nightcap|' + k, K = (k) => 'clock|' + k, W = (k) => 'wax|' + k, R = (k) => 'register|' + k, S = (k) => 'soup|' + k;
// heard: any one of these. in: [story, part], who they are on another night. pays, sells: to them, to Silas Tully. gives: the favour.
const SHIP_DIRT = [
  { id: 'viola', who: 'Viola Dent', what: 'kept the doors shut while her husband died', in: ['nine', 'viola'], pays: 650, gives: 'key', heard: [K('repeat.turn.0|val|')] },
  { id: 'lydia', who: 'Lydia Park', what: 'knows who hurt the doctor, and lied about it', in: ['nine', 'lydia'], pays: 500, gives: 'key', heard: [K('account.turn.0|sister|'), 'nine:It was his wife. She said she would see to my papers if I said it was me.', 'nine:It was the boy, for the takings. He told me nobody would believe a nurse.'] },
  { id: 'pip', who: 'Pip Marsh', what: 'had his hands in the concert takings', in: ['nine', 'pip'], pays: 450, gives: 'key', heard: ['nine:It was the boy, for the takings. He told me nobody would believe a nurse.', 'nine:I heard him call out. I let the board go, so nobody else would.'] },
  { id: 'dent', who: 'Dr Dent', what: 'was never bleeding', in: ['nine', 'dent'], pays: 800, gives: 'seat', heard: ['nine:If anybody asks, you pushed me. Say it was the glass.', 'nine:When I am off the ship.'] },
  { id: 'celia', who: 'Celia Venn', what: 'poisons people to see whether she will stop', in: ['nightcap', 'celia'], pays: 900, gives: 'word', heard: [V('confess.turn.1|host|'), V('black.turn.1|host|')], also: (g) => g.L.oneGlass.has.has('bill') },
  { id: 'pike', who: 'Arthur Pike', what: 'took money from a murderess to keep quiet', in: ['nightcap', 'pike'], pays: 600, gives: 'seat', heard: ['nightcap:You will want to write me something first.'] },
  { id: 'stranger', who: 'The Return Passenger', what: 'reads dead women’s letters for a living', in: ['fare', 'stranger'], pays: 600, gives: 'key', heard: ['fare:She said you were not to blame yourself. That will be the whole amount.'] },
  { id: 'paul', who: 'Paul Lyle', what: 'measured out his wife’s drops', in: ['fare', 'paul'], pays: 750, gives: 'seat', heard: ['fare:I know. That is why I came up here with you.', 'fare:She asked who had been measuring out her drops.'] },
  { id: 'byrne', who: 'Oscar Byrne', what: 'is giving up a stone that is not his', in: ['share', 'byrne'], pays: 500, gives: 'seat', heard: ['hand', 'auction', 'claim', 'peace'].map((w) => 'transfer.J.0|target|' + w) },
  { id: 'archer', who: 'Hugh Archer', what: 'settles his book with stolen stones', in: ['share', 'archer'], pays: 550, gives: 'word', heard: ['hand', 'auction', 'claim', 'peace'].map((w) => 'transfer.J.1|bookie|' + w) },
  { id: 'ward', who: 'Anna Ward', what: 'moves stolen wages in the laundry', in: ['share', 'ward'], pays: 550, gives: 'key', heard: ['transfer.F.0|fixer|'] },
  { id: 'palmer', who: 'Sybil Palmer', what: 'sells photographs people would rather not see', in: ['share', 'palmer'], pays: 450, gives: 'key', heard: ['transfer.B.0|seller|'] },
  { id: 'amory', who: 'George Amory', what: 'has been lying to his mother in writing', in: ['quarrel', 'a', 'George Amory'], pays: 300, gives: 'key', heard: ['quarrel:Then tell your mother yourself. I will not write that letter again.', 'quarrel:It was a hat, George. All this over a hat.'] },
  { id: 'finch', who: 'Walter Finch', what: 'cannot pay what he lost', in: ['quarrel', 'a', 'Walter Finch'], pays: 300, gives: 'seat', heard: ['quarrel:It was a horse, Walter. It was only ever a horse.', 'quarrel:I have said I will pay. It was a game of cards.'] },
  { id: 'hales', who: 'Edwin Hales', what: 'sells the voices of dead girls to their mothers', in: ['wax', 'hales'], pays: 800, gives: 'key', heard: [W('door.turn.0|victim|'), W('door.turn.2|victim|'), W('sting.turn.1|seller|')] },
  { id: 'ada', who: 'Ada Reed', what: 'made a man say it before he died', in: ['wax', 'ada'], pays: 600, gives: 'seat', heard: [W('revenge.turn.0|clerk|')] },
  { id: 'ruth', who: 'Ruth Vale', what: 'kept another woman’s wife for herself', in: ['register', 'ruth'], pays: 600, gives: 'key', heard: [R('debt.turn.0|keeper|'), R('vault.turn.1|keeper|')] },
  { id: 'will', who: 'Will Orr', what: 'let another man be buried under his name', in: ['soup', 'will'], pays: 600, gives: 'seat', heard: [S('why.turn.0|will|'), 'soup:He talked about you for eleven days, down there. I thought I should come and see.'] },
  { id: 'mabel', who: 'Mabel Orr', what: 'spent the money for a husband who came to dinner', in: ['soup', 'mabel'], pays: 500, gives: 'key', heard: [S('soup.turn.2|rose|')] },
  { id: 'dalby', who: 'Rex Dalby', what: 'let them win eleven times', in: ['long', 'rex'], pays: 550, gives: 'word', heard: ['long:That is why he will put down everything on the twelfth.', 'long:They always thank me.'] },
  { id: 'tarrant', who: 'Sir Alfred Tarrant', what: 'has a page of his own in the Red Room’s book', in: ['ledger', 'tarrant'], pays: 800, gives: 'word', heard: ['ledger:Mine is on one page. I will pay you for one page.'] },
  { id: 'lindt', who: 'Ambrose Lindt', what: 'made the railway bonds himself', in: ['forger', 'lindt'], pays: 700, gives: 'seat', heard: ['forger:They need another hour. The ink has to look as though it has been worried about.'] },
  { id: 'stroud', who: 'Leonard Stroud', what: 'sold places in the boats', in: ['seat', 'stroud'], pays: 650, gives: 'seat', heard: ['seat:One place, on a card, with my name on it. They will not turn it away.', 'seat:One place. There is a man who will give me fifteen hundred for it.'] },
  { id: 'rupert', who: 'Rupert Hartley', what: 'has a wife too many', in: ['hartley', 'rupert'], pays: 650, gives: 'key', heard: ['hartley:There must be a great many Hartleys.', 'hartley:Nine. Does he still do his buttons from the bottom?'] },
  { id: 'nan', who: 'Nan Tolley', what: 'was never Vivian Rook', in: ['study', 'nan'], pays: 750, gives: 'seat', heard: ['study:They never noticed which one of us was tired.', 'study:It goes better with a pause there.'] },
  { id: 'grieve', who: 'Basil Grieve', what: 'insured emeralds that were glass', in: ['study', 'basil'], pays: 700, gives: 'key', heard: ['study:They have been insured, Vivian. It comes to the same thing, if something happens to you.'] },
  { id: 'hollis', who: 'Gordon Hollis', what: 'has an ice warning nobody was shown', in: ['ice', 'hollis'], pays: 900, gives: 'seat', heard: ['ice:Then there were four.', 'ice:Yes. I had thought of that.'] },
  { id: 'fenn', who: 'Josiah Fenn', what: 'buried a bank’s silver with a stranger', in: ['weight', 'fenn'], pays: 700, gives: 'key', heard: ['weight:Grief is heavy. Leave it alone until we are ashore.', 'weight:Cherbourg. You were at lunch.'] },
  { id: 'pell', who: 'Martha Pell', what: 'has a man in a cabin that is down as empty', in: ['stow', 'pell'], pays: 400, gives: 'key', heard: ['stow:Eat it while it is hot. It is the captain’s.', 'stow:I have a large appetite, and nobody to impress.'] },
  { id: 'coombes', who: 'Ruth Coombes', what: 'writes to a man who is not her husband', in: ['side', 'coombes'], pays: 400, gives: 'key', heard: ['side:letter'] },
];
const FAVOUR = { key: ['There is a cabin I want to get into.', '[A CABIN KEY]'], word: ['There is a room with a password.', '[THE RED ROOM’S WORD]'], seat: ['Have a word with the officer at the boats.', '[A SEAT AT HALF PRICE]'],
  half: ['There is a vault with a number. I want the first half of it.', '[HALF THE VAULT’S NUMBER]'], watch: ['When does nobody stand outside the treasury vault?', '[WHEN THE GUARDS CHANGE]'] };

// ---------------------------------------------------------------- achievements
const said = (g, s) => g.E.log.some((l) => l[2].includes(s)), out = (g) => g.how === 'escaped';
const dosed = (g) => g.E.step.bodies.filter((b) => b.mine && !g.L.force?.cut.has(b.n.id) && !g.L.gun?.killed.has(b.n.id));   // poisoned, not stabbed or shot
const SHIP_ACHIEVEMENTS = [
  ['light', 'Thieves', 'Light fingers', 'Twenty-five clean thefts, over any number of voyages', (g) => g.stat('clean') + (g.how ? 0 : g.L.style.book.clean) >= 25],
  ['clean', 'Thieves', 'Never touched it', 'Escape after five thefts, none of them seen', (g) => out(g) && g.L.style.book.thefts > 4 && g.L.style.book.thefts === g.L.style.book.clean],
  ['ear', 'Thieves', 'By ear', 'Open the strongbox without its key', (g) => g.L.run.safeCracked && !g.L.run.hasAshworthKey],
  ['locks', 'Thieves', 'No lock aboard', 'Empty the strongbox and both cabins in one voyage', (g) => SHIP_GOALS.doors.can(g) && SHIP_GOALS.doors.look(g).done],
  ['heavy', 'Thieves', 'Heavy coat', 'Escape carrying $8,000', (g) => out(g) && g.L.run.carried >= 8000],
  ['stone', 'Thieves', 'The twelfth share', 'Have the stone in your pocket', (g) => thing(g, 'stone')?.holder === 'you'],
  ['drink', 'Killers', 'Something in the glass', 'Poison somebody', (g) => dosed(g).length > 0],
  ['blade', 'Killers', 'Close work', 'Kill somebody with your own hands', (g) => g.L.force?.cut.size > 0],
  ['both', 'Killers', 'Both doses', 'Poison two people in one voyage and escape', (g) => out(g) && dosed(g).length > 1],
  ['order', 'Killers', 'To order', 'Finish a goal that names a passenger', (g) => g.goal?.id === 'kill' && g.look().done && g.E.step.bodies.some((b) => b.mine)],
  ['warrant', 'Killers', 'Resisting arrest', 'Kill a detective', (g) => g.E.step.bodies.some((b) => b.mine && b.hunter)],
  ['doctor', 'Storytellers', 'He will play again', 'Stop Dr Dent bleeding to death', (g) => said(g, 'Dr Dent is saved')],
  ['pike', 'Storytellers', 'Not tonight, Celia', 'Save Arthur Pike', (g) => said(g, 'Arthur Pike is warned') || said(g, 'Arthur Pike is let out')],
  ['paul', 'Storytellers', 'In company', 'Talk Paul Lyle out of a quiet word', (g) => said(g, 'Paul Lyle is talked out of it')],
  ['silver', 'Storytellers', 'A meal in silver', 'Buy off the Return Passenger', (g) => said(g, 'takes silver instead')],
  ['four', 'Storytellers', 'All four', 'Learn a name from four different stories in one voyage', (g) => ['share', 'nightcap', 'nine', 'fare'].every((s) => g.met.has(s))],
  ['buyer', 'Storytellers', 'The intended buyer', 'Sell something to a person it was meant for', (g) => said(g, 'you sell ')],
  ['first', 'Spies', 'Behind the curtain', 'Overhear a secret', (g) => g.tonight.size > 0],
  ['book', 'Spies', 'A full notebook', 'Learn ten different secrets', (g) => (g.p.stats.known || []).length >= 10],
  ['debt', 'Spies', 'They owe you', 'Use a secret from an earlier voyage', (g) => g.used > 0],
  ['word', 'Spies', 'Mind the step', 'Get into the Red Room', (g) => g.L.oneGlass.has.has('red')],
  ['card', 'Spies', 'Off duty', 'Name a detective', (g) => (g.L.run.unmasked || 0) > 0],
  ['goal', 'Everybody', 'As agreed', 'Escape with your goal done', (g) => out(g) && g.look().done],
  ['goals', 'Everybody', 'Reliable', 'Escape with your goal done, ten times', (g) => g.stat('goals') >= 10],
  ['side', 'Everybody', 'Everybody’s friend', 'Finish four side quests in one voyage', (g) => (g.story('side')?.count()[0] || 0) > 3],
  ['last', 'Everybody', 'Wet shoes', 'Escape after 12:35 AM', (g) => out(g) && g.L.run.clockSec >= 330],
  // Counted by Tally.js: g.tally.
  ['purses', 'Thieves', 'Ten pockets', 'Get into ten different pockets in one voyage', (g) => g.L.run.pickpocketedIds.size >= 10],
  ['weight', 'Thieves', 'It clinks when you walk', 'Hold $12,000 at one time', (g) => g.tally.most >= 12000],
  ['hundred', 'Thieves', 'A hundred pairs of hands', 'A hundred clean thefts, over any number of voyages', (g) => g.stat('clean') + (g.how ? 0 : g.L.style.book.clean) >= 100],
  ['living', 'Thieves', 'A good living', 'Get $50,000 off the ship, over any number of voyages', (g) => g.stat('earned') >= 50000],
  ['kinds', 'Thieves', 'Collector', 'Take six different kinds of treasure in one voyage', (g) => new Set(g.tally.took.filter((k) => k !== 'cache' && k !== 'job')).size >= 6],
  ['gold', 'Thieves', 'Heavier than it looks', 'Take a gold bar', (g) => g.tally.took.includes('bullion')],
  ['tiara', 'Thieves', 'It suits you', 'Take a pearl tiara', (g) => g.tally.took.includes('crown')],
  ['egg', 'Thieves', 'Careful with that', 'Take a jewelled egg and get it off the ship', (g) => out(g) && g.tally.took.includes('egg')],
  ['king', 'Thieves', 'Checkmate', 'Take the malachite king', (g) => g.tally.took.includes('king')],
  ['cards', 'Thieves', 'House money', 'Win $1,000 at the tables in one voyage', (g) => g.L.run.casinoNet >= 1000],
  ['shot', 'Killers', 'So much for quiet', 'Shoot somebody', (g) => g.tally.shot > 0],
  ['over', 'Killers', 'Man overboard', 'Throw somebody over the rail', (g) => g.tally.over > 0],
  ['three', 'Killers', 'A bad night for passengers', 'Kill three passengers in one voyage', (g) => g.tally.guests >= 3],
  ['fists', 'Killers', 'Queensberry rules', 'Knock somebody down with your fists', (g) => g.tally.floored > 0],
  ['brawl', 'Killers', 'Bar fight', 'Knock five people down in one voyage', (g) => g.tally.floored >= 5],
  ['gentle', 'Everybody', 'Nobody was hurt', 'Escape with $3,000 and never raise a hand to anybody', (g) => out(g) && g.L.run.carried >= 3000 && !g.tally.guests && !g.tally.players && !g.tally.floored],
  ['slip', 'Runaways', 'Lost them', 'Shake off somebody who is chasing you', (g) => g.tally.lost > 0],
  ['slips', 'Runaways', 'They need better shoes', 'Shake them off four times in one voyage', (g) => g.tally.lost >= 4],
  ['loose', 'Runaways', 'Let go of my coat', 'Struggle free when you are grabbed', (g) => g.tally.wriggled > 0],
  ['jail', 'Runaways', 'A room with no view', 'Get locked up', (g) => g.tally.jailed > 0],
  ['jailout', 'Runaways', 'The lock was the easy part', 'Pick your way out of the lock-up', (g) => g.tally.out > 0],
  ['jailrun', 'Runaways', 'They cannot hold you', 'Be locked up, get out, and still escape the ship', (g) => out(g) && g.tally.out > 0],
  ['hidden', 'Runaways', 'Part of the furniture', 'Spend a full minute in wardrobes and under beds in one voyage', (g) => g.tally.hid >= 60],
  ['ghost', 'Runaways', 'Who? No, nobody', 'Escape with $2,000 without ever being chased', (g) => out(g) && g.L.run.carried >= 2000 && !g.chased],
  ['rival', 'Rivals', 'One thief fewer', 'Kill another player', (g) => g.tally.players > 0],
  ['rivals', 'Rivals', 'Thinning the room', 'Kill other players three times in one match', (g) => g.tally.players >= 3],
  ['terror', 'Rivals', 'The one to be afraid of', 'Kill other players twenty-five times, over any number of matches', (g) => g.stat('kills') + (g.how ? 0 : g.tally.players) >= 25],
  ['honour', 'Rivals', 'Honour among thieves', 'Lift money out of another player’s pocket', (g) => g.tally.pockets > 0],
  ['body', 'Rivals', 'They will not need it', 'Rob another player’s body', (g) => g.tally.bodies > 0],
  ['named', 'Rivals', 'I know what you are', 'Name another player as a thief', (g) => (g.L.match?.on && g.L.match.pvp.named.size) > 0],
  ['cured', 'Rivals', 'Not tonight', 'Be poisoned, kill whoever did it, and live', (g) => g.tally.cured > 0],
  ['undead', 'Rivals', 'Back from the dead', 'Be killed, come back, and still escape', (g) => out(g) && g.tally.deaths > 0],
  ['untouched', 'Rivals', 'Nobody laid a hand on you', 'Escape a match against other players without being killed', (g) => out(g) && g.L.match?.on && g.L.match.rivals.size > 0 && !g.tally.deaths],
  ['topout', 'Rivals', 'Top of the room', 'Get out with more money than anybody else', (g) => g.prize?.out],
  ['topheld', 'Rivals', 'The richest person aboard', 'Hold more money at one time than anybody else managed', (g) => g.prize?.held],
  ['topkill', 'Rivals', 'The most dangerous person aboard', 'Kill more players than anybody else', (g) => g.prize?.kills],
  ['sweep', 'Rivals', 'The whole room', 'Take all three prizes in one match', (g) => g.prize?.out && g.prize.held && g.prize.kills],
  ['tops', 'Rivals', 'They should stop inviting you', 'Finish top of the room five times', (g) => g.stat('tops') >= 5],
  ['decks', 'Explorers', 'Every stair on the ship', 'Set foot on all eight decks in one voyage', (g) => g.tally.decks.size >= 8],
  ['below', 'Explorers', 'As low as it goes', 'Go down to the lower deck', (g) => g.tally.decks.has('Lower')],
  ['air', 'Explorers', 'Some air', 'Go up to the boat deck before the alarm', (g) => g.tally.decks.has('Boat') && !g.how && g.L.run.clockSec < 150],
  ['company', 'Explorers', 'One of them', 'Spend a minute in company, in one voyage', (g) => g.tally.blended >= 60],
  ['alive', 'Everybody', 'Borrowed time', 'Get off the ship alive', (g) => out(g)],
  ['alive10', 'Everybody', 'You know where the boats are', 'Get off the ship alive ten times', (g) => g.stat('escapes') >= 10],
  ['early', 'Everybody', 'First boat away', 'Escape in Lifeboat 2', (g) => out(g) && g.L.run.exit === 'Lifeboat 2'],
  ['drown', 'Everybody', 'You knew how it ended', 'Go down with the ship', (g) => g.how === 'sunk'],
  ['ten', 'Everybody', 'A regular', 'Sail ten voyages', (g) => (g.p.runs || 0) + (g.how ? 1 : 0) >= 10],
  ['free', 'Everybody', 'Nobody owns you', 'Pay off the debt', (g) => !!g.p.debtPaid],
];
// ---------------------------------------------------------------- tonight's place
const THERE = fairGoals({ got, alive, thing, said, out });
export const GOALS = FAIR ? THERE.GOALS : SHIP_GOALS;
const SWAPS = FAIR ? THERE.SWAPS : SHIP_SWAPS;
// Both places' secrets and achievements are always known here: a save goes from one to the other and must lose neither.
export const DIRT = [...SHIP_DIRT, ...THERE.DIRT].map((d) => ({ ...d, sells: Math.round(d.pays * 0.6 / 10) * 10 }));
export const ACHIEVEMENTS = [...SHIP_ACHIEVEMENTS, ...THERE.ACHIEVEMENTS].map(([id, group, title, rule, test]) => ({ id, group, title, rule, test, here: FAIR ? !ABOARD.has(id) : !id.startsWith('f.') }));
/** The same words, for people who came by train. */
const place = (s) => FAIR ? s.replace('off the ship', 'out').replace('later voyage', 'later evening').replace('another voyage', 'another evening').replace('even if you drown', 'even if you do not get out') : s;

/** What an old or damaged save is missing. */
export function progress(saved = {}) {
  const ids = (a, all) => Array.isArray(a) ? [...new Set(a)].filter((v) => all.some((q) => q.id === v)) : [], s = saved.stats || {};
  return { skills: savedSkills(saved.skills), powers: savedPowers(saved.powers), dirt: ids(saved.dirt, DIRT), achievements: ids(saved.achievements, ACHIEVEMENTS), stats: { clean: Math.max(0, +s.clean || 0), goals: Math.max(0, +s.goals || 0), known: ids(s.known, DIRT), ...Object.fromEntries(['kills', 'escapes', 'earned', 'tops', 'fairs'].map((k) => [k, Math.max(0, +s[k] || 0)])) } };
}

export class Goals {
  constructor(L) {
    this.L = L; this.goal = null; this._clear();
    const css = document.createElement('style');
    css.textContent = '#btGoal{max-width:420px;padding:6px 11px;border-radius:6px;background:rgba(9,21,28,.86);border:1px solid #c9a35c99;border-right:3px solid #e5c98d;font-size:12px;line-height:1.4;color:#f3ead6}#btGoal b{color:#ffe2a6;margin-right:7px;letter-spacing:.05em}#btGoal.done{border-color:#8fd8b0;color:#c9f0da}#btGoal.failed{border-color:#b8685a;color:#ffb3a4}#btGoal i{display:block;font-style:normal;color:#ffe2a6}#btGoal kbd{font:inherit;font-weight:700;color:#14110b;background:#ffe2a6;padding:0 6px;border-radius:3px;margin-right:6px}#btGoal[hidden]{display:none}' +
      '.bt-pay{margin:10px 0 0;padding:0;list-style:none;font-size:12.5px;line-height:1.55;color:#dfe8ea;max-height:24vh;overflow:auto}.bt-pay b{color:#ffe2a6;font-weight:600}body:has(#btRoom) #btMedal#btMedal{top:auto;bottom:14px}#btMedal{position:fixed;z-index:2147483641;top:62px;left:22px;display:grid;grid-template-columns:auto 1fr;column-gap:12px;align-items:center;max-width:min(400px,90vw);padding:10px 18px 11px 13px;border-radius:12px;border:1px solid rgba(255,226,166,.7);background:rgba(13,19,23,.94);box-shadow:0 10px 34px #0009;color:#e6e0d2;font:14px/1.3 "Segoe UI",system-ui,sans-serif;pointer-events:none;opacity:0;transform:translateX(-14px);transition:opacity .35s,transform .35s}#btMedal.on{opacity:1;transform:none}#btMedal i{grid-row:1/4;width:40px;height:40px}#btMedal svg{width:100%;fill:none;stroke:#ffe2a6;stroke-width:1.5;stroke-linejoin:round}#btMedal small{font-size:12px;color:#e5c98d}#btMedal b{font-size:17px;font-weight:600;color:#fff}#btMedal span{font-size:13px}.bt-ach h4{grid-column:1/-1;margin:10px 0 2px;font:600 11px system-ui;letter-spacing:.12em;text-transform:uppercase;color:#e5c98d}';
    document.head.append(css);
    this.ui = document.createElement('div'); this.ui.id = 'btGoal'; this.ui.hidden = true; L.dom.jobs.before(this.ui);
    this.sum = document.createElement('ul'); this.sum.className = 'bt-pay'; L.dom.payoutModal.querySelector('.ls-payout-rows').after(this.sum);
  }
  get E() { return this.L.evening; }
  get p() { return this.L.profile; }
  stat(k) { return this.p.stats[k] || 0; }
  _clear() { this.tally = new Tally(this.L); this.prize = null; this.chased = false; this.t = 0; this.next = 0; this.best = 0; this.used = 0; this.tonight = new Set(); this.gave = new Set(); this.met = new Set(); this.fresh = []; this.won = []; this.offer = null; this.swapped = false; this.how = null; this.settled = false; this.told = false; this.was = ''; this.seen = new Set(); }

  // ---------------------------------------------------------------- reading the evening
  story(id) { return this.E.on.find((s) => s.id === id) || null; }
  things() { return this.E.on.flatMap((s) => s.things || []); }
  sold(x) { return this.E.log.some((l) => l[2].startsWith('you sell ' + x.what + ' to ')); }
  person(d) { for (const s of this.E.on) if (s.id === d.in[0]) { const p = s.people?.[d.in[1]]; if (p && (!d.in[2] || p.full === d.in[2])) return [s, p]; } return null; }

  /** After the evening and the jobs have been dealt. */
  newVoyage(force) {
    this._clear(); this.old = new Set(this.p.dirt);
    const E = this.E, roll = E.roll || Math.random, past = E.mem.goals ||= [], can = Object.keys(GOALS).filter((k) => GOALS[k].can(this)), fresh = can.filter((k) => !past.includes(k)), from = fresh.length ? fresh : can;
    const id = force || from[Math.floor(roll() * from.length)], G = GOALS[id], who = G.who?.(this, roll);
    this.goal = { id, ...G, who, say: G.say.replace('%', G.name?.(who) || '') };
    if (!force) { past.unshift(id); past.length = Math.min(4, past.length); E.save(); }
    this._draw();
  }
  look() { return this.goal ? this.goal.look(this, this.goal.who) || {} : {}; }

  /** Y: take the story's offer instead. Once a voyage. */
  press(code) {
    if (code !== 'KeyY' || !this.offer || this.L.isModalOpen() || this.L.oneGlass.busy) return false;
    this.goal = { id: 'swap ' + this.offer.id, ...SWAPS[this.offer.id] }; this.offer = null; this.swapped = true; this.settled = false;
    this.L.audio?.playLeadTriggered?.(); this.L._phaseBanner({ name: this.goal.title.toUpperCase(), say: 'Your new goal. ' + this.goal.say + ' ' + money(this.goal.pay) + ' if you escape.' }); this._draw();
    return true;
  }

  // ---------------------------------------------------------------- every frame
  update(dt) {
    const L = this.L; if (L.mode !== 'live' || !this.goal) return;
    this.t += dt; if (L.heat?.chase) this.chased = true;
    if (!this.told && this.t > BANNER_AT && !L.first?.on && !document.body.classList.contains('gl-fight')) { this.told = true; L._phaseBanner({ name: this.goal.title.toUpperCase(), say: 'Your goal tonight. ' + this.goal.say + ' ' + money(this.goal.pay) + ' if you escape. Nobody else knows.' }); }
    if (this.offer && (this.offer.left -= dt) <= 0) { this.offer = null; this._draw(); }
    if ((this.next -= dt) > 0) return; this.tally.look(EVERY); this.next = EVERY;
    this._listen(); this._recognise(); this._meet(); this._goal(); this._award();
  }
  _goal() {
    const s = this.look();
    if (s.done && !this.settled) { this.settled = true; this.L.audio?.playLeadTriggered?.(); this.E.step.toast('Goal done · ' + this.goal.title + ' · ' + money(this.goal.pay) + place(' if you get off the ship')); }
    this._draw(s);
  }
  _draw(s = this.look()) {
    const g = this.goal; if (!g) return;
    const say = JSON.stringify([g.title, s, this.offer?.id]); if (say === this.was) return; this.was = say;
    const b = document.createElement('b'); b.textContent = 'GOAL';
    this.ui.replaceChildren(b, g.title + (g.who ? ' · ' + g.name(g.who) : '') + (s.done ? place(' · done, now get off the ship') : s.line ? ' · ' + s.line : '') + ' · ' + money(g.pay));
    this.ui.className = s.done ? 'done' : s.failed ? 'failed' : ''; this.ui.hidden = false;
    if (this.offer) { const i = document.createElement('i'), k = document.createElement('kbd'); k.textContent = keyFor('KeyY'); i.append(k, 'Swap it for “' + SWAPS[this.offer.id].title + '” · ' + money(SWAPS[this.offer.id].pay)); i.title = SWAPS[this.offer.id].say; this.ui.append(i); }
  }
  /** The first name you learn in a story brings its offer. */
  _meet() {
    for (const s of this.E.on) {
      if (this.met.has(s.id) || !SWAPS[s.id] || !Object.entries(s.people || {}).some(([k, p]) => p.known && !this.seen.has(s.id + k))) continue;
      this.met.add(s.id); if (this.swapped || this.look().done || SWAPS[s.id].look(this).done) continue;
      this.offer = { id: s.id, left: OFFER }; this._draw(); this.E.step.toast('Another goal, if you want it · Press ' + keyFor('KeyY'));
    }
  }

  // ---------------------------------------------------------------- dirt
  _listen() {
    for (const d of DIRT) {
      if (this.tonight.has(d.id) || !d.heard.some((k) => this.E.heard.has(k)) && !d.also?.(this)) continue;
      this.tonight.add(d.id); const p = this.p, before = p.dirt.includes(d.id);
      if (!p.stats.known.includes(d.id)) p.stats.known.push(d.id);
      if (!before) { p.dirt.push(d.id); this.fresh.push(d); this.L._saveProfile(); }
      this.E.step.toast((before ? 'You knew that already · ' : 'A secret · ') + d.who + ' ' + d.what + (before ? '' : place(' · Yours to use on a later voyage')));
    }
  }
  has(d) { return this.old?.has(d.id) && this.p.dirt.includes(d.id) && !this.gave.has(d.id); }
  /** You have met before. */
  _recognise() {
    for (const d of DIRT) {
      if (!this.has(d) || this.seen.has(d.id)) continue;
      const [s, p] = this.person(d) || []; if (!p || this.E.gone(p.n) || this.E._away(p.n) > KNOWN_AT || !this.E._near(p.n)) continue;
      this.seen.add(d.id); if (!p.known) this.seen.add(s.id + p.key); s.know(p.key);     // by sight, not by listening: no offer for that
      this.E.step.toast('You know that face · ' + d.who + ' ' + d.what + ' · Talk to them');
    }
  }
  forSale() { return DIRT.filter((d) => this.tonight.has(d.id) && this.p.dirt.includes(d.id)); }
  sell(d) { this.p.dirt = this.p.dirt.filter((id) => id !== d.id); this.gave.add(d.id); this.fresh = this.fresh.filter((q) => q !== d); this.L._saveProfile(); }
  _spend(d, what) { this.p.dirt = this.p.dirt.filter((id) => id !== d.id); this.gave.add(d.id); this.used++; this.L._saveProfile(); this.E.note('dirt', d.who + ' ' + what); }

  /** What E opens on somebody, with what you know about them added (StepIn.speakTo). */
  talk(n, base) {
    const d = DIRT.find((q) => this.has(q) && this.person(q)?.[1].n === n); if (!d) return base;
    const [s, p] = this.person(d); if (!p.known || s.things.some((x) => x.stage === 'passing' && s._pair?.(x).some((q) => q.n === n))) return base;
    const L = this.L, options = [{ text: 'You ' + d.what.replace(/^was /, 'were ').replace(/^is /, 'are ').replace(/^has /, 'have ').replace(/^knows /, 'know ').replace(/^(sells|moves|settles|writes|reads|poisons)/, (w) => w.slice(0, -1)).replace(/not his$/, 'not yours').replace(/\bhis\b|\bher\b/g, 'your').replace(/\bhe\b|\bshe\b/g, 'you') + '.', tag: '[' + money(d.pays) + ' TO KEEP QUIET]', go: () => { this._spend(d, 'pays to keep it quiet'); L._awardHaul(d.pays, '+' + money(d.pays) + ' · ' + d.who); return { say: 'Who told you that? Here. That is the end of it.' }; } }];
    const j = L.run.jobs.find((q) => ['unknown', 'known'].includes(q.stage)), f = FAVOUR[d.gives];
    const ok = d.gives === 'half' ? !L.vault?.v.a : d.gives === 'watch' ? !!L.vault && !L.vault.v.roster : d.gives === 'key' ? !!j : d.gives === 'word' ? !L.oneGlass.knowsWord && !!L.oneGlass.word : !L.run.halfSeat;
    if (ok) options.push({ text: 'I know about you. ' + f[0], tag: f[1], go: () => {
      this._spend(d, 'does you a favour');
      if (d.gives === 'half') { L.vault.learn('a', 'told'); return { say: 'It is in the treasurer’s day book. I have seen it open. Now leave me be.' }; }
      if (d.gives === 'watch') { L.vault.told(); return { say: 'At eight. They walk off before the others walk up. You never asked me.' }; }
      if (d.gives === 'word') { L.oneGlass._learn(d.who); return { say: 'Then you did not hear it from me.' }; }
      if (d.gives === 'seat') { L.run.halfSeat = true; return { say: 'He owes me one. Say my name to him, quietly.', toast: 'A seat in the lifeboats will cost you half' }; }
      L.interaction.keysHeld.add(j.room); j.stage = 'key'; L._updateLiveHudText?.();
      return { say: 'The steward leaves his spares where I can reach them. Take this one.', toast: 'A cabin key · ' + cabinName(j.room) + ' · ' + prizeName(j) + ' inside' };
    } });
    return base ? { ...base, options: [...base.options, ...options] } : { who: d.who, open: 'Have we met?', options };
  }

  // ---------------------------------------------------------------- achievements
  _award() {
    if (this.L.match?.on && this.L.match.world.unsettled) return;   // the ship has yet to say whose it is
    for (const a of ACHIEVEMENTS) {
      if (!a.here || this.p.achievements.includes(a.id)) continue;
      let ok = false; try { ok = a.test(this); } catch (e) { console.warn('[Goals]', a.id, e); }
      if (!ok) continue;
      this.p.achievements.push(a.id); this.won.push(a); this.L._saveProfile();
      this._medal(a);
    }
  }

  /** A gold card at the top of the screen, one at a time. */
  _medal(a) {
    if (this.how) return;   // the results list them
    if (!this.card) { this.card = document.createElement('div'); this.card.id = 'btMedal'; this.card.setAttribute('role', 'status'); document.body.append(this.card); this.cards = []; }
    this.cards.push(a); if (this.showing) return;
    const next = () => {
      if (/\b(gl-fight|bt-fight|bt-take)\b/.test(document.body.className)) { this.showing = true; setTimeout(next, 900); return; }   // not in the middle of a fight
      const q = this.cards.shift(); this.showing = !!q; if (!q) return;
      const i = document.createElement('i'), b = document.createElement('b'), s = document.createElement('small'), r = document.createElement('span'); i.innerHTML = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M10 3 14 13M22 3 18 13M10 3h12"/><circle cx="16" cy="20" r="8"/><path d="m16 15.500 1.400 2.900 3.100.400-2.300 2.200.600 3.100-2.800-1.500-2.800 1.500.600-3.100-2.300-2.200 3.100-.400z"/></svg>'; s.textContent = 'Achievement'; b.textContent = q.title; r.textContent = q.rule;
      this.card.replaceChildren(i, s, b, r); this.card.classList.add('on'); setTimeout(() => { this.card.classList.remove('on'); setTimeout(next, 450); }, 4200);
    };
    next();
  }
  /** The last player is off the ship (Rivals.js): what you came top in. */
  room(prize) {
    if (this.prize || !this.how) return; this.prize = prize; if (prize.out) this.p.stats.tops++; const n = this.won.length; this._award(); this.L._saveProfile();
    for (const a of this.won.slice(n)) { const li = document.createElement('li'), b = document.createElement('b'); b.textContent = 'Achievement · '; li.append(b, a.title); this.sum.append(li); }
  }

  /** The same, for somebody who had gone back to the lobby before the last player was off. */
  absent(prize) {
    if (!prize) return; if (prize.out) this.p.stats.tops++; const g = { prize, stat: (k) => this.stat(k) };
    for (const a of ACHIEVEMENTS) if (['topout', 'topheld', 'topkill', 'sweep', 'tops'].includes(a.id) && !this.p.achievements.includes(a.id) && a.test(g)) { this.p.achievements.push(a.id); this._medal(a); }
    this.L._saveProfile();
  }

  /** The voyage is over. Returns what the goal pays. Call before the profile is saved. */
  finish(how) {
    if (!this.goal || this.how) return 0;
    this.how = how; this._listen();
    const s = this.look(), pay = how === 'escaped' && s.done ? this.goal.pay : 0, book = this.L.style.book, [n, of] = this.story('side')?.count() || [0, 0];
    const st = this.p.stats; this.tally.look(0); if (pay) st.goals++; if (how === 'escaped' && FAIR) st.fairs = (st.fairs || 0) + 1; else if (how === 'escaped') { st.escapes++; st.earned += Math.round(this.L.run.carried || 0); } st.kills += this.tally.players;
    st.clean += book.clean; this._award(); this.ui.hidden = true;
    const row = (head, text) => { const li = document.createElement('li'), b = document.createElement('b'); b.textContent = head + ' · '; li.append(b, text); return li; };
    this.sum.replaceChildren(row('Goal', this.goal.title + ' · ' + (pay ? '+' + money(pay) : s.done ? place('done, but you never got off the ship') : 'not done')), ...(of ? [row('Side quests', n + ' of ' + of)] : []),
      ...this.fresh.map((d) => row('Secret kept', d.who + ' ' + d.what)), ...this.won.map((a) => row('Achievement', a.title)), row('Skill points', '+' + (how === 'escaped' ? 2 : 1) + ' · ' + (this.L.skills.points + 1) + ' to spend, under Skills in the menu'));
    return pay;
  }

  // ---------------------------------------------------------------- reading it
  /** For the heist notes (Voyage.js): [heading, lines]. */
  notes() {
    const g = this.goal; if (!g) return [];
    const s = this.look(), side = this.story('side');
    return [['Your goal', [g.title + ' · ' + g.say + ' ' + money(g.pay) + ' if you escape.' + (s.done ? ' Done.' : s.line ? ' ' + s.line[0].toUpperCase() + s.line.slice(1) + '.' : '')]],
      ...(side ? [['Side quests', side.notes().map(([done, t]) => (done ? '✓  ' : '') + t)]] : []),
      ...(this.p.dirt.length ? [['Secrets you hold', DIRT.filter((d) => this.p.dirt.includes(d.id)).map((d) => d.who + ' ' + d.what + (this.old.has(d.id) ? '' : place(' · for a later voyage')))]] : [])];
  }
  /** For the hideout, under the trophies. */
  render(grid) {
    const p = this.p, head = (t) => { const h = document.createElement('h4'); h.textContent = t; return h; };
    const card = (on, title, tag, rule) => { const e = document.createElement('div'), top = document.createElement('div'), a = document.createElement('strong'), b = document.createElement('span'), c = document.createElement('small'); e.className = 'ls-trophy-row' + (on ? ' earned' : ''); top.className = 'ls-ob-top'; b.className = 'ls-ob-tag'; a.textContent = title; b.textContent = tag; c.textContent = rule; top.append(a, b); e.append(top, c); return e; };
    grid.classList.add('bt-ach');
    grid.append(head('Secrets you hold · ' + p.dirt.length), ...(p.dirt.length ? DIRT.filter((d) => p.dirt.includes(d.id)).map((d) => card(true, d.who, 'worth ' + money(d.pays), d.who + ' ' + d.what + place('. Find them on another voyage.'))) : [card(false, 'None yet', '', place('Follow people who quarrel and hear what they say next. You keep a secret even if you drown.'))]));
    for (const group of [...new Set(ACHIEVEMENTS.map((a) => a.group))]) { const all = ACHIEVEMENTS.filter((a) => a.group === group); grid.append(head(group + ' · ' + all.filter((a) => p.achievements.includes(a.id)).length + ' of ' + all.length), ...all.map((a) => { const on = p.achievements.includes(a.id); return card(on, a.title, on ? 'EARNED' : 'LOCKED', a.rule); })); }
  }
  state() { return { goal: this.goal?.id, who: this.goal?.who, look: this.look(), offer: this.offer?.id, tonight: [...this.tonight], dirt: this.p.dirt, won: this.won.map((a) => a.id) }; }
}
