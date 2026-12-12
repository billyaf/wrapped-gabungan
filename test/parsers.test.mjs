import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseRupiah, parseDate, parseShopeeText, parseTikTokExport, parseCSV } from '../src/parsers.js';
import { buildRecap, DEFAULT_UMR } from '../src/recap.js';
import { SAMPLE_ORDERS } from '../src/sample-data.js';

const read = (f) => readFileSync(new URL(`../samples/${f}`, import.meta.url), 'utf8');

test('parseRupiah membaca format Indonesia dan Inggris', () => {
  assert.equal(parseRupiah('Rp1.234.567'), 1234567);
  assert.equal(parseRupiah('Rp 15.000'), 15000);
  assert.equal(parseRupiah('IDR 1,234,567.00'), 1234567);
  assert.equal(parseRupiah('12.500,50'), 12501);
  assert.equal(parseRupiah('15rb'), 15000);
  assert.equal(parseRupiah('2,5 jt'), 2500000);
  assert.equal(parseRupiah(99000), 99000);
  assert.equal(parseRupiah(''), 0);
});

test('parseDate membaca berbagai format', () => {
  assert.equal(parseDate('2026-03-07 10:00:00'), '2026-03-07');
  assert.equal(parseDate('07/03/2026'), '2026-03-07');
  assert.equal(parseDate('7 Mar 2026'), '2026-03-07');
  assert.equal(parseDate('12 Desember 2026'), '2026-12-12');
  assert.equal(parseDate('Mar 7, 2026'), '2026-03-07');
  assert.equal(parseDate(1772841600), '2026-03-07');
  assert.equal(parseDate('bukan tanggal'), null);
});

test('parseShopeeText mengambil Total Pesanan dan melewati yang batal', () => {
  const orders = parseShopeeText(read('shopee-tempel.txt'));
  assert.equal(orders.length, 6);
  assert.ok(orders.every((o) => o.platform === 'shopee' && o.total > 10000));
  assert.ok(orders[0].shop && !/chat/i.test(orders[0].shop));
  assert.ok(orders[0].product && orders[0].product !== orders[0].shop);
});

test('parseShopeeText juga paham format aplikasi', () => {
  const t = 'Gadget Murah Official\nSelesai\nKabel Data Type-C 1m\nx2\nTotal 2 produk: Rp45.000\n\nToko B\nSelesai\nTotal 1 produk: Rp10.000';
  const o = parseShopeeText(t);
  assert.deepEqual(o.map((x) => x.total), [45000, 10000]);
});

test('parseTikTokExport menemukan pesanan di JSON bersarang', () => {
  const orders = parseTikTokExport(read('tiktok-arsip-contoh.json'));
  assert.equal(orders.length, 6, 'pesanan batal tidak dihitung');
  assert.ok(orders.every((o) => o.platform === 'tiktok' && o.date && o.shop && o.product));
});

test('parseTikTokExport membaca format TXT', () => {
  const txt = 'Order date: 2026-04-01 10:00:00\nOrder number: 1\nProduct name: Kaos\nShop name: Toko A\nTotal price: Rp79.000\n\nOrder date: 2026-04-02\nProduct name: Topi\nTotal price: Rp30.000\nOrder status: Cancelled\n';
  const o = parseTikTokExport(txt);
  assert.equal(o.length, 1);
  assert.equal(o[0].total, 79000);
  assert.equal(o[0].shop, 'Toko A');
});

test('parseCSV membaca contoh.csv dan pemisah titik koma', () => {
  assert.equal(parseCSV(read('contoh.csv')).length, 10);
  const o = parseCSV('marketplace;tanggal;harga\nShopee;01/02/2026;Rp25.000\nTikTok Shop;03/02/2026;40000');
  assert.deepEqual(o.map((x) => [x.platform, x.total]), [['shopee', 25000], ['tiktok', 40000]]);
});

test('buildRecap menghitung total, jam kerja UMR dan bulan terboros', () => {
  const r = buildRecap(SAMPLE_ORDERS);
  assert.equal(r.total, SAMPLE_ORDERS.reduce((s, o) => s + o.total, 0));
  assert.equal(r.orderCount, SAMPLE_ORDERS.length);
  assert.ok(Math.abs(r.workHours - r.total / (DEFAULT_UMR / 173)) < 1e-6);
  assert.ok(r.topMonth && r.topShop && r.biggest && r.persona.title);
});

test('buildRecap memakai total cepat dan UMR yang diubah', () => {
  const r = buildRecap([], { quick: { shopee: 3000000, tiktok: 1000000 }, umr: 2000000 });
  assert.equal(r.total, 4000000);
  assert.equal(r.salaryMonths, 2);
  assert.ok(Math.abs(r.workHours - 346) < 1e-9);
});

test('readZipText membuka arsip ZIP TikTok tanpa pustaka luar', async () => {
  const { readZipText } = await import('../src/unzip.js');
  const buf = readFileSync(new URL('../samples/arsip-tiktok-contoh.zip', import.meta.url));
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  const entries = await readZipText(ab, (n) => n.endsWith('.json'));
  assert.equal(entries.length, 2);
  const shop = entries.find((e) => /Order History/.test(e.name));
  assert.equal(parseTikTokExport(shop.text).length, 6);
});
