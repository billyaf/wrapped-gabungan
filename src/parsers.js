// Parser data belanja. Semua berjalan di perangkat pengguna, tanpa jaringan.
// Setiap parser mengembalikan array pesanan:
// { platform: 'shopee' | 'tiktok' | 'lainnya', date: 'YYYY-MM-DD' | null,
//   shop: string | null, product: string | null, total: number }

const MONTHS_ID = {
  jan: 1, januari: 1, feb: 2, februari: 2, mar: 3, maret: 3, apr: 4, april: 4,
  mei: 5, may: 5, jun: 6, juni: 6, jul: 7, juli: 7, agu: 8, agt: 8, agustus: 8,
  aug: 8, august: 8, sep: 9, sept: 9, september: 9, okt: 10, oct: 10, oktober: 10,
  october: 10, nov: 11, november: 11, des: 12, dec: 12, desember: 12, december: 12,
  january: 1, february: 2, march: 3, june: 6, july: 7,
};

/** Ubah teks harga gaya Indonesia ("Rp1.234.567", "1,234,567.00", "Rp 15rb") jadi angka. */
export function parseRupiah(input) {
  if (typeof input === 'number') return Number.isFinite(input) ? input : 0;
  if (input == null) return 0;
  let s = String(input).trim().toLowerCase().replace(/idr|rp\.?/g, '').replace(/\s/g, '');
  let mult = 1;
  if (/(rb|ribu|k)$/.test(s)) { mult = 1e3; s = s.replace(/(rb|ribu|k)$/, ''); }
  else if (/(jt|juta)$/.test(s)) { mult = 1e6; s = s.replace(/(jt|juta)$/, ''); }
  s = s.replace(/[^\d.,-]/g, '');
  if (!s) return 0;
  const lastDot = s.lastIndexOf('.');
  const lastComma = s.lastIndexOf(',');
  if (lastDot > -1 && lastComma > -1) {
    // Pemisah desimal adalah yang terakhir muncul.
    if (lastComma > lastDot) s = s.replace(/\./g, '').replace(',', '.');
    else s = s.replace(/,/g, '');
  } else if (lastComma > -1) {
    const dec = s.length - lastComma - 1;
    s = (dec === 3 || (s.match(/,/g) || []).length > 1) ? s.replace(/,/g, '') : s.replace(',', '.');
  } else if (lastDot > -1) {
    const dec = s.length - lastDot - 1;
    if (dec === 3 || (s.match(/\./g) || []).length > 1) s = s.replace(/\./g, '');
  }
  const n = parseFloat(s) * mult;
  return Number.isFinite(n) ? Math.round(n) : 0;
}

/** Ubah berbagai format tanggal jadi 'YYYY-MM-DD', atau null. */
export function parseDate(input) {
  if (input == null || input === '') return null;
  if (typeof input === 'number') {
    const ms = input < 1e12 ? input * 1000 : input; // detik atau milidetik
    const d = new Date(ms);
    return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
  }
  const s = String(input).trim();
  if (/^\d{10,13}$/.test(s)) return parseDate(Number(s));
  let m = s.match(/(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (m) return iso(+m[1], +m[2], +m[3]);
  m = s.match(/(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/);
  if (m) return iso(+m[3], +m[2], +m[1]); // format Indonesia: DD-MM-YYYY
  m = s.match(/(\d{1,2})\s+([A-Za-z]+)\.?\s+(\d{4})/);
  if (m && MONTHS_ID[m[2].toLowerCase()]) return iso(+m[3], MONTHS_ID[m[2].toLowerCase()], +m[1]);
  m = s.match(/([A-Za-z]+)\.?\s+(\d{1,2}),?\s+(\d{4})/);
  if (m && MONTHS_ID[m[1].toLowerCase()]) return iso(+m[3], MONTHS_ID[m[1].toLowerCase()], +m[2]);
  return null;
}

function iso(y, mo, d) {
  if (!(y > 1999 && y < 2100 && mo >= 1 && mo <= 12 && d >= 1 && d <= 31)) return null;
  return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

const CANCELLED = /(dibatalkan|batal|cancel(l)?ed|pengembalian dana selesai|refunded)/i;

/**
 * Teks yang disalin dari halaman "Pesanan Saya" Shopee (web atau aplikasi).
 * Setiap pesanan ditandai baris "Total Pesanan: Rp..." (web) atau
 * "Total N produk: Rp..." (aplikasi). Pesanan yang dibatalkan dilewati.
 */
export function parseShopeeText(text) {
  if (!text) return [];
  const re = /total\s*(?:pesanan|\d+\s*produk|pembayaran)\s*:?\s*(rp\s?[\d.,]+)/gi;
  const orders = [];
  let last = 0;
  let m;
  while ((m = re.exec(text))) {
    const block = text.slice(last, m.index);
    last = re.lastIndex;
    if (CANCELLED.test(block)) continue;
    const lines = block.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const shop = guessShopeeShop(lines);
    orders.push({
      platform: 'shopee',
      date: findDateInLines(lines),
      shop,
      product: guessShopeeProduct(lines, shop),
      total: parseRupiah(m[1]),
    });
  }
  return orders.filter((o) => o.total > 0);
}

const SHOPEE_NOISE = /^(chat|kunjungi toko|lihat toko|star\+?|star seller|mall|ori|pesanan selesai|selesai|dikirim|dikemas|belum bayar|sedang dikirim|beri penilaian|beli lagi|nilai|hubungi penjual|tampilkan|x\d+|variasi.*|rp.*|\d+|semua|pesanan saya|.*\|.*)$/i;

function guessShopeeShop(lines) {
  const i = lines.findIndex((l) => /^(chat|kunjungi toko|lihat toko)$/i.test(l));
  if (i > 0) return lines[i - 1];
  const first = lines.find((l) => !SHOPEE_NOISE.test(l) && l.length <= 40);
  return first || null;
}

function guessShopeeProduct(lines, shop) {
  const start = shop ? lines.indexOf(shop) + 1 : 0;
  const cand = lines.slice(start).filter((l) => !SHOPEE_NOISE.test(l) && l !== shop && l.length > 6);
  return cand.length ? cand[0].slice(0, 80) : null;
}

function findDateInLines(lines) {
  for (const l of lines) {
    const d = parseDate(l);
    if (d) return d;
  }
  return null;
}

/**
 * Arsip "Download your data" TikTok (JSON atau TXT).
 * Bentuk JSON asli belum pasti untuk semua negara, jadi parser ini
 * menelusuri seluruh objek dan mengambil yang tampak seperti pesanan.
 */
export function parseTikTokExport(content) {
  if (!content) return [];
  const text = typeof content === 'string' ? content : JSON.stringify(content);
  let json = null;
  if (typeof content === 'object') json = content;
  else {
    try { json = JSON.parse(text); } catch { json = null; }
  }
  if (json) return dedupe(collectOrderObjects(json).map(objToOrder).filter(Boolean));
  return parseKeyValueBlocks(text);
}

const KEY = {
  date: /(order.?date|create.?time|created|purchase.?date|tanggal|date|time)/i,
  total: /(total.?price|total.?amount|order.?total|grand.?total|total.?pembayaran|total|payment.?amount|amount|price|harga)/i,
  product: /(product.?name|item.?name|sku.?name|nama.?produk|product|item|title)/i,
  shop: /(shop.?name|seller.?name|store.?name|nama.?toko|shop|seller|store|toko)/i,
  status: /(order.?status|status)/i,
};

function looksLikeOrder(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return false;
  const keys = Object.keys(obj);
  const hasMoney = keys.some((k) => KEY.total.test(k) && !/count|quantity|qty/i.test(k));
  const hasOrderish = keys.some((k) => /order|product|item|shop|seller|pesanan/i.test(k));
  return hasMoney && hasOrderish;
}

function collectOrderObjects(node, out = [], depth = 0) {
  if (depth > 12 || node == null) return out;
  if (Array.isArray(node)) { node.forEach((n) => collectOrderObjects(n, out, depth + 1)); return out; }
  if (typeof node !== 'object') return out;
  if (looksLikeOrder(node)) { out.push(node); return out; }
  Object.values(node).forEach((v) => collectOrderObjects(v, out, depth + 1));
  return out;
}

function pick(obj, re, avoid) {
  // Utamakan kunci yang paling spesifik (urutan alternatif di regex).
  const keys = Object.keys(obj).filter((k) => re.test(k) && !(avoid && avoid.test(k)));
  if (!keys.length) return undefined;
  keys.sort((a, b) => score(b, re) - score(a, re));
  return obj[keys[0]];
}

function score(key, re) {
  const alts = re.source.replace(/^\(|\)$/g, '').split('|');
  const idx = alts.findIndex((a) => new RegExp(`^${a}$`, 'i').test(key) || new RegExp(a, 'i').test(key));
  return idx === -1 ? 0 : alts.length - idx;
}

function objToOrder(obj) {
  const status = pick(obj, KEY.status);
  if (status && CANCELLED.test(String(status))) return null;
  const totalRaw = pick(obj, KEY.total, /count|quantity|qty|unit/i);
  const total = parseRupiah(typeof totalRaw === 'object' ? JSON.stringify(totalRaw) : totalRaw);
  if (!total) return null;
  const prod = pick(obj, KEY.product, /id$|_id|number|count|quantity|price|url|image/i);
  const shop = pick(obj, KEY.shop, /id$|_id|url/i);
  return {
    platform: 'tiktok',
    date: parseDate(pick(obj, KEY.date, /update|delivery|ship/i)),
    shop: typeof shop === 'string' ? shop : null,
    product: typeof prod === 'string' ? prod.slice(0, 80) : null,
    total,
  };
}

/** Format TXT: blok "Kunci: nilai" yang dipisah baris kosong. */
function parseKeyValueBlocks(text) {
  const blocks = text.split(/\r?\n\s*\r?\n/);
  const out = [];
  for (const b of blocks) {
    const obj = {};
    for (const line of b.split(/\r?\n/)) {
      const m = line.match(/^\s*([^:]{2,40}):\s*(.+)$/);
      if (m) obj[m[1].trim()] = m[2].trim();
    }
    if (looksLikeOrder(obj)) {
      const o = objToOrder(obj);
      if (o) out.push(o);
    }
  }
  return dedupe(out);
}

function dedupe(orders) {
  const seen = new Set();
  return orders.filter((o) => {
    const k = [o.platform, o.date, o.shop, o.product, o.total].join('|');
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/** CSV umum: platform,tanggal,toko,produk,total (header boleh bahasa Indonesia/Inggris). */
export function parseCSV(text) {
  if (!text) return [];
  const rows = splitCSV(text.trim());
  if (rows.length < 2) return [];
  const head = rows[0].map((h) => h.trim().toLowerCase());
  const col = (re) => head.findIndex((h) => re.test(h));
  const ci = {
    platform: col(/platform|marketplace|sumber/),
    date: col(/tanggal|date|waktu/),
    shop: col(/toko|shop|seller|penjual/),
    product: col(/produk|product|barang|item/),
    total: col(/total|harga|price|jumlah|amount/),
  };
  if (ci.total === -1) return [];
  return rows.slice(1).map((r) => ({
    platform: normPlatform(ci.platform > -1 ? r[ci.platform] : ''),
    date: ci.date > -1 ? parseDate(r[ci.date]) : null,
    shop: ci.shop > -1 ? (r[ci.shop] || '').trim() || null : null,
    product: ci.product > -1 ? (r[ci.product] || '').trim() || null : null,
    total: parseRupiah(r[ci.total]),
  })).filter((o) => o.total > 0);
}

export function normPlatform(p) {
  const s = String(p || '').toLowerCase();
  if (s.includes('shopee')) return 'shopee';
  if (s.includes('tiktok') || s.includes('tik tok') || s.includes('tokopedia')) return 'tiktok';
  return 'lainnya';
}

function splitCSV(text) {
  const sep = (text.split('\n')[0].match(/;/g) || []).length > (text.split('\n')[0].match(/,/g) || []).length ? ';' : ',';
  const rows = [];
  let row = [];
  let cell = '';
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === sep) { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell.replace(/\r$/, '')); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  row.push(cell.replace(/\r$/, ''));
  rows.push(row);
  return rows.filter((r) => r.some((x) => x.trim() !== ''));
}
