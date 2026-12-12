// Penghubung antarmuka. Tidak ada fetch, tidak ada penyimpanan, tidak ada analitik.
import { parseShopeeText, parseTikTokExport, parseCSV, parseRupiah } from './parsers.js';
import { buildRecap, DEFAULT_UMR, DEFAULT_UMR_LABEL, formatRupiah, formatNumber } from './recap.js';
import { drawCard, canvasToBlob, CARD_FONTS } from './card.js';
import { readZipText } from './unzip.js';
import { SAMPLE_ORDERS } from './sample-data.js';

const $ = (id) => document.getElementById(id);
const NAMES = { shopee: 'Shopee', tiktok: 'TikTok Shop', lainnya: 'Lainnya' };

/** Setiap sumber data: { id, label, orders, sample? } */
const state = { sources: [], nextId: 1 };
const SAMPLE_LABEL = 'Data contoh';

function sampleActive() {
  return state.sources.some((s) => s.sample);
}

function dropSample() {
  state.sources = state.sources.filter((s) => !s.sample);
}

function loadSample() {
  dropSample();
  state.sources.push({ id: state.nextId++, label: SAMPLE_LABEL, orders: SAMPLE_ORDERS.map((o) => ({ ...o })), sample: true });
}

function addSource(label, orders) {
  if (!orders.length) {
    say('Tidak ada pesanan yang terbaca. Coba cara lain atau cek lagi teksnya.', true);
    return;
  }
  dropSample();
  state.sources.push({ id: state.nextId++, label, orders });
  const sum = orders.reduce((s, o) => s + o.total, 0);
  say(`${formatNumber(orders.length)} pesanan terbaca, total ${formatRupiah(sum)}.`);
  render();
}

function say(text, isErr = false) {
  const el = $('msg');
  el.textContent = text;
  el.classList.toggle('err', isErr);
}

function allOrders() {
  return state.sources.flatMap((s) => s.orders);
}

function quickTotals() {
  return {
    shopee: parseRupiah($('q-shopee').value),
    tiktok: parseRupiah($('q-tiktok').value),
    lainnya: parseRupiah($('q-lainnya').value),
  };
}

function settings() {
  const y = $('year').value;
  return {
    umr: parseRupiah($('umr').value) || DEFAULT_UMR,
    umrLabel: $('umr-label').value.trim() || 'UMR',
    year: y === 'semua' ? null : Number(y),
    name: $('name').value.trim(),
  };
}

let current = null;

function render() {
  const s = settings();
  current = buildRecap(allOrders(), { umr: s.umr, year: s.year, quick: quickTotals() });
  drawCard($('card'), current, { year: s.year || '', umrLabel: s.umrLabel, name: s.name });
  $('card').setAttribute('aria-label', current.total
    ? `Resi rekap belanja: total ${formatRupiah(current.total)}, setara ${formatNumber(current.workHours)} jam kerja ${s.umrLabel}, tipe pembeli ${current.persona.title}.`
    : 'Resi rekap belanja masih kosong. Isi data belanja dulu.');
  const quick = Object.values(quickTotals()).some(Boolean);
  $('sample-note').hidden = !sampleActive();
  $('btn-sample').hidden = sampleActive() || state.sources.length > 0 || quick;
  renderSources();
  renderDetail(current, s);
}

function renderSources() {
  const box = $('sources');
  box.replaceChildren();
  for (const src of state.sources) {
    if (src.sample) continue;
    const row = document.createElement('div');
    row.className = 'source';
    const left = document.createElement('div');
    left.className = 'source-info';
    const sw = document.createElement('span');
    const plat = src.orders[0]?.platform;
    sw.className = `swatch ${NAMES[plat] ? plat : 'lainnya'}`;
    sw.setAttribute('aria-hidden', 'true');
    const b = document.createElement('b');
    b.textContent = src.label;
    const small = document.createElement('small');
    const sum = src.orders.reduce((a, o) => a + o.total, 0);
    small.textContent = `${formatNumber(src.orders.length)} pesanan, ${formatRupiah(sum)}`;
    left.append(sw, b, small);
    const del = document.createElement('button');
    del.type = 'button';
    del.textContent = 'Hapus';
    del.setAttribute('aria-label', `Hapus ${src.label}`);
    del.onclick = () => {
      state.sources = state.sources.filter((x) => x.id !== src.id);
      say('');
      render();
    };
    row.append(left, del);
    box.append(row);
  }
}

function renderDetail(r, s) {
  const rows = [
    ['Total gabungan', formatRupiah(r.total)],
    ['Shopee', formatRupiah(r.byPlatform.shopee)],
    ['TikTok Shop', formatRupiah(r.byPlatform.tiktok)],
    ['Lainnya', formatRupiah(r.byPlatform.lainnya)],
    ['Jumlah pesanan', formatNumber(r.orderCount)],
    ['Rata-rata per pesanan', formatRupiah(r.avgOrder)],
    ['Upah per jam', formatRupiah(s.umr / 173)],
    ['Setara jam kerja', `${formatNumber(r.workHours, 1)} jam`],
    ['Setara hari kerja', `${formatNumber(r.workDays, 1)} hari`],
    ['Setara gaji bulanan', `${formatNumber(r.salaryMonths, 2)} bulan`],
    ['Bulan paling boros', r.topMonth ? `${r.topMonth.name} (${formatRupiah(r.topMonth.total)})` : '–'],
    ['Toko favorit', r.topShop ? `${r.topShop.name} (${r.topShop.count}x)` : '–'],
    ['Belanja termahal', r.biggest ? `${r.biggest.product || r.biggest.shop || NAMES[r.biggest.platform]} (${formatRupiah(r.biggest.total)})` : '–'],
  ];
  const dl = $('detail');
  dl.replaceChildren();
  for (const [k, v] of rows) {
    const dt = document.createElement('dt');
    dt.textContent = k;
    const dd = document.createElement('dd');
    dd.textContent = v;
    dl.append(dt, dd);
  }
}

// --- Tab, dengan panah kiri/kanan, Home dan End sesuai pola tab ARIA ---
const tabs = [...document.querySelectorAll('[role="tab"]')];
function selectTab(btn, focus) {
  for (const b of tabs) {
    const on = b === btn;
    b.setAttribute('aria-selected', String(on));
    b.tabIndex = on ? 0 : -1;
  }
  document.querySelectorAll('[data-panel]').forEach((p) => { p.hidden = p.dataset.panel !== btn.dataset.tab; });
  if (focus) btn.focus();
}
tabs.forEach((btn, i) => {
  btn.addEventListener('click', () => selectTab(btn, false));
  btn.addEventListener('keydown', (e) => {
    const map = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 };
    if (!(e.key in map)) return;
    e.preventDefault();
    selectTab(tabs[(map[e.key] + tabs.length) % tabs.length], true);
  });
});

// --- Sumber data ---
$('btn-sample').addEventListener('click', () => {
  loadSample();
  $('year').value = String(SAMPLE_YEAR);
  say('');
  render();
});

$('btn-shopee').addEventListener('click', () => {
  addSource('Shopee (tempel)', parseShopeeText($('shopee-text').value));
  $('shopee-text').value = '';
});

$('tiktok-file').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    let orders = [];
    if (/\.zip$/i.test(file.name) || file.type.includes('zip')) {
      const entries = await readZipText(await file.arrayBuffer(), (n) => /\.(json|txt)$/i.test(n));
      // Utamakan file yang namanya menyebut pesanan/shop agar cepat.
      entries.sort((a, b) => score(b.name) - score(a.name));
      for (const en of entries) {
        const got = parseTikTokExport(en.text);
        if (got.length) { orders = got; if (score(en.name) > 0) break; }
      }
    } else {
      orders = parseTikTokExport(await file.text());
    }
    addSource('TikTok Shop (arsip)', orders);
  } catch (err) {
    say(err.message || 'File tidak bisa dibaca.', true);
  } finally {
    e.target.value = '';
  }
});

function score(name) {
  return /order|pesanan|shop|purchase/i.test(name) ? 1 : 0;
}

$('csv-file').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  addSource(`CSV: ${file.name}`, parseCSV(await file.text()));
  e.target.value = '';
});
$('btn-csv').addEventListener('click', () => {
  addSource('CSV (tempel)', parseCSV($('csv-text').value));
  $('csv-text').value = '';
});

// --- Pengaturan ---
const thisYear = new Date().getFullYear();
for (const y of [thisYear, thisYear - 1, thisYear - 2]) {
  const o = document.createElement('option');
  o.value = String(y);
  o.textContent = String(y);
  $('year').append(o);
}
const all = document.createElement('option');
all.value = 'semua';
all.textContent = 'Semua tahun';
$('year').append(all);
$('umr').value = DEFAULT_UMR.toLocaleString('id-ID');
$('umr-label').value = DEFAULT_UMR_LABEL;

['q-shopee', 'q-tiktok', 'q-lainnya'].forEach((id) => {
  $(id).addEventListener('input', () => {
    if ($(id).value.trim()) dropSample();
    render();
  });
});
['umr', 'umr-label', 'year', 'name'].forEach((id) => {
  $(id).addEventListener('input', render);
});

// --- Unduh dan bagikan ---
function fileName() {
  return `wrapped-gabungan-${settings().year || 'semua'}.png`;
}

// Di halaman demo claude.ai, unduhan lewat kemampuan "downloads" milik platform.
let hostDownloads = null;
if (window.claude && typeof window.claude.use === 'function') {
  window.claude.use('downloads').then((d) => { hostDownloads = d; }).catch(() => {});
}

$('btn-download').addEventListener('click', async () => {
  const blob = await canvasToBlob($('card'));
  if (hostDownloads) {
    try {
      await hostDownloads.save({ filename: fileName(), data: blob });
      say('Gambar tersimpan.');
    } catch (err) {
      if (err && err.code !== 'declined') say('Gambar tidak bisa diunduh di tampilan ini. Buka demo di browser biasa.', true);
    }
    return;
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName();
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
});

if (navigator.canShare && navigator.share) {
  const probe = new File([new Blob(['x'], { type: 'image/png' })], 'x.png', { type: 'image/png' });
  if (navigator.canShare({ files: [probe] })) $('btn-share').hidden = false;
}
$('btn-share').addEventListener('click', async () => {
  const blob = await canvasToBlob($('card'));
  const file = new File([blob], fileName(), { type: 'image/png' });
  try {
    await navigator.share({ files: [file], text: 'Rekap belanja online gabunganku tahun ini' });
  } catch { /* dibatalkan pengguna */ }
});

// Mulai dengan data contoh supaya resi langsung terlihat. Tunggu font dulu agar kartu tidak
// tergambar dengan huruf cadangan, tapi jangan lebih dari 1,5 detik.
const SAMPLE_YEAR = 2026;
loadSample();
if ($('year').querySelector(`option[value="${SAMPLE_YEAR}"]`)) $('year').value = String(SAMPLE_YEAR);
const fontsReady = document.fonts
  ? Promise.all(CARD_FONTS.map((f) => document.fonts.load(f))).catch(() => {})
  : Promise.resolve();
Promise.race([fontsReady, new Promise((r) => setTimeout(r, 1500))]).then(render);
fontsReady.then(render);
