# Lab Sirkuit — Simulator Elektronik Interaktif

Simulator rangkaian elektronik interaktif berbasis web (React + Vite + TypeScript + Tailwind CSS).

## Menjalankan secara lokal

```bash
npm ci
npm run dev        # mode pengembangan
npm run typecheck  # pemeriksaan tipe TypeScript
npm test           # uji regresi solver, netlist, dan katalog
npm run build      # build produksi ke folder dist/
npm run preview    # pratinjau hasil build
```

Butuh Node.js 22 (lihat `.nvmrc`).

## GitHub Actions (CI/CD)

### Workflow CI (`.github/workflows/ci.yml`)

Workflow **CI** berjalan pada setiap push (semua branch), setiap pull request ke `main`, dan secara manual (`workflow_dispatch`). Isinya dua job:

1. **Verifikasi identitas commit** — menjalankan `scripts/verify-git-identity.mjs` terhadap commit-commit baru (rentang `base..head` pada PR/push). Wajib lolos.
2. **Website (typecheck & build)** — `npm ci`, `npm audit --audit-level=high`, `npm run typecheck`, `npm run build`, `npm test` (uji solver/netlist/katalog), lalu mengunggah `dist/` sebagai artifact.

### Workflow Deploy (`.github/workflows/pages.yml`)

Workflow **Deploy website ke GitHub Pages** berjalan pada push ke `main` (dan manual). Setelah typecheck + build berhasil, hasilnya dideploy ke GitHub Pages.

> Aktifkan dulu di GitHub: **Settings → Pages → Source: GitHub Actions**.

## Aturan identitas commit

Setiap commit **wajib** menggunakan identitas pemilik repository berikut, persis:

- **Name:** `Delta-Polder-Indonesia`
- **Email:** `Anakkostbgusop2@gmail.com`

Author **dan** committer harus sama persis dengan identitas di atas. Dilarang mencantumkan nama/email AI, bot, Arena, maupun trailer co-author pihak lain.

Pengecualian committer yang sempit: **author selalu wajib persis tanpa pengecualian**. Committer boleh berupa identitas noreply GitHub (`noreply@github.com` / `*@users.noreply.github.com`) karena GitHub menetapkannya otomatis saat PR di-merge (rebase/squash/merge) — hal itu di luar kendali author. Committer manusia lain tetap ditolak oleh `scripts/verify-git-identity.mjs`.

Atur identitas secara lokal sebelum commit:

```bash
git config user.name "Delta-Polder-Indonesia"
git config user.email "Anakkostbgusop2@gmail.com"
```

Commit dan verifikasi:

```bash
git commit --no-verify -m "Pesan commit"
# Jika amend, wajib tambahkan --reset-author agar author ikut diperbarui:
# git commit --amend --no-verify --reset-author

git log -1 --format=fuller          # pastikan author & committer sudah benar
node scripts/verify-git-identity.mjs # pemeriksaan lokal sebelum push
```

Jika ada satu saja commit yang tidak cocok, **hentikan proses** — jangan commit/push. Push hanya ke branch pekerjaan, bukan langsung ke `main`, dan jangan force push tanpa izin eksplisit.

## Komponen yang tersedia

Palet komponen dikelompokkan sebagai berikut (323 jenis, 22 grup). Simbol-simbolnya diadopsi dari pustaka komponen elektro (draw.io): setiap gaya simbol (IEC/ANSI/bentuk paket) menjadi entri palet sendiri, dan yang belum punya model khusus memakai model terdekat (resistor/dioda/saklar/sumber/VCVS/RL).

- **Sumber Tegangan & Arus** — Sumber DC/AC (sinus/kotak/segitiga/pulsa), Sumber Arus DC/AC, Generator Fungsi dan VCCS (24 jenis)
- **Baterai & Sel Surya** — Baterai (dengan resistansi internal, banyak gaya), Sel Surya (7 jenis)
- **Ground** — Ground ANSI/segitiga/chassis/garis (8 jenis)
- **Antena** — Antena Y, dipol, loop, monopol, terminal antena (6 jenis)
- **Resistor & Potensiometer** — Resistor (IEC/ANSI/fusible/tap/tapak tengah), Resistor Variabel, Potensiometer geser/putar (25 jenis)
- **Kapasitor** — Kapasitor polar/ganda/feedthrough/seri, Kapasitor Variabel (17 jenis)
- **Induktor** — Induktor inti/batang/kopling, Induktor Variabel (18 jenis)
- **Transformator** — Transformator inti udara/ferit/toroidal, variabel, indikator tap, simbol 3-fasa ekuivalen, dan autotransformator 3-terminal (14 jenis)
- **Kristal** — Kristal berbagai paket (7 jenis)
- **Dioda & LED** — Dioda/Zener/DIAC (banyak gaya), LED (panah/lingkaran/kubah), Fotodioda, Schottky, dan TVS satu arah (26 jenis)
- **Transistor & MOSFET** — BJT NPN/PNP, MOSFET-N/P (lingkaran/kanal tebal), Fototransistor, JFET kanal-N/P, dan IGBT kanal-N (28 jenis)
- **IC & Penguat** — Op-Amp & Komparator (banyak gaya), IC Voltage Regulator (tetap/adjustable/negatif), Optocoupler (12 jenis)
- **Tabung Vakum** — Dioda, Trioda, Trioda Ganda, Tetroda, Pentoda, Tabung Foto (7 jenis)
- **Saklar** — SPST (pisau/tekan/pemutus/reed, dll.), SPDT, DPDT, Saklar Pemutar 2–4 kontak (48 jenis)
- **Relai & Sekering** — Relai, Sekering (4 jenis)
- **Sensor** — LDR/Fotoresistor, Termistor NTC (9 jenis)
- **Meter & Pengukur** — Amperemeter (termasuk jarum analog), Voltmeter (6 jenis)
- **Lampu, Display & Beban** — Lampu Pijar (banyak gaya), Display Seven-Segment, Beban Variabel/Impedansi (14 jenis)
- **Audio & Motor** — Buzzer, Speaker, Headphone, Motor DC (8 jenis)
- **Logika Digital** — Gerbang AND, OR, NAND, NOR, XOR, XNOR, NOT, Buffer, Flip-Flop D, JK, SR, dan T (12 jenis)
- **Terminal** — Terminal T, garpu, pisau, blok terminal (5 jenis)
- **Konektor & Soket** — Konektor, steker, jumper, soket USB/D-Sub/stopkontak (18 jenis)

Model komponen bersifat edukatif dan disederhanakan: JFET/IGBT memakai saklar terkendali, VCCS memakai stamping MNA, dioda Schottky/TVS memakai model piecewise-linear, sedangkan transistor/relai/optocoupler/trioda dan gerbang logika/flip-flop memakai model ideal yang dijelaskan di palet/inspector. Transformator memakai model ideal; varian 3-fasa hanya ekuivalen satu pasangan primer-sekunder, sedangkan autotransformator memiliki terminal bersama yang benar-benar terhubung. Transformator dapat diatur jumlah lilitan primer/sekunder (Np/Ns; rasio belitan mengikutinya) dan resistansi lilitan primer/sekunder — default 0 Ω berarti ideal, nilai lebih besar dari 0 memodelkan rugi tembaga. Saturasi, rugi inti, induktansi bocor, inrush, dan respons frekuensi belum dimodelkan. Flip-flop D/JK/T dipicu tepi naik clock dan SR adalah latch peka level. Sekering putus otomatis bila arus melebihi rating (tekan **Reset** untuk mengganti). **Kabel:** klik pin untuk mulai, klik titik grid kosong untuk menambah titik perantara (kabel mengikuti titik-titik itu dengan ruas siku-siku), lalu klik pin tujuan. **Esc** membatalkan; dobel-klik kabel untuk membalik urutan tikungan. IC LM317 (adjustable) menghitung output sebagai **Vout = 1,25 V × (1 + R2/R1)**: R1 dipasang antara OUT dan ADJ, R2 (atau potensiometer) antara ADJ dan ground; arus ADJ diabaikan dan tanpa R1 output 1,25 V. Kapasitor menampilkan tanda kutub **+/−** pada kakinya dan kapasitansinya diatur dalam **µF** (input angka polos dibaca µF; teks seperti `4.7u` atau `4.7uF` dibaca SI penuh). Setiap kapasitor memiliki **rating tegangan maksimum** (V); bila tegangan melebihi rating, inspector menampilkan peringatan "Tegangan berlebih!" — rating hanya penanda, tidak memutus rangkaian.
