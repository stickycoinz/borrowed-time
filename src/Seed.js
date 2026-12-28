// Borrowed Time · one deal for everybody. Every page of a match has to give the same parts to the same people, so while a voyage is being
// dealt Math.random runs on the match's seed. Each stage starts again from its own name: a page that asks for one number more in one
// stage (its owner has other goals, or another past) is back in step at the next.
export const dice = (seed) => { let a = seed >>> 0; return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
export const hashOf = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const real = Math.random;
let base = null;
/** fn must not wait for anything: nobody else may draw from these numbers. */
export function seeded(seed, fn) { const was = Math.random; Math.random = dice(seed); try { return fn(); } finally { Math.random = was; } }
export function dealing(seed, fn) { base = seed; Math.random = dice(seed); try { return fn(); } finally { base = null; Math.random = real; } }
export function stage(name) { if (base != null) Math.random = dice(base ^ hashOf(name)); }
