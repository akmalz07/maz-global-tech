# Ramalan stok kedai runcit

Halaman statik untuk pemilik kedai: muat naik CSV jualan harian, lihat barang yang akan habis, bila, dan berapa perlu dipesan. Semua pengiraan berlaku dalam pelayar.

- `js/ramal.js`: ramalan (purata berwajaran masa × corak hari minggu, hari stok habis diketepikan) dan kuantiti pesanan.
- `js/data.js`: pembaca CSV dan kedai contoh (nombor simulasi).
- `data/ketepatan.json`: keputusan ujian yang dipaparkan pada halaman.

## Ujian

`npm test` menjalankan ujian unit.

Ketepatan diukur dengan [FreshRetailNet-50K](https://huggingface.co/datasets/Dingdong-Inc/FreshRetailNet-50K) (Dingdong-Inc, CC BY 4.0). Tetapan dipilih pada 60 kedai dan 90 hari pertama; keputusan dikira sekali pada 150 kedai lain, untuk 7 hari selepas itu.

```
python3 ujian/sampel.py <folder train.parquet dan eval.parquet> <folder output>
node ujian/nilai.js <folder output>
```

Permintaan sebenar tidak diketahui apabila stok habis, jadi hari sedemikian tidak dikira dalam ralat, dan ujian stok 7 hari hanya guna 1,248 minggu tanpa sebarang kehabisan stok. Minggu itu mungkin lebih tenang daripada biasa.
