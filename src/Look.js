// The player's look (skin tone, hair, the tailor's cloth dyes) and how the crowd copies it.
//
// Blending in: whatever the player picks spreads through the passengers by a share, so the player is
// never the only person aboard with that face, hair or cut. Each attribute is copied on its own, by a
// fixed hash of the person, so a passenger may share your skin tone but not your coat; about 1 in 40
// carries all three. People change at the Hideout (before the voyage), never in front of the player.

export const SKIN_TONES = [
  { id: 'fair', label: 'Fair', hex: 0xe6c3ab },
  { id: 'light', label: 'Light', hex: 0xd9a989 },
  { id: 'beige', label: 'Warm beige', hex: 0xc6916e },
  { id: 'olive', label: 'Olive', hex: 0xb08259 },
  { id: 'tan', label: 'Tan', hex: 0x946a4b },
  { id: 'brown', label: 'Brown', hex: 0x6b4229 },
  { id: 'deep', label: 'Deep brown', hex: 0x4b2b19 },
  { id: 'ebony', label: 'Ebony', hex: 0x301b0f },
];
// How common each tone is among people who are not copying the player.
const TONE_WEIGHT = [15, 18, 16, 14, 12, 10, 8, 7];

export const HAIR_COLORS = [
  { label: 'Black', hex: 0x15100d }, { label: 'Espresso', hex: 0x221710 }, { label: 'Dark brown', hex: 0x2b1d14 },
  { label: 'Chestnut', hex: 0x4a3222 }, { label: 'Auburn', hex: 0x6b3a22 }, { label: 'Light brown', hex: 0x7d5e3c },
  { label: 'Fair', hex: 0x9c7f52 }, { label: 'Grey', hex: 0x8a867f }, { label: 'Silver', hex: 0xb4b0a8 },
];

export const HAIR_LABELS = {
  gibson: 'Gibson pompadour', chignon: 'Low chignon', waves: 'Marcel waves', sideKnot: 'Side knot', tightBun: 'Tight bun',
  sidePart: 'Side part', sidePartR: 'Side part (right)', centrePart: 'Centre part', brushedBack: 'Brushed back',
  crop: 'Short crop', receding: 'Receding', bald: 'Bald', own: 'Under the cap',
};
export const FACE_LABELS = { none: 'Clean shaven', moustache: 'Moustache', walrus: 'Walrus', beard: 'Full beard', chops: 'Mutton chops', vandyke: 'Van Dyke' };

// Tailor's dyes for guest clothes. Bought once, then usable on every guest outfit. Uniforms are never dyed.
export const CLOTH_DYES = [
  { id: 'midnight', label: 'Midnight', hex: 0x1c2436, cost: 300 },
  { id: 'bottle', label: 'Bottle green', hex: 0x1f3d2f, cost: 300 },
  { id: 'claret', label: 'Claret', hex: 0x521c25, cost: 350 },
  { id: 'camel', label: 'Camel', hex: 0x7c5a37, cost: 350 },
  { id: 'plum', label: 'Plum', hex: 0x432645, cost: 400 },
  { id: 'ivory', label: 'Ivory', hex: 0xb9ae98, cost: 450 },
];

export const SHARE = { skin: 0.30, hair: 0.30, cut: 0.25 };

const KEY = 'bt30.look';
const DEFAULT = () => ({
  skin: 'light',
  hair: { M: { style: 'sidePart', face: 'none', color: 0x2b1d14 }, F: { style: 'chignon', face: 'none', color: 0x2b1d14 } },
  dye: {},          // outfit id -> dye id
  dyes: [],         // dye ids bought
  outfit: '0-Dinner-jacket',
});

let look = null;
export function getLook() {
  if (look) return look;
  look = DEFAULT();
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (s && typeof s === 'object') {
      if (SKIN_TONES.some((t) => t.id === s.skin)) look.skin = s.skin;
      for (const k of ['M', 'F']) if (s.hair?.[k]) Object.assign(look.hair[k], s.hair[k]);
      if (s.dye && typeof s.dye === 'object') look.dye = s.dye;
      if (Array.isArray(s.dyes)) look.dyes = s.dyes.filter((d) => CLOTH_DYES.some((x) => x.id === d));
      if (typeof s.outfit === 'string') look.outfit = s.outfit;
    }
  } catch { /* first run */ }
  return look;
}
export function saveLook() { try { localStorage.setItem(KEY, JSON.stringify(getLook())); } catch { /* storage full */ } }

export const skinHex = (id) => (SKIN_TONES.find((t) => t.id === id) || SKIN_TONES[1]).hex;
export const dyeHex = (id) => CLOTH_DYES.find((d) => d.id === id)?.hex ?? null;
/** Tint argument for a body wearing an outfit: the bought dye on a guest outfit, else the crew colour. */
export function outfitTint(outfitId, crewTint, isGuest) {
  const d = isGuest ? dyeHex(getLook().dye[outfitId]) : null;
  return d != null ? { ...(crewTint && typeof crewTint === 'object' ? crewTint : {}), dye: d } : crewTint ?? null;
}

// Fixed per person and attribute, so the same people copy the same thing every voyage.
export function hash01(id, salt) {
  let h = 2166136261 ^ salt;
  h = Math.imul(h ^ (id + 0x9e37), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}
export function baseTone(id) {
  const total = TONE_WEIGHT.reduce((a, b) => a + b, 0);
  let r = hash01(id, 7) * total;
  for (let i = 0; i < TONE_WEIGHT.length; i++) { r -= TONE_WEIGHT[i]; if (r <= 0) return SKIN_TONES[i].id; }
  return SKIN_TONES[0].id;
}

/**
 * What one NPC should look like, given its own base look and the player's look.
 * n.base = { body, tint, skin, hair:{style,face,color}, female, guest, locked }
 * player = { body, female, guest, tint, skin, hair:{style,face,color} }
 */
export function crowdLook(n, player, k = 1) {
  const b = n.base, out = { body: b.body, tint: b.tint, skin: b.skin, hair: { ...b.hair }, copied: [] };
  // Your double, head to foot (some of the guests who wait on B and C, Holding.js)
  if (n.twin && player.guest) return { body: player.body, tint: player.tint, skin: player.skin, hair: { ...player.hair }, copied: ['skin', 'cut', 'hair'] };
  if (hash01(n.id, 11) < SHARE.skin * k) { out.skin = player.skin; out.copied.push('skin'); }
  // The cut: guests of the same sex wear the player's guest outfit and its dye.
  if (player.guest && b.guest && !b.locked && b.female === player.female && hash01(n.id, 23) < SHARE.cut * k) {
    out.body = player.body; out.tint = player.tint; out.copied.push('cut');
  }
  if (hash01(n.id, 37) < SHARE.hair * k) {
    out.hair.color = player.hair.color;
    if (b.female === player.female) { out.hair.style = player.hair.style; if (!b.female) out.hair.face = player.hair.face; }
    out.copied.push('hair');
  }
  return out;
}
