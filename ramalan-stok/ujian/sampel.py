"""Ambil sampel kedai dari FreshRetailNet-50K (CC BY 4.0). Kedai talaan dan kedai ujian tidak bertindih.
Guna: python3 sampel.py <folder parquet> <folder output>"""
import sys, json, numpy as np, pandas as pd
src, out = sys.argv[1:3]
c = ['store_id', 'product_id', 'dt', 'sale_amount', 'stock_hour6_22_cnt']
a = pd.concat([pd.read_parquet(f'{src}/{f}.parquet', columns=c) for f in ('train', 'eval')]).sort_values(c[:3])
n = a.groupby('store_id').product_id.nunique()
kedai = np.random.default_rng(42).permutation(n[n >= 30].index)
print('kedai dengan >=30 barang:', len(kedai))
for nama, ids in (('tala', kedai[:60]), ('uji', kedai[60:210])):
    s = a[a.store_id.isin(ids)]
    d = [[dict(y=g.sale_amount.round(3).tolist(), o=g.stock_hour6_22_cnt.tolist())
          for _, g in k.groupby('product_id') if len(g) == 97] for _, k in s.groupby('store_id')]
    json.dump(d, open(f'{out}/{nama}.json', 'w')); print(nama, len(d), 'kedai', sum(map(len, d)), 'barang')
