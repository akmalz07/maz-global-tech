// Baca CSV jualan dan jana kedai contoh. Tiada apa-apa dihantar keluar dari pelayar.
const HARI_MS = 864e5;
export const keISO = n => new Date(n * HARI_MS).toISOString().slice(0, 10);
export const hariMinggu = n => (n + 3) % 7; // 1 Jan 1970 = Khamis; Isnin = 0

const NAMA = {
  tarikh: ['tarikh', 'date', 'tarikh jualan', 'sale date', 'order date', 'hari'],
  barang: ['barang', 'nama barang', 'produk', 'nama produk', 'item', 'item name', 'product', 'product name', 'nama'],
  jualan: ['jualan', 'kuantiti', 'kuantiti jualan', 'terjual', 'unit', 'qty', 'quantity', 'sold', 'units sold', 'sales'],
  habis: ['habis', 'stok habis', 'out of stock', 'stockout', 'sold out'],
  stok: ['stok', 'baki stok', 'stok semasa', 'stock', 'stock on hand', 'balance', 'baki'],
  pek: ['pek', 'saiz pek', 'pack', 'pack size', 'moq'],
  kos: ['kos', 'kos seunit', 'harga kos', 'cost', 'unit cost'],
};

export function pecahCSV(teks) {
  teks = teks.replace(/^\uFEFF/, '');
  const baris1 = teks.split(/\r?\n/, 1)[0];
  const sep = [',', ';', '\t'].sort((a, b) => baris1.split(b).length - baris1.split(a).length)[0];
  const out = []; let r = [], s = '', q = false;
  for (let i = 0; i < teks.length; i++) {
    const c = teks[i];
    if (q) { if (c === '"') { if (teks[i + 1] === '"') { s += '"'; i++; } else q = false; } else s += c; }
    else if (c === '"' && s === '') q = true;
    else if (c === sep) { r.push(s); s = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && teks[i + 1] === '\n') i++; r.push(s); s = ''; if (r.some(x => x.trim())) out.push(r); r = []; }
    else s += c;
  }
  r.push(s); if (r.some(x => x.trim())) out.push(r);
  return out;
}

// Terima 2026-12-31 dan 31/12/2026 (hari dahulu, seperti di Malaysia).
export function bacaTarikh(s) {
  s = s.trim().split(/[ T]/)[0];
  let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/), y, b, h;
  if (m) [, y, b, h] = m; else if ((m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})$/))) [, h, b, y] = m; else return null;
  y = +y < 100 ? 2000 + +y : +y;
  const t = Date.UTC(y, b - 1, +h), d = new Date(t);
  return d.getUTCMonth() === b - 1 && d.getUTCDate() === +h ? t / HARI_MS : null;
}
const nombor = s => { s = String(s ?? '').trim().replace(/^RM\s*/i, '').replace(/,(?=\d{3}(\D|$))/g, '').replace(',', '.'); return s === '' ? null : Number.isFinite(+s) ? +s : NaN; };
const ya = s => /^(1|ya|y|yes|true|habis|x)$/i.test(String(s ?? '').trim());

export class RalatData extends Error { constructor(kod, butir = {}) { super(kod); this.kod = kod; this.butir = butir; } }

export function bacaJualan(teks) {
  const [kepala, ...baris] = pecahCSV(teks);
  if (!kepala || !baris.length) throw new RalatData('kosong');
  const k = kepala.map(x => x.trim().toLowerCase().replace(/_/g, ' ')), L = {};
  for (const n in NAMA) { const i = k.findIndex(x => NAMA[n].includes(x)); if (i >= 0) L[n] = i; }
  const tiada = ['tarikh', 'barang', 'jualan'].filter(n => L[n] == null);
  if (tiada.length) throw new RalatData('lajur', { tiada });
  const peta = new Map(), hariBuka = new Set(); let langkau = 0, akhir = -Infinity;
  for (const r of baris) {
    const t = bacaTarikh(r[L.tarikh] || ''), nama = (r[L.barang] || '').trim(), q = nombor(r[L.jualan]);
    if (t == null || !nama || q == null || Number.isNaN(q) || q < 0) { langkau++; continue; }
    const kunci = nama.toLowerCase();
    if (!peta.has(kunci)) peta.set(kunci, { nama, hari: new Map(), mula: t });
    const b = peta.get(kunci), h = b.hari.get(t) || { q: 0, habis: 0 };
    h.q += q; if (L.habis != null && ya(r[L.habis])) h.habis = 1;
    b.hari.set(t, h); b.mula = Math.min(b.mula, t); hariBuka.add(t); akhir = Math.max(akhir, t);
    for (const n of ['stok', 'pek', 'kos']) if (L[n] != null) { const v = nombor(r[L[n]]); if (v != null && v >= 0 && (b['t' + n] ?? -1) <= t) { b[n] = v; b['t' + n] = t; } }
  }
  if (!peta.size) throw new RalatData('tiada_baris');
  const mula = Math.max(Math.min(...hariBuka), akhir - 364), T = akhir - mula + 1;
  if (T < 14) throw new RalatData('pendek', { hari: T });
  // Hari tanpa apa-apa jualan di seluruh kedai dianggap tutup. Hari lain tanpa rekod barang itu = 0 terjual.
  const barang = [...peta.values()].map(b => ({
    nama: b.nama, stok: b.stok ?? null, pek: b.pek >= 1 ? Math.round(b.pek) : 1, kos: b.kos ?? null,
    y: Array.from({ length: T }, (_, i) => mula + i < b.mula || !hariBuka.has(mula + i) ? null : b.hari.get(mula + i)?.q ?? 0),
    habis: Array.from({ length: T }, (_, i) => b.hari.get(mula + i)?.habis ?? 0),
  }));
  return { mula, akhir, barang, langkau, tutup: hariTutup(mula, akhir, hariBuka) };
}

// Hari minggu yang tidak pernah dibuka dalam 4 minggu terakhir.
export function hariTutup(mula, akhir, buka) {
  const ada = new Set(), nampak = Array(7).fill(0);
  for (let t = Math.max(mula, akhir - 27); t <= akhir; t++) { nampak[hariMinggu(t)]++; if (buka.has(t)) ada.add(hariMinggu(t)); }
  return new Set([0, 1, 2, 3, 4, 5, 6].filter(d => nampak[d] >= 2 && !ada.has(d)));
}

// Kedai contoh: nombor SIMULASI, bukan kedai sebenar.
// [nama BM, nama EN, jualan purata sehari, stok semasa, pek, kos RM, trend 8 minggu, lonjakan hujung minggu]
const CONTOH = [
  ['Beras 5 kg', 'Rice 5 kg', 9, 31, 10, 26, 0, .25], ['Minyak masak 1 kg', 'Cooking oil 1 kg', 16, 22, 12, 6.2, .1, .3],
  ['Gula 1 kg', 'Sugar 1 kg', 14, 140, 24, 2.6, 0, .15], ['Telur gred B (30 biji)', 'Eggs grade B (tray of 30)', 21, 24, 10, 11.5, .15, .5],
  ['Tepung gandum 1 kg', 'Wheat flour 1 kg', 7, 64, 10, 2.4, 0, .4], ['Susu pekat manis', 'Condensed milk', 12, 45, 24, 3.4, 0, .1],
  ['Mi segera (pek 5)', 'Instant noodles (5-pack)', 18, 9, 12, 4.3, .2, .2], ['Biskut krim', 'Cream biscuits', 11, 15, 12, 3.1, 0, .1],
  ['Air mineral 1.5 L', 'Mineral water 1.5 L', 26, 190, 12, 1.5, .25, .45], ['Sardin 425 g', 'Canned sardines 425 g', 6, 52, 12, 7.1, -.1, .1],
  ['Kicap manis 345 ml', 'Sweet soy sauce 345 ml', 4, 11, 12, 3.9, 0, .2], ['Sabun basuh 2 kg', 'Laundry detergent 2 kg', 3, 26, 6, 12.8, 0, .5],
  ['Kopi 3 dalam 1', '3-in-1 coffee', 5, 48, 6, 13.5, 0, 0], ['Lampin bayi M', 'Baby diapers M', 2.5, 5, 4, 29, .1, .3],
];
export function kedaiContoh(hariIni) {
  let b = 20270101; const r = () => (b = b * 48271 % 2147483647) / 2147483647;
  const poisson = m => { let k = 0, p = Math.exp(-m), s = p, u = r(); while (u > s && k < 200) { k++; p *= m / k; s += p; } return k; };
  const T = 56, akhir = hariIni - 1, mula = akhir - T + 1;
  const barang = CONTOH.map(([nama, en, m, stok, pek, kos, trend, hujung], i) => {
    const y = [], habis = [];
    for (let t = 0; t < T; t++) {
      const d = hariMinggu(mula + t), q = poisson(m * (1 + trend * (t / T - .5)) * (d >= 5 ? 1 + hujung : 1 - hujung * .4) * (.85 + .3 * r()));
      const h = (i === 3 && [20, 34, 48].includes(t)) || (i === 6 && [41, 52].includes(t)) ? 1 : 0;
      y.push(h ? Math.round(q * .35) : q); habis.push(h);
    }
    return { nama, en, stok, pek, kos, y, habis };
  });
  return { mula, akhir, barang, langkau: 0, tutup: new Set(), contoh: true };
}
export function templatCSV(d, n = 21) {
  const petik = s => /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s, out = ['tarikh,barang,jualan,habis,stok,pek,kos'];
  const T = d.akhir - d.mula + 1;
  for (let t = T - n; t < T; t++) for (const b of d.barang.slice(0, 5)) out.push([keISO(d.mula + t), petik(b.nama), b.y[t], b.habis[t] ? 'ya' : '', t === T - 1 ? b.stok : '', t === T - 1 ? b.pek : '', t === T - 1 ? b.kos : ''].join(','));
  return out.join('\n') + '\n';
}
