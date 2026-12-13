"""Data mentah per kabupaten untuk bagian "Data daerahmu" di website.

Membaca dataset_gabungan_kabupaten.csv dan tetangga.json (kabupaten tetangga terdekat),
lalu menulis pangnusa-frontend/public/data_daerah.json.
Jalankan dari folder pangnusa-backend:  python buat_data_daerah.py
"""
import json
from pathlib import Path

import pandas as pd

data = pd.read_csv("dataset_gabungan_kabupaten.csv")
kab = data[data.jenis == "Kabupaten"]
TETANGGA = json.loads(Path("tetangga.json").read_text(encoding="utf-8"))


def terakhir(rows, kolom):
    """[tahun, nilai] terakhir yang tidak kosong, atau None."""
    ada = rows[["tahun", kolom]].dropna()
    return None if ada.empty else [int(ada.tahun.iloc[-1]), round(float(ada[kolom].iloc[-1]), 2)]


# Indikator FSVA: empat indikator ada di metode baru (sampai FSVA 2026), tiga lainnya hanya sampai FSVA 2024.
# rasio_nakes tidak dipakai: satuannya sulit dijelaskan untuk masyarakat umum.
INDIKATOR = {
    "miskin": "miskin_metode_baru", "stunting": "stunting_metode_baru", "tanpa_air": "tanpa_air_metode_baru",
    "sekolah_perempuan": "lama_sekolah_perempuan_metode_baru",
    "pengeluaran_pangan": "pengeluaran_pangan", "tanpa_listrik": "tanpa_listrik", "ahh": "ahh",
}

hasil = {}
for kode, rows in kab.sort_values("tahun").groupby("kode_bps"):
    padi = rows.set_index("tahun").produksi_padi_utama_ton.fillna(rows.set_index("tahun").produksi_padi_cadangan_ton).dropna()
    harga = rows.set_index("tahun").harga_beras_rp_kg
    hujan = rows.set_index("tahun").hujan_mm
    akhir = rows[rows.tahun == rows.tahun.max()].iloc[0]
    hasil[str(kode)] = {
        "padi": {str(t): round(v) for t, v in padi.items()},
        "padi_janapr": {str(t): round(v) for t, v in rows.set_index("tahun").produksi_padi_jan_apr_ton.dropna().items() if t >= 2025},
        "pangan_lain": {k: terakhir(rows, f"produksi_{k}_ton") for k in ("ubi_kayu", "ubi_jalar", "sagu")},
        "harga": {str(t): round(harga[t]) for t in (2025, 2026)},
        "harga_cv": round(float(akhir.harga_cv), 4),
        "hujan": round(float(akhir.hujan_mm)),
        "hujan_rata": round(float(hujan.loc[:2025].mean())),
        "suhu": round(float(akhir.suhu_c), 1),
        "suhu_rata": round(float(rows.set_index("tahun").suhu_c.loc[:2025].mean()), 2),
        "indikator": {k: terakhir(rows, kolom) for k, kolom in INDIKATOR.items()},
        "tetangga": TETANGGA[str(kode)],
    }

def edisi(k, kolom):
    """Nilai 416 kabupaten pada edisi terakhir indikator itu (FSVA 2026 untuk metode baru, FSVA 2024 untuk sisanya)."""
    return kab[kab.tahun == (2026 if kolom.endswith("_metode_baru") else 2024)][kolom]


meta = {
    "oni": round(float(kab[kab.tahun == 2026].oni.iloc[0]), 2),
    # Median nasional 416 kabupaten pada edisi yang sama, sebagai pembanding untuk awam.
    "median": {k: round(float(edisi(k, kolom).median()), 2) for k, kolom in INDIKATOR.items()},
    # Kuartil 25% dan 75%: dasar warna baik / sedang / kurang baik dibanding kabupaten lain.
    "kuartil": {k: [round(float(q), 2) for q in edisi(k, kolom).quantile([0.25, 0.75])] for k, kolom in INDIKATOR.items()},
}

out = Path("../pangnusa-frontend/public/data_daerah.json")
out.write_text(json.dumps({"meta": meta, "kabupaten": hasil}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print(f"{len(hasil)} kabupaten -> {out} ({out.stat().st_size / 1024:.0f} KB)")
assert len(hasil) == 416
