import { corakKedai, ramalBarang, pesanan } from './ramal.js';
import { bacaJualan, kedaiContoh, templatCSV, hariMinggu, RalatData } from './data.js';
const $ = id => document.getElementById(id), H = 60;
let L = 'ms'; try { L = localStorage.getItem('maz-lang') || 'ms'; } catch {}
const t = (ms, en) => L === 'ms' ? ms : en;
const no = (x, d = 0) => x.toLocaleString(L === 'ms' ? 'ms-MY' : 'en-MY', { maximumFractionDigits: d });
const tarikh = (n, o = { weekday: 'short', day: 'numeric', month: 'short' }) => new Date(n * 864e5).toLocaleDateString(L === 'ms' ? 'ms-MY' : 'en-MY', { ...o, timeZone: 'UTC' });
const el = (n, kelas, teks) => { const e = document.createElement(n); if (kelas) e.className = kelas; if (teks != null) e.textContent = teks; return e; };
const svg = (n, a, teks) => { const e = document.createElementNS('http://www.w3.org/2000/svg', n); for (const k in a) e.setAttribute(k, a[k]); if (teks != null) e.textContent = teks; return e; };
const hariIni = () => { const d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5; };

let D, F, terbuka = null, tepat = null, ralat = null;
function muat(d) {
  D = d; terbuka = null; ralat = null; $('ralat').textContent = '';
  const h0 = hariMinggu(D.mula), c = corakKedai(D.barang, h0);
  F = D.barang.map(b => ramalBarang(b, h0, c, H, undefined, D.tutup));
  lukis();
}
const nama = b => L === 'en' && b.en ? b.en : b.nama;
const tetapan = () => ({ hantar: +$('hantar').value, ulang: +$('ulang').value, tahap: +$('tahap').value });
function kira() {
  const s = tetapan();
  return D.barang.map((b, i) => {
    const o = pesanan(F[i], { ...s, stok: b.stok ?? 0, pek: b.pek });
    const st = b.stok == null ? 'tiada' : o.habisHari != null && o.habisHari < s.hantar ? 'bahaya' : o.kuantiti ? 'awas' : 'ok';
    return { b, i, f: F[i], ...o, st };
  }).sort((x, y) => (x.b.stok == null) - (y.b.stok == null) || (x.habisHari ?? 999) - (y.habisHari ?? 999) || nama(x.b).localeCompare(nama(y.b)));
}
function bila(r) {
  if (r.st === 'tiada') return [t('Isi stok dahulu', 'Enter stock first'), ''];
  const n = r.habisHari, w = n == null ? t(`Lebih ${H} hari`, `Over ${H} days`) : tarikh(D.akhir + 1 + n);
  return [w, { bahaya: t('Habis sebelum barang sampai', 'Runs out before delivery'), awas: t('Perlu dipesan', 'Needs ordering'), ok: t('Cukup', 'Enough') }[r.st]];
}
function lukis() {
  const fokus = document.activeElement?.dataset?.stok, R = kira(), T = D.akhir - D.mula + 1;
  $('status').textContent = D.contoh
    ? t(`Ini kedai contoh dengan ${D.barang.length} barang dan ${T} hari jualan. Nombornya simulasi, bukan kedai sebenar.`, `This is a sample shop with ${D.barang.length} items and ${T} days of sales. The numbers are simulated, not from a real shop.`)
    : t(`${no(D.barang.length)} barang, ${T} hari jualan hingga ${tarikh(D.akhir, { day: 'numeric', month: 'long', year: 'numeric' })}. Data anda kekal dalam pelayar ini.`, `${no(D.barang.length)} items, ${T} days of sales up to ${tarikh(D.akhir, { day: 'numeric', month: 'long', year: 'numeric' })}. Your data stays in this browser.`)
      + (D.langkau ? t(` ${no(D.langkau)} baris tidak dapat dibaca dan dilangkau.`, ` ${no(D.langkau)} rows could not be read and were skipped.`) : '');
  $('contoh').hidden = !!D.contoh;
  const pesan = R.filter(r => r.b.stok != null && r.kuantiti), adaKos = pesan.length && pesan.every(r => r.b.kos != null);
  $('ringkas').replaceChildren(...[
    [R.filter(r => r.st === 'bahaya').length, t('barang habis sebelum penghantaran', 'items run out before delivery')],
    [pesan.length, t('barang perlu dipesan', 'items to order')],
    [adaKos ? 'RM' + no(pesan.reduce((s, r) => s + r.kuantiti * r.b.kos, 0)) : '–', adaKos || !pesan.length ? t('anggaran kos pesanan', 'estimated order cost') : t('anggaran kos (perlu lajur kos)', 'estimated cost (needs a cost column)')],
  ].map(([v, k]) => { const d = el('div'); d.append(el('dt', '', k), el('dd', '', typeof v === 'number' ? no(v) : v)); return d; }));
  $('badan').replaceChildren(...R.flatMap(r => {
    const tr = el('tr', 'b'), n = el('td', 'nama', nama(r.b)), s = el('td', 'stok'), b = el('td', 'bila'), p = el('td', 'pesan'), k = el('td', 'buka');
    const inp = el('input'); Object.assign(inp, { type: 'number', min: 0, inputMode: 'numeric', value: r.b.stok ?? '' }); inp.dataset.stok = r.i;
    inp.setAttribute('aria-label', t('Stok ada: ', 'In stock: ') + nama(r.b));
    inp.addEventListener('change', () => { const v = inp.valueAsNumber; r.b.stok = Number.isFinite(v) && v >= 0 ? v : null; lukis(); });
    s.append(inp);
    const [w, x] = bila(r); b.append(el('b', '', w)); if (x) b.append(el('span', 's-' + r.st, x));
    if (r.b.stok == null || !r.kuantiti) p.append(el('span', 'soft', r.b.stok == null ? '–' : t('Tidak perlu', 'None')));
    else { p.append(el('b', '', no(r.kuantiti))); if (r.b.pek > 1) p.append(el('small', '', `${no(r.kuantiti / r.b.pek)} ${t('pek', r.kuantiti / r.b.pek > 1 ? 'packs' : 'pack')} × ${r.b.pek}`)); }
    const btn = el('button', 'butir'); btn.type = 'button'; btn.setAttribute('aria-expanded', terbuka === r.i); btn.setAttribute('aria-label', t('Butiran ', 'Details for ') + nama(r.b)); btn.dataset.butir = r.i;
    btn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
    btn.addEventListener('click', () => { terbuka = terbuka === r.i ? null : r.i; lukis(); document.querySelector(`[data-butir="${r.i}"]`)?.focus(); });
    k.append(btn); tr.append(n, s, b, p, k);
    return terbuka === r.i ? [tr, butiran(r)] : [tr];
  }));
  if (fokus != null) document.querySelector(`[data-stok="${fokus}"]`)?.focus();
  lukisTepat();
}
function butiran(r) {
  const tr = el('tr', 'isi'), td = el('td'), g = el('div', 'grid'), a = el('div'), b = el('div'), s = tetapan(), n = s.hantar + s.ulang; td.colSpan = 5;
  a.append(el('h3', '', t('Jualan 28 hari lepas dan ramalan 14 hari', 'Last 28 days of sales and 14-day forecast')), carta(r));
  const lg = el('div', 'legenda'), item = (w, x) => { const e = el('span'), i = el('i'); i.style.background = w; e.append(i, x); return e; };
  lg.append(item('#77777e', t('Terjual', 'Sold')), item('var(--ramal)', t('Ramalan', 'Forecast'))); if (r.b.habis.slice(-28).some(Boolean)) lg.append(item('var(--habis)', t('Stok habis hari itu', 'Out of stock that day'))); a.append(lg);
  const dl = el('dl', 'kira'), baris = (k, v, c) => { const d = el('div', c); d.append(el('dt', '', k), el('dd', '', v)); dl.append(d); };
  b.append(el('h3', '', t('Kenapa nombor ini', 'Why this number')));
  baris(t(`Jangkaan jualan ${n} hari`, `Expected sales, ${n} days`), no(r.jangka, 1)); baris(t('Stok keselamatan', 'Safety stock'), '+ ' + no(r.penampan, 1)); baris(t('Stok ada', 'In stock'), r.b.stok == null ? '–' : '− ' + no(r.b.stok));
  if (r.b.stok != null) baris(r.b.pek > 1 ? t(`Pesan (pek ${r.b.pek})`, `Order (packs of ${r.b.pek})`) : t('Pesan', 'Order'), no(r.kuantiti), 'jum');
  b.append(dl);
  const sah = r.b.y.filter((v, i) => v != null && !r.b.habis[i]).length, jumHabis = r.b.habis.filter(Boolean).length, w = [];
  if (sah < 7 && jumHabis) w.push(t('Barang ini hampir selalu habis, jadi permintaan sebenar mungkin lebih tinggi daripada ramalan.', 'This item is nearly always out of stock, so real demand may be higher than the forecast.'));
  else if (r.b.y.filter(v => v != null).length < 14) w.push(t('Rekod kurang daripada 14 hari. Anggap nombor ini kasar.', 'Under 14 days of records. Treat this number as rough.'));
  if (n > 14) w.push(t('Ramalan melebihi 14 hari belum diuji.', 'Forecasts beyond 14 days have not been tested.'));
  w.forEach(x => b.append(el('p', 'amaran', x)));
  g.append(a, b); td.append(g); tr.append(td); return tr;
}
function carta(r) {
  const W = innerWidth <= 720 ? 340 : 640, Ht = 220, kiri = 34, bawah = 24, atas = 10, n0 = Math.min(28, r.b.y.length), T = r.b.y.length;
  const d = [...r.b.y.slice(-n0).map((v, i) => ({ v, h: r.b.habis[T - n0 + i], n: D.akhir - n0 + 1 + i })), ...r.f.harian.slice(0, 14).map((v, i) => ({ v, r: 1, n: D.akhir + 1 + i }))];
  const mak = Math.max(1, ...d.map(x => x.v || 0)), kasar = mak / 3, p10 = 10 ** Math.floor(Math.log10(kasar)), langkah = Math.max(1, [1, 2, 5, 10].map(k => k * p10).find(k => k >= kasar)), ymak = Math.ceil(mak / langkah) * langkah;
  const X = i => kiri + i * (W - kiri) / d.length, lebar = (W - kiri) / d.length, Y = v => Ht - bawah - v / ymak * (Ht - bawah - atas);
  const kotak = el('div', 'carta'), s = svg('svg', { viewBox: `0 0 ${W} ${Ht}`, role: 'img', 'aria-label': t(`Carta jualan dan ramalan ${nama(r.b)}`, `Sales and forecast chart for ${nama(r.b)}`) });
  for (let v = 0; v <= ymak; v += langkah) s.append(svg('line', { x1: kiri, x2: W, y1: Y(v), y2: Y(v), stroke: 'rgba(255,255,255,.1)' }), svg('text', { x: kiri - 8, y: Y(v) + 4, 'text-anchor': 'end' }, no(v)));
  d.forEach((x, i) => {
    if (x.v > 0) { const h = Y(0) - Y(x.v), q = Math.min(3, h), a = X(i) + 1, z = X(i) + lebar - 1; s.append(svg('path', { d: `M${a} ${Y(0)}V${Y(x.v) + q}q0-${q} ${q}-${q}H${z - q}q${q} 0 ${q} ${q}V${Y(0)}Z`, fill: x.r ? '#5f8fd8' : x.h ? '#c07a2c' : '#77777e' })); }
    if ((i - n0) % (W < 400 ? 14 : 7) === 0 && i < d.length - 2) s.append(svg('text', { x: X(i), y: Ht - 6 }, tarikh(x.n, { day: 'numeric', month: 'short' })));
  });
  const kursor = svg('rect', { y: atas, height: Ht - bawah - atas, width: lebar, fill: 'rgba(255,255,255,.08)', visibility: 'hidden' }); s.append(kursor);
  const pt = el('div', 'petua'); pt.hidden = true;
  const tunjuk = e => { const k = s.getBoundingClientRect(), i = Math.max(0, Math.min(d.length - 1, Math.floor(((e.clientX - k.left) / k.width * W - kiri) / lebar))), x = d[i];
    kursor.setAttribute('x', X(i)); kursor.setAttribute('visibility', 'visible'); pt.hidden = false; pt.style.left = Math.max(12, Math.min(88, (X(i) + lebar / 2) / W * 100)) + '%';
    pt.textContent = `${tarikh(x.n)}: ${x.v == null ? t('tiada rekod', 'no record') : no(x.v, x.r ? 1 : 0)}${x.r ? t(' (ramalan)', ' (forecast)') : x.h ? t(' (stok habis)', ' (out of stock)') : ''}`; };
  s.addEventListener('pointermove', tunjuk); s.addEventListener('pointerdown', tunjuk); s.addEventListener('pointerleave', () => { pt.hidden = true; kursor.setAttribute('visibility', 'hidden'); });
  kotak.append(s, pt); return kotak;
}
function lukisTepat() {
  if (!tepat) return;
  const q = x => no(x * 100) + '%', r = tepat.ralat;
  $('t-tepat').textContent = t(`Diuji pada jualan sebenar 150 kedai barangan segar di China: ${no(tepat.barang)} siri barang, pada 7 hari yang tidak pernah dilihat oleh kaedah ini. Kedai dan barang anda berbeza, jadi ketepatannya mungkin berbeza.`, `Tested on real sales from 150 fresh-grocery stores in China: ${no(tepat.barang)} item series, on 7 days the method had never seen. Your shop and items differ, so accuracy may differ.`);
  const buat = (id, tajuk, nota, baris) => { const m = Math.max(...baris.map(b => b[1])), k = el('div', 'bar'); baris.forEach(([n, v, kami]) => { const d = el('div', kami ? 'kami' : ''), i = el('i'); i.style.width = v / m * 100 + '%'; d.append(el('span', '', n), el('b', '', q(v)), i); k.append(d); }); $(id).replaceChildren(el('figcaption', '', tajuk), el('p', '', nota), k); };
  buat('c-ralat', t('Ralat ramalan harian', 'Daily forecast error'), t('Purata beza antara ramalan dan jualan, sebagai peratus jualan. Lebih rendah lebih baik.', 'Average gap between forecast and sales, as a share of sales. Lower is better.'), [[t('Kaedah ini', 'This method'), r.model, 1], [t('Purata 7 hari lepas', 'Average of last 7 days'), r.purata_7], [t('Purata 28 hari lepas', 'Average of last 28 days'), r.purata_28], [t('Sama seperti minggu lepas', 'Same as last week'), r.minggu_lepas]]);
  const c = tepat.cukup, l = tepat.lebihan;
  buat('c-stok', t('Stok berlebihan selepas 7 hari', 'Stock left over after 7 days'), t(`Kedua-duanya mencukupi untuk kira-kira ${q(c.model_95)} minggu yang diuji. Lebih rendah lebih baik.`, `Both had enough stock in about ${q(c.model_95)} of the weeks tested. Lower is better.`), [[t('Kaedah ini, stok keselamatan tinggi', 'This method, high safety stock'), l.model_95, 1], [t(`Jualan minggu lepas + ${q(tepat.tambahan_rata)}`, `Last week's sales + ${q(tepat.tambahan_rata)}`), l.minggu_lepas_tambah]]);
  const had = [
    t(`Stok keselamatan rendah, sederhana dan tinggi mencukupi dalam ${q(c.model_80)}, ${q(c.model_90)} dan ${q(c.model_95)} minggu yang diuji. Kehabisan stok masih boleh berlaku.`, `Low, medium and high safety stock were enough in ${q(c.model_80)}, ${q(c.model_90)} and ${q(c.model_95)} of the weeks tested. You can still run out.`),
    t('Ia tidak tahu tentang Hari Raya, cuti sekolah, promosi atau hari gaji. Tambah sendiri untuk minggu sebegitu.', 'It does not know about Hari Raya, school holidays, promotions or payday. Add extra yourself for those weeks.'),
    t('Barang kering dan kedai Malaysia belum diuji. Ujian hanya meliputi 7 hari ke hadapan.', 'Dry goods and Malaysian shops have not been tested. The test only covers 7 days ahead.'),
    t('Ia tidak mengambil kira tarikh luput atau pesanan yang sedang dalam perjalanan. Masukkan pesanan itu ke dalam stok ada.', 'It does not consider expiry dates or orders already on the way. Include those orders in your stock figure.')];
  const li = had.map(x => el('li', '', x)), src = el('li'), a = el('a', '', 'FreshRetailNet-50K'); a.href = 'https://huggingface.co/datasets/Dingdong-Inc/FreshRetailNet-50K';
  src.append(t('Data ujian: ', 'Test data: '), a, t(' oleh Dingdong-Inc, lesen CC BY 4.0.', ' by Dingdong-Inc, CC BY 4.0 licence.')); $('had').replaceChildren(...li, src);
}
function tunjukRalat() {
  if (!ralat) return; const { kod, butir } = ralat, nl = { tarikh: 'date', barang: 'item', jualan: 'quantity' };
  $('ralat').textContent = {
    kosong: t('Fail ini kosong.', 'This file is empty.'), excel: t('Ini fail Excel. Dalam Excel, pilih Save As dan jenis CSV, kemudian muat naik fail CSV itu.', 'This is an Excel file. In Excel choose Save As, pick CSV, then upload the CSV.'),
    lajur: t(`Lajur tidak dijumpai: ${butir?.tiada?.join(', ')}. Baris pertama perlu ada tarikh, barang dan jualan. Lihat templat.`, `Missing columns: ${butir?.tiada?.map(x => nl[x]).join(', ')}. The first row needs date, item and quantity. See the template.`),
    tiada_baris: t('Tiada baris yang boleh dibaca. Tarikh perlu seperti 31/12/2026 atau 2026-12-31.', 'No readable rows. Dates should look like 31/12/2026 or 2026-12-31.'),
    pendek: t(`Fail ini hanya meliputi ${butir?.hari} hari. Sekurang-kurangnya 14 hari diperlukan, 8 minggu lebih baik.`, `This file covers only ${butir?.hari} days. At least 14 are needed, 8 weeks is better.`),
  }[kod] ?? t('Fail ini tidak dapat dibaca.', 'This file could not be read.');
}
const els = [...document.querySelectorAll('[data-en]')]; els.forEach(e => e.dataset.ms = e.textContent);
function bahasa(l) {
  L = l; document.documentElement.lang = l; try { localStorage.setItem('maz-lang', l); } catch {}
  els.forEach(e => e.textContent = e.dataset[l]);
  $('lang').textContent = l === 'ms' ? 'EN' : 'BM'; $('lang').setAttribute('aria-label', l === 'ms' ? 'Switch to English' : 'Tukar ke Bahasa Melayu');
  document.title = t('Ramalan stok kedai runcit', 'Grocery shop stock forecast') + ' | MAZ Global Tech Solutions';
  for (const [id, a, v] of [['hantar', [1, 2, 3, 5, 7, 14], 2], ['ulang', [1, 2, 3, 7, 14, 30], 7]]) { const s = $(id), k = s.value || v; s.replaceChildren(...a.map(n => new Option(n + ' ' + t('hari', n > 1 ? 'days' : 'day'), n))); s.value = k; }
  if (D) lukis(); tunjukRalat();
}
$('lang').addEventListener('click', () => bahasa(L === 'ms' ? 'en' : 'ms'));
for (const id of ['hantar', 'ulang', 'tahap']) $(id).addEventListener('change', lukis);
$('contoh').addEventListener('click', () => muat(kedaiContoh(hariIni())));
$('fail').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { if (/\.xlsx?$/i.test(f.name)) throw new RalatData('excel'); muat(bacaJualan(await f.text())); }
  catch (x) { ralat = x instanceof RalatData ? x : { kod: '?' }; tunjukRalat(); }
});
$('templat').addEventListener('click', () => { const a = el('a'); a.href = URL.createObjectURL(new Blob(['\uFEFF' + templatCSV(kedaiContoh(hariIni()))], { type: 'text/csv' })); a.download = 'templat-jualan.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); });
$('salin').addEventListener('click', async () => {
  const R = kira().filter(r => r.b.stok != null && r.kuantiti), b = $('salin'), asal = t(b.dataset.ms, b.dataset.en);
  const teks = R.length ? t('Pesanan ', 'Order ') + tarikh(hariIni(), { day: 'numeric', month: 'long', year: 'numeric' }) + '\n' + R.map(r => `- ${nama(r.b)}: ${no(r.kuantiti)}${r.b.pek > 1 ? ` (${no(r.kuantiti / r.b.pek)} ${t('pek', 'packs')})` : ''}`).join('\n') : '';
  let ok = false; if (teks) try { await navigator.clipboard.writeText(teks); ok = true; } catch {}
  b.textContent = ok ? t('Disalin', 'Copied') : teks ? t('Tidak dapat disalin', 'Could not copy') : t('Tiada pesanan', 'Nothing to order'); setTimeout(() => b.textContent = asal, 1800);
});
bahasa(L === 'en' ? 'en' : 'ms'); muat(kedaiContoh(hariIni()));
fetch('data/ketepatan.json').then(r => r.json()).then(j => { tepat = j; lukisTepat(); }).catch(() => { document.querySelector('.tepat').hidden = true; });
