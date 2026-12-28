// Borrowed Time · Living Ship: pay for style.
//
//   Every theft is graded as it happens. Seen, or with the crew after you: the plain prize, and your run of clean
//   thefts ends. Unseen: each trick you used adds its share on top, named on screen.
//   A share is a percentage of the prize, but a purse counts as at least $200 and a big prize as at most $1,000,
//   so a clever lift is always worth doing and one safe does not make the evening.
//   A trick pays in full twice a voyage, then half. Different tricks beat one trick repeated.
//   The lift prompt shows what the lift would earn right now, so you can wait for a better moment.
const TRICKS = {
  unseen: ['Unseen', 15],
  noses: ['Under their noses', 25],      // three or more people within 5 m, and none of them saw
  crowd: ['From the crowd', 20],         // blended in with guests within the last few seconds
  coins: ['Misdirection', 25],           // somebody near is looking at your coins
  coat: ['Borrowed coat', 15],           // in a quick-change disguise
  twin: ['Robbed your twin', 20],        // the mark looks like you
  calm: ['Never hurried', 10],           // no running or sneaking for a while
  nose: ['Under the detective’s eye', 40],
  ear: ['By ear', 30],                   // the strongbox without the key
  first: ['No slips', 20],
  nerve: ['Cool nerve', 30],             // accused the detective as he came for you
  sure: ['Right first time', 25],
  wallet: ['Picked his pocket', 40],
};
const FULL = 2, FREE = ['unseen', 'calm'];                // how often a trick pays in full; these always do
const LOW = 200, HIGH = 1000;
const STREAK = 10, STREAK_MAX = 3;
const NEAR = 5, NEAR_COUNT = 3, BLEND_SEC = 5, CALM_SEC = 15, RUNNING = 3;
const DETECTIVE = 10, NERVE_AT = 4;
const RANKS = [[100, 'Masterful'], [60, 'Artful'], [25, 'Skilful'], [0, 'Clean']];
const TITLES = [[90, 'Ghost of the Titanic'], [55, 'Master thief'], [25, 'Gentleman thief'], [0, 'Common pickpocket']];

const money = (n) => '$' + Math.round(n).toLocaleString('en-US');
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const rankOf = (pct) => RANKS.find((r) => pct >= r[0])[1];

export class Style {
  constructor(L) {
    this.L = L;
    this.t = 0; this.blend = this.hurry = -99; this.left = 0;
    const css = document.createElement('style');
    css.id = 'style-pay-style';
    css.textContent = '#stylePay{position:fixed;top:188px;right:22px;z-index:26;min-width:210px;padding:10px 14px 11px;background:#0b1519e6;border:1px solid #c9a35c99;border-right:3px solid #e5c98d;color:#e9e2d2;font:600 14px/1.5 system-ui,sans-serif;pointer-events:none;transition:opacity .35s}#stylePay[hidden]{display:none}#stylePay.out{opacity:0}' +
      '#stylePay h4{margin:0 0 3px;display:flex;justify-content:space-between;gap:22px;font:700 18px Georgia,serif;color:#ffe2a6}#stylePay p{margin:0;display:flex;justify-content:space-between;gap:22px}#stylePay p i{font-style:normal;color:#ffd890}#stylePay p.half{color:#a9a698}' +
      '#stylePay.poor{border-color:#b8685a99;border-right-color:#e0806e}#stylePay.poor h4{color:#ffb3a4}#lsPpStyle{min-height:20px;margin-top:4px;text-align:center;font:600 13px system-ui,sans-serif;color:#e5c98d}';
    this.ui = document.createElement('div');
    this.ui.id = 'stylePay'; this.ui.hidden = true;
    document.head.append(css); document.body.append(this.ui);
  }

  /** Kept in the run, so a new voyage starts empty. */
  get book() { return this.L.run.style ??= { used: {}, streak: 0, thefts: 0, clean: 0, pct: 0, paid: 0, best: null }; }

  reset() { this.t = 0; this.blend = this.hurry = -99; this.stop(); }
  stop() { this.ui.hidden = true; this.left = 0; }

  update(dt) {
    const L = this.L, p = L.player;
    this.t += dt;
    if (L.raid?.blending || L.mingle?.blended) this.blend = this.t;
    if (p.speed > RUNNING || (p.isCrouching && !p.isSeated)) this.hurry = this.t;
    if (L.heat?.chase) this.book.streak = 0;
    if (this.left > 0 && (this.left -= dt) <= 0.4) this.ui.classList.add('out');
    const hide = this.left <= 0 || L.isModalOpen() || !!L.hud?.hudHidden;
    if (this.ui.hidden !== hide) this.ui.hidden = hide;
  }

  _twin(n) {
    const a = n?.bt29, b = this.L.player.anim?.bt29;
    return !!a && !!b && a.tpl.name === b.tpl.name && a.hair?.style === b.hair?.style;
  }

  /** The tricks that hold right now for an unseen theft. n: whose pocket, if it is a pocket. */
  _tricks(n) {
    const L = this.L, p = L.player, out = ['unseen'];
    const near = (L.npcManager?.npcs || []).filter((o) => o !== n && o.visible && !o.down && !o.stashed && o.deck === p.currentDeck && Math.abs(o.pos.y - p.position.y) < 1.25 && flat(o.pos, p.position) < NEAR && L.raid.clear(p.position, o.pos));
    if (near.length >= NEAR_COUNT) out.push('noses');
    if (this.t - this.blend < BLEND_SEC) out.push('crowd');
    if (L.tools?.toss && (n?.lured > 0 || near.some((o) => o.lured > 0 && !(o.stagger > 0)))) out.push('coins');
    if (L.tools?.own) out.push('coat');
    if (n && this._twin(n)) out.push('twin');
    if (this.t - this.hurry > CALM_SEC) out.push('calm');
    return out;
  }

  // Only after the fact, and only when you had already been told that somebody was watching: it must not find him for you.
  _underHisEye(n) {
    const H = this.L.hunter, p = this.L.player;
    return !!H?.n && H.n !== n && H.level > 0 && H.n.visible && H.n.deck === p.currentDeck && !(H.n.lured > 0) && flat(H.n.pos, p.position) < DETECTIVE;
  }

  _sum(base, ids, low = LOW) {
    const b = this.book, of = Math.min(HIGH, Math.max(low, base)), rows = [];
    let pct = 0;
    for (const id of ids) {
      const half = !FREE.includes(id) && (b.used[id] || 0) >= FULL, v = TRICKS[id][1] / (half ? 2 : 1);
      rows.push({ id, name: TRICKS[id][0], pct: v, half }); pct += v;
    }
    const run = Math.min(STREAK_MAX, b.streak);
    if (run) { rows.push({ name: (b.streak + 1) + ' clean in a row', pct: run * STREAK }); pct += run * STREAK; }
    for (const r of rows) r.pay = Math.round(of * r.pct / 500) * 5;
    return { pct, rows, pay: rows.reduce((s, r) => s + r.pay, 0), rank: rankOf(pct) };
  }

  _after() { const h = this.L.heat; return !!(h?.chase && !h.chase.searching); }

  /** What lifting n's purse (or taking a prize worth base) would earn now. Null when somebody would see it. */
  preview(n, seen, base = LOW, extra = []) {
    return seen.length || this._after() ? null : this._sum(base, [...this._tricks(n), ...extra]);
  }

  /** A theft has just worked: call before Heat.theft. Returns the extra money, to add to the prize. */
  theft(base, seen, { target = null, extra = [], low = LOW } = {}) {
    if (this.L.mode !== 'live') return 0;
    const b = this.book;
    b.thefts++;
    if (seen.length || this._after()) {
      const had = b.streak;
      b.streak = 0;
      this._show('Sloppy', '', [{ name: seen.length ? 'Seen by ' + seen.length + ' · no style pay' : 'Crew after you · no style pay' }, ...(had > 1 ? [{ name: had + ' clean in a row: lost' }] : [])], true);
      return 0;
    }
    const ids = [...this._tricks(target), ...(this._underHisEye(target) ? ['nose'] : []), ...extra];
    return this._pay(base, ids, low);     // low 0: loose things in a cabin count for what they are
  }

  /** Dealing with the detective (Hunter.expose). */
  detective(how, base) {
    const H = this.L.hunter, ids = [];
    this.book.thefts++;
    if (how === 'lift') ids.push('wallet');
    else if (H.closing && H.d < NERVE_AT) ids.push('nerve');
    if (!this.L.run.misjudged) ids.push('sure');
    return ids.length || this.book.streak ? this._pay(base, ids) : (this.book.clean++, this.book.streak++, 0);
  }

  /** A hand was caught in a pocket. */
  fumble() { const b = this.book; b.thefts++; b.streak = 0; }

  _pay(base, ids, low) {
    const b = this.book, s = this._sum(base, ids, low);
    for (const id of ids) b.used[id] = (b.used[id] || 0) + 1;
    b.streak++; b.clean++; b.pct += s.pct; b.paid += s.pay;
    if (!b.best || s.pct > b.best.pct) b.best = { pct: s.pct, rank: s.rank, pay: s.pay };
    this._show(s.rank, '+' + money(s.pay), s.rows);
    if (s.pct >= 100) this.L.audio?.playLeadTriggered?.();
    return s.pay;
  }

  _show(head, sum, rows, poor = false) {
    const el = (tag, cls, a, c, small) => { const e = document.createElement(tag), x = document.createElement('span'), y = document.createElement(small ? 'i' : 'span'); if (cls) e.className = cls; x.textContent = a; y.textContent = c || ''; e.append(x, y); return e; };
    this.ui.replaceChildren(el('h4', '', head, sum), ...rows.map((r) => el('p', r.half ? 'half' : '', r.name + (r.half ? ' · again' : ''), r.pay ? '+' + money(r.pay) : '', true)));
    this.ui.className = poor ? 'poor' : '';
    this.left = 5.5; this.ui.hidden = false;
  }

  /** For the payout screen. */
  summary() {
    const b = this.book;
    if (!b.thefts) return { title: 'No thefts', line: '', paid: 0 };
    const title = b.thefts < 3 ? 'Barely started' : TITLES.find((t) => b.pct / b.thefts >= t[0])[1];
    return { title, line: b.clean + ' of ' + b.thefts + ' clean' + (b.best ? ' · best: ' + b.best.rank.toLowerCase() : ''), paid: b.paid };
  }
}
