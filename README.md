# Lab Sirkuit — Simulator Elektronik Interaktif

Simulator rangkaian elektronik interaktif berbasis web (React + Vite + TypeScript + Tailwind CSS).

## Menjalankan secara lokal

```bash
npm ci
npm run dev        # mode pengembangan
npm run typecheck  # pemeriksaan tipe TypeScript
npm run build      # build produksi ke folder dist/
npm run preview    # pratinjau hasil build
```

Butuh Node.js 22 (lihat `.nvmrc`).

## GitHub Actions (CI/CD)

### Workflow CI (`.github/workflows/ci.yml`)

Workflow **CI** berjalan pada setiap push (semua branch), setiap pull request ke `main`, dan secara manual (`workflow_dispatch`). Isinya dua job:

1. **Verifikasi identitas commit** — menjalankan `scripts/verify-git-identity.mjs` terhadap commit-commit baru (rentang `base..head` pada PR/push). Wajib lolos.
2. **Website (typecheck & build)** — `npm ci`, `npm run typecheck`, `npm run build`, lalu mengunggah `dist/` sebagai artifact.

### Workflow Deploy (`.github/workflows/pages.yml`)

Workflow **Deploy website ke GitHub Pages** berjalan pada push ke `main` (dan manual). Setelah typecheck + build berhasil, hasilnya dideploy ke GitHub Pages.

> Aktifkan dulu di GitHub: **Settings → Pages → Source: GitHub Actions**.

## Aturan identitas commit

Setiap commit **wajib** menggunakan identitas pemilik repository berikut, persis:

- **Name:** `Delta-Polder-Indonesia`
- **Email:** `anakkostbgusop2@gmail.com`

Author **dan** committer harus sama persis dengan identitas di atas. Dilarang mencantumkan nama/email AI, bot, Arena, maupun trailer co-author pihak lain.

Pengecualian committer yang sempit: **author selalu wajib persis tanpa pengecualian**. Committer boleh berupa identitas noreply GitHub (`noreply@github.com` / `*@users.noreply.github.com`) karena GitHub menetapkannya otomatis saat PR di-merge (rebase/squash/merge) — hal itu di luar kendali author. Committer manusia lain tetap ditolak oleh `scripts/verify-git-identity.mjs`.

Atur identitas secara lokal sebelum commit:

```bash
git config user.name "Delta-Polder-Indonesia"
git config user.email "anakkostbgusop2@gmail.com"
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

Palet komponen dikelompokkan sebagai berikut (51 jenis):

- **Sumber & Daya** — Sumber DC, Sumber AC (sinus/kotak/segitiga), Baterai (dengan resistansi internal), Sumber Arus DC, Sumber Arus AC, Sel Surya, Ground
- **Pasif** — Resistor, Resistor Variabel, Potensiometer, Kapasitor, Kapasitor Variabel, Induktor, Induktor Variabel, Kristal, Transformator
- **Aktif & Semikonduktor** — Dioda, Dioda Zener, LED, Fotodioda, Transistor NPN, Transistor PNP, MOSFET-N, MOSFET-P, Op-Amp, Optocoupler, Trioda (Tabung Vakum)
- **Saklar & Relai** — Saklar, Saklar SPDT, Relai, Sekering
- **Sensor & Pengukur** — LDR (Fotoresistor), Termistor NTC, Amperemeter, Voltmeter
- **Beban & Output** — Lampu Pijar, Buzzer, Speaker, Motor DC
- **Logika Digital** — Gerbang AND, OR, NAND, NOR, XOR, XNOR, NOT, Buffer, Flip-Flop D, JK, SR, dan T

Transistor, relai, op-amp, optocoupler, trioda, dan gerbang logika/flip-flop memakai model ideal yang disederhanakan (saklar terkendali untuk transistor/relai/optocoupler/trioda, VCVS untuk op-amp, sumber tegangan logika untuk gerbang; flip-flop D/JK/T dipicu tepi naik clock dan SR adalah latch peka level) — lihat deskripsi tiap komponen di palet/inspector. Sekering putus otomatis bila arus melebihi rating (tekan **Reset** untuk mengganti).
