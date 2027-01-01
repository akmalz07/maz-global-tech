// Enjin ramalan stok. Kod yang sama digunakan oleh laman dan oleh ujian ketepatan (ujian/nilai.js).
// barang: { y: [jualan harian | null], habis: [0|1] }, hari: indeks hari minggu (0-6) bagi y[0].

export const LALAI = { separuh: 5, susut: 16, minSah: 7, hanyut: 1 / 14, z: { 80: 0.86, 90: 1.5, 95: 2.2 } };

const sah = (b, t) => b.y[t] != null && !b.habis?.[t];
const purata = a => a.reduce((s, x) => s + x, 0) / a.length;

// Hari "habis" merekod apa yang terjual, bukan permintaan sebenar. Jika ada cukup hari lain, hari itu diketepikan.
function hariDiguna(b, minSah) {
  const semua = b.y.map((v, t) => t).filter(t => b.y[t] != null);
  const bersih = semua.filter(t => sah(b, t));
  return bersih.length >= minSah ? bersih : semua;
}

// Corak hari minggu seluruh kedai: setiap barang dinormalkan dahulu supaya barang laris tidak menguasai.
export function corakKedai(senarai, hari, p = LALAI) {
  const jum = Array(7).fill(0), n = Array(7).fill(0);
  for (const b of senarai) {
    const g = hariDiguna(b, p.minSah);
    if (g.length < 14) continue;
    const m = purata(g.map(t => b.y[t]));
    if (!(m > 0)) continue;
    for (const t of g) { const d = (hari + t) % 7; jum[d] += b.y[t] / m; n[d]++; }
  }
  const c = jum.map((s, d) => n[d] ? s / n[d] : 1), m = purata(c);
  return m > 0 ? c.map(x => x / m) : Array(7).fill(1);
}

// tutup: set indeks hari minggu kedai tidak dibuka; ramalan hari itu sifar.
export function ramalBarang(b, hari, corak, H, p = LALAI, tutup = new Set()) {
  const g = hariDiguna(b, p.minSah), T = b.y.length;
  if (!g.length) return { harian: Array(H).fill(0), sisihan: 0, indeks: corak, hariSah: 0 };
  const m = purata(g.map(t => b.y[t]));
  // Indeks sendiri ditarik ke arah corak kedai; lebih banyak data, lebih kuat suara barang itu.
  let indeks = corak.map((c, d) => {
    const k = g.filter(t => (hari + t) % 7 === d);
    return m > 0 ? (k.reduce((s, t) => s + b.y[t] / m, 0) + p.susut * c) / (k.length + p.susut) : c;
  });
  const mi = purata(indeks); indeks = indeks.map(x => Math.max(0.05, x / mi));
  let a = 0, w = 0;
  for (const t of g) {
    const q = 0.5 ** ((T - 1 - t) / p.separuh);
    a += q * b.y[t]; w += q * indeks[(hari + t) % 7];
  }
  const aras = a / w;
  let r = 0, rw = 0;
  for (const t of g) {
    const q = 0.5 ** ((T - 1 - t) / (2 * p.separuh));
    r += q * (b.y[t] - aras * indeks[(hari + t) % 7]) ** 2; rw += q;
  }
  return {
    harian: Array.from({ length: H }, (_, h) => tutup.has((hari + T + h) % 7) ? 0 : aras * indeks[(hari + T + h) % 7]),
    sisihan: Math.sqrt(r / rw), indeks, aras, hariSah: g.length,
  };
}

// Stok yang perlu ada untuk `n` hari pada tahap keyakinan tertentu.
// Sebutan n² ialah ralat pada aras itu sendiri, yang tidak saling membatalkan dari hari ke hari.
// p.z ditentukur pada kedai talaan, bukan diambil dari taburan normal.
export function keperluan(f, n, tahap, p = LALAI) {
  if (n > f.harian.length) throw new RangeError('ramalan terlalu pendek untuk ' + n + ' hari');
  const jangka = f.harian.slice(0, n).reduce((s, x) => s + x, 0);
  return { jangka, penampan: p.z[tahap] * f.sisihan * Math.sqrt(n + p.hanyut * n * n) };
}

// n = tempoh hantar + jarak antara pesanan. Hasil dibundarkan ke atas mengikut pek.
export function pesanan(f, { stok, hantar, ulang, pek = 1, tahap = 90 }, p = LALAI) {
  const { jangka, penampan } = keperluan(f, hantar + ulang, tahap, p);
  const kurang = jangka + penampan - stok;
  const kuantiti = kurang > 1e-9 ? Math.ceil(kurang / pek - 1e-9) * pek : 0;
  let baki = stok, habisHari = null;
  for (let h = 0; h < f.harian.length; h++) {
    baki -= f.harian[h];
    if (baki <= 0) { habisHari = h; break; }
  }
  return { jangka, penampan, kuantiti, habisHari };
}
