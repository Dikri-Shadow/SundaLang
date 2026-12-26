<p align="center"><img src="assets/logo.svg" width="96" alt="Logo SundaLang"></p>

# SundaLang: Loma Sukabumi, murni, lain Python

[![SundaLang](https://img.shields.io/badge/bahasa-Sunda%20loma%20Sukabumi-green)](https://github.com/yiaw/SundaLang)

Interpreter asli Basa Sunda, ditulis dina JavaScript (Node.js).
Teu aya Python, teu aya transpiler. Cara gawéna: Lexer → Parser (AST) → Interpreter.

```bash
git clone https://github.com/yiaw/SundaLang.git
cd SundaLang
./install.sh
sunda bahasa.snd
```

Loma = basa akrab / sapopoé, dipaké ka babaturan sabaya, lain basa lemes.
Kecap lila (`lamun`, `tinggalikeun`, `mimitian`, `rengse`) tetep jalan salaku alias.

## Jalankeun — `sunda x.snd`

`x` téh ngaran file, e.g. `bahasa.snd`:

```bash
sunda bahasa.snd
sunda contoh/01-wilujeng.snd
sunda            # REPL, promptna "euy> ", ketik 'beres' pikeun kaluar
sunda --help
```

File berekstensi `.snd` (file `.sunda` ogé bisa).

Pasang sakali di komputer anyar:

```bash
./install.sh
```

`install.sh` nyieun symlink `/usr/local/bin/sunda` → `sunda` di folder ieu,
sangkan `sunda` bisa dipaké ti folder mana waé. File `sunda` sorangan ukur
wrapper bash: `node sunda.js "$@"`.

## `bahasa.snd`

```sunda
aya cireng = 2
aya baso = 3
tempo cireng + baso
```

Hasil: `5`

## Sintaks loma Sukabumi

Blok maké `mimiti` … `beres`:

```sunda
aya nilai = 85

mun nilai >= 90 mimiti
  tempo "Alus pisan, euy! A"
lain mun nilai >= 75 mimiti
  tempo "Alus, euy! B"
lain mimiti
  tempo "Kudu diajar deui, atuh"
beres

salila itung < 3 mimiti
  tempo itung
  itung = itung + 1
beres

jieun tambah(a, b) mimiti
  balik a + b
beres
```

## Kecap konci — loma Sukabumi

| Loma (utama) | Hartina | Lemes / lila (alias) |
|---|---|---|
| `tempo` | tempo / lihat, print | `tinggalikeun`, `tulis` |
| `mun` | lamun / kalau | `lamun` |
| `teu` | henteu / tidak | `henteu` |
| `nanya` | tanya / input | `tanya` |
| `mimiti` | mimitian / mulai | `mimitian` |
| `beres` | rengse / selesai | `rengse` |
| `lanjut` | lajeng / teruskeun | `lajeng` |
| `jieun` | gawe / buat fungsi | `gawe` |
| `euweuh` | kosong / teu aya | `kosong` |
| `wilangan` | angka / bilangan | `angka` |
| `aya` | ada | — |
| `urang` | saya (loma) | — |
| `maneh` | kamu (loma) | — |

## File

- `sunda` — perintahna, `sunda x.snd`
- `sunda.js` — interpreter murni loma Sukabumi
- `install.sh` — pasang `sunda` ka `/usr/local/bin`
- `bahasa.snd` — conto utama
- `contoh/` — 8 conto `.snd`, kabéh dina loma Sukabumi, kabéh diuji jalan
- `tes/` — tes otomatis interpreter

## Tes

```bash
node --test tes/sunda.test.js
```

Tesna mariksa conto non-interaktif, kalkulator ti stdin, jeung paripolah
`nanya` waktu input béak (EOF): program eureun kalawan pesen kasalahan,
lain muter salamina.

## Batasan

- Interpreter leutik keur diajar jeung nyoba basa, lain keur aplikasi produksi.
- Fiturna ngawengku variabel, `mun`, `salila`, `keur`, fungsi `jieun`/`balik`, daptar, jeung fungsi bawaan `nanya`, `panjang`, `tulisan`, `wilangan`, `desimal`, `daptar`, `acak`. Teu aya modul, file, atawa jaringan ti jero program `.snd`.
- Butuh Node.js keur ngajalankeunana.

Lisensi: MIT, tempo `LICENSE`.
