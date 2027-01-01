// Ujian ketepatan. Guna: node ujian/nilai.js <folder dengan tala.json dan uji.json> (lihat sampel.py)
// Semua pilihan (separuh, susut, z, peratus tambahan) dibuat pada kedai talaan dan 90 hari pertama sahaja.
// Keputusan dikira pada 150 kedai lain, untuk 7 hari (26 Jun - 2 Jul 2024) yang tidak pernah dilihat.
import fs from 'node:fs';
import { corakKedai, ramalBarang, keperluan } from '../js/ramal.js';
const dir = process.argv[2], baca = f => JSON.parse(fs.readFileSync(`${dir}/${f}.json`));
const HARI0 = 3, jum = a => a.reduce((s, x) => s + x, 0); // 28 Mac 2024 = Khamis, Isnin = 0
const AMBANG = 3; // >= 3 jam tanpa stok (6 pagi - 10 malam) dikira "habis"

function kedaiKe(k, O) {
  const L = k.map(x => ({ y: x.y.slice(0, O), habis: x.o.slice(0, O).map(v => +(v >= AMBANG)) }));
  const c = corakKedai(L, HARI0), R = { e: {}, b: {}, s: 0, liput: {}, lebih: {}, n: 0, hari: 0, permintaan: 0, nisbah: [] };
  const tambah = (o, n, v) => { o[n] = (o[n] || 0) + v; };
  L.forEach((x, i) => {
    const z = k[i], f = ramalBarang(x, HARI0, c, 7), m7 = jum(z.y.slice(O - 7, O)) / 7;
    const kaedah = { model: f.harian, minggu_lepas: z.y.slice(O - 7, O), purata_7: Array(7).fill(m7), purata_28: Array(7).fill(jum(z.y.slice(O - 28, O)) / 28) };
    let penuh = true;
    for (let h = 0; h < 7; h++) {
      if (z.o[O + h] > 0) { penuh = false; continue; } // permintaan sebenar tidak diketahui pada hari stok habis
      const y = z.y[O + h]; R.s += y; R.hari++;
      for (const n in kaedah) { tambah(R.e, n, Math.abs(y - kaedah[n][h])); tambah(R.b, n, kaedah[n][h] - y); }
    }
    if (!penuh) return;
    const D = jum(z.y.slice(O, O + 7)), stok = { ikut_minggu_lepas: 7 * m7, minggu_lepas_tambah: 7 * m7 * (1 + TAMBAH) };
    for (const q of [80, 90, 95]) { const r = keperluan(f, 7, q); stok['model_' + q] = r.jangka + r.penampan; }
    R.n++; R.permintaan += D; if (m7 > 0) R.nisbah.push(D / (7 * m7) - 1);
    for (const n in stok) { tambah(R.liput, n, +(stok[n] >= D)); tambah(R.lebih, n, Math.max(0, stok[n] - D)); }
  });
  return R;
}
function gabung(Rs) {
  const S = n => jum(Rs.map(r => r[n])), o = (k, n) => jum(Rs.map(r => r[k][n] || 0)), h = { hari: S('hari'), minggu: S('n'), ralat: {}, pincang: {}, cukup: {}, lebihan: {} };
  for (const n of Object.keys(Rs[0].e)) { h.ralat[n] = o('e', n) / S('s'); h.pincang[n] = o('b', n) / S('s'); }
  for (const n of ['ikut_minggu_lepas', 'minggu_lepas_tambah', 'model_80', 'model_90', 'model_95']) { h.cukup[n] = o('liput', n) / S('n'); h.lebihan[n] = o('lebih', n) / S('permintaan'); }
  return h;
}
let TAMBAH = 0;
const tala = baca('tala'), nis = [62, 69, 76, 83].flatMap(O => tala.flatMap(k => kedaiKe(k, O).nisbah)).sort((a, b) => a - b);
TAMBAH = +nis[Math.floor(0.9 * nis.length)].toFixed(2); // tambahan rata yang memberi 90% cukup pada kedai talaan
const Rs = baca('uji').map(k => kedaiKe(k, 90)), h = gabung(Rs);
let benih = 1; const rawak = () => (benih = benih * 48271 % 2147483647) / 2147483647; // bootstrap ikut kedai
const B = Array.from({ length: 1000 }, () => gabung(Rs.map(() => Rs[Math.floor(rawak() * Rs.length)])));
const julat = f => { const a = B.map(f).sort((x, y) => x - y); return [a[25], a[974]]; };
const keluar = { kedai: Rs.length, barang: jum(baca('uji').map(k => k.length)), tambahan_rata: TAMBAH, ...h,
  julat95: { ralat_model: julat(x => x.ralat.model), beza_purata_7: julat(x => x.ralat.model - x.ralat.purata_7), cukup_90: julat(x => x.cukup.model_90), lebihan_model_tolak_rata: julat(x => x.lebihan.model_90 - x.lebihan.minggu_lepas_tambah) } };
const bulat = (k, v) => typeof v === 'number' ? +v.toFixed(4) : v;
fs.writeFileSync(new URL('../data/ketepatan.json', import.meta.url), JSON.stringify(keluar, bulat, 1) + '\n');
console.log(JSON.stringify(keluar, bulat, 1));
