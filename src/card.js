// Gambar kartu share 1080x1920 (rasio Story Instagram/TikTok) dengan Canvas.
import { formatRupiah, formatShort, formatNumber } from './recap.js';

export const CARD_W = 1080;
export const CARD_H = 1920;

const C = {
  bg: '#120D24',
  ink: '#FFFFFF',
  soft: 'rgba(255,255,255,0.72)',
  faint: 'rgba(255,255,255,0.14)',
  shopee: '#FF6A3D',
  tiktok: '#2CE6E0',
  pink: '#FF3D7F',
  lime: '#D7FF4A',
};
const FONT = '"Plus Jakarta Sans", system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';

const f = (w, s) => `${w} ${s}px ${FONT}`;

/**
 * @param {HTMLCanvasElement} canvas
 * @param {object} r hasil buildRecap
 * @param {{year?: number|string, umrLabel?: string, name?: string}} o
 */
export function drawCard(canvas, r, o = {}) {
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const g = canvas.getContext('2d');
  const X = 84;
  const W = CARD_W - X * 2;

  // Latar
  g.fillStyle = C.bg;
  g.fillRect(0, 0, CARD_W, CARD_H);
  blob(g, 980, 120, 520, 'rgba(255,106,61,0.55)');
  blob(g, 60, 900, 560, 'rgba(44,230,224,0.30)');
  blob(g, 1000, 1500, 520, 'rgba(255,61,127,0.35)');
  grain(g);

  // Kepala
  g.fillStyle = C.lime;
  g.font = f(800, 30);
  g.textBaseline = 'alphabetic';
  spaced(g, `WRAPPED GABUNGAN ${o.year || ''}`.trim(), X, 150, 4);
  g.fillStyle = C.soft;
  g.font = f(600, 34);
  g.fillText('Shopee + TikTok Shop', X, 200);

  // Total
  g.fillStyle = C.soft;
  g.font = f(600, 44);
  g.fillText(o.name ? `${o.name}, tahun ini kamu belanja` : 'Tahun ini aku belanja', X, 330);
  g.fillStyle = C.ink;
  g.font = fit(g, formatShort(r.total), 800, 190, W);
  g.fillText(formatShort(r.total), X - 6, 520);
  g.fillStyle = C.soft;
  g.font = f(500, 36);
  g.fillText(formatRupiah(r.total), X, 612);

  // Sorotan jam kerja
  const hy = 670;
  round(g, X, hy, W, 300, 44, C.lime);
  g.fillStyle = C.bg;
  g.font = f(700, 36);
  g.fillText('Itu setara', X + 48, hy + 78);
  const hours = `${formatNumber(r.workHours)} jam kerja`;
  g.font = fit(g, hours, 800, 104, W - 96);
  g.fillText(hours, X + 44, hy + 190);
  g.font = f(600, 34);
  const sub = `≈ ${formatNumber(r.workDays, 1)} hari kerja ${o.umrLabel || 'UMR'}`;
  g.font = fit(g, sub, 600, 34, W - 96);
  g.fillText(sub, X + 48, hy + 252);

  // Pembagian platform
  const py = 1040;
  g.fillStyle = C.ink;
  g.font = f(700, 38);
  g.fillText('Pembagiannya', X, py);
  const total = r.total || 1;
  const sw = Math.max(0, Math.round((r.byPlatform.shopee / total) * W));
  const tw = Math.max(0, Math.round((r.byPlatform.tiktok / total) * W));
  const lw = W - sw - tw;
  round(g, X, py + 30, W, 34, 17, C.faint);
  if (sw) round(g, X, py + 30, sw, 34, 17, C.shopee);
  if (tw) round(g, X + sw, py + 30, tw, 34, 17, C.tiktok);
  if (lw > 2 && r.byPlatform.lainnya) round(g, X + sw + tw, py + 30, lw, 34, 17, C.pink);
  legend(g, X, py + 120, C.shopee, 'Shopee', r.byPlatform.shopee, total);
  legend(g, X + W / 2 + 10, py + 120, C.tiktok, 'TikTok Shop', r.byPlatform.tiktok, total);

  // Statistik 2x2
  const sy = 1262;
  const cw = (W - 24) / 2;
  const ch = 160;
  const main = r.byPlatform.shopee >= r.byPlatform.tiktok ? 'Shopee' : 'TikTok Shop';
  // Tanpa daftar pesanan (hanya total yang diketik), tampilkan angka turunan dari total.
  const stats = r.orderCount ? [
    ['Pesanan', formatNumber(r.orderCount)],
    ['Rata-rata/pesanan', formatShort(r.avgOrder)],
    ['Bulan paling boros', r.topMonth ? r.topMonth.name : main],
    ['Toko favorit', r.topShop ? r.topShop.name : '–'],
  ] : [
    ['Setara gaji UMR', `${formatNumber(r.salaryMonths, 1)} bulan`],
    ['Rata-rata per hari', formatShort(r.total / 365)],
    ['Rata-rata per bulan', formatShort(r.total / 12)],
    ['Platform utama', r.total ? main : '–'],
  ];
  if (r.orderCount && !r.topMonth) stats[2] = ['Setara gaji UMR', `${formatNumber(r.salaryMonths, 1)} bulan`];
  stats.forEach(([label, value], i) => {
    const x = X + (i % 2) * (cw + 24);
    const y = sy + Math.floor(i / 2) * (ch + 24);
    round(g, x, y, cw, ch, 32, 'rgba(255,255,255,0.08)');
    g.fillStyle = C.soft;
    g.font = f(600, 28);
    g.fillText(label, x + 32, y + 58);
    g.fillStyle = C.ink;
    g.font = fit(g, value, 800, 54, cw - 64);
    g.fillText(value, x + 32, y + 128);
  });

  // Persona
  const ty = 1660;
  g.fillStyle = C.soft;
  g.font = f(600, 30);
  g.fillText('Tipe pembeli', X, ty);
  g.fillStyle = C.lime;
  g.font = fit(g, r.persona.title, 800, 66, W);
  g.fillText(r.persona.title, X, ty + 74);
  g.fillStyle = C.ink;
  g.font = fit(g, r.persona.line, 500, 32, W);
  g.fillText(r.persona.line, X, ty + 124);

  // Kaki
  g.fillStyle = 'rgba(255,255,255,0.5)';
  g.font = f(500, 24);
  g.fillText('Diolah di HP sendiri, data tidak dikirim ke mana pun · wrapped-gabungan', X, CARD_H - 56);
  return canvas;
}

function legend(g, x, y, color, label, value, total) {
  g.fillStyle = color;
  g.beginPath();
  g.arc(x + 12, y - 12, 12, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = C.soft;
  g.font = f(600, 30);
  g.fillText(label, x + 36, y);
  g.fillStyle = C.ink;
  g.font = f(800, 44);
  const pct = total ? Math.round((value / total) * 100) : 0;
  g.fillText(`${formatShort(value)} · ${pct}%`, x, y + 56);
}

function blob(g, x, y, r, color) {
  const grd = g.createRadialGradient(x, y, 0, x, y, r);
  grd.addColorStop(0, color);
  grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}

function grain(g) {
  // Bintik halus supaya latar tidak terlihat datar. Deterministik.
  let s = 7;
  g.fillStyle = 'rgba(255,255,255,0.035)';
  for (let i = 0; i < 2400; i++) {
    s = (s * 16807) % 2147483647;
    const x = s % CARD_W;
    s = (s * 16807) % 2147483647;
    const y = s % CARD_H;
    g.fillRect(x, y, 2, 2);
  }
}

function round(g, x, y, w, h, r, color) {
  g.fillStyle = color;
  g.beginPath();
  const rr = Math.min(r, h / 2, w / 2);
  g.moveTo(x + rr, y);
  g.arcTo(x + w, y, x + w, y + h, rr);
  g.arcTo(x + w, y + h, x, y + h, rr);
  g.arcTo(x, y + h, x, y, rr);
  g.arcTo(x, y, x + w, y, rr);
  g.closePath();
  g.fill();
}

function spaced(g, text, x, y, gap) {
  let cx = x;
  for (const ch of text) {
    g.fillText(ch, cx, y);
    cx += g.measureText(ch).width + gap;
  }
}

/** Kecilkan ukuran huruf sampai teks muat di lebar maxW. */
function fit(g, text, weight, size, maxW) {
  let s = size;
  g.font = f(weight, s);
  while (s > 18 && g.measureText(text).width > maxW) {
    s -= 2;
    g.font = f(weight, s);
  }
  return g.font;
}

export function canvasToBlob(canvas) {
  return new Promise((res) => canvas.toBlob((b) => res(b), 'image/png'));
}
