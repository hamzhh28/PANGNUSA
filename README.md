# PANGNUSA

Aplikasi web untuk masyarakat umum yang meramal apakah produksi pangan tiap kabupaten cukup untuk penduduknya. Ramalannya adalah NCPR FSVA 2027 untuk 416 kabupaten, dibuat dengan model FT-Transformer dari data panen padi Januari–April 2026, harga beras, cuaca, dan indikator FSVA.

## Isi repo

```
pangnusa-backend/
  Kelompok_6_FT_Transformer_v2.ipynb   notebook model; menghasilkan ncpr_2027.json
  dataset_gabungan_kabupaten.csv       dataset gabungan 2018–2026
  hasil/                               bobot model run Colab resmi
  buat_data_daerah.py                  membuat data_daerah.json (data mentah untuk "Dari mana ramalan ini?")
  tetangga.json                        daftar kabupaten tetangga terdekat
pangnusa-frontend/
  public/                              data JSON, peta batas wilayah, ikon, manifest dan service worker (PWA)
  src/
    AppLayout.tsx                      menu atas (layar lebar) dan menu bawah (HP)
    data/ncpr.ts                       memuat dan memeriksa ncpr_2027.json
    data/daerah.ts                     daerah pilihan pengguna, label status, format angka
    pages/                             Pilih, Daerah, Kalkulator, Jelajahi, Tentang
.github/workflows/                     menjalankan ulang notebook saat dataset berubah
```

## Alur data

| File di `pangnusa-frontend/public/` | Dibuat oleh |
|---|---|
| `ncpr_2027.json` | notebook (Colab, atau GitHub Actions dengan bobot di `hasil/`) |
| `data_daerah.json` | `python buat_data_daerah.py` dari folder `pangnusa-backend` |
| `peta_kabupaten.json` | batas wilayah, dipakai tombol "Pakai lokasi HP" |

## Menjalankan website

```
cd pangnusa-frontend
npm install
npm run dev
```

`npm run build` membuat versi produksi di `dist/`. Website dideploy di Vercel; service worker (PWA) hanya aktif di versi produksi.
