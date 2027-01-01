import test from 'node:test'; import assert from 'node:assert/strict';
import { corakKedai, ramalBarang, pesanan, keperluan } from '../js/ramal.js';
import { bacaJualan, bacaTarikh, kedaiContoh, templatCSV, hariMinggu } from '../js/data.js';
const ulang = (p, n) => Array.from({ length: p * 7 }, (_, t) => n[t % 7]);
test('jualan tetap diramal tepat, tanpa penampan', () => {
  const b = { y: Array(28).fill(10), habis: Array(28).fill(0) }, f = ramalBarang(b, 0, corakKedai([b], 0), 30);
  f.harian.forEach(x => assert.ok(Math.abs(x - 10) < 1e-9)); assert.equal(Math.round(f.sisihan * 1e6), 0);
  const o = pesanan(f, { stok: 25, hantar: 2, ulang: 7, pek: 12 }); assert.equal(o.habisHari, 2); assert.equal(o.kuantiti, 72); // 90-25=65 -> 6 pek
});
test('corak hujung minggu jatuh pada hari yang betul', () => {
  const b = { y: ulang(8, [10, 10, 10, 10, 10, 20, 20]) }, f = ramalBarang(b, 0, corakKedai([b], 0), 7);
  assert.ok(f.harian[5] > 1.9 * f.harian[0]); });
test('hari habis tidak menurunkan ramalan', () => {
  const y = Array(28).fill(10), habis = Array(28).fill(0); for (const t of [22, 24, 26]) { y[t] = 2; habis[t] = 1; }
  const a = ramalBarang({ y, habis }, 0, Array(7).fill(1), 7), b = ramalBarang({ y, habis: [] }, 0, Array(7).fill(1), 7);
  assert.ok(a.aras > 9.99 && b.aras < 8); });
test('keyakinan lebih tinggi = penampan lebih besar; stok cukup = tiada pesanan', () => {
  const y = [3, 9, 5, 8, 2, 7, 6, 4, 9, 3, 8, 5, 6, 7], f = ramalBarang({ y }, 0, Array(7).fill(1), 30);
  const p = [80, 90, 95].map(q => keperluan(f, 7, q).penampan); assert.ok(p[0] < p[1] && p[1] < p[2]);
  assert.equal(pesanan(f, { stok: 999, hantar: 2, ulang: 7 }).kuantiti, 0); });
test('tarikh: ISO dan hari/bulan/tahun', () => {
  assert.equal(bacaTarikh('31/12/2026'), bacaTarikh('2026-12-31')); assert.equal(bacaTarikh('31/02/2026'), null); assert.equal(hariMinggu(bacaTarikh('2027-01-01')), 4); });
test('CSV: alias, baris berganda, hari tanpa rekod, hari tutup', () => {
  const r = ['Date;Item;Qty;Stock']; const t0 = bacaTarikh('2026-11-02');
  for (let i = 0; i < 28; i++) { if (i % 7 === 6) continue; const d = new Date((t0 + i) * 864e5).toISOString().slice(0, 10); r.push(`${d};Beras;2;`, `${d};beras;3;${i}`); if (i % 2) r.push(`${d};"Gula; halus";1;`); }
  r.push('bukan tarikh;Beras;1;'); const d = bacaJualan(r.join('\r\n'));
  assert.equal(d.barang.length, 2); assert.equal(d.barang[0].y[0], 5); assert.equal(d.barang[0].stok, 26); assert.equal(d.barang[1].y[2], 0); assert.equal(d.barang[1].y[0], null);
  assert.equal(d.barang[0].y[6], null); assert.deepEqual([...d.tutup], [6]); assert.equal(d.langkau, 1); });
test('CSV rosak memberi sebab', () => {
  assert.throws(() => bacaJualan('a,b\n1,2'), e => e.kod === 'lajur' && e.butir.tiada.length === 3);
  assert.throws(() => bacaJualan('tarikh,barang,jualan\n2026-12-01,Gula,2'), e => e.kod === 'pendek'); });
test('hari tutup diramal sifar', () => {
  const b = { y: ulang(4, [5, 5, 5, 5, 5, 5, null]) }, f = ramalBarang(b, 0, corakKedai([b], 0), 7, undefined, new Set([6])); assert.equal(f.harian[6], 0); assert.ok(f.harian[0] > 4); });
test('templat boleh dibaca semula', () => { const d = bacaJualan(templatCSV(kedaiContoh(20820))); assert.equal(d.barang.length, 5); assert.equal(d.barang[0].stok, 31); assert.equal(d.langkau, 0); });
