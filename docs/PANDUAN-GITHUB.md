# Panduan GitHub Tim

Repo: https://github.com/james-evanda/AXIS-2026---James-Igor-Jevon-Albert

Semua perintah di bawah dijalankan di **cmd** dari folder proyek:

```
cd /d "D:\Coding Berat\Project Pribadi\ALBERA"
```

## Prinsip

1. `main` selalu berisi versi yang jalan. Tidak ada yang push langsung ke `main` setelah langkah 2.
2. Satu fitur, satu branch, satu Pull Request (PR).
3. PR di-review teman dulu baru di-merge.
4. Commit kecil, pesan pendek dan jelas dalam Bahasa Indonesia. Contoh: `tambah form izin operator`, `perbaiki validasi tanggal izin`.
5. Tidak ada baris `Co-authored-by` di pesan commit.
6. Jangan commit kata sandi, token, atau data pribadi.

## Langkah 1: Cek identitas Git (sekali di tiap laptop)

```
git config --global user.name
git config --global user.email
```

Kalau kosong atau salah, isi dengan nama dan email akun GitHub masing-masing:

```
git config --global user.name "Nama Kamu"
git config --global user.email "email-github-kamu@contoh.com"
```

## Langkah 2: Siapkan `main` (hanya James, sekali)

Cek dulu kondisi repo di laptop:

```
git status
```

**Kalau muncul `fatal: not a git repository`** (belum pernah push apa pun):

```
git init -b main
git remote add origin https://github.com/james-evanda/AXIS-2026---James-Igor-Jevon-Albert.git
git add README.md LICENSE .gitignore docs/PANDUAN-PENGGUNAAN.md docs/CHECKLIST-PENGUMPULAN.md docs/PEMBAGIAN-TUGAS.md docs/PANDUAN-GITHUB.md
git commit -m "init struktur repo sesuai template AXIS"
git push -u origin main
```

**Kalau sudah pernah push versi lama ke `main`**: lewati langkah ini, lanjut ke Langkah 3.

## Langkah 3: Atur repo di GitHub (hanya James, sekali)

1. **Settings → Collaborators → Add people**: undang akun GitHub teman.
2. **Settings → Branches → Add branch ruleset** (atau *Add rule*) untuk `main`:
   - centang **Require a pull request before merging**
   - **Required approvals: 1**
   - centang **Block force pushes**
3. **Settings → General → Pull Requests**: biarkan **Allow squash merging** aktif.

Mulai dari sini, `main` hanya bisa diubah lewat PR.

## Langkah 4: Branch fondasi (James)

```
git checkout main
git pull
git checkout -b fitur/fondasi-baru
```

Hapus file versi lama (kalau dulu sudah ter-commit). Kalau ada yang menjawab `did not match any files`, abaikan saja:

```
git rm -r --ignore-unmatch css/style.css js/app.js js/store.js js/utils.js js/views-pekerja.js js/views-admin.js js/views-manajemen.js
del /q css\style.css js\app.js js\store.js js\utils.js js\views-pekerja.js js\views-admin.js js\views-manajemen.js 2>nul
```

Commit per bagian supaya riwayatnya enak dibaca:

```
git add css/umum.css css/operator.css css/kantor.css
git commit -m "tambah gaya dasar sesuai desain v3"

git add js/umum.js js/data.js
git commit -m "tambah fungsi umum dan data contoh"

git add index.html css/login.css js/login.js
git commit -m "tambah halaman login"

git add operator admin manajemen js/operator js/admin js/manajemen
git commit -m "tambah kerangka semua halaman"

git add README.md docs .gitignore
git commit -m "update readme dan dokumen tim"

git status
git push -u origin fitur/fondasi-baru
```

`git status` sebelum push harus bersih (`nothing to commit`). Kalau masih ada file merah, cek dulu apakah file itu memang perlu masuk.

## Langkah 5: Buka Pull Request

1. Buka repo di GitHub, klik **Compare & pull request** di kotak kuning.
2. Base: `main`, compare: `fitur/fondasi-baru`.
3. Judul: `Fondasi desain v3`.
4. Deskripsi, isi seperti ini:

```
Apa yang berubah
- warna dan komponen dari figma v3
- login ID + kata sandi
- kerangka 21 halaman

Cara cek
1. buka index.html
2. klik Coba cepat > Operator, lalu Masuk
3. coba juga Admin dan Manajemen
```

5. Di kanan, **Reviewers**: pilih teman.
6. Teman membuka tab **Files changed**, mencoba di laptopnya, lalu **Review changes → Approve**.
7. Klik **Squash and merge**, lalu **Delete branch**.

Teman mencoba PR di laptopnya:

```
git fetch origin
git checkout fitur/fondasi-baru
```

## Langkah 6: Setelah merge, semua update

```
git checkout main
git pull
```

Teman yang belum pernah clone:

```
git clone https://github.com/james-evanda/AXIS-2026---James-Igor-Jevon-Albert.git
cd AXIS-2026---James-Igor-Jevon-Albert
```

## Langkah 7: Mengerjakan fitur (berulang, dua orang)

Lihat pembagian di `docs/PEMBAGIAN-TUGAS.md`.

```
git checkout main
git pull
git checkout -b fitur/izin
```

Kerjakan halaman milikmu saja. Commit tiap ada bagian yang jalan:

```
git add operator/izin.html js/operator/izin.js
git commit -m "tambah form izin operator"
git push -u origin fitur/izin
```

Push berikutnya cukup `git push`. Lalu buat PR seperti Langkah 5.

## Kalau `main` sudah berubah waktu fiturmu belum selesai

```
git checkout main
git pull
git checkout fitur/izin
git merge main
```

Kalau muncul **CONFLICT**:

1. Buka file yang disebut di VS Code. Bagian bentrok ditandai `<<<<<<<`, `=======`, `>>>>>>>`.
2. Pilih **Accept Current**, **Accept Incoming**, atau **Accept Both**, lalu rapikan.
3. Simpan, lalu:

```
git add nama-file-yang-bentrok
git commit -m "gabung main ke fitur/izin"
git push
```

Kalau bingung, berhenti dan tanya teman sebelum commit.

## Perintah darurat

| Masalah | Perintah |
| --- | --- |
| Salah ketik pesan commit terakhir (belum push) | `git commit --amend -m "pesan baru"` |
| Lupa memasukkan file ke commit terakhir (belum push) | `git add file` lalu `git commit --amend --no-edit` |
| Batalkan perubahan satu file yang belum di-commit | `git restore nama-file` |
| Terlanjur kerja di `main` | `git checkout -b fitur/nama` (perubahan ikut pindah) |
| Lihat riwayat singkat | `git log --oneline --graph -15` |

Jangan pakai `git push --force` ke branch yang sedang dipakai teman.

## Cek terakhir sebelum kumpul (9 Des, sebelum 23.59)

```
git checkout main
git pull
git log --format="%h %an %s" -20
```

- Pastikan semua PR sudah di-merge.
- Pastikan tidak ada `Co-authored-by` dengan perintah `git log --format=%B | findstr /i "co-authored"`. Hasilnya harus kosong.
- Buka repo dalam mode Incognito dan pastikan bisa diakses publik (**Settings → General → Change visibility → Public**).
- Tempel link repo di form pengumpulan, bukan link profil.
