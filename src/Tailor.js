// Hideout Wardrobe: tailor & barber. Skin tone and hair are free; cloth dyes are bought with the bank.
// Every change re-dresses the player on the mannequin and re-blends the crowd (NPCManager.applyCrowdLook).
import { getLook, saveLook, SKIN_TONES, HAIR_COLORS, HAIR_LABELS, FACE_LABELS, CLOTH_DYES, SHARE } from './Look.js?v=20261223-wheel1';

const hex = (n) => '#' + n.toString(16).padStart(6, '0');
const money = (n) => '$' + Math.round(n).toLocaleString('en-US');
const pct = (x) => Math.round(x * 100) + '%';

export function renderTailor(slice, el) {
  if (!el) return;
  const L = getLook(), p = slice.profile;
  const actor = slice.player?.anim?.bt29;
  const outfit = slice.getActiveOutfit();
  const spec = slice.player?.anim?.currentSpec;
  const guest = spec?.role === 'passenger';
  const female = !!actor?.tpl?.female, sex = female ? 'F' : 'M';
  const bank = actor?.tpl?.hair;
  const styles = bank?.ok ? (bank.own ? [] : bank.scalpIds()) : [];
  const faces = bank?.ok ? bank.faceIds() : [];
  const hair = L.hair[sex];
  const busy = !!slice._rigBusy;

  const sw = (on, color, title, data, extra = '') => `<button class="ls-sw${on ? ' on' : ''}" style="--c:${hex(color)}" title="${title}" ${data} ${busy ? 'disabled' : ''}>${extra}</button>`;
  const chip = (on, label, data, tag = '') => `<button class="ls-chip${on ? ' on' : ''}" ${data} ${busy ? 'disabled' : ''}>${label}${tag ? `<em>${tag}</em>` : ''}</button>`;

  const dyeId = L.dye[outfit.id] || null;
  const dyes = guest
    ? chip(!dyeId, 'As made', 'data-dye=""') + CLOTH_DYES.map((d) => {
      const owned = L.dyes.includes(d.id);
      const off = !owned && p.bank < d.cost;
      return `<button class="ls-chip ls-dye${dyeId === d.id ? ' on' : ''}${owned ? '' : ' locked'}" data-dye="${d.id}" ${busy || off ? 'disabled' : ''}>
        <i style="background:${hex(d.hex)}"></i>${d.label}<em>${owned ? (dyeId === d.id ? 'WORN' : 'OWNED') : money(d.cost)}</em></button>`;
    }).join('')
    : `<small class="ls-tailor-note">Uniforms keep regulation colours. Dyes are for guest clothes.</small>`;

  const echo = slice.npcManager?.crowdEcho;
  el.innerHTML = `
    <div class="ls-tailor-row"><span>Skin tone</span><div class="ls-sws">${SKIN_TONES.map((t) => sw(L.skin === t.id, t.hex, t.label, `data-skin="${t.id}"`)).join('')}</div></div>
    ${styles.length ? `<div class="ls-tailor-row"><span>Hair</span><div class="ls-chips">${styles.map((s) => chip(hair.style === s, HAIR_LABELS[s] || s, `data-style="${s}"`)).join('')}</div></div>` : `<div class="ls-tailor-row"><span>Hair</span><small class="ls-tailor-note">Pinned under the ${female ? 'cap' : 'hat'} with this outfit. Colour still applies.</small></div>`}
    ${faces.length > 1 ? `<div class="ls-tailor-row"><span>Face</span><div class="ls-chips">${faces.map((f) => chip((hair.face || 'none') === f, FACE_LABELS[f] || f, `data-face="${f}"`)).join('')}</div></div>` : ''}
    <div class="ls-tailor-row"><span>Hair colour</span><div class="ls-sws">${HAIR_COLORS.map((c) => sw(hair.color === c.hex, c.hex, c.label, `data-hcol="${c.hex}"`)).join('')}</div></div>
    <div class="ls-tailor-row"><span>Cloth dye</span><div class="ls-chips">${dyes}</div></div>
    <div class="ls-crowd-note">
      <strong>Blend in.</strong> The crowd follows your look: about ${pct(SHARE.skin)} of the people aboard share your skin tone,
      ${pct(SHARE.hair)} your hair, and ${pct(SHARE.cut)} of ${female ? 'women' : 'men'} guests wear your ${guest ? 'outfit and colour' : 'outfit when you dress as a guest'}.
      ${echo ? `<br><small>This voyage: ${echo.skin} share your skin, ${echo.hair} your hair, ${echo.cut} your clothes (of ${echo.people}).</small>` : ''}
    </div>`;

  const apply = async () => {
    saveLook();
    slice._rigBusy = true;
    renderTailor(slice, el);
    try {
      await slice.player.anim.loadRig(slice.activeRigId);
      await slice.npcManager?.applyCrowdLook?.(slice.activeRigId);
    } finally {
      slice._rigBusy = false;
      slice._renderStagingShop();
    }
  };
  el.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled || busy) return;
    const d = b.dataset;
    if (d.skin) L.skin = d.skin;
    else if (d.style) hair.style = d.style;
    else if (d.face) hair.face = d.face;
    else if (d.hcol) hair.color = Number(d.hcol);
    else if ('dye' in d) {
      const id = d.dye || null;
      if (id && !L.dyes.includes(id)) {
        const dye = CLOTH_DYES.find((x) => x.id === id);
        if (!dye || p.bank < dye.cost) return;
        p.bank -= dye.cost;
        L.dyes.push(id);
        slice._saveProfile();
        slice.audio?.unlock?.();
        slice.audio?.playLeadTriggered?.();
      }
      if (id) L.dye[outfit.id] = id; else delete L.dye[outfit.id];
    } else return;
    apply();
  };
}
