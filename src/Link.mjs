// Borrowed Time · THE LINK: playing together from a plain web page, with no server of ours.
//
//   This runs in the outer page (index.html on the web); the game is in a frame inside it. The game starts itself afresh between
//   voyages, and this page does not, so the matches kept here live on. Whoever starts a match keeps its rooms (Rooms.mjs) in this
//   page, and the others talk to them directly, page to page. A public PeerJS service introduces them by the match's code.
//   When whoever started the match closes this page during a match, the match is over. Between two matches it is not: the next of them takes
//   the same code, keeps the room from there on, and the rest find it by asking again.
import { makeRooms, makeCode, idOf } from './Rooms.mjs';

const NAME = 'borrowedtime1912-', MEET = new URLSearchParams(location.search).get('meet') || 'wss://0.peerjs.com/peerjs';
const ICE = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' }] };   // PeerJS's own defaults
const PING = '\u0001', SHUT = '\u0002', GONE = '\u0003';
const enc = new TextEncoder(), at = () => performance.timeOrigin + performance.now(), key = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (x) => x.toString(16).padStart(2, '0')).join('');
const SAY = {
  code: 'There is no match with that code. Whoever started it may have closed the game.',
  gone: 'Whoever started this match has closed the game, so the match is over.',
  meet: 'The service that connects players did not answer. Check your internet connection and try again.',
  reach: 'You could not be connected to whoever started the match. Some office, school and phone networks block this; another network may work.',
};

/** The line to the introduction service, in PeerJS's own messages (peerjs/peerjs-server). Stays up, under one name, until stop(). */
class Meet {
  constructor(id, on) { this.id = id; this.on = on; this.token = key(); this.tries = 0; this.live = true; this._open(); }
  _open() {
    const ws = this.ws = new WebSocket(`${MEET}?key=peerjs&id=${this.id}&token=${this.token}&version=1.5.5`);
    ws.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch { return; } if (m.type === 'OPEN') { this.up = true; this.tries = 0; } if (m.type === 'ID-TAKEN') this.live = false; if (this.ws === ws) this.on(m); };
    ws.onclose = () => { if (this.ws !== ws) return; this.up = false; if (this.live) { this.on({ type: 'DOWN', tries: ++this.tries }); this.again = setTimeout(() => this.live && this._open(), Math.min(8000, 700 * this.tries)); } };
    clearInterval(this.beat); this.beat = setInterval(() => this.send({ type: 'HEARTBEAT' }), 5000);
  }
  send(m) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(m)); }
  stop() { this.live = false; clearInterval(this.beat); clearTimeout(this.again); const w = this.ws; this.ws = null; w?.close(); }
}

/** A connection between two pages, once each has heard of the other. */
function wire(meet, to, c) {
  const pc = new RTCPeerConnection(ICE), wait = []; let known = false;
  pc.onicecandidate = (e) => { if (e.candidate) meet.send({ type: 'CANDIDATE', dst: to, payload: { candidate: e.candidate.toJSON(), type: 'data', connectionId: c } }); };
  return { pc, async told(sdp) { await pc.setRemoteDescription(sdp); known = true; for (const i of wait.splice(0)) await pc.addIceCandidate(i).catch(() => {}); }, ice(i) { if (known) pc.addIceCandidate(i).catch(() => {}); else if (wait.length < 60) wait.push(i); } };
}

// ---------------------------------------------------------------- matches started here
let claimed = null; const meets = new Map(), lines = new Set();
const M = makeRooms({ log: (...a) => console.debug(...a), quiet: 15000, code: () => claimed || makeCode(), keeper: () => keeper() });

/** Take a code nobody else has; or this one, as soon as nobody has it any more. */
function claim(same) {
  return new Promise((yes, no) => {
    const go = (left) => {
      const code = same || makeCode(), wires = new Map(), timer = setTimeout(() => { m.stop(); no(SAY.meet); }, 12000);
      const m = new Meet(NAME + code, (e) => {
        if (e.type === 'OPEN') { clearTimeout(timer); meets.set(code, m); yes(code); }
        else if (e.type === 'ID-TAKEN') { clearTimeout(timer); m.stop(); if (left && !same) go(left - 1); else no(SAY.meet); }
        else if (e.type === 'OFFER') guest(m, e, wires);
        else if (e.type === 'CANDIDATE') wires.get(e.src + e.payload?.connectionId)?.ice(e.payload.candidate);
      });
    }; go(5);
  });
}

function guest(m, e, wires) {
  const c = e.payload?.connectionId, name = e.src + c; if (!c || !e.payload.sdp || wires.has(name) || wires.size > 24) return;
  const w = wire(m, e.src, c), pc = w.pc; wires.set(name, w); let line = null;
  const gone = () => { if (!wires.delete(name)) return; clearTimeout(late); if (line?.open) { line.open = false; line.onclose?.(1006); } lines.delete(line); setTimeout(() => pc.close(), 600); };
  const late = setTimeout(() => { if (!line) gone(); }, 25000);
  pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') gone(); };
  pc.ondatachannel = ({ channel: d }) => {
    if (line) return; d.binaryType = 'arraybuffer';
    line = { open: true, d,
      text(o) { if (d.readyState !== 'open') return false; d.send(typeof o === 'string' ? o : JSON.stringify(o)); if (d.bufferedAmount > 16e6) line.close(1008, 'too far behind'); return true; },
      bin(b) { if (d.readyState === 'open' && d.bufferedAmount < 1e6) d.send(b); },
      close(code = 1000, why = '') { if (!line.open) return; try { d.send(SHUT + JSON.stringify({ code, why })); d.close(); } catch { /* it was shut already */ } line.open = false; line.onclose?.(code); gone(); } };
    const start = () => { lines.add(line); M.accept(line, e.src); };
    d.onmessage = (x) => { if (!line.open) return; if (typeof x.data === 'string') { if (x.data !== PING) line.onmessage?.(enc.encode(x.data), false); } else line.onmessage?.(new Uint8Array(x.data), true); };
    d.onclose = gone; if (d.readyState === 'open') start(); else d.onopen = start;
  };
  (async () => { await w.told(e.payload.sdp); await pc.setLocalDescription(await pc.createAnswer()); m.send({ type: 'ANSWER', dst: e.src, payload: { sdp: pc.localDescription.toJSON(), type: 'data', connectionId: c } }); })().catch((x) => { console.debug('[link]', x); gone(); });
}
setInterval(() => { for (const l of lines) if (l.open && l.d.readyState === 'open') l.d.send(PING); }, 2000);
setInterval(() => { for (const [code, m] of meets) if (!M.rooms.has(code) && code !== claimed) { m.stop(); meets.delete(code); } }, 5000);

// ---------------------------------------------------------------- the game's own seat, here or in somebody else's page
let port = null, me = null;   // me: the seat's present connection { send(d), drop() }
let hello = '', want = false, met = false, tries = 0, since = 0, again = 0, turn = 0;
let will = null, heirAt = 0;   // what is known of the room between two matches, and when it is this page's turn to keep it
const post = (o, t) => port?.postMessage(o, t || []);
const text = (d) => { if (d.startsWith('{"t":"heir"')) { will = JSON.parse(d).will; return; } if (d.startsWith('{"t":"deal"')) will = null; if (d.startsWith('{"t":"welcome"')) { met = true; tries = 0; heirAt = 0; } post({ k: 'text', d, at: at() }); };
const refuse = (why, say) => { want = false; drop(); text(JSON.stringify({ t: 'no', why, say })); };
function drop() { clearTimeout(again); turn++; const m = me; me = null; m?.drop(); }
function down(code, why, up) { me = null; post({ k: 'down', code, why, up, tries: 0 }); if (!want) return; if (!tries++) since = Date.now(); if (Date.now() - since > (will ? 90000 : 45000)) return refuse('gone', met ? SAY.gone : SAY.reach); inherit(Date.now() - since > 4000); again = setTimeout(connect, Math.min(4000, 300 * tries)); }

/** Whoever kept the room has gone. The lowest seat takes it up; if they have gone too, the next a little later. */
function inherit(sure) {
  if (!will || heirAt || !sure) return; let id; try { id = idOf(JSON.parse(hello).token); } catch { return; }
  const rest = will.seats.filter((s) => s.id !== will.by), i = rest.findIndex((s) => s.id === id); if (i >= 0) heirAt = Date.now() + 1500 + i * 9000;
}
async function connect() {
  const mine = ++turn; let h; try { h = JSON.parse(hello); } catch { return; }
  if (will && heirAt && Date.now() >= heirAt && h.code === will.code && !M.rooms.has(h.code)) { const w = will; try { claimed = await claim(w.code); M.adopt(w, w.by); } catch { claimed = null; } if (mine !== turn) return; }
  if (h.create) { try { claimed = await claim(); } catch (say) { if (mine === turn) refuse('meet', String(say)); return; } if (mine !== turn) { claimed = null; return; } }
  if (h.create || M.rooms.has(h.code)) { here(); claimed = null; } else there(h.code);
}

function here() {
  const line = { open: true,
    text(o) { text(typeof o === 'string' ? o : JSON.stringify(o)); return true; },
    bin(b) { const q = b.slice().buffer; post({ k: 'bin', d: q, at: at() }, [q]); },
    close(code = 1000, why = '') { if (!line.open) return; line.open = false; line.onclose?.(code); if (me === seat) down(code, why, true); } };
  const seat = me = { send(d) { if (line.open) line.onmessage?.(typeof d === 'string' ? enc.encode(d) : new Uint8Array(d), typeof d !== 'string'); }, drop() { if (line.open) { line.open = false; line.onclose?.(1001); } } };
  M.accept(line, 'here'); seat.send(hello);
}
/** Everybody is told whose page keeps the room, so that they know who has gone. */
const keeper = () => { try { return idOf(JSON.parse(hello).token); } catch { return null; } };

function there(code) {
  const c = 'dc_' + key(), id = NAME + 'g' + key(), host = NAME + code; let w = null, d = null, over = false, up = false, heard = 0, shut = null, slow = 0, watch = 0;
  const end = (kind, x = {}) => {
    if (over) return; over = true; clearTimeout(slow); clearInterval(watch); m.stop(); setTimeout(() => w?.pc.close(), 600); if (me !== seat) return;
    if (kind === 'none' && !met) return refuse('code', SAY.code); if (kind === 'gone' && !will) return refuse('gone', SAY.gone); if (kind === 'gone') inherit(true); if (kind === 'meet' && !met) return refuse('meet', SAY.meet); if (kind === 'slow' && !met) return refuse('reach', SAY.reach);
    down(x.code || 1006, x.why || '', up);
  };
  const m = new Meet(id, async (e) => {
    if (e.type === 'OPEN' && !w) {
      w = wire(m, host, c); d = w.pc.createDataChannel('match', { ordered: true }); d.binaryType = 'arraybuffer';
      w.pc.onconnectionstatechange = () => { if (w.pc.connectionState === 'failed') end(up ? 'lost' : 'slow'); };
      d.onopen = () => { up = true; heard = Date.now(); clearTimeout(slow); m.stop(); d.send(hello); let last = Date.now(); watch = setInterval(() => { const t = Date.now(); if (t - last > 2500) heard = t; last = t; if (t - heard > 10000) end('lost'); }, 1000); };
      d.onmessage = (x) => { heard = Date.now(); if (me !== seat) return; if (typeof x.data !== 'string') return post({ k: 'bin', d: x.data, at: at() }, [x.data]); if (x.data === PING) return; if (x.data[0] === SHUT) { shut = JSON.parse(x.data.slice(1)); return; } if (x.data === GONE) return end('gone'); text(x.data); };
      d.onclose = () => end('lost', shut || {});
      await w.pc.setLocalDescription(await w.pc.createOffer()); m.send({ type: 'OFFER', dst: host, payload: { sdp: w.pc.localDescription.toJSON(), type: 'data', connectionId: c, label: c, reliable: true, serialization: 'raw' } });
    } else if (e.type === 'ANSWER' && e.payload?.connectionId === c) w?.told(e.payload.sdp).catch(() => end('slow'));
    else if (e.type === 'CANDIDATE' && e.payload?.connectionId === c) w?.ice(e.payload.candidate);
    else if (e.type === 'EXPIRE' && !up) end('none');
    else if (e.type === 'DOWN' && !up && e.tries > 3) end('meet');
  });
  slow = setTimeout(() => end(m.up ? 'slow' : 'meet'), 20000);
  const seat = me = { send(x) { if (d?.readyState === 'open' && (typeof x === 'string' || d.bufferedAmount < 1e6)) d.send(x); else if (typeof x === 'string') return false; }, drop() { over = true; clearTimeout(slow); clearInterval(watch); m.stop(); try { d?.close(); } catch { /* never opened */ } setTimeout(() => w?.pc.close(), 600); } };
}
setInterval(() => { me?.send('{"t":"hb"}'); }, 1500);

const others = () => [...M.rooms.values()].some((r) => r.here.length > 1);
window.BTLink = {
  page: location.origin + location.pathname, rooms: M.rooms, others,
  /** The game asks for its line: the same messages as the worker in Net.js. */
  open() {
    const ch = new MessageChannel(); if (port) { port.onmessage = null; port.close(); } port = ch.port1;
    port.onmessage = ({ data: m }) => {
      if (m.k === 'open') { drop(); hello = m.hello; want = true; met = !!JSON.parse(hello).token; tries = 0; connect(); }
      else if (m.k === 'hello') hello = m.hello;
      else if (m.k === 'text') { if (!me || me.send(m.d) === false) post({ k: 'unsent', d: m.d }); }
      else if (m.k === 'bin') me?.send(m.d);
      else if (m.k === 'close') { want = false; drop(); }
    };
    return ch.port2;
  },
  /** The game in the frame has gone, or is starting itself afresh. */
  left() { want = false; drop(); },
};
addEventListener('beforeunload', (e) => { if (others()) { e.preventDefault(); e.returnValue = ''; } });
addEventListener('pagehide', () => { for (const l of lines) try { l.d.send(GONE); } catch { /* already shut */ } window.BTLink.left(); });
