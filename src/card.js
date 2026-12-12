// Kartu share 1080x1920 bergaya resi paket yang ditempel di kardus.
// Cetakan resi hitam putih seperti printer thermal, ditambah satu stempel merah.
import { formatRupiah, formatShort, formatNumber } from './recap.js';

export const CARD_W = 1080;
export const CARD_H = 1920;

const INK = '#000000';
const PAPER = '#FFFFFF';
const KRAFT = '#C4955F';
const STAMP = '#C8102E';
const COND = '"Barlow Condensed", "Arial Narrow", "Roboto Condensed", sans-serif';
const TEXT = 'Barlow, "Helvetica Neue", Arial, sans-serif';
const cf = (w, s) => `${w} ${s}px ${COND}`;
const tf = (w, s) => `${w} ${s}px ${TEXT}`;

/** Font yang dipakai kartu, untuk dimuat dulu sebelum menggambar. */
export const CARD_FONTS = [cf(900, 100), cf(800, 100), cf(600, 100), tf(400, 40), tf(500, 40), tf(700, 40)];

function makeCanvas(w, h) {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/**
 * @param {HTMLCanvasElement} canvas
 * @param {object} r hasil buildRecap
 * @param {{year?: number|string, umrLabel?: string, name?: string, makeCanvas?: Function}} o
 */
export function drawCard(canvas, r, o = {}) {
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const g = canvas.getContext('2d');
  const mk = o.makeCanvas || makeCanvas;
  g.textBaseline = 'alphabetic';

  kraft(g);

  // Resi sedikit miring, seperti ditempel tangan.
  const L = { x: 72, y: 168, w: 936, h: 1592 };
  g.save();
  g.translate(CARD_W / 2, L.y + L.h / 2);
  g.rotate(-0.008);
  g.translate(-CARD_W / 2, -(L.y + L.h / 2));
  g.shadowColor = 'rgba(70, 40, 10, 0.38)';
  g.shadowBlur = 34;
  g.shadowOffsetY = 14;
  g.fillStyle = PAPER;
  g.fillRect(L.x, L.y, L.w, L.h);
  g.shadowColor = 'transparent';
  label(g, r, o, L);
  stamp(g, mk, r, L.x + L.w - 280, L.y + L.h - 40 - 152);
  g.restore();

  tape(g, 300, 120, 520, 104, -0.05);
  tape(g, 740, 1716, 300, 88, 0.09);

  g.fillStyle = '#3A240E';
  g.font = tf(500, 28);
  g.fillText('Dibuat dengan Wrapped Gabungan. Dihitung di HP sendiri, tanpa server.', 84, CARD_H - 70);
  return canvas;
}

function label(g, r, o, L) {
  const pad = 40;
  const x = L.x + pad;
  const w = L.w - pad * 2;
  let y = L.y + pad;
  g.strokeStyle = INK;
  g.lineWidth = 6;
  g.strokeRect(x, y, w, L.h - pad * 2);
  const inner = 30;
  const rule = (yy) => { g.fillStyle = INK; g.fillRect(x, yy, w, 4); };

  // Kepala resi: nama layanan dan blok tahun terbalik
  const hH = 150;
  g.fillStyle = INK;
  g.font = cf(900, 88);
  g.fillText('Paket tahunan', x + inner, y + 90);
  g.font = tf(500, 28);
  g.fillText('Resi belanja online gabungan', x + inner, y + 128);
  const bw = 230;
  g.fillRect(x + w - bw, y, bw, hH);
  g.fillStyle = PAPER;
  const yr = String(o.year || 'Semua');
  g.font = fit(g, yr, cf, 900, 96, bw - 40);
  g.textAlign = 'center';
  g.fillText(yr, x + w - bw / 2, y + 108);
  g.textAlign = 'left';
  y += hH;
  rule(y);

  // Dari / Untuk
  const half = w / 2;
  const fromH = 128;
  g.fillRect(x + half - 2, y, 4, fromH);
  cell(g, x + inner, y, 'Dari', 'Shopee + TikTok Shop', w / 2 - inner * 2);
  cell(g, x + half + inner, y, 'Untuk', o.name ? `Dompet ${o.name}` : 'Dompetku sendiri', w / 2 - inner * 2);
  y += fromH;
  rule(y);

  // Nilai isi paket
  const tH = 262;
  small(g, 'Nilai isi paket', x + inner, y + 52);
  const total = formatRupiah(r.total);
  g.fillStyle = INK;
  g.font = fit(g, total, cf, 900, 200, w - inner * 2);
  g.fillText(total, x + inner - 4, y + 216);
  y += tH;
  rule(y);

  // Berat paket = jam kerja UMR
  const wH = 228;
  const leftW = w * 0.6;
  g.fillRect(x + leftW - 2, y, 4, wH);
  small(g, 'Berat paket', x + inner, y + 52);
  const hrs = formatNumber(r.workHours);
  g.font = fit(g, hrs, cf, 900, 140, leftW * 0.55);
  g.fillText(hrs, x + inner - 2, y + 184);
  const hw = g.measureText(hrs).width;
  g.font = cf(800, 54);
  g.fillText('jam kerja', x + inner + hw + 16, y + 184);
  small(g, 'Setara', x + leftW + inner, y + 52);
  g.font = cf(800, 70);
  g.fillText(`${formatNumber(r.workDays, 1)} hari`, x + leftW + inner, y + 130);
  const umrLabel = o.umrLabel || 'UMR';
  const ul = wrap(g, umrLabel, tf, 500, 28, w - leftW - inner * 2, 18);
  g.font = tf(500, ul.size);
  ul.lines.forEach((ln, i) => g.fillText(ln, x + leftW + inner, y + (ul.lines.length > 1 ? 168 : 180) + i * ul.size * 1.15));
  y += wH;
  rule(y);

  // Isi paket: batang per platform (hitam polos dan arsir, karena resi itu monokrom)
  const iH = 206;
  small(g, 'Isi paket', x + inner, y + 52);
  const tot = r.total || 1;
  const barX = x + inner + 200;
  const barW = w - inner * 2 - 200 - 230;
  platformRow(g, 'Shopee', r.byPlatform.shopee, tot, x + inner, barX, barW, y + 106, false, x + w - inner);
  platformRow(g, 'TikTok Shop', r.byPlatform.tiktok, tot, x + inner, barX, barW, y + 170, true, x + w - inner);
  y += iH;
  rule(y);

  // Tiga angka kecil
  const sH = 148;
  const main = r.byPlatform.shopee >= r.byPlatform.tiktok ? 'Shopee' : 'TikTok Shop';
  const stats = r.orderCount ? [
    ['Pesanan', formatNumber(r.orderCount)],
    ['Per pesanan', formatShort(r.avgOrder)],
    r.topMonth ? ['Paling boros', r.topMonth.name] : ['Gaji UMR', `${formatNumber(r.salaryMonths, 1)} bln`],
  ] : [
    ['Gaji UMR', `${formatNumber(r.salaryMonths, 1)} bln`],
    ['Per bulan', formatShort(r.total / 12)],
    ['Per hari', formatShort(r.total / 365)],
  ];
  const cw = w / 3;
  stats.forEach(([k, v], i) => {
    const cx = x + i * cw;
    g.fillStyle = INK;
    if (i) g.fillRect(cx - 2, y, 4, sH);
    small(g, k, cx + inner, y + 48);
    g.font = fit(g, v, cf, 800, 66, cw - inner * 2);
    g.fillText(v, cx + inner, y + 118);
  });
  y += sH;
  rule(y);

  // Toko langganan atau platform utama
  const shopH = 86;
  const shopLine = r.topShop
    ? `Toko langganan: ${r.topShop.name} (${r.topShop.count}x)`
    : `Paling sering di: ${r.total ? main : '-'}`;
  g.font = fit(g, shopLine, tf, 700, 34, w - inner * 2);
  g.fillText(shopLine, x + inner, y + 57);
  y += shopH;
  rule(y);

  // Barcode hiasan dari angka total
  barcode(g, x + inner, y + 52, 340, 150, r.total);
  g.font = cf(600, 32);
  g.fillText(code(r.total, o.year), x + inner, y + 244);
}

function cell(g, x, y, k, v, maxW) {
  small(g, k, x, y + 46);
  g.font = fit(g, v, cf, 800, 50, maxW);
  g.fillText(v, x, y + 102);
}

function small(g, text, x, y) {
  g.fillStyle = INK;
  g.font = tf(500, 28);
  g.fillText(text, x, y);
}

function platformRow(g, name, value, total, lx, bx, bw, y, hatch, rightX) {
  g.fillStyle = INK;
  g.font = cf(800, 40);
  g.fillText(name, lx, y);
  const pct = total ? value / total : 0;
  const w = Math.max(value ? 6 : 0, Math.round(bw * pct));
  const top = y - 34;
  g.lineWidth = 3;
  g.strokeStyle = INK;
  g.strokeRect(bx, top, bw, 38);
  if (w) {
    if (hatch) {
      g.save();
      g.beginPath();
      g.rect(bx, top, w, 38);
      g.clip();
      g.lineWidth = 6;
      for (let i = -40; i < w + 40; i += 14) {
        g.beginPath();
        g.moveTo(bx + i, top + 40);
        g.lineTo(bx + i + 40, top - 2);
        g.stroke();
      }
      g.restore();
    } else {
      g.fillRect(bx, top, w, 38);
    }
  }
  const txt = `${formatShort(value)}  ${Math.round(pct * 100)}%`;
  g.font = cf(800, 40);
  g.textAlign = 'right';
  g.fillText(txt, rightX, y);
  g.textAlign = 'left';
}

function barcode(g, x, y, w, h, seedNum) {
  let s = (Math.round(seedNum) % 2147483647) || 12345;
  const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647;
  g.fillStyle = INK;
  let cx = x;
  while (cx < x + w - 8) {
    const bar = 2 + Math.floor(rnd() * 4) * 2;
    const gap = 2 + Math.floor(rnd() * 3) * 2;
    g.fillRect(cx, y, bar, h);
    cx += bar + gap;
  }
}

function code(total, year) {
  const digits = String(Math.round(total)).padStart(10, '0');
  const yy = String(year || '').slice(-2);
  return `WG${/^\d\d$/.test(yy) ? yy : '00'} ${digits.slice(0, 4)} ${digits.slice(4, 8)} ${digits.slice(8)}`;
}

function stamp(g, mk, r, cx, cy) {
  const W = 440;
  const H = 230;
  const c = mk(W + 40, H + 40);
  const s = c.getContext('2d');
  s.translate(20, 20);
  s.strokeStyle = STAMP;
  s.fillStyle = STAMP;
  s.lineWidth = 9;
  roundRect(s, 0, 0, W, H, 24);
  s.stroke();
  s.lineWidth = 3;
  roundRect(s, 15, 15, W - 30, H - 30, 14);
  s.stroke();
  s.textAlign = 'center';
  s.font = tf(700, 24);
  s.fillText('Tipe pembeli', W / 2, 58);
  s.fillRect(W / 2 - 110, 72, 220, 3);
  const t = wrap(s, r.persona.title, cf, 900, 72, W - 60);
  s.font = cf(900, t.size);
  const top = 84;
  const room = H - 15 - top;
  const lh = t.size * 1.04;
  const block = lh * t.lines.length;
  t.lines.forEach((ln, i) => {
    s.fillText(ln, W / 2, top + (room - block) / 2 + lh * (i + 1) - t.size * 0.16);
  });
  // Tinta tidak rata: hapus bintik-bintik kecil secara acak (deterministik)
  s.globalCompositeOperation = 'destination-out';
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 650; i++) {
    s.globalAlpha = 0.35 + rnd() * 0.65;
    s.beginPath();
    s.arc(rnd() * W, rnd() * H, rnd() * 2 + 0.4, 0, Math.PI * 2);
    s.fill();
  }
  s.globalAlpha = 1;
  s.globalCompositeOperation = 'source-over';
  g.save();
  g.translate(cx, cy);
  g.rotate(-0.12);
  g.globalAlpha = 0.93;
  g.drawImage(c, -(W + 40) / 2, -(H + 40) / 2);
  g.restore();
}

function wrap(g, text, font, weight, size, maxW, min = 36) {
  for (let sz = size; sz >= min; sz -= 2) {
    g.font = font(weight, sz);
    if (g.measureText(text).width <= maxW) return { lines: [text], size: sz };
    if (sz > 60) continue;
    const words = text.split(' ');
    for (let i = 1; i < words.length; i++) {
      const a = words.slice(0, i).join(' ');
      const b = words.slice(i).join(' ');
      if (g.measureText(a).width <= maxW && g.measureText(b).width <= maxW) return { lines: [a, b], size: sz };
    }
  }
  return { lines: [text], size: min };
}

function kraft(g) {
  g.fillStyle = KRAFT;
  g.fillRect(0, 0, CARD_W, CARD_H);
  // Serat kardus: garis pendek gelap dan terang, deterministik
  let s = 11;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = rnd() < 0.6 ? 'rgba(110, 70, 30, 0.16)' : 'rgba(240, 205, 150, 0.18)';
    const len = 2 + rnd() * 9;
    g.fillRect(rnd() * CARD_W, rnd() * CARD_H, len, 1.6);
  }
  const v = g.createRadialGradient(CARD_W / 2, CARD_H / 2, CARD_H * 0.3, CARD_W / 2, CARD_H / 2, CARD_H * 0.75);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(70,40,10,0.28)');
  g.fillStyle = v;
  g.fillRect(0, 0, CARD_W, CARD_H);
}

function tape(g, x, y, w, h, angle) {
  g.save();
  g.translate(x + w / 2, y + h / 2);
  g.rotate(angle);
  g.fillStyle = 'rgba(226, 204, 158, 0.78)';
  g.fillRect(-w / 2, -h / 2, w, h);
  g.fillStyle = 'rgba(255, 255, 255, 0.22)';
  g.fillRect(-w / 2, -h / 2 + 8, w, 10);
  // Ujung lakban bergerigi
  g.fillStyle = 'rgba(226, 204, 158, 0.78)';
  for (const side of [-1, 1]) {
    for (let i = 0; i < h; i += 12) {
      g.beginPath();
      g.moveTo(side * w / 2, -h / 2 + i);
      g.lineTo(side * (w / 2 + 6), -h / 2 + i + 6);
      g.lineTo(side * w / 2, -h / 2 + i + 12);
      g.fill();
    }
  }
  g.restore();
}

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

/** Kecilkan ukuran huruf sampai teks muat di lebar maxW. */
function fit(g, text, font, weight, size, maxW) {
  let s = size;
  g.font = font(weight, s);
  while (s > 18 && g.measureText(text).width > maxW) {
    s -= 2;
    g.font = font(weight, s);
  }
  return g.font;
}

export function canvasToBlob(canvas) {
  return new Promise((res) => canvas.toBlob((b) => res(b), 'image/png'));
}
