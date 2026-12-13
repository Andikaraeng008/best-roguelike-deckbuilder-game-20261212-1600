// Canvas rendering for every screen. Painted art (game/art/*.webp, generated
// for this entry) carries the look: a drowned-library backdrop, a large
// hooded Scribe, eight sea-monster foes and the Leviathan. The UI stays
// legible at a glance — five readable cards, intent bubbles, energy orb,
// deck/discard counts, and a map that shows the road to the boss.
import { VIEW, PALETTE as P, RARITY_COLORS } from './config.js';
import { cardDef } from './cards.js';
import { intentLabel } from './enemies.js';
import { NODE_INFO } from './map.js';
import { RELICS, choices } from './run.js';

// --- painted art -----------------------------------------------------------
const ART = {};
for (const name of ['bg', 'hero', 'leviathan', 'jelly', 'lantern', 'crab', 'eel', 'scribe', 'shark', 'turtle', 'siren']) {
  const img = new Image();
  img.src = new URL(`../art/${name}.webp`, import.meta.url).href;
  ART[name] = img;
}
const ready = (img) => img && img.complete && img.naturalWidth > 0;
// Draw a sprite contained in a box, anchored by its center. `cropTop` keeps
// only the top fraction of the source (portraits for card art windows).
function sprite(ctx, name, cx, cy, maxW, maxH, cropTop = 1) {
  const img = ART[name];
  if (!ready(img)) return false;
  const sw = img.naturalWidth, sh = img.naturalHeight * cropTop;
  const scale = Math.min(maxW / sw, maxH / sh);
  const w = sw * scale, h = sh * scale;
  ctx.drawImage(img, 0, 0, sw, sh, cx - w / 2, cy - h / 2, w, h);
  return true;
}

// --- small helpers ---------------------------------------------------------
const F = (size, weight = 700) => `${weight} ${size}px Georgia, 'Times New Roman', serif`;
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function text(ctx, s, x, y, size, color = P.foam, align = 'center', weight = 700, spacing = 0) {
  ctx.font = F(size, weight); ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  try { ctx.letterSpacing = spacing + 'px'; } catch { /* older canvas */ }
  ctx.fillText(s, x, y);
  try { ctx.letterSpacing = '0px'; } catch { /* older canvas */ }
}
function shadowText(ctx, s, x, y, size, color, align = 'center', weight = 700, spacing = 0) {
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.95)'; ctx.shadowBlur = 7; ctx.shadowOffsetY = 2;
  text(ctx, s, x, y, size, color, align, weight, spacing); ctx.restore();
}
function wrap(ctx, s, x, y, maxW, size, color, lh = size * 1.3, centre = false) {
  ctx.font = F(size, 400);
  const lines = []; let line = '';
  for (const w of s.split(' ')) {
    if (ctx.measureText(line + ' ' + w).width > maxW && line) { lines.push(line); line = w; }
    else line = line ? line + ' ' + w : w;
  }
  if (line) lines.push(line);
  const y0 = centre ? y - ((lines.length - 1) * lh) / 2 : y;
  lines.forEach((l, i) => text(ctx, l, x, y0 + i * lh, size, color, 'center', 400));
  return lines.length;
}
function panel(ctx, x, y, w, h, stroke = 'rgba(242,181,68,0.5)') {
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.75)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 10;
  rr(ctx, x, y, w, h, 16);
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, 'rgba(16,62,92,0.94)'); g.addColorStop(0.5, 'rgba(9,42,70,0.95)'); g.addColorStop(1, 'rgba(5,24,46,0.97)');
  ctx.fillStyle = g; ctx.fill(); ctx.restore();
  ctx.lineWidth = 1.6; ctx.strokeStyle = stroke; ctx.stroke();
  rr(ctx, x + 6, y + 6, w - 12, h - 12, 12);
  ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,233,184,0.14)'; ctx.stroke();
  // Gilded corner ticks — the premium frame detail.
  ctx.strokeStyle = 'rgba(255,217,130,0.9)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  const c = 18, o = 3;
  for (const [cx, cy, dx, dy] of [[x + o, y + o, 1, 1], [x + w - o, y + o, -1, 1], [x + o, y + h - o, 1, -1], [x + w - o, y + h - o, -1, -1]]) {
    ctx.beginPath(); ctx.moveTo(cx + dx * c, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + dy * c); ctx.stroke();
  }
}
function button(ctx, regions, x, y, w, h, label, action, data, opts = {}) {
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 7;
  rr(ctx, x, y, w, h, 13);
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, opts.color || '#14586e'); g.addColorStop(0.55, opts.color2 || '#0b3d52'); g.addColorStop(1, '#052234');
  ctx.fillStyle = g; ctx.fill(); ctx.restore();
  ctx.lineWidth = 2; ctx.strokeStyle = opts.stroke || P.gold; ctx.stroke();
  rr(ctx, x + 4, y + 4, w - 8, h - 8, 10);
  ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.stroke();
  rr(ctx, x + 4, y + 4, w - 8, h * 0.42, 10); ctx.fillStyle = 'rgba(255,255,255,0.09)'; ctx.fill();
  shadowText(ctx, label, x + w / 2, y + h / 2 + 1, opts.size || 20, opts.textColor || '#fff', 'center', 700, 0.4);
  regions.push({ x, y, w, h, action, data });
}

// --- background ------------------------------------------------------------
export function drawBackground(ctx, t) {
  // The painting is atmosphere, not competition: softened and darkened so
  // characters, cards and text own the foreground.
  if (ready(ART.bg)) {
    ctx.save();
    try { ctx.filter = 'blur(1.2px) brightness(1.08) saturate(1.35)'; } catch { /* no filter support */ }
    ctx.drawImage(ART.bg, -14, -10, VIEW.w + 28, VIEW.h + 20);
    ctx.restore();
  } else { ctx.fillStyle = '#06263d'; ctx.fillRect(0, 0, VIEW.w, VIEW.h); }
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  g.addColorStop(0, 'rgba(2,18,36,0.28)'); g.addColorStop(0.32, 'rgba(2,18,36,0.02)');
  g.addColorStop(0.68, 'rgba(2,14,30,0.12)'); g.addColorStop(1, 'rgba(1,8,20,0.62)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // A pool of stage light where the combatants stand.
  const stage = ctx.createRadialGradient(640, 430, 60, 640, 430, 640);
  stage.addColorStop(0, 'rgba(140,255,230,0.28)'); stage.addColorStop(0.6, 'rgba(90,200,220,0.12)'); stage.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = stage; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const pulse = 0.1 + Math.sin(t / 1800) * 0.03;
  const pg = ctx.createRadialGradient(640, 280, 40, 640, 280, 460);
  pg.addColorStop(0, `rgba(120,255,230,${pulse})`); pg.addColorStop(1, 'rgba(120,255,230,0)');
  ctx.fillStyle = pg; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // God-rays, a glowing portal arch and a lit stage floor: instant drama.
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 5; i++) {
    const rx = 300 + i * 170 + Math.sin(t / 2400 + i) * 18;
    const rg = ctx.createLinearGradient(rx, 0, rx + 130, 560);
    rg.addColorStop(0, 'rgba(150,255,235,0.20)'); rg.addColorStop(1, 'rgba(150,255,235,0)');
    ctx.fillStyle = rg; ctx.beginPath();
    ctx.moveTo(rx, 40); ctx.lineTo(rx + 54, 40); ctx.lineTo(rx + 190, 560); ctx.lineTo(rx + 40, 560); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  ctx.save(); ctx.shadowColor = 'rgba(79,227,200,0.9)'; ctx.shadowBlur = 26;
  ctx.strokeStyle = 'rgba(140,255,230,0.5)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(820, 336, 330, 205, 0, Math.PI * 1.02, Math.PI * 1.98); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,214,130,0.42)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(820, 336, 356, 222, 0, Math.PI * 1.04, Math.PI * 1.96); ctx.stroke(); ctx.restore();
  const floor = ctx.createRadialGradient(640, 452, 40, 640, 452, 620);
  floor.addColorStop(0, 'rgba(120,255,225,0.34)'); floor.addColorStop(0.55, 'rgba(60,180,210,0.16)'); floor.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save(); ctx.translate(640, 452); ctx.scale(1, 0.16); ctx.translate(-640, -452);
  ctx.fillStyle = floor; ctx.beginPath(); ctx.arc(640, 452, 620, 0, 7); ctx.fill(); ctx.restore();
  ctx.strokeStyle = 'rgba(160,255,235,0.55)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.ellipse(640, 452, 560, 52, 0, 0, 7); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,214,130,0.4)';
  ctx.beginPath(); ctx.ellipse(640, 452, 430, 38, 0, 0, 7); ctx.stroke();
  // A few slow motes, not a snowstorm.
  for (let i = 0; i < 42; i++) {
    const x = (i * 173) % VIEW.w + Math.sin(t / 1100 + i * 2.1) * 8;
    const y = VIEW.h - ((t / 42 + i * 97) % (VIEW.h + 40));
    ctx.beginPath(); ctx.arc(x, y, 1.1 + (i % 3) * 0.7, 0, 7);
    ctx.strokeStyle = i % 5 ? 'rgba(200,255,245,0.55)' : 'rgba(255,214,130,0.85)'; ctx.lineWidth = 1.5; ctx.stroke();
  }
  // Duotone grade: magenta shadows left, teal light right — poster colour.
  const duo = ctx.createLinearGradient(0, 0, VIEW.w, VIEW.h);
  duo.addColorStop(0, 'rgba(120,20,90,0.16)'); duo.addColorStop(0.5, 'rgba(0,0,0,0)');
  duo.addColorStop(1, 'rgba(0,160,170,0.14)');
  ctx.fillStyle = duo; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // Foreground silhouettes (kelp, coral, sunken books) frame the stage and
  // give real depth — the single biggest glance upgrade.
  ctx.save();
  const sil = (flip) => {
    ctx.save(); if (flip) { ctx.translate(VIEW.w, 0); ctx.scale(-1, 1); }
    ctx.fillStyle = 'rgba(2,14,26,0.72)';
    for (let i = 0; i < 7; i++) { // kelp blades
      const bx = 6 + i * 17, sway = Math.sin(t / 1600 + i * 1.7) * 14, hgt = 92 + (i % 4) * 38;
      ctx.beginPath(); ctx.moveTo(bx, VIEW.h);
      ctx.quadraticCurveTo(bx - 12 + sway, VIEW.h - hgt * 0.55, bx + 8 + sway, VIEW.h - hgt);
      ctx.quadraticCurveTo(bx + 20 + sway, VIEW.h - hgt * 0.5, bx + 16, VIEW.h); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = 'rgba(3,20,36,0.92)';
    ctx.beginPath(); ctx.ellipse(52, VIEW.h + 26, 150, 74, 0, 0, 7); ctx.fill(); // rock
    // coral branches
    ctx.strokeStyle = 'rgba(6,34,52,0.95)'; ctx.lineCap = 'round';
    const branch = (x, y, len, ang, wdt, d) => {
      if (d === 0 || len < 8) return;
      const nx = x + Math.cos(ang) * len, ny = y + Math.sin(ang) * len;
      ctx.lineWidth = wdt; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(nx, ny); ctx.stroke();
      branch(nx, ny, len * 0.72, ang - 0.5, wdt * 0.7, d - 1);
      branch(nx, ny, len * 0.72, ang + 0.45, wdt * 0.7, d - 1);
    };
    branch(88, VIEW.h - 18, 52, -Math.PI / 2.25, 11, 4);
    branch(150, VIEW.h - 8, 40, -Math.PI / 1.85, 9, 4);
    ctx.restore();
  };
  sil(false); sil(true);
  ctx.restore();
  const vg = ctx.createRadialGradient(640, 330, 300, 640, 330, 880);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,10,0.46)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
}

// --- top bar ---------------------------------------------------------------
export function drawTopBar(ctx, r, regions) {
  const g = ctx.createLinearGradient(0, 0, 0, 54);
  g.addColorStop(0, 'rgba(3,16,30,0.97)'); g.addColorStop(1, 'rgba(2,10,20,0.94)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW.w, 54);
  ctx.strokeStyle = 'rgba(242,181,68,0.75)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(0, 53); ctx.lineTo(VIEW.w, 53); ctx.stroke();
  ctx.save(); ctx.shadowColor = 'rgba(242,181,68,0.7)'; ctx.shadowBlur = 10;
  text(ctx, '♆ INKBOUND ABYSS', 20, 28, 23, P.gold, 'left', 700, 1.6); ctx.restore();
  const pill = (x, w, label, color) => {
    rr(ctx, x, 11, w, 32, 16);
    ctx.fillStyle = 'rgba(16,62,92,0.92)'; ctx.fill();
    ctx.strokeStyle = color; ctx.globalAlpha = 0.75; ctx.lineWidth = 1.3; ctx.stroke(); ctx.globalAlpha = 1;
    text(ctx, label, x + w / 2, 28, 18, color, 'center', 700, 0.3);
  };
  pill(300, 112, `♥ ${r.hp}/${r.maxHp}`, '#ff9fb2');
  pill(424, 112, `◉ ${r.gold} gold`, '#ffd982');
  pill(548, 126, `🂠 Deck ${r.deck.length}`, P.foam);
  regions.push({ x: 548, y: 6, w: 126, h: 44, action: 'deck' });
  const depth = r.at == null ? 0 : r.map.nodes[r.at].row + 1;
  pill(686, 164, `Depth ${depth}/12 rooms`, '#7df0dc');
  r.relics.forEach((id, i) => {
    const x = 1004 + i * 34;
    ctx.beginPath(); ctx.arc(x, 27, 14, 0, 7);
    ctx.fillStyle = 'rgba(10,40,62,0.9)'; ctx.fill();
    ctx.strokeStyle = 'rgba(242,181,68,0.85)'; ctx.lineWidth = 1.5; ctx.stroke();
    text(ctx, RELICS[id].icon, x, 28, 14, P.gold);
  });
  text(ctx, 'M sound · R restart', 1258, 28, 13, 'rgba(143,182,196,0.85)', 'right', 400);
}

// --- cards -----------------------------------------------------------------
// Each card's art window is a painted portrait from the same cast.
const CARD_ART = {
  slash: 'hero', quill: 'hero', shield: 'turtle', bubble: 'jelly', splash: 'jelly',
  wave: 'eel', eel: 'eel', shell: 'crab', anchor: 'crab', reef: 'turtle',
  fin: 'shark', harpoon: 'shark', pressure: 'lantern', pact: 'scribe', book: 'scribe',
  eye: 'siren', heart: 'siren', crown: 'leviathan', leviathan: 'leviathan',
};
const TYPE_STYLE = {
  attack: { frame: ['#5a1f2b', '#2b0f1c'], accent: '#ff8a5c', label: 'ATTACK' },
  skill: { frame: ['#124a63', '#07263d'], accent: '#4fe3c8', label: 'SKILL' },
  power: { frame: ['#3d2a6e', '#1c123d'], accent: '#c4a6ff', label: 'POWER' },
};
export function drawCard(ctx, entry, x, y, w, opts = {}) {
  const d = cardDef(entry);
  const h = w * 1.4;
  const st = TYPE_STYLE[d.type] || TYPE_STYLE.skill;
  ctx.save();
  if (opts.angle) { ctx.translate(x + w / 2, y + h / 2); ctx.rotate(opts.angle); ctx.translate(-w / 2, -h / 2); x = 0; y = 0; }
  if (opts.glow) {
    const halo = ctx.createRadialGradient(x + w / 2, y + h / 2, 10, x + w / 2, y + h / 2, w * 1.02);
    halo.addColorStop(0, 'rgba(255,214,130,0.42)'); halo.addColorStop(1, 'rgba(255,214,130,0)');
    ctx.fillStyle = halo; ctx.fillRect(x - w * 0.52, y - h * 0.28, w * 2.04, h * 1.56);
  }
  ctx.shadowColor = 'rgba(0,0,0,0.85)'; ctx.shadowBlur = opts.glow ? 24 : 14; ctx.shadowOffsetY = 7;
  rr(ctx, x, y, w, h, 12);
  const g = ctx.createLinearGradient(x, y, x + w * 0.3, y + h);
  g.addColorStop(0, opts.dim ? '#363b45' : st.frame[0]); g.addColorStop(1, opts.dim ? '#1f232b' : st.frame[1]);
  ctx.fillStyle = g; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.lineWidth = opts.glow ? 3.4 : 2.2;
  ctx.strokeStyle = opts.glow ? '#ffd982' : RARITY_COLORS[d.rarity]; ctx.stroke();
  rr(ctx, x + 4, y + 4, w - 8, h - 8, 9);
  ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,233,184,0.32)'; ctx.stroke();
  // Painted art window — taller, the card's face.
  const ax = x + 6, ay = y + 6, aw = w - 12, ah = h * 0.52;
  ctx.save(); rr(ctx, ax, ay, aw, ah, 8); ctx.clip();
  const ag = ctx.createRadialGradient(x + w / 2, ay + ah * 0.4, 6, x + w / 2, ay + ah * 0.4, aw * 0.85);
  ag.addColorStop(0, '#1a5f7d'); ag.addColorStop(0.55, '#0b3350'); ag.addColorStop(1, '#031426');
  ctx.fillStyle = ag; ctx.fillRect(ax, ay, aw, ah);
  ctx.save(); if (opts.dim) ctx.globalAlpha = 0.42;
  sprite(ctx, CARD_ART[d.icon] || 'jelly', x + w / 2, ay + ah * 0.55, aw * 1.1, ah * 1.18, 0.82);
  ctx.restore();
  const shade = ctx.createLinearGradient(0, ay + ah * 0.5, 0, ay + ah);
  shade.addColorStop(0, 'rgba(2,10,20,0)'); shade.addColorStop(1, 'rgba(2,10,20,0.6)');
  ctx.fillStyle = shade; ctx.fillRect(ax, ay, aw, ah);
  ctx.restore();
  rr(ctx, ax, ay, aw, ah, 8);
  ctx.lineWidth = 1.4; ctx.strokeStyle = 'rgba(242,181,68,0.65)'; ctx.stroke();
  // Cost gem, seated on the corner.
  const cr = w * 0.128;
  ctx.save(); ctx.shadowColor = 'rgba(79,227,200,0.8)'; ctx.shadowBlur = opts.dim ? 0 : 10;
  ctx.beginPath(); ctx.arc(x + 4, y + 4, cr, 0, 7);
  const cg = ctx.createRadialGradient(x, y, 2, x + 4, y + 4, cr);
  cg.addColorStop(0, opts.dim ? '#7d828c' : '#c9fff3'); cg.addColorStop(0.55, opts.dim ? '#565b64' : '#3fd8c2'); cg.addColorStop(1, opts.dim ? '#3a3f47' : '#0a6e7d');
  ctx.fillStyle = cg; ctx.fill(); ctx.restore();
  ctx.lineWidth = 2.2; ctx.strokeStyle = P.gold; ctx.stroke();
  text(ctx, `${d.cost}`, x + 4, y + 5, w * 0.155, '#04303c');
  // Name banner overlapping the art's foot.
  const ny = y + h * 0.545;
  rr(ctx, x + 6, ny, w - 12, h * 0.112, 7);
  const ng = ctx.createLinearGradient(x, ny, x, ny + h * 0.108);
  ng.addColorStop(0, 'rgba(9,28,48,0.98)'); ng.addColorStop(1, 'rgba(3,14,27,0.98)');
  ctx.fillStyle = ng; ctx.fill();
  ctx.lineWidth = 1.2; ctx.strokeStyle = RARITY_COLORS[d.rarity]; ctx.stroke();
  shadowText(ctx, d.name, x + w / 2, ny + h * 0.058, Math.min(21, w * 0.135), '#ffe9b8', 'center', 700, 0.2);
  // Type ribbon: a saturated band so card types read by colour at a glance.
  rr(ctx, x + 6, y + h * 0.668, w - 12, h * 0.062, 5);
  ctx.fillStyle = st.accent; ctx.globalAlpha = opts.dim ? 0.4 : 0.92; ctx.fill(); ctx.globalAlpha = 1;
  text(ctx, `${st.label} · ${d.rarity.toUpperCase()}${entry.up ? ' +' : ''}`,
    x + w / 2, y + h * 0.7, Math.max(10, w * 0.072), '#10202e', 'center', 700, 0.8);
  // Rules text on a calm parchment inset.
  const ty = y + h * 0.742, th = h * 0.218;
  rr(ctx, x + 8, ty, w - 16, th, 8);
  const tg = ctx.createLinearGradient(x, ty, x, ty + th);
  tg.addColorStop(0, opts.dim ? '#a89f8d' : '#f3e6c8'); tg.addColorStop(1, opts.dim ? '#8d8471' : '#ddc491');
  ctx.fillStyle = tg; ctx.fill();
  ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(122,90,34,0.65)'; ctx.stroke();
  wrap(ctx, d.text, x + w / 2, ty + th / 2, w - 20, Math.min(15.5, w * 0.104), '#241806', Math.min(18, w * 0.122), true);
  // Rarity pip at the foot.
  ctx.beginPath(); ctx.arc(x + w / 2, y + h - 7, 3.2, 0, 7);
  ctx.fillStyle = RARITY_COLORS[d.rarity]; ctx.fill();
  ctx.restore();
  return h;
}

// --- combatants ------------------------------------------------------------
function statusChips(ctx, cx, y, s) {
  const chips = [];
  if (s.block) chips.push([`🛡 ${s.block}`, '#7fd4ff']);
  if (s.str) chips.push([`▲ ${s.str} STR`, P.gold]);
  if (s.ink) chips.push([`☠ ${s.ink} Ink`, '#b6ff7a']);
  if (s.vuln) chips.push([`▼ ${s.vuln} Vuln`, '#ff8fa3']);
  if (s.weak) chips.push([`▼ ${s.weak} Weak`, '#ffb37a']);
  if (s.thorns) chips.push([`✸ ${s.thorns} Thorns`, '#9be15d']);
  const cw = 82, gap = 6, total = chips.length * cw + Math.max(0, chips.length - 1) * gap;
  let x = cx - total / 2;
  for (const [label, color] of chips) {
    rr(ctx, x, y, cw, 22, 11); ctx.fillStyle = 'rgba(3,16,28,0.92)'; ctx.fill();
    ctx.strokeStyle = color; ctx.globalAlpha = 0.85; ctx.lineWidth = 1.3; ctx.stroke(); ctx.globalAlpha = 1;
    text(ctx, label, x + cw / 2, y + 12, 12.5, color);
    x += cw + gap;
  }
}
function hpBar(ctx, x, y, w, hp, maxHp, color = '#ff5470') {
  rr(ctx, x, y, w, 18, 9); ctx.fillStyle = 'rgba(0,0,0,0.72)'; ctx.fill();
  ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(255,233,184,0.45)'; ctx.stroke();
  const frac = Math.max(0, Math.min(1, hp / maxHp));
  if (frac > 0) {
    rr(ctx, x + 2, y + 2, (w - 4) * frac, 14, 7);
    const g = ctx.createLinearGradient(x, y, x, y + 18);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.25, color); g.addColorStop(1, color);
    ctx.fillStyle = g; ctx.fill();
  }
  shadowText(ctx, `${Math.max(0, hp)} / ${maxHp}`, x + w / 2, y + 10, 13.5, '#fff');
}
// Name + HP plate under a combatant.
function namePlate(ctx, cx, y, name, hp, maxHp, color, nameSize = 20, status = null) {
  const w = 252, h = 80;
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 5;
  rr(ctx, cx - w / 2, y, w, h, 12);
  const g = ctx.createLinearGradient(cx, y, cx, y + h);
  g.addColorStop(0, 'rgba(22,76,112,0.97)'); g.addColorStop(1, 'rgba(7,32,56,0.97)');
  ctx.fillStyle = g; ctx.fill(); ctx.restore();
  ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(242,181,68,0.75)'; ctx.stroke();
  rr(ctx, cx - w / 2, y, 7, h, 3); ctx.fillStyle = color; ctx.fill(); // faction edge
  shadowText(ctx, name, cx + 3, y + 15, nameSize, '#fff', 'center', 700, 0.3);
  hpBar(ctx, cx - 102, y + 27, 212, hp, maxHp, color);
  if (status) statusChips(ctx, cx + 3, y + 50, status);
}
export function drawIntentBubble(ctx, e, x, y, t) {
  const it = intentLabel(e.intent, e);
  const bob = Math.sin(t / 420 + x) * 3;
  const atk = e.intent.kind === 'attack';
  // Circular threat badge: one huge number reads before any label.
  ctx.save();
  ctx.shadowColor = atk ? 'rgba(255,60,95,0.95)' : 'rgba(79,227,200,0.9)';
  ctx.shadowBlur = 22;
  ctx.beginPath(); ctx.arc(x, y + 26 + bob, 40, 0, 7);
  const g = ctx.createRadialGradient(x - 12, y + 12 + bob, 6, x, y + 26 + bob, 42);
  if (atk) { g.addColorStop(0, '#ff7d95'); g.addColorStop(0.45, '#c81f42'); g.addColorStop(1, '#5c0a20'); }
  else { g.addColorStop(0, '#9ff5e4'); g.addColorStop(0.45, '#159a86'); g.addColorStop(1, '#06404e'); }
  ctx.fillStyle = g; ctx.fill(); ctx.restore();
  ctx.lineWidth = 3.4; ctx.strokeStyle = '#ffe9b8'; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y + 26 + bob, 33, 0, 7);
  ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.stroke();
  shadowText(ctx, it.text.replace(/^[^0-9]*/, '') || it.icon, x, y + 24 + bob, 34, '#fff');
  rr(ctx, x - 52, y + 60 + bob, 104, 21, 10);
  ctx.fillStyle = 'rgba(3,16,28,0.92)'; ctx.fill();
  ctx.lineWidth = 1.2; ctx.strokeStyle = atk ? '#ff8fa3' : '#4fe3c8'; ctx.stroke();
  text(ctx, `${it.icon} ${it.word}`.toUpperCase(), x, y + 71 + bob, 11.5, atk ? '#ffd9de' : '#c9fff3', 'center', 700, 1);
}
function groundGlow(ctx, x, y, rx, color) {
  const g = ctx.createRadialGradient(x, y, 8, x, y, rx);
  g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.22); ctx.translate(-x, -y);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rx, 0, 7); ctx.fill(); ctx.restore();
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath(); ctx.ellipse(x, y + 3, rx * 0.66, 12, 0, 0, 7); ctx.fill();
}
export function drawEnemy(ctx, e, x, baseY, t, targeted, size = 300) {
  const bob = Math.sin(t / 620 + x * 0.7) * 6;
  const w = e.boss ? 780 : size * 1.22, h = e.boss ? 336 : size * 1.06;
  // Aura ring behind the foe: instant focal point, colour = threat.
  const aura = ctx.createRadialGradient(x, baseY - h * 0.52, 20, x, baseY - h * 0.52, h * 0.78);
  aura.addColorStop(0, e.boss ? 'rgba(255,60,95,0.34)' : 'rgba(170,110,255,0.3)');
  aura.addColorStop(0.7, e.boss ? 'rgba(255,60,95,0.1)' : 'rgba(120,90,255,0.08)');
  aura.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = aura; ctx.beginPath(); ctx.arc(x, baseY - h * 0.52, h * 0.78, 0, 7); ctx.fill();
  ctx.save(); ctx.translate(x, baseY - h * 0.52); ctx.rotate(t / 9000);
  ctx.strokeStyle = e.boss ? 'rgba(255,143,163,0.5)' : 'rgba(190,160,255,0.45)';
  ctx.lineWidth = 2.4; ctx.setLineDash([26, 18]);
  ctx.beginPath(); ctx.arc(0, 0, h * 0.56, 0, 7); ctx.stroke(); ctx.restore();
  groundGlow(ctx, x, baseY + 6, e.boss ? 290 : 155, e.boss ? 'rgba(255,84,112,0.42)' : 'rgba(150,110,255,0.4)');
  if (targeted) {
    ctx.beginPath(); ctx.ellipse(x, baseY + 6, (e.boss ? 330 : 140), 20, 0, 0, 7);
    ctx.strokeStyle = '#ff8fa3'; ctx.lineWidth = 3.5; ctx.setLineDash([10, 7]); ctx.stroke(); ctx.setLineDash([]);
  }
  ctx.save();
  ctx.shadowColor = e.boss ? 'rgba(255,84,112,0.55)' : 'rgba(120,200,255,0.5)';
  ctx.shadowBlur = 20;
  const drew = sprite(ctx, e.art, x, baseY - h / 2 + bob, w, h);
  ctx.restore();
  if (!drew) { // art still loading: a glowing placeholder silhouette
    ctx.beginPath(); ctx.ellipse(x, baseY - h / 2, w * 0.3, h * 0.42, 0, 0, 7);
    ctx.fillStyle = 'rgba(20,70,100,0.85)'; ctx.fill();
    shadowText(ctx, e.name, x, baseY - h / 2, 22, P.foam);
  }
  namePlate(ctx, x, baseY + 10, e.name, e.hp, e.maxHp, '#ff5470', e.boss ? 21 : 19, e);
}
export function drawPlayer(ctx, x, baseY, t, p) {
  const bob = Math.sin(t / 680) * 4;
  const halo = ctx.createRadialGradient(x, baseY - 175, 20, x, baseY - 175, 235);
  halo.addColorStop(0, 'rgba(255,205,110,0.34)'); halo.addColorStop(0.7, 'rgba(255,180,80,0.1)');
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(x, baseY - 175, 235, 0, 7); ctx.fill();
  groundGlow(ctx, x, baseY + 6, 150, 'rgba(255,205,110,0.4)');
  ctx.save(); ctx.shadowColor = 'rgba(255,205,110,0.5)'; ctx.shadowBlur = 26;
  const drew = sprite(ctx, 'hero', x, baseY - 168 + bob, 330, 352);
  ctx.restore();
  if (!drew) {
    ctx.beginPath(); ctx.ellipse(x, baseY - 160, 80, 150, 0, 0, 7);
    ctx.fillStyle = 'rgba(20,70,100,0.85)'; ctx.fill();
  }
  namePlate(ctx, x, baseY + 10, 'You, the Inkbound Scribe', p.hp, p.maxHp, '#2fe0a8', 17, p);
}

// --- battle ----------------------------------------------------------------
export function drawBattleScreen(ctx, r, ui, t) {
  const regions = [];
  const b = r.battle;
  drawTopBar(ctx, r, regions);
  const baseY = 390;
  drawPlayer(ctx, 196, baseY, t, b.player);
  const alive = b.enemies.filter((e) => e.hp > 0);
  const slots = alive.length === 1 ? [876] : alive.length === 2 ? [656, 1004] : [540, 796, 1052];
  const size = alive.length === 3 ? 252 : 322;
  alive.forEach((e, i) => {
    const x = slots[i] || 884;
    drawEnemy(ctx, e, x, baseY, t, ui.selected != null, size);
    regions.push({ x: x - 150, y: 140, w: 300, h: 330, action: 'enemy', data: b.enemies.indexOf(e) });
  });
  alive.forEach((e, i) => drawIntentBubble(ctx, e, slots[i] || 876, 104, t));
  const boss = r.battleKind === 'boss';
  // No centre banner: the combatants are the poster. Room kind lives in the
  // turn chip corner; boss gets one dramatic line under the top bar.
  rr(ctx, 20, 64, 88, 32, 16); ctx.fillStyle = 'rgba(3,18,32,0.88)'; ctx.fill();
  ctx.lineWidth = 1.4; ctx.strokeStyle = 'rgba(242,181,68,0.6)'; ctx.stroke();
  text(ctx, `Turn ${b.turn}`, 64, 81, 15.5, '#ffe9b8', 'center', 700, 0.5);
  if (!boss) shadowText(ctx, r.battleKind === 'elite' ? '♛ ELITE' : '⚔ BATTLE', 64, 112, 13, 'rgba(255,233,184,0.9)', 'center', 700, 1.4);
  if (ui.selected != null) shadowText(ctx, 'Choose a target (or press Esc)', 884, 492, 18, '#ff8fa3');
  // Energy orb.
  ctx.save(); ctx.shadowColor = 'rgba(79,227,200,0.85)'; ctx.shadowBlur = 24;
  ctx.beginPath(); ctx.arc(84, 568, 54, 0, 7);
  const eg = ctx.createRadialGradient(66, 548, 6, 84, 568, 54);
  eg.addColorStop(0, '#d8fff6'); eg.addColorStop(0.45, '#4fe3c8'); eg.addColorStop(1, '#0a6e7d');
  ctx.fillStyle = eg; ctx.fill(); ctx.restore();
  ctx.lineWidth = 3; ctx.strokeStyle = P.gold; ctx.stroke();
  ctx.beginPath(); ctx.arc(84, 568, 45, 0, 7);
  ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.stroke();
  text(ctx, `${b.energy}/${b.maxEnergy}`, 84, 560, 32, '#04303c');
  text(ctx, 'ENERGY', 84, 588, 13, '#04303c', 'center', 700, 1.4);
  // Piles: the deck, always visible, aligned to one baseline.
  const pile = (x, label, n, color) => {
    rr(ctx, x, 636, 80, 58, 10);
    const pg = ctx.createLinearGradient(x, 636, x, 694);
    pg.addColorStop(0, 'rgba(12,46,70,0.94)'); pg.addColorStop(1, 'rgba(4,20,36,0.94)');
    ctx.fillStyle = pg; ctx.fill();
    ctx.lineWidth = 1.8; ctx.strokeStyle = color; ctx.stroke();
    shadowText(ctx, `${n}`, x + 40, 658, 22, '#fff');
    text(ctx, label, x + 40, 681, 11, P.dim, 'center', 700, 0.8);
  };
  pile(44, 'DRAW PILE', b.drawPile.length, 'rgba(79,227,200,0.85)');
  pile(1062, 'DISCARD', b.discard.length, 'rgba(185,205,214,0.8)');
  pile(1154, 'EXHAUST', b.exhaust.length, 'rgba(196,166,255,0.85)');
  button(ctx, regions, 1052, 544, 188, 72, 'End Turn ⏎', 'endTurn', null,
    { color: '#c8452a', color2: '#7c2113', stroke: '#ffd982', size: 25 });
  // The hand: five cards fanned on an arc, centre card raised — a hand of
  // cards you can feel, every name and rule still fully readable.
  const n = b.hand.length;
  const cw = Math.min(156, Math.floor(820 / Math.max(1, n)) - 6);
  const gap = 8;
  const totalW = n * cw + (n - 1) * gap;
  b.hand.forEach((entry, i) => {
    const d = cardDef(entry);
    const mid = (n - 1) / 2, off = i - mid;
    const x = 640 - totalW / 2 + i * (cw + gap);
    const arc = Math.abs(off) * Math.abs(off) * 4; // edges drop, centre rises
    const lift = ui.hover === i || ui.selected === i ? 44 : 0;
    const y = 700 - cw * 1.4 + arc - lift;
    drawCard(ctx, entry, x, y, cw, { angle: off * 0.045, dim: d.cost > b.energy, glow: ui.selected === i || ui.hover === i || off === 0 });
    ctx.beginPath(); ctx.arc(x + cw - 12, y + 14, 10, 0, 7);
    ctx.fillStyle = 'rgba(3,16,28,0.82)'; ctx.fill();
    ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(255,233,184,0.55)'; ctx.stroke();
    text(ctx, `${i + 1}`, x + cw - 12, y + 15, 12.5, '#ffe9b8');
    regions.push({ x, y, w: cw, h: cw * 1.4, action: 'card', data: i });
  });
  return regions;
}

// --- map -------------------------------------------------------------------
const NODE_COLORS = { battle: '#5cc8e6', elite: '#ffb37a', rest: '#8ff5c8', shop: '#ffd982', event: '#c4a6ff', boss: '#ff8fa3' };
export function drawMapScreen(ctx, r, ui, t) {
  const regions = [];
  drawTopBar(ctx, r, regions);
  ctx.save(); ctx.shadowColor = 'rgba(242,181,68,0.8)'; ctx.shadowBlur = 16;
  text(ctx, '✦ THE MAP OF ROOMS ✦', 640, 84, 38, '#ffe9b8', 'center', 700, 2.4); ctx.restore();
  shadowText(ctx, 'Choose your road down. Every path ends at the Leviathan — the room that ends the run.', 640, 116, 17.5, P.foam, 'center', 400);
  panel(ctx, 232, 134, 816, 540);
  // Faint depth contours inside the chart.
  ctx.save(); rr(ctx, 232, 134, 816, 540, 16); ctx.clip();
  for (let i = 0; i < 6; i++) {
    ctx.beginPath(); ctx.ellipse(640, 700, 180 + i * 130, 90 + i * 62, 0, Math.PI, 2 * Math.PI);
    ctx.strokeStyle = `rgba(92,200,230,${0.1 - i * 0.012})`; ctx.lineWidth = 1.4; ctx.stroke();
  }
  if (ready(ART.bg)) { ctx.save(); ctx.globalAlpha = 0.34;
    try { ctx.filter = 'brightness(1.25) saturate(1.5)'; } catch { /* noop */ }
    ctx.drawImage(ART.bg, 232, 134, 816, 540); ctx.restore(); }
  const chartGlow = ctx.createRadialGradient(640, 210, 30, 640, 210, 420);
  chartGlow.addColorStop(0, 'rgba(255,84,112,0.14)'); chartGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = chartGlow; ctx.fillRect(232, 134, 816, 540);
  ctx.restore();
  const pos = (n) => ({ x: 348 + n.col * 196, y: 632 - n.row * 38 });
  for (let row = 0; row <= 11; row++) {
    const y = 634 - row * 38;
    text(ctx, row === 11 ? 'END' : `${row + 1}`, 268, y, 12, 'rgba(143,182,196,0.75)', 'center', 700, 0.6);
    ctx.strokeStyle = 'rgba(120,180,200,0.12)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(288, y); ctx.lineTo(1016, y); ctx.stroke();
  }
  shadowText(ctx, 'START ▼', 348, 662, 12.5, '#7df0dc', 'center', 700, 1.2);
  for (const n of r.map.nodes) for (const mId of n.next) {
    const a = pos(n), c = pos(r.map.nodes[mId]);
    ctx.save();
    if (n.done) { ctx.shadowColor = 'rgba(242,181,68,0.85)'; ctx.shadowBlur = 8; }
    ctx.strokeStyle = n.done ? 'rgba(255,214,130,0.95)' : 'rgba(150,200,215,0.42)';
    ctx.lineWidth = n.done ? 4.6 : 3.4;
    ctx.setLineDash([7, 7]);
    ctx.beginPath(); ctx.moveTo(a.x, a.y);
    ctx.quadraticCurveTo((a.x + c.x) / 2, (a.y + c.y) / 2 - 7, c.x, c.y);
    ctx.stroke(); ctx.restore();
  }
  const open = choices(r);
  for (const n of r.map.nodes) {
    const { x, y } = pos(n);
    const isOpen = open.includes(n.id);
    const rad = n.kind === 'boss' ? 46 : 27;
    const kindColor = NODE_COLORS[n.kind] || '#5cc8e6';
    if (n.kind === 'boss' || isOpen) {
      const halo = ctx.createRadialGradient(x, y, 4, x, y, rad * 2.8);
      halo.addColorStop(0, n.kind === 'boss' ? 'rgba(255,84,112,0.5)' : 'rgba(255,214,130,0.45)');
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(x, y, rad * 2.8, 0, 7); ctx.fill();
    }
    ctx.save();
    if (isOpen || n.kind === 'boss') { ctx.shadowColor = n.kind === 'boss' ? 'rgba(255,84,112,0.9)' : 'rgba(255,214,130,0.9)'; ctx.shadowBlur = 16; }
    ctx.beginPath(); ctx.arc(x, y, rad + (isOpen ? Math.sin(t / 260) * 2.4 : 0), 0, 7);
    const ng = ctx.createRadialGradient(x - 6, y - 7, 3, x, y, rad + 5);
    ng.addColorStop(0, n.done ? '#f0d07a' : isOpen ? '#3fc6d8' : '#2a6b96');
    ng.addColorStop(1, n.done ? '#8a6a1e' : isOpen ? '#0d4a63' : '#0a2c48');
    ctx.fillStyle = ng; ctx.fill(); ctx.restore();
    ctx.lineWidth = isOpen ? 4 : 2.2;
    ctx.strokeStyle = n.kind === 'boss' ? '#ff8fa3' : isOpen ? '#ffd982' : kindColor; ctx.stroke();
    if (n.kind === 'boss') sprite(ctx, 'leviathan', x, y - 16, 248, 116);
    else shadowText(ctx, NODE_INFO[n.kind].icon, x, y + 1, 26, n.done ? '#fff3d0' : kindColor);
    if (n.kind === 'boss') shadowText(ctx, 'THE LEVIATHAN', x, y - 58, 17, '#ff9fb2', 'center', 700, 1.6);
    if (r.at === n.id) shadowText(ctx, '▼ you', x, y - rad - 14, 14.5, '#7df0dc');
    if (isOpen) regions.push({ x: x - rad - 8, y: y - rad - 8, w: (rad + 8) * 2, h: (rad + 8) * 2, action: 'node', data: n.id });
  }
  ctx.save(); ctx.globalAlpha = 0.55; sprite(ctx, 'jelly', 1150, 250, 150, 186); ctx.restore();
  // The Scribe waits at the road's edge, fully in frame.
  groundGlow(ctx, 112, 640, 88, 'rgba(255,205,110,0.3)');
  ctx.save(); ctx.shadowColor = 'rgba(255,205,110,0.4)'; ctx.shadowBlur = 20;
  sprite(ctx, 'hero', 112, 492, 205, 304); ctx.restore();
  ctx.fillStyle = 'rgba(2,11,22,0.94)'; ctx.fillRect(0, 684, VIEW.w, 36);
  ctx.strokeStyle = 'rgba(242,181,68,0.55)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(0, 684); ctx.lineTo(VIEW.w, 684); ctx.stroke();
  text(ctx, Object.entries(NODE_INFO).map(([k, v]) => `${v.icon} ${v.label}`).join('      '), 640, 703, 18, '#cfe8ee', 'center', 700, 0.4);
  return regions;
}

// --- reward / rest / shop / event ------------------------------------------
export function drawRewardScreen(ctx, r, ui, t) {
  const regions = [];
  drawTopBar(ctx, r, regions);
  ctx.save(); ctx.shadowColor = 'rgba(242,181,68,0.9)'; ctx.shadowBlur = 20;
  text(ctx, '✦ VICTORY — CHOOSE A CARD ✦', 640, 92, 42, '#ffe9b8', 'center', 700, 1.6); ctx.restore();
  for (let i = 0; i < 26; i++) {
    const mx = (i * 211) % VIEW.w, my = 140 + ((i * 89 + t / 14) % 480);
    ctx.fillStyle = i % 3 ? 'rgba(255,215,130,0.65)' : 'rgba(140,255,235,0.6)';
    ctx.beginPath(); ctx.arc(mx, my, 2.2, 0, 7); ctx.fill();
  }
  let sub = `+${r.reward.gold} gold`;
  if (r.reward.relic) sub += ` · Relic: ${RELICS[r.reward.relic].icon} ${RELICS[r.reward.relic].name} — ${RELICS[r.reward.relic].text}`;
  rr(ctx, 310, 116, 660, 34, 17); ctx.fillStyle = 'rgba(3,18,32,0.88)'; ctx.fill();
  ctx.lineWidth = 1.4; ctx.strokeStyle = 'rgba(242,181,68,0.65)'; ctx.stroke();
  text(ctx, sub, 640, 134, 17.5, P.foam);
  shadowText(ctx, 'Your deck is your character: take the card your run is missing, or skip to stay lean.', 640, 166, 15, '#cfe8ee', 'center', 400);
  panel(ctx, 168, 186, 944, 378);
  // Sunburst rays behind the spoils: victory you can feel.
  ctx.save(); ctx.translate(640, 392); ctx.rotate(t / 24000);
  for (let i = 0; i < 24; i++) {
    ctx.rotate(Math.PI / 12);
    const rg = ctx.createLinearGradient(0, 0, 560, 0);
    rg.addColorStop(0, 'rgba(255,214,130,0.16)'); rg.addColorStop(1, 'rgba(255,214,130,0)');
    ctx.fillStyle = rg; ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(560, -26); ctx.lineTo(560, 26); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  r.reward.cards.forEach((id, i) => {
    const centre = i === 1;
    const w = centre ? 240 : 216;
    const x = 640 + (i - 1) * 296 - w / 2, y = centre ? 196 : 222;
    const lift = ui.hover === i ? 12 : 0;
    groundGlow(ctx, x + w / 2, y + w * 1.4 + 8, 132, 'rgba(255,205,110,0.4)');
    drawCard(ctx, { id, up: false }, x, y - lift, w, { glow: true, angle: (i - 1) * 0.03 });
    regions.push({ x, y: y - lift, w, h: w * 1.4, action: 'rewardCard', data: id });
  });
  button(ctx, regions, 535, 588, 210, 60, 'Skip card', 'rewardSkip', null, { color: '#143f61', color2: '#092a42' });
  return regions;
}
function deckGrid(ctx, r, regions, action, filter) {
  const cards = r.deck.map((c, i) => ({ c, i })).filter(({ c }) => !filter || filter(c));
  cards.slice(0, 24).forEach(({ c, i }, k) => {
    const x = 120 + (k % 8) * 132, y = 300 + Math.floor(k / 8) * 128;
    drawCard(ctx, c, x, y, 84);
    regions.push({ x, y, w: 84, h: 118, action, data: i });
  });
}
export function drawRestScreen(ctx, r, ui) {
  const regions = [];
  drawTopBar(ctx, r, regions);
  ctx.save(); ctx.shadowColor = 'rgba(242,181,68,0.9)'; ctx.shadowBlur = 20;
  text(ctx, '☾ A QUIET REEF', 640, 108, 36, '#ffe9b8'); ctx.restore();
  sprite(ctx, 'turtle', 640, 470, 560, 330);
  if (ui.restMode === 'upgrade') {
    shadowText(ctx, 'Choose a card to upgrade forever:', 640, 156, 20, P.foam);
    deckGrid(ctx, r, regions, 'upgradeCard', (c) => !c.up);
  } else {
    panel(ctx, 330, 172, 620, 246);
    wrap(ctx, 'Bioluminescent coral, warm currents, no teeth. Rest, or sharpen a page of your deck.', 640, 220, 540, 18.5, P.foam);
    button(ctx, regions, 405, 282, 470, 60, `♥ Rest — heal ${Math.floor(r.maxHp * 0.3)} HP`, 'restHeal', null, { color: '#177a5c', color2: '#0a4a3a', stroke: '#7df0c8' });
    button(ctx, regions, 405, 356, 470, 60, '✎ Upgrade a card', 'restUpgrade', null, { color: '#4a3686', color2: '#2a1c52', stroke: '#c4a6ff' });
  }
  return regions;
}
export function drawShopScreen(ctx, r, ui) {
  const regions = [];
  drawTopBar(ctx, r, regions);
  ctx.save(); ctx.shadowColor = 'rgba(242,181,68,0.9)'; ctx.shadowBlur = 20;
  text(ctx, '◉ THE BUBBLE MARKET', 640, 98, 36, '#ffe9b8'); ctx.restore();
  if (ui.shopMode === 'remove') {
    shadowText(ctx, `Choose a card to remove for ${r.shop.removePrice} gold:`, 640, 148, 20, P.foam);
    deckGrid(ctx, r, regions, 'removeCard');
    button(ctx, regions, 540, 640, 200, 48, 'Back', 'shopBack', null, { color: '#17456e', color2: '#0a2c44' });
    return regions;
  }
  r.shop.cards.forEach((item, i) => {
    const x = 242 + i * 228, y = 152;
    drawCard(ctx, { id: item.id, up: false }, x, y, 178, { dim: item.sold || r.gold < item.price });
    shadowText(ctx, item.sold ? 'SOLD' : `◉ ${item.price} gold`, x + 89, y + 272, 20, item.sold ? P.dim : P.gold);
    if (!item.sold) regions.push({ x, y, w: 178, h: 250, action: 'buyCard', data: i });
  });
  button(ctx, regions, 242, 486, 312, 58,
    r.shop.relicSold ? 'Relic SOLD' : `Relic (random) — ◉ ${r.shop.relicPrice}`, 'buyRelic', null,
    { color: '#4a3686', color2: '#2a1c52', stroke: '#c4a6ff', size: 18.5 });
  button(ctx, regions, 580, 486, 312, 58, `Remove a card — ◉ ${r.shop.removePrice}`, 'shopRemove', null, { size: 18.5 });
  button(ctx, regions, 540, 576, 200, 56, 'Leave shop', 'leaveRoom', null, { color: '#17456e', color2: '#0a2c44' });
  return regions;
}
export function drawEventScreen(ctx, r) {
  const regions = [];
  drawTopBar(ctx, r, regions);
  sprite(ctx, 'siren', 1080, 400, 330, 470);
  panel(ctx, 240, 126, 720, 452);
  shadowText(ctx, `?  ${r.event.title}`, 600, 188, 31, '#ffe9b8');
  wrap(ctx, r.event.text, 600, 246, 620, 19.5, P.foam);
  if (r.eventResult) {
    wrap(ctx, r.eventResult, 600, 344, 620, 20.5, '#7df0dc');
    button(ctx, regions, 500, 456, 200, 58, 'Swim on', 'leaveRoom');
  } else {
    r.event.choices.forEach((c, i) => {
      button(ctx, regions, 350, 322 + i * 78, 500, 62, c.label, 'eventChoice', i, { size: 17.5 });
    });
  }
  return regions;
}

// --- title / end / deck ------------------------------------------------------
export function drawTitleScreen(ctx, r, seed) {
  const regions = [];
  ctx.fillStyle = 'rgba(2,10,20,0.46)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.save(); ctx.shadowColor = 'rgba(255,84,112,0.5)'; ctx.shadowBlur = 44;
  sprite(ctx, 'leviathan', 972, 238, 640, 308); ctx.restore();
  ctx.save(); ctx.shadowColor = 'rgba(255,205,110,0.6)'; ctx.shadowBlur = 40;
  sprite(ctx, 'hero', 196, 452, 360, 540); ctx.restore();
  shadowText(ctx, '♆', 640, 74, 42, P.gold);
  ctx.save(); ctx.shadowColor = 'rgba(242,181,68,0.95)'; ctx.shadowBlur = 20;
  text(ctx, 'INKBOUND', 640, 152, 100, '#ffe9b8', 'center', 700, 3); ctx.restore();
  ctx.save(); ctx.shadowColor = 'rgba(79,227,200,0.95)'; ctx.shadowBlur = 20;
  text(ctx, 'A B Y S S', 640, 238, 72, '#8ff5e2'); ctx.restore();
  shadowText(ctx, 'A roguelike deckbuilder: your deck is your character, and the deep is reading over your shoulder.', 640, 296, 18.5, P.foam, 'center', 400);
  panel(ctx, 356, 336, 600, 200);
  const lines = [
    '🂠  Hand of 5 cards · 3 Energy each turn · deck, discard & exhaust always shown',
    '⚔  Enemies telegraph intents — plan around the hit before it lands',
    '♆  Branching map of rooms: battles, elites, rests, shops, events, the Leviathan',
    '✎  Draft cards and relics, upgrade at rests, one death ends the run',
  ];
  lines.forEach((l, i) => text(ctx, l, 656, 382 + i * 40, 16.5, P.foam, 'center', 400));
  button(ctx, regions, 496, 568, 320, 70, '▶  Begin the descent', 'start', null,
    { size: 25, color: '#177a5c', color2: '#0a4a3a', stroke: '#7df0c8' });
  shadowText(ctx, `Seed ${seed} · keyboard 1–5 + Space, or mouse · ?seed=N for a new run`, 640, 682, 14.5, '#cfe8ee', 'center', 400);
  return regions;
}
export function drawEndScreen(ctx, r, won) {
  const regions = [];
  drawTopBar(ctx, r, regions);
  ctx.fillStyle = 'rgba(2,10,20,0.4)'; ctx.fillRect(0, 54, VIEW.w, VIEW.h - 54);
  sprite(ctx, won ? 'hero' : 'leviathan', 640, 300, won ? 300 : 720, won ? 430 : 350);
  ctx.save(); ctx.shadowColor = won ? 'rgba(242,181,68,0.95)' : 'rgba(255,84,112,0.95)'; ctx.shadowBlur = 26;
  text(ctx, won ? '♆ THE LEVIATHAN IS WRITTEN' : 'THE INK CLAIMS YOU', 640, 150, 48, won ? '#ffe9b8' : '#ffb3c0');
  ctx.restore();
  panel(ctx, 390, 452, 500, 158);
  const stats = [
    `Rooms cleared: ${r.roomsCleared} / 12 · Enemies defeated: ${r.kills}`,
    `Deck size: ${r.deck.length} cards · Relics: ${r.relics.length}`,
    `Gold held: ${r.gold} · HP: ${Math.max(0, r.hp)}/${r.maxHp}`,
  ];
  stats.forEach((s, i) => text(ctx, s, 640, 496 + i * 38, 19, P.foam));
  button(ctx, regions, 490, 632, 300, 62, '↻  New run (R)', 'restart', null,
    { size: 22, color: '#177a5c', color2: '#0a4a3a', stroke: '#7df0c8' });
  return regions;
}
export function drawDeckOverlay(ctx, r) {
  const regions = [];
  ctx.fillStyle = 'rgba(2,10,18,0.9)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.save(); ctx.shadowColor = 'rgba(242,181,68,0.9)'; ctx.shadowBlur = 18;
  text(ctx, `YOUR DECK — ${r.deck.length} cards`, 640, 62, 32, '#ffe9b8'); ctx.restore();
  const sorted = r.deck.slice().sort((a, b) => cardDef(a).cost - cardDef(b).cost || a.id.localeCompare(b.id));
  sorted.slice(0, 28).forEach((c, k) => {
    drawCard(ctx, c, 90 + (k % 9) * 124, 108 + Math.floor(k / 9) * 152, 94);
  });
  button(ctx, regions, 540, 642, 200, 54, 'Close (Esc)', 'closeDeck', null, { color: '#17456e', color2: '#0a2c44' });
  return regions;
}
export function drawFloaters(ctx, floaters, now) {
  for (const f of floaters) {
    const age = (now - f.at) / 1100;
    if (age > 1) continue;
    ctx.save(); ctx.globalAlpha = 1 - age;
    const color = f.kind === 'hurt' ? '#ff8fa3' : f.kind === 'block' ? '#7fd4ff' : f.kind === 'ink' ? '#b6ff7a' : '#ffd166';
    shadowText(ctx, f.text, f.x, f.y - age * 64, 32, color);
    ctx.restore();
  }
}
