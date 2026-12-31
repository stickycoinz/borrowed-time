import { inCafe } from './FairCafe.js?v=20261223-wheel1';
import { inVienna } from './FairVienna.js?v=20261223-wheel1';

/**
 * Company in the cafe and in Old Vienna, from the first minute until the fire: couples at the small tables, somebody on the settee and
 * by the stove, a few at the counters, and some who come in from the grounds, stay a while and go out again. They are people of
 * their own (NPCManager's last ones, n.regular), over and above everybody who is out on the grounds. Who has which place goes by
 * their number and whose double they are, so it is the same on every page of a match.
 */
const { PI } = Math, E = PI / 2, W = -PI / 2;
// The small tables: where each stands, and how many sit at it. Nobody is put at the one beside the treasurer's coat.
const SMALL = [
  ['Fair.cafe', [[-38.9, 64, 2], [-27.2, 64, 1], [-33, 60.3, 2], [-33, 67.7, 1]]],
  ['Fair.vienna', [[-152, -40.4, 0], [-144.6, -41.7, 2], [-150.7, -32.5, 1], [-145.3, -32.5, 2], [-139.6, -39.1, 1]]],
];
const chairs = SMALL.flatMap(([room, list]) => list.flatMap(([x, z, n], i) => [-1, 1].map((s, k) => ({ room, sit: k < n, m: { kind: 'seat', id: `${room}.p${i}s${k + 1}`, group: `${room}.p${i}`, room, deck: 'Fair', pos: [x + s * 0.55, 0, z], heading: s * E } }))));
/** At the big tables of Old Vienna, besides the two who were there already. One chair at each stays free for you. */
const LARGE = ['t1s4', 't2s1', 't2s2', 't2s4'].map((k) => 'Fair.vienna.' + k);
// x, z, which way they look.
const round = (x, z, r, a) => [x + Math.sin(a) * r, z + Math.cos(a) * r, a];
// The settee and the bench round the stove: the last place on each stays free.
const REST = { cafe: [2.75, 0.5, 1.6].map((a) => round(-33, 64, 0.8, a)), vienna: [[-147.23, -34.9, E], [-148.35, -34.23, 0], [-148.77, -34.9, W]] };
const rests = Object.entries(REST).flatMap(([k, list]) => list.map(([x, z, a], i) => ({ k, sit: i < list.length - 1, m: { kind: 'seat', id: 'Fair.' + k + '.r' + i, group: 'Fair.' + k + '.rest', room: 'Fair.' + k, deck: 'Fair', pos: [x, 0, z], heading: a - PI } })));
const STAND = { cafe: [[-31, 70.65, 0.2], [-30.2, 70.65, -0.3], [-23.5, 66.2, E]], vienna: [[-141.7, -43, E], [-141.7, -42.2, 1.8], [-139.35, -36.8, E]] };
// Where those who come and go stop: twice inside, twice outside the door.
const WALK = {
  cafe: { in: [[-25.8, 60.3, W], [-33, 58.4, 0], [-38.8, 58.9, E]], out: [[-22, 52.6, PI], [-27, 52.4, 0.4], [-18.6, 53, W]] },
  vienna: { in: [[-150.4, -37.9, 0.8], [-140.7, -36.9, W], [-148.4, -32.7, PI]], out: [[-152.4, -48.6, PI], [-146.2, -48.2, 0], [-142, -49, W]] },
};

/** Those chairs are chairs for everybody. Once, after the walks of the grounds have been worked out. */
export function smallTables(s) { if (!s.data.markers.some((m) => m.id === chairs[0].m.id)) s.data.markers.push(...chairs.map((c) => c.m), ...rests.map((c) => c.m)); }

/** The evening begins: everybody to their place. */
export function company(M, s) {
  const y = M.shipLoader.getDeckFloor('Fair'), seat = (id) => s.data.markers.find((m) => m.id === id), at = (m) => [m.pos[0], m.pos[2], (m.heading || 0) + PI, true], of = (room) => chairs.filter((c) => c.sit && c.room === room).map((c) => at(c.m));
  for (const n of M.npcs) n.stays = (n.seated || n.isStaticCrowd) && n.deck === 'Fair' && (inCafe('Fair', n.pos.x, n.pos.z) || inVienna('Fair', n.pos.x, n.pos.z));
  const place = (k, seats) => { const lists = [seats, STAND[k], [0, 1, 2].map((i) => ({ walk: WALK[k], i })), rests.filter((q) => q.k === k && q.sit).map((q) => at(q.m))], out = []; for (let i = 0; lists.some((l) => i < l.length); i++) for (const l of lists) if (i < l.length) out.push(l[i]); return out; };
  const a = place('cafe', of('Fair.cafe')), b = place('vienna', [...LARGE.map(seat).filter(Boolean).map(at), ...of('Fair.vienna')]), all = []; for (let i = 0; i < Math.max(a.length, b.length); i++) { if (b[i]) all.push(b[i]); if (a[i]) all.push(a[i]); }
  // Doubles of one player come one after another here, and so sit in different rooms.
  const who = M.reserve.filter((n) => n.regular).sort((p, q) => (p.twinOf ?? 9) - (q.twinOf ?? 9) || p.id - q.id);
  who.forEach((n, i) => {
    const q = all[i]; Object.assign(n, { deck: 'Fair', stashed: !q, seated: false, isStaticCrowd: false, stopIdx: 0, _leg: null, path: null, way: null, seatHipFixed: undefined, party: null, waitTimer: 0, stays: true }); if (n.bt29) n.bt29.seatStyle = n.bt29.seatHip = null;
    if (!q) return; const stop = ([x, z, h], wait) => { const [u, v] = M._nearestFree(x, y, z); return { pos: [u, y, v], deck: 'Fair', heading: h, wait }; };
    if (q.walk) { const c = (l, k) => l[(q.i + k) % l.length]; n.routine = [stop(c(q.walk.in, 0), 24 + n.id % 9), stop(c(q.walk.in, 1), 17 + n.id % 7), stop(c(q.walk.out, 0), 6 + n.id % 5), stop(c(q.walk.out, 1), 4 + n.id % 4)]; n.stopIdx = q.i === 2 ? 3 : 0; n.pos.set(...n.routine[n.stopIdx].pos); n.facing = n.routine[n.stopIdx].heading; n.waitTimer = 5 + q.i * 7; }
    else { n.pos.set(q[0], y, q[1]); n.facing = q[2]; n.isStaticCrowd = true; n.seated = !!q[3]; n.routine = [{ pos: [q[0], y, q[1]], deck: 'Fair', heading: q[2], wait: 9 }]; }
    n.root.position.copy(n.pos); n.model.rotation.y = n.facing; if (!M.npcs.includes(n)) M.npcs.push(n);
  });
}
