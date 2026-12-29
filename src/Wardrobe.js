// What the guests' clothes are made of, colour by colour.
// The bodies arrive in plain greys. Here each cut gets a few complete period outfits: coat, collar, trousers, waistcoat
// and tie, or bodice, skirt, blouse, sash and hat, chosen together. Outfit 0 is also what the player wears when they have
// not dyed anything, and close to half of the guests in that cut wear it, so there is always company to vanish into.
// Outfits travel in the tint as { suit: n } (none = 0), so copying guests, disguises and other players' pages all agree.
import { hash01 } from './Look.js?v=20261223-wheel1';


// Keys are looked up at the start of the material's name, first match wins. gloves: white kid gloves.
const SUITS = {
  Chesterfield: [
    { name: 'charcoal houndstooth', check: .55, 'Dye Flannel': 0x55514d, 'Velvet collar': 0x17151a, Charcoal: 0x35333a, Repp: 0x1a181c, 'Back satin': 0x15141a, Poplin: 0xeee8da, Calf: 0x17120f, Heel: 0x0e0b0a, gloves: 1 },
    { name: 'black evening coat', 'Dye Flannel': 0x222126, 'Velvet collar': 0x0f0e12, Charcoal: 0x201f25, Repp: 0x2c282a, 'Back satin': 0x101014, Poplin: 0xf4efe4, Calf: 0x100d0c, Heel: 0x0c0a09, gloves: 1 },
    { name: 'brown tweed', check: .3, 'Dye Flannel': 0x6e553d, 'Velvet collar': 0x34231a, Charcoal: 0x4a3f36, Repp: 0x4f2422, 'Back satin': 0x2a1a14, Poplin: 0xe9e0cc, Calf: 0x3c2416, Heel: 0x1a100a },
    { name: 'navy', 'Dye Flannel': 0x2c3448, 'Velvet collar': 0x12151e, Charcoal: 0x3c3d45, Repp: 0x3a2f28, 'Back satin': 0x15161c, Poplin: 0xeee9dd, Calf: 0x1a1412, Heel: 0x0e0b0a, gloves: 1 },
    { name: 'claret velvet', 'Dye Flannel': 0x5e1f2b, 'Velvet collar': 0x1a1013, Charcoal: 0x232126, Repp: 0x8c6a38, 'Back satin': 0x2a1216, Poplin: 0xf4efe4, Calf: 0x17100f, Heel: 0x0e0b0a },   // the Velvet Robe: nobody boards in it unless a player does
  ],
  Peacoat: [
    { name: 'black tailcoat', 'Dye Charcoal': 0x232228, Charcoal: 0x26252a, Flannel: 0x2c2b30, Repp: 0x131217, 'Back satin': 0x101014, Poplin: 0xf4efe4, Calf: 0x100d0c, Heel: 0x0c0a09, gloves: 1 },
    { name: 'oxford grey', 'Dye Charcoal': 0x5a5854, Charcoal: 0x3b3a3d, Flannel: 0x5a5854, Repp: 0x3b1d22, 'Back satin': 0x15141a, Poplin: 0xeee8da, Calf: 0x1a1412, Heel: 0x0e0b0a },
    { name: 'chocolate', 'Dye Charcoal': 0x4c382b, Charcoal: 0x4c382b, Flannel: 0x3a2a20, Repp: 0x6a4a24, 'Back satin': 0x24170f, Poplin: 0xe9e0cc, Calf: 0x3c2416, Heel: 0x1a100a },
    { name: 'navy blue', 'Dye Charcoal': 0x293f68, Charcoal: 0x2a2c36, Flannel: 0x293f68, Repp: 0x5a2226, 'Back satin': 0x131824, Poplin: 0xeee9dd, Calf: 0x1a1412, Heel: 0x0e0b0a },   // the Pea Coat
  ],
  Casino: [
    { name: 'black lace', 'Dye Velvet': 0x2a262b, Repp: 0x1a171b, 'Dove wool': 0xb9a98c, Poplin: 0xece4d4, 'Oxford grey': 0x211d21, Calf: 0x14100f, Heel: 0x0d0a09 },
    { name: 'ivory and gold', 'Dye Velvet': 0xc9b995, Repp: 0x8c6a38, 'Dove wool': 0xe6dcc6, Poplin: 0xf4ecdc, 'Oxford grey': 0xb7a682, Calf: 0xa08c6a, Heel: 0x5a4a34 },
    { name: 'plum', 'Dye Velvet': 0x55283f, Repp: 0x2a1420, 'Dove wool': 0xbfa794, Poplin: 0xeee4d8, 'Oxford grey': 0x3f1e30, Calf: 0x1c1013, Heel: 0x100a0b },
    { name: 'sea green', 'Dye Velvet': 0x31544c, Repp: 0x1a2c28, 'Dove wool': 0xcabf9f, Poplin: 0xeee8da, 'Oxford grey': 0x26433c, Calf: 0x15120f, Heel: 0x0e0b0a },
  ],
  Travel: [
    { name: 'cream travelling suit', 'Dye Oxford': 0xc6b796, 'Dye Velvet': 0xb3a27f, Velvet: 0x4a3324, Repp: 0x3a271d, 'Dove wool': 0xd8c9a8, Poplin: 0xf4eee0, Calf: 0x4a2e1c, Heel: 0x22150d },
    { name: 'dove blue', 'Dye Oxford': 0x6f7c8c, 'Dye Velvet': 0x4a5666, Velvet: 0x262e3a, Repp: 0x222833, 'Dove wool': 0xb9b6ac, Poplin: 0xeeeade, Calf: 0x1c1613, Heel: 0x0e0b0a },
    { name: 'russet', 'Dye Oxford': 0x7c4630, 'Dye Velvet': 0x4e2a1e, Velvet: 0x2a1813, Repp: 0x2a1813, 'Dove wool': 0xa98a64, Poplin: 0xeee4d0, Calf: 0x3c2416, Heel: 0x1a100a },
  ],
};
const SHARE = [.46, .22, .18, .14];

/** The outfit a guest boards in: null is outfit 0. The same person dresses the same on every page. */
export function guestSuit(body, id) {
  const S = SUITS[body]; if (!S) return null;
  let r = hash01(id, 53) * SHARE.slice(0, S.length).reduce((a, b) => a + b, 0), k = 0;
  while (k < Math.min(S.length, SHARE.length) - 1 && (r -= SHARE[k]) > 0) k++;
  return k ? { suit: k } : null;
}
const suitOf = (body, tint) => { const S = SUITS[body]; return S ? S[(tint && typeof tint === 'object' && tint.suit) || 0] || S[0] : null; };
/** Colour of one piece in the outfit, or null to leave the piece as made. */
export function pieceColor(body, tint, material) {
  const s = suitOf(body, tint); if (!s) return null;
  for (const k in s) if (material.startsWith(k)) return s[k];
  return null;
}
/** How strongly the houndstooth shows. */
export const checkOf = (body, tint) => suitOf(body, tint)?.check || 0;

// ---- No two players alike ----------------------------------------------------------------------
// Everybody who has never opened the wardrobe boards in the same coat with the same head, and a target's picture was then a
// picture of every player there is. Whoever comes second to a coat is put in another of the same cut, and whoever comes second
// to a head gets other hair. The crowd copies them afterwards, so each still has their doubles. The same on every page.
// k = Match.look(): { b body, t tint, s skin, h: { style, face, color }, r role }
const HEADS = { M: [['moustache', 0x15100d], ['none', 0x9c7f52], ['beard', 0x4a3222], ['chops', 0x6b3a22], ['none', 0x8a867f], ['walrus', 0x7d5e3c]], F: [['none', 0x6b3a22], ['none', 0x9c7f52], ['none', 0x15100d], ['none', 0x8a867f], ['none', 0x7d5e3c], ['none', 0x4a3222]] };
const WOMEN = new Set(['Travel', 'Casino', 'Cabin', 'Dining']);
const dyed = (k) => k.t != null && (typeof k.t !== 'object' || k.t.dye != null);
const coat = (k) => k.b + '|' + (dyed(k) ? JSON.stringify(k.t.dye ?? k.t) : k.t?.suit || 0), head = (k) => [WOMEN.has(k.b), k.s, k.h?.style, k.h?.face || 'none', k.h?.color].join('|');
/** One player's look, told apart from the others'. not: the coat they are changing out of, which would be no change at all. */
export function apart(k, others, not) {
  const out = { ...k, h: { ...k.h } }, S = SUITS[k.b], coats = new Set([...others, ...(not ? [not] : [])].map(coat)), heads = new Set(others.map(head));
  if (S && !dyed(out) && coats.has(coat(out))) for (let i = 0; i < S.length; i++) if (!coats.has(k.b + '|' + i)) { out.t = i ? { suit: i } : null; break; }
  if (heads.has(head(out))) for (const [face, color] of HEADS[WOMEN.has(k.b) ? 'F' : 'M']) { const h = { ...out.h, face, color }; if (!heads.has(head({ ...out, h }))) { out.h = h; break; } }
  return out;
}
/** All of them, in seat order; a dye somebody paid for is theirs first. */
export function unlike(looks) {
  const out = looks.slice(), done = [];
  for (const i of [...out.keys()].sort((a, b) => dyed(out[b]) - dyed(out[a]) || a - b)) done.push(out[i] = apart(out[i], done));
  return out;
}
export const coatName = (body, tint) => suitOf(body, tint)?.name || '';
const STAFF_GLOVES = new Set(['Officer', 'Dining', 'Porter']);
export const wearsGloves = (body, tint) => STAFF_GLOVES.has(body) || !!suitOf(body, tint)?.gloves;
