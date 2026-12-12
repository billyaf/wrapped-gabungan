// Pembaca ZIP mini tanpa pustaka luar, memakai DecompressionStream bawaan browser.
// Cukup untuk membuka arsip "Download your data" TikTok langsung di perangkat.

/**
 * @param {ArrayBuffer} buf isi file .zip
 * @param {(name: string) => boolean} want saring nama file yang perlu dibuka
 * @returns {Promise<Array<{name: string, text: string}>>}
 */
export async function readZipText(buf, want = () => true) {
  const v = new DataView(buf);
  const u8 = new Uint8Array(buf);
  // Cari End Of Central Directory dari belakang.
  let eocd = -1;
  for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 66000); i--) {
    if (v.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('File ini bukan ZIP yang bisa dibaca.');
  const count = v.getUint16(eocd + 10, true);
  let p = v.getUint32(eocd + 16, true);
  const dec = new TextDecoder('utf-8');
  const out = [];
  for (let n = 0; n < count; n++) {
    if (v.getUint32(p, true) !== 0x02014b50) break;
    const method = v.getUint16(p + 10, true);
    const csize = v.getUint32(p + 20, true);
    const nameLen = v.getUint16(p + 28, true);
    const extraLen = v.getUint16(p + 30, true);
    const commentLen = v.getUint16(p + 32, true);
    const local = v.getUint32(p + 42, true);
    const name = dec.decode(u8.subarray(p + 46, p + 46 + nameLen));
    p += 46 + nameLen + extraLen + commentLen;
    if (name.endsWith('/') || !want(name)) continue;
    const lNameLen = v.getUint16(local + 26, true);
    const lExtraLen = v.getUint16(local + 28, true);
    const start = local + 30 + lNameLen + lExtraLen;
    const data = u8.subarray(start, start + csize);
    let bytes;
    if (method === 0) bytes = data;
    else if (method === 8) bytes = await inflateRaw(data);
    else continue; // metode lain jarang dipakai
    out.push({ name, text: dec.decode(bytes) });
  }
  return out;
}

async function inflateRaw(data) {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('Browser ini belum bisa membuka ZIP. Ekstrak dulu, lalu unggah file JSON/TXT-nya.');
  }
  const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
