# Petualangan IPAS Kelas 4 MI

Game kuis **pilihan ganda interaktif** untuk mata pelajaran **IPAS (Ilmu Pengetahuan Alam dan Sosial) Kelas 4 Madrasah Ibtidaiyah (MI)**. Dibangun dengan HTML, CSS, dan JavaScript murni tanpa build tool sehingga ringan, responsif, dan siap dijalankan langsung di browser maupun **GitHub Pages**.

## Fitur Utama

- **40 soal pilihan ganda (A–D)** yang mencakup 6 bab IPAS Kelas 4 MI:
  1. 🌿 **Tumbuhan** — bagian tumbuhan, fotosintesis, penyerbukan
  2. 💧 **Wujud Zat** — sifat zat padat/cair/gas dan perubahannya
  3. 🧲 **Gaya** — gravitasi, gesek, magnet, dan pegas
  4. ⚡ **Energi** — sumber energi, perubahan energi, dan hemat energi
  5. 🗺️ **Daerahku** — mata pencaharian, bentang alam, dan membaca peta
  6. 🎭 **Budaya** — keragaman Nusantara, Bhinneka Tunggal Ika, dan kearifan lokal
- **2 Mode Permainan:**
  - **Santai** — tanpa batas waktu dan tanpa kehilangan nyawa
  - **Seru** — timer 25 detik/soal, 3 nyawa, dan bonus kecepatan
- **Pilihan jumlah soal:** 10 soal, 20 soal, atau semua soal dalam bab
- **Bantuan (Lifeline):** `50:50` dan `Petunjuk` (masing-masing 1x per permainan)
- **Pembahasan langsung** di setiap soal + rekap pembahasan lengkap di akhir
- **Efek suara Web Audio API** (tanpa file audio eksternal, bisa di-mute) & efek konfeti
- **Skor terbaik (High Score)** tersimpan otomatis di `localStorage`
- **Shortcut keyboard:** `A/B/C/D` (atau `1/2/3/4`) untuk menjawab, `Enter` untuk lanjut
- **Responsif** untuk HP, tablet, laptop, dan proyektor kelas

## Struktur Berkas

```text
game-1/
├── index.html     # Halaman utama & antarmuka game
├── style.css      # Desain ceria, responsif & animasi
├── app.js         # Logika kuis, timer, skor, suara & konfeti
├── questions.js   # Bank 40 soal IPAS Kelas 4 MI (mudah ditambah/diedit)
└── README.md      # Dokumentasi proyek
```

## Cara Menjalankan

1. **Lokal:** Cukup buka file `index.html` langsung di browser (Chrome, Edge, Firefox, atau Safari).
2. **GitHub Pages:** Aktifkan di **Settings → Pages → Branch: `main` / root**, lalu bagikan tautan situsnya ke siswa.

## Menambah atau Mengubah Soal

Buka file `questions.js` dan tambahkan objek soal baru ke dalam `window.IPAS_QUESTIONS`:

```js
{
  topic: "tumbuhan",
  question: "Contoh pertanyaan...",
  options: ["Pilihan A", "Pilihan B", "Pilihan C", "Pilihan D"],
  answer: 0, // indeks jawaban benar (0=A, 1=B, 2=C, 3=D)
  hint: "Petunjuk singkat untuk siswa.",
  explanation: "Pembahasan singkat jawaban yang benar."
}
```
