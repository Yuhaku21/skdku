# Ruang SKD — Tryout SKD

Aplikasi latihan tryout TIU, TKP, dan TWK berbasis HTML, CSS, dan JavaScript tanpa proses build.

## Menjalankan aplikasi

Pastikan Node.js dan npm sudah terpasang, lalu jalankan dari folder proyek:

```powershell
npm start
```

Buka `http://localhost:3030` di browser. Hentikan server dengan `Ctrl+C`. Bank soal dimuat melalui `fetch`, jadi jangan buka `index.html` langsung sebagai file.

Untuk memakai login, pembuatan akun, leaderboard, dan ulasan lokal, server juga memerlukan `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `ADMIN_USERNAME`, dan `ADMIN_PASSWORD` di environment proses. Semua formulir login dan pendaftaran akun dilindungi Cloudflare Turnstile dan memerlukan `TURNSTILE_SITE_KEY` serta `TURNSTILE_SECRET_KEY`. Pengiriman laporan bug memerlukan `DISCORD_BUG_REPORT_WEBHOOK_URL` di environment server. E-book menggunakan tautan default yang telah dikonfigurasi; atur `EBOOK_URL` jika ingin menggantinya dengan tautan HTTPS lain.

Untuk mengisi leaderboard dengan lima akun contoh Indonesia di database Redis yang sedang dikonfigurasi, jalankan `npm run seed:leaderboard`. Skor CAT dummy yang diurutkan adalah 465, 420, 380, 340, dan 300 poin. Skrip ini menambah skor dummy (bukan akun yang bisa login) dan menyembunyikannya dari daftar akun admin. Gunakan hanya pada database development/preview, bukan production.

## Fitur

- Login pengguna dan admin memakai sesi aman dari API server dan dilindungi Cloudflare Turnstile. Pengunjung dapat mendaftar sendiri untuk paket Starter gratis yang berlaku 1 hari setelah menyelesaikan CAPTCHA; pendaftaran otomatis membuat sesi pengguna. Pembuatan akun admin juga memerlukan CAPTCHA dan mendukung masa berlaku 1 hari, 7 hari, atau selamanya. Akun Starter yang kedaluwarsa tetap dapat login, tetapi fitur latihan, simulasi CAT, dan analisis terkunci sampai akun di-upgrade. Admin dapat melihat username, email, dan masa berlaku akun, serta meng-upgrade akun ke 7 hari atau selamanya dari tabel pengelolaan. Pengguna perlu memuat ulang halaman agar sesi aktif menerapkan paket baru. Password pengguna disimpan sebagai hash PBKDF2.
- Admin yang berhasil login diarahkan ke `/admin`, dengan kartu total pengguna serta jumlah ulasan/rating dan rata-rata bintang. Navigasi admin menyediakan Dashboard, Admin Register, Bank Soal, dan badge jumlah laporan bug.
- Pengguna dapat mengirim laporan bug dari Profil dengan deskripsi dan gambar pendukung. Laporan teks ditampilkan di `/admin-bug-reports` dalam tabel yang dapat dicari dan dipaginasi; admin dapat menandai laporan telah diperbaiki untuk menghapusnya. Gambar dikirim sebagai lampiran ke Discord melalui webhook server.
- Halaman `/bank-soal` memungkinkan admin melihat, mencari, dan memfilter soal TIU/TKP/TWK serta mengimpor file JSON untuk bank tryout reguler atau Simulasi CAT. Impor divalidasi di server, dibatasi maksimal 1 MB/300 soal per file, menolak ID duplikat, dan disimpan di Upstash Redis. Semua soal impor wajib berlabel `mudah`, `menengah`, atau `sulit`; admin dapat mempertahankan label dari JSON atau menetapkan satu tingkat untuk seluruh file. Label dipakai untuk pemilihan soal tryout reguler dan menjadi informasi pada bank CAT. Bank tambahan otomatis tersedia di sesi tryout/CAT baru.
- Admin dapat menambahkan satu soal TIU figural beserta gambar soal dan lima gambar opsi melalui formulir di `/bank-soal`, lalu memilih bank Tryout Reguler, Simulasi CAT, atau keduanya. PNG/JPG/WebP dikompres di browser menjadi WebP (maksimal 120 KB per gambar) dan disimpan di Upstash Redis bersama metadata soal. Gambar hanya ditampilkan kepada pengguna yang login.
- Landing page publik menampilkan hero dengan tombol login, informasi aplikasi, leaderboard Top 5 simulasi CAT terbaru (skor maksimal 550 dan rincian TIU, TKP, TWK), leaderboard Top 5 Rank XP, serta ulasan terbaru dari pengguna. Tombol pintas menggulir ke masing-masing tabel leaderboard.
- Landing page menampilkan paket Starter gratis (1 hari, 10 soal), Tempur (7 hari, 15 soal, diskon dari Rp50.000 menjadi Rp30.000), dan Victory (selamanya, diskon dari Rp70.000 menjadi Rp50.000) dengan benefit fitur materi belajar. Tombol “Daftar sekarang” menuju bagian paket; tombol “Saya sudah punya akun” membuka login pengguna. Starter membuka card daftar/masuk, sedangkan Tempur dan Victory menggunakan alur pemesanan WhatsApp.
- Pengunjung baru yang belum login melihat popup beranimasi satu kali per browser. “Daftar sekarang” mengarahkan ke pilihan paket, sedangkan “Saya sudah punya akun” membuka login bersama untuk akun Starter, Tempur, dan Victory.
- Landing page menyediakan section manfaat SKDKU dan panduan order: Starter dapat langsung mendaftar, sedangkan pengguna Tempur/Victory menghubungi admin via WhatsApp untuk aktivasi.
- SEO landing page mencakup canonical URL, metadata Open Graph/Twitter dengan gambar pratinjau SKDKU, favicon, data terstruktur, `robots.txt`, dan `sitemap.xml`.
- Dashboard pengguna menampilkan progres akumulasi TIU, TKP, dan TWK terhadap target masing-masing 80, 156, dan 65. Skor tiap sesi tryout (maksimal 100) ditambahkan ke akumulasi jenis tes terkait. Akun Starter membuka progres dan kunci jawaban setelah menyelesaikan sedikitnya satu tryout TIU, TKP, dan TWK; CTA upgrade menampilkan paket Tempur/Victory beserta benefit dan tautan WhatsApp.
- Rank dan XP pengguna dihitung dari hasil tryout yang diverifikasi server: nilai minimal 70 memberi 50 XP, selain itu 10 XP. Nilai Simulasi CAT dinormalisasi ke skala 0–100 untuk ambang XP. Dashboard menampilkan tujuh rank, total XP, progres menuju rank berikutnya, dan riwayat XP; hasil, XP, serta pembaruan progres disimpan atomik di Upstash Redis dengan ID hasil unik.
- Navigasi akun menyediakan Beranda, Latihan, Simulasi CAT, Analisis, Soal Tersimpan, dan Profil. Semua paket Starter, Tempur, dan Victory dapat menandai soal saat mengerjakan tryout/CAT atau materi latihan, maupun ketika meninjau pembahasan yang terbuka. Koleksi dapat dikelola dari Soal Tersimpan; penanda disimpan lokal per akun di browser dan tidak disinkronkan antarperangkat. Profil memungkinkan pengguna mengubah nama akun serta mengunggah foto yang otomatis dipotong persegi dan diperkecil sebelum disimpan di Upstash; foto ditampilkan di ulasan dan leaderboard.
- Akun Victory dapat mencetak atau menyimpan sertifikat pencapaian setelah skor akumulasi mencapai seluruh target TIU, TKP, dan TWK. Sertifikat merupakan apresiasi latihan SKDKU, bukan sertifikat resmi instansi pemerintah.
- Menu Latihan menyediakan materi bertahap TIU (12 level), TKP (8 level), dan TWK (8 level). TIU mencakup numerik, deret, analogi, verbal, silogisme, logika bersyarat, dan urutan analitis; soal figural dapat digunakan pada tryout TIU reguler maupun Simulasi CAT jika dimasukkan ke bank tujuan tersebut. TKP dan TWK dikelompokkan sesuai kategori pada bank soal masing-masing. Tiap level menampilkan materi sebelum latihan tanpa timer, skor, kunci jawaban, dan pembahasan untuk jawaban yang salah. Menyelesaikan level membuka level berikutnya; progres dan riwayat sesi latihan tersimpan lokal per akun di browser.
- Beranda merangkum jumlah soal yang dikerjakan, menampilkan peringkat leaderboard berbasis simulasi CAT, dan menyediakan akses fitur sesuai paket. Tempur dan Victory dapat mengikuti simulasi CAT 110 soal/100 menit yang dikelompokkan berurutan: TWK 30, TIU 35, dan TKP 45. Tombol bagian membantu pengguna berpindah dan memilih soal pada tiap materi; skor maksimal simulasi 550 dan digunakan untuk leaderboard. Dashboard menampilkan skor CAT terbaru, terbaik, perubahan hingga enam simulasi terakhir dengan format skor yang sama, serta rincian perubahan tiap subtes. Leaderboard format baru dipisahkan dari skor 100 soal lama agar peringkat tidak mencampur skala; data lama tidak dihapus. Starter melihat CTA upgrade. Ambang nilai latihan adalah TWK 65, TIU 80, dan TKP 156. Untuk bank TKP yang tersedia, simulasi memberi 5 poin untuk opsi terbaik, 1 poin pada opsi lain yang dipilih, dan 0 jika tidak dijawab; simulasi ini bukan penilaian CAT resmi.
- Skor simulasi CAT disimpan terpisah dari akumulasi progres tryout reguler; leaderboard hanya menggunakan hasil CAT terbaru tiap peserta. Riwayat aktivitas dan kategori jawaban disimpan lokal di browser pada perangkat masing-masing. Analisis Belajar khusus Victory merangkum akurasi topik dari sesi baru, membandingkan dua sesi terakhir per topik, dan merekomendasikan materi latihan; data sesi lama yang tidak memiliki rincian kategori tidak dihitung.
- Pengguna paket Victory memilih tingkat mudah (10 soal, 12 menit), menengah (30 soal, 32 menit), atau sulit (50 soal, 52 menit). Tingkat dipilih dari label setiap soal dengan komposisi progresif; jawaban sesi juga divalidasi server terhadap tingkat yang dipilih. Bank soal diputar acak tanpa pengulangan pada tiap tingkat. Paket Starter/Tempur tetap memilih soal acak dari seluruh tingkat, sedangkan Simulasi CAT tetap memakai aturan komposisinya sendiri.
- Batas tryout reguler mengikuti masa berlaku akun: akun 1 hari mendapat 10 soal/12 menit, akun 7 hari mendapat 15 soal/16 menit, dan akun selamanya dapat memilih tingkat kesulitan. Simulasi CAT terpisah tersedia untuk akun 7 hari dan selamanya.
- E-book hanya dapat diakses akun Tempur (7 hari) dan Victory (selamanya), melalui endpoint yang memeriksa sesi pengguna. Endpoint menggunakan tautan default e-book dan dapat dioverride melalui `EBOOK_URL` HTTPS; pastikan izin berbagi di penyedia file mengizinkan pengguna membukanya.
- Tryout menyediakan navigasi soal, penanda jawaban, skor persentase, dan pembahasan untuk jawaban salah atau yang belum dijawab.
- Halaman ulasan dengan rating 1–5 bintang dan komentar yang dibagikan ke semua pengguna melalui API server, lalu diperbarui otomatis setiap 15 detik. Nama pengulas diambil dari sesi login server. Saat dijalankan lokal, data ulasan disimpan di `data/reviews.json`; saat di Vercel, API menggunakan Upstash Redis.
- Semua soal disimpan dalam file JSON lokal sesuai kategori. Tryout tidak membutuhkan API key atau koneksi ke layanan AI.
- Jalankan pengujian dengan `npm test`; tes XP dan rank memakai Redis tiruan dan tidak memerlukan kredensial eksternal.
- Riwayat latihan dan tryout tetap tersimpan lokal di browser, tidak disinkronkan antarperangkat. Total progres disimpan terpisah dari riwayat yang dibatasi; aktivitas baru menghitung soal yang benar-benar dijawab, sedangkan riwayat tryout lama memakai jumlah soal sesi.

## Menambah bank soal

Bank soal bawaan ada di `question.json` (TIU), `tkp.json` (TKP), dan `twk.json` (TWK). Admin dapat menambah bank tanpa mengubah file tersebut melalui `/bank-soal`: pilih tujuan Tryout Reguler atau Simulasi CAT, kategori TIU/TKP/TWK, lalu unggah file JSON. Pilih “Ikuti label di JSON” atau tetapkan tingkat yang sama untuk seluruh soal dalam file. Soal baru disimpan di Redis agar dapat digunakan di deployment serverless dan pada sesi selanjutnya. Setiap soal adalah satu objek di dalam array JSON dengan urutan field yang konsisten:

```json
{
  "id": "m-139",
  "category": "PENALARAN NUMERIK",
  "difficulty": "mudah",
  "question": "Berapakah hasil 12 + 8?",
  "options": ["18", "19", "20", "21", "22"],
  "answer": 2,
  "explanation": "12 + 8 = 20."
}
```

- Buat `id` unik di dalam file bank tersebut.
- `category` berisi kategori soal; gunakan nama kategori yang sudah dipakai bila sesuai.
- `difficulty` wajib salah satu dari `mudah`, `menengah`, atau `sulit`. Gunakan patokan: mudah untuk satu langkah atau fakta langsung; menengah untuk beberapa langkah atau menghubungkan konsep; sulit untuk penalaran bertahap, perhitungan kompleks, atau skenario dengan beberapa pertimbangan.
- `options` adalah daftar pilihan jawaban. `answer` memakai indeks mulai dari `0` (contoh `2` berarti pilihan ketiga).
- `explanation` menjelaskan alasan jawaban benar. Soal TIU figural juga dapat memiliki field `figureSequence` dan `figureOptions` seperti soal figural yang sudah tersedia.
- Untuk gambar PNG/JPG/WebP asli, gunakan formulir **Tambahkan satu soal TIU figural** di `/bank-soal`; unggah satu gambar utama dan satu gambar untuk masing-masing dari lima opsi. Penjelasan tetap diisi sebagai teks. Jangan menaruh data gambar base64 ke file JSON; formulir mengompres dan menyimpannya secara terpisah di Redis.
- Untuk paket Victory, komposisi targetnya: Mudah 8 mudah + 2 menengah; Menengah 6 mudah + 18 menengah + 6 sulit; Sulit 5 mudah + 15 menengah + 30 sulit. Jika jumlah label tertentu belum cukup, sistem melengkapi dari tingkat terdekat tanpa mengulang soal dalam sesi yang sama.
- Pertahankan format JSON yang valid. Setelah mengubah bank, jalankan `npm test` dan pastikan jumlah soal cukup untuk tiap tingkat.
- Saat mengimpor melalui halaman admin, gunakan ID unik pada bank tujuan (Tryout Reguler atau Simulasi CAT) dan subtes yang dipilih. File boleh berupa array JSON langsung atau objek yang memiliki properti `questions` berisi array tersebut. Soal figural hanya didukung untuk subtes TIU.

## Deploy ke Vercel

Vercel menjalankan 12 fungsi API di folder `api/`. Endpoint `/api/admin-dashboard` ditulis ulang ke fungsi `api/bug-reports.js`, yang meneruskan permintaan statistik ke `lib/admin-dashboard.js`, agar tetap sesuai batas 12 fungsi pada paket Hobby. Upstash menyimpan ulasan, akun pengguna, sesi login, hasil tryout, XP, skor leaderboard, foto profil, soal yang diimpor admin, dan gambar soal figural:

1. Buat database Redis di [Upstash](https://console.upstash.com/redis).
2. Di Vercel, buka **Project Settings → Environment Variables** dan tambahkan:
   - `UPSTASH_REDIS_REST_URL` dan `UPSTASH_REDIS_REST_TOKEN` dari database Upstash.
   - `ADMIN_USERNAME` dan `ADMIN_PASSWORD` untuk akun admin pertama. Gunakan password unik minimal 12 karakter; jangan commit nilainya atau menambahkan awalan `NEXT_PUBLIC_`.
   - `TURNSTILE_SITE_KEY` dan `TURNSTILE_SECRET_KEY` dari widget **Managed** Cloudflare Turnstile. Tambahkan hostname situs (misalnya `skdku.vercel.app`) ke daftar hostname widget. Site key boleh dibaca browser; secret key hanya disimpan di environment server.
   - `DISCORD_BUG_REPORT_WEBHOOK_URL` dari webhook channel Discord tujuan laporan bug. Simpan hanya sebagai environment variable server dan jangan pernah menggunakan awalan `NEXT_PUBLIC_`.
   - Opsional: `EBOOK_URL` dengan tautan HTTPS lain untuk mengganti tautan default e-book.
3. Pilih environment yang digunakan (Production/Preview), lalu redeploy proyek.
4. Untuk pengujian lokal, gunakan test keys resmi Cloudflare Turnstile. Buka `/admin-login` untuk login admin. Setelah login, dashboard terbuka di `/admin`; gunakan navigasi Admin Register untuk membuat akun, Bank Soal untuk mengimpor file JSON, dan Laporan Bug untuk meninjau laporan. Pendaftaran publik untuk paket selain Starter dinonaktifkan.

Jangan gunakan kembali password admin yang pernah dibagikan di chat; buat password baru dan simpan hanya sebagai environment variable. Akun lama yang sebelumnya tersimpan di browser tidak otomatis dipindahkan; admin perlu membuat ulang akun tersebut. Tanpa environment variable Upstash, login, pembuatan akun, dan ulasan tidak dapat memakai database bersama.
