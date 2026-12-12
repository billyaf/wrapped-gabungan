// Mesin rekap: dari daftar pesanan jadi angka-angka untuk kartu.

/** UMP DKI Jakarta 2026, ditetapkan Gubernur DKI pada 24 Desember 2025. */
export const DEFAULT_UMR = 5729876;
export const DEFAULT_UMR_LABEL = 'UMR Jakarta 2026';
/** Upah sejam = upah sebulan / 173 (Kepmenakertrans No. 102/2004). */
export const HOURS_PER_MONTH = 173;
export const HOURS_PER_DAY = 8;

const MONTH_NAMES = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli',
  'Agustus', 'September', 'Oktober', 'November', 'Desember'];

/**
 * @param {Array} orders daftar pesanan
 * @param {{umr?: number, quick?: {shopee?: number, tiktok?: number, lainnya?: number}, year?: number}} opts
 */
export function buildRecap(orders, opts = {}) {
  const umr = opts.umr > 0 ? opts.umr : DEFAULT_UMR;
  const year = opts.year || null;
  const list = (orders || []).filter((o) => o && o.total > 0)
    .filter((o) => !year || !o.date || o.date.startsWith(String(year)));

  const byPlatform = { shopee: 0, tiktok: 0, lainnya: 0 };
  const countByPlatform = { shopee: 0, tiktok: 0, lainnya: 0 };
  for (const o of list) {
    const p = byPlatform[o.platform] !== undefined ? o.platform : 'lainnya';
    byPlatform[p] += o.total;
    countByPlatform[p] += 1;
  }
  // Total cepat (diketik) menggantikan total pesanan untuk platform itu.
  const quick = opts.quick || {};
  for (const p of Object.keys(byPlatform)) {
    if (quick[p] > 0) { byPlatform[p] = quick[p]; }
  }

  const total = byPlatform.shopee + byPlatform.tiktok + byPlatform.lainnya;
  const orderCount = list.length;
  const hourly = umr / HOURS_PER_MONTH;
  const workHours = hourly > 0 ? total / hourly : 0;

  const shopCounts = new Map();
  for (const o of list) {
    if (!o.shop) continue;
    const k = o.shop.trim();
    const cur = shopCounts.get(k) || { name: k, count: 0, total: 0 };
    cur.count += 1; cur.total += o.total;
    shopCounts.set(k, cur);
  }
  const topShop = [...shopCounts.values()].sort((a, b) => b.count - a.count || b.total - a.total)[0] || null;

  const biggest = list.reduce((m, o) => (!m || o.total > m.total ? o : m), null);

  const monthTotals = new Array(12).fill(0);
  let dated = 0;
  for (const o of list) {
    if (!o.date) continue;
    dated++;
    monthTotals[Number(o.date.slice(5, 7)) - 1] += o.total;
  }
  let topMonth = null;
  if (dated) {
    const i = monthTotals.indexOf(Math.max(...monthTotals));
    topMonth = { index: i, name: MONTH_NAMES[i], total: monthTotals[i] };
  }

  const recap = {
    total,
    byPlatform,
    countByPlatform,
    orderCount,
    avgOrder: orderCount ? Math.round(list.reduce((s, o) => s + o.total, 0) / orderCount) : 0,
    topShop,
    biggest,
    topMonth,
    monthTotals: dated ? monthTotals : null,
    umr,
    workHours,
    workDays: workHours / HOURS_PER_DAY,
    salaryMonths: umr > 0 ? total / umr : 0,
  };
  recap.persona = persona(recap);
  return recap;
}

/** Label "tipe pembeli" yang lucu untuk kartu. */
export function persona(r) {
  const { total, orderCount, avgOrder, topShop, byPlatform } = r;
  if (!total) return { title: 'Dompet Masih Utuh', line: 'Belum ada belanja yang tercatat.' };
  const platforms = Object.values(byPlatform).filter((v) => v > 0);
  const share = platforms.length > 1 ? Math.min(...platforms) / Math.max(...platforms) : 0;
  if (topShop && orderCount >= 5 && topShop.count / orderCount >= 0.3) {
    return { title: 'Loyalis Satu Toko', line: `Toko ${topShop.name} wajib kirim parsel lebaran.` };
  }
  if (orderCount >= 40 && avgOrder < 75000) {
    return { title: 'Pemburu Diskon Receh', line: 'Gratis ongkir adalah gaya hidup.' };
  }
  if (orderCount > 0 && orderCount <= 12 && avgOrder >= 500000) {
    return { title: 'Sultan Sekali Checkout', line: 'Jarang belanja, sekali belanja bikin kaget.' };
  }
  if (share >= 0.5) {
    return { title: 'Penjelajah Dua Dunia', line: 'Bandingkan harga dulu, checkout kemudian.' };
  }
  if (r.salaryMonths >= 2) {
    return { title: 'Penggerak Ekonomi Nasional', line: 'Kurir sudah hafal alamat rumahmu.' };
  }
  return { title: 'Pembeli Santai', line: 'Belanja secukupnya, masih aman.' };
}

export function formatRupiah(n) {
  return 'Rp' + Math.round(n || 0).toLocaleString('id-ID');
}

/** "Rp12,3 jt" untuk angka besar di kartu. */
export function formatShort(n) {
  const v = Math.round(n || 0);
  if (v >= 1e9) return 'Rp' + (v / 1e9).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' M';
  if (v >= 1e6) return 'Rp' + (v / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' jt';
  if (v >= 1e3) return 'Rp' + (v / 1e3).toLocaleString('id-ID', { maximumFractionDigits: 0 }) + ' rb';
  return formatRupiah(v);
}

export function formatNumber(n, digits = 0) {
  return (n || 0).toLocaleString('id-ID', { maximumFractionDigits: digits, minimumFractionDigits: 0 });
}
