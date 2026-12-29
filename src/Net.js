// Borrowed Time · THE LINE: this page's connection to a match (match-server.mjs).
//
//   The socket lives in a worker, so that a long frame here cannot make the page look as though it had gone, and so that a page nobody is
//   looking at still gets a tick: a browser stops drawing a hidden page, and the ship must not stop with it.
//   If the line drops it comes back by itself, with the token of the seat it had. The server keeps the seat for two minutes.
const WORKER = `
let ws=null,url='',hello='',tries=0,want=false,beat=0,tick=0,wait=0;
const RETRY=[0,200,400,800,1000];
function open(){clearTimeout(wait);if(!want)return;let s;try{s=ws=new WebSocket(url)}catch(e){postMessage({k:'fail'});return}s.binaryType='arraybuffer';let up=false;
 s.onopen=()=>{up=true;s.send(hello)};
 s.onmessage=(e)=>{if(s!==ws)return;if(typeof e.data==='string'){if(e.data.startsWith('{"t":"welcome"'))tries=0;postMessage({k:'text',d:e.data,at:performance.timeOrigin+performance.now()})}else postMessage({k:'bin',d:e.data,at:performance.timeOrigin+performance.now()},[e.data])};
 s.onclose=(e)=>{if(s!==ws)return;ws=null;postMessage({k:'down',code:e.code,why:e.reason,up,tries});if(want&&tries<150)wait=setTimeout(open,RETRY[Math.min(tries++,4)])};
}
onmessage=(e)=>{const m=e.data;
 if(m.k==='open'){url=m.url;hello=m.hello;want=true;tries=0;if(ws){const o=ws;ws=null;o.close()}open();clearInterval(beat);beat=setInterval(()=>{if(ws&&ws.readyState===1)ws.send('{"t":"hb"}')},1500)}
 else if(m.k==='hello')hello=m.hello;
 else if(m.k==='text'){if(ws&&ws.readyState===1)ws.send(m.d);else postMessage({k:'unsent',d:m.d})}
 else if(m.k==='bin'){if(ws&&ws.readyState===1)ws.send(m.d)}
 else if(m.k==='close'){want=false;clearInterval(beat);clearTimeout(wait);if(ws){const o=ws;ws=null;o.close(1000)}}
 else if(m.k==='tick'){clearInterval(tick);if(m.ms)tick=setInterval(()=>postMessage({k:'tick'}),m.ms)}
};`;

/** On the web the game sits in a frame, and the page around it keeps the line (Link.mjs). */
export const shell = (() => { try { return parent !== window && parent.BTLink || null; } catch { return null; } })();
const KEEP = 'bt.match.seat';
export const now = () => performance.timeOrigin + performance.now();

export class Net {
  constructor() { this.on = {}; this.seat = -1; this.host = -1; this.up = false; this.stats = { in: 0, out: 0, texts: 0, bins: 0, drops: 0 }; }
  /** One listener for each kind of message, and 'down', 'tick', 'bin'. */
  hear(o) { Object.assign(this.on, o); return this; }
  tell(k, ...a) { try { this.on[k]?.(...a); } catch (e) { console.error('[Match] ' + k, e); this.errors = (this.errors || 0) + 1; } }

  _worker() {
    if (this.w) return this.w;
    if (shell) {
      const p = shell.open(), t = this._real(), send = p.postMessage.bind(p), hear = (e) => this._heard(e); t.onmessage = hear; p.onmessage = hear;
      return this.w = { postMessage: (m, x) => m.k === 'tick' ? t.postMessage(m) : send(m, x || []) };
    }
    const w = this.w = this._real(); w.onmessage = (e) => this._heard(e); return w;
  }
  _real() {
    const url = URL.createObjectURL(new Blob([WORKER], { type: 'text/javascript' })), w = new Worker(url); URL.revokeObjectURL(url); return w;
  }
  _heard({ data: m }) {
      if (m.k === 'tick') return this.tell('tick');
      if (m.k === 'text') { this.stats.in += m.d.length; this.stats.texts++; const o = JSON.parse(m.d); this._text(o, m.at); return; }
      if (m.k === 'bin') { this.stats.in += m.d.byteLength; this.stats.bins++; const v = new DataView(m.d); return this.tell('bin', v.getUint8(0), v.getUint8(1), v, m.at); }
      if (m.k === 'unsent') { this.stats.drops++; return this.tell('unsent', JSON.parse(m.d)); }
      if (m.k === 'down' || m.k === 'fail') { this.up = false; this.tell('down', m); }
  }

  open(me, { code, token, create } = {}) {
    const url = (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/match';
    this.me = me; this.ask = { t: 'hello', v: 1, name: me.name, look: me.look, ...(create ? { create: true } : { code }), ...(token ? { token } : {}) };
    this._worker().postMessage({ k: 'open', url, hello: JSON.stringify(this.ask) });
  }
  close() { this.w?.postMessage({ k: 'close' }); this.up = false; this.seat = -1; this.forget(); }
  tick(ms) { this._worker().postMessage({ k: 'tick', ms }); }

  _text(o, at) {
    if (o.t === 'welcome') {
      this.up = true; Object.assign(this, { seat: o.seat, host: o.host, code: o.code, token: o.token });
      this.ask = { t: 'hello', v: 1, name: this.me.name, look: this.me.look, code: o.code, token: o.token };
      this.w.postMessage({ k: 'hello', hello: JSON.stringify(this.ask) });
      try { sessionStorage.setItem(KEEP, JSON.stringify({ code: o.code, token: o.token, at: Date.now(), place: new URLSearchParams(location.search).get('place') || 'ship' })); } catch { /* private window */ }
    }
    if (o.t === 'no') { this.w.postMessage({ k: 'close' }); this.up = false; this.forget(); }
    if (o.t === 'host' || o.t === 'room') this.host = o.host;
    this.tell(o.t, o, at);
  }
  /** The seat this tab had, if it was less than two minutes ago or the match is still being played. */
  static kept() { try { return JSON.parse(sessionStorage.getItem(KEEP) || 'null'); } catch { return null; } }
  forget() { try { sessionStorage.removeItem(KEEP); } catch { /* private window */ } }

  get isHost() { return this.seat >= 0 && this.seat === this.host; }
  text(o) { const d = JSON.stringify(o); this.stats.out += d.length; this._worker().postMessage({ k: 'text', d }); }
  /** to: a seat, -1 for whoever runs the ship, nothing for everybody (then the sender hears it as well, in its place in the order). */
  ev(k, d, to, log) { this.text({ t: 'ev', k, d, ...(to != null ? { to } : {}), ...(log ? { log: true } : {}) }); }
  snap(k, d, quiet) { this.text({ t: 'snap', k, d, ...(quiet ? { quiet: true } : {}) }); }
  bin(view) { const b = view.buffer.slice(view.byteOffset, view.byteOffset + view.byteLength); this.stats.out += b.byteLength; this._worker().postMessage({ k: 'bin', d: b }, [b]); }
}

/** When something that was sent at t (the sender's clock) should be shown here. The quickest arrival of the last two seconds tells how the
 *  two clocks differ; anything later than that was held up on the way. */
export class Offset {
  constructor() { this.seen = []; this.off = null; }
  add(sent, at) { const d = at - sent; this.seen.push([at, d]); while (this.seen[0][0] < at - 2000) this.seen.shift(); const m = Math.min(...this.seen.map((s) => s[1])); this.off = this.off == null || Math.abs(m - this.off) > 250 ? m : this.off + (m - this.off) * 0.2; }
}

/** Where somebody was at time t, from what has arrived. Up to `far` ms past the last of it. */
export function between(buf, t, far, out) {
  if (!buf.length) return null;
  while (buf.length > 2 && buf[1].t <= t) buf.shift();
  const a = buf[0], b = buf[1];
  if (!b || t <= a.t) {
    const over = Math.max(0, Math.min(far, t - a.t)) / 1000, v = a.v || [0, 0, 0];
    out.x = a.x + v[0] * over; out.y = a.y + v[1] * over; out.z = a.z + v[2] * over; out.h = a.h; out.s = t - a.t > far ? 0 : a.s; out.a = a; return out;
  }
  if (b.jump) { const q = t >= b.t ? b : a; out.x = q.x; out.y = q.y; out.z = q.z; out.h = q.h; out.s = q.s; out.a = q; return out; }
  if (t > b.t) { const over = Math.min(far, t - b.t) / 1000, k = (b.t - a.t) / 1000 || 1; out.x = b.x + (b.x - a.x) / k * over; out.y = b.y + (b.y - a.y) / k * over; out.z = b.z + (b.z - a.z) / k * over; out.h = b.h; out.s = t - b.t > far ? 0 : b.s; out.a = b; return out; }
  const k = (t - a.t) / Math.max(1, b.t - a.t), d = Math.atan2(Math.sin(b.h - a.h), Math.cos(b.h - a.h));
  out.x = a.x + (b.x - a.x) * k; out.y = a.y + (b.y - a.y) * k; out.z = a.z + (b.z - a.z) * k; out.h = a.h + d * k; out.s = a.s + (b.s - a.s) * k; out.a = k < 0.5 ? a : b; return out;
}
