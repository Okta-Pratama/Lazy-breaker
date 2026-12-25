# Rencana: papan tulis lebih lengkap seperti Figma

> **Status:** ide pemilik 2026-12-25 ("fitur excalidraw nanti ditambah agar lebih lengkap seperti di figma, terutama di tools dan layernya"). Diperluas 2026-12-25 ("fitur design di figma ada disini biar jadi 1", About #188), lalu **semua bagian disetujui pemilik 2026-12-25** ("semua yang ada di figma terapkan disini", About #189), termasuk pena vektor dan gabung bentuk yang tadinya tidak dikerjakan. **Selesai: D, E, G.** Dikerjakan berurutan dan di-push per bagian. Lanjutan dari [papan rancangan](2026-12-25-papan-rancangan.md) bagian A sampai C.
> Contoh gambar bagian D: [PC](../../gaya-desain/lapisan-pc.png) · [HP](../../gaya-desain/lapisan-hp.png)

## Yang sudah ada
- Bawaan Excalidraw 0.18.1: bentuk, garis, pena, teks, gambar, bingkai, grup, kunci, urutan depan dan belakang, perataan, jarak merata, potong gambar, cari. Sebagian tersembunyi di menu klik kanan atau pintasan keyboard.
- Buatan sendiri: Tabel, Rumus, panel Rancang (bingkai HP dan laptop, enam komponen), bingkai jadi sampul kartu tugas.

Excalidraw **tidak** punya panel lapisan. Panelnya dibuat sendiri di atas data elemen yang sudah ada. Tidak perlu pustaka baru atau perubahan database.

## Bagian D: panel Lapisan ✅
- Daftar bertingkat: bingkai → grup → elemen. Yang paling depan di atas.
- Ketuk di daftar = terpilih di kanvas, dan sebaliknya.
- Ganti nama, sembunyikan, kunci, cari, dan geser untuk mengubah urutan atau memindahkan ke bingkai lain.
- PC: panel di kiri yang bisa ditutup. HP: lembar dari bawah; urutan juga bisa diubah dengan tombol naik dan turun.
- Panel gaya bawaan Excalidraw pindah dari kiri ke kanan supaya tidak berebut tempat dengan Lapisan. Panel Rancang dan panel gaya sama-sama di kanan, jadi letaknya harus diatur saat keduanya terbuka.
- Nama disimpan di `customData`. Excalidraw tidak mengenal "sembunyi", jadi elemennya dibuat tembus pandang dan terkunci, dan nilai aslinya disimpan untuk dikembalikan.

## Bagian E: panel Ukuran dan Gaya ✅
- Angka pasti untuk posisi, lebar, tinggi, putaran, dan sudut.
- Tombol perataan dan jarak merata yang langsung terlihat, tidak lagi di menu klik kanan.
- Warna proyek: simpan beberapa warna lalu pakai lagi di semua elemen.
- Contoh gambar: [PC](../../gaya-desain/ukuran-gaya-pc.png) · [HP](../../gaya-desain/ukuran-gaya-hp.png).
- Tata letak: Gaya dan Komponen jadi satu panel di kanan dengan dua tab, menggantikan kotak gaya melayang bawaan Excalidraw. HP: lembar dari bawah dengan tab Ukuran, Warna, dan Garis.
- Satu benda di dalam bingkai diratakan ke bingkainya; beberapa benda diratakan satu sama lain, dan jaraknya bisa disamakan.
- Setelan yang jarang dipakai (gaya coretan, pola isian, jenis huruf) masuk "Pengaturan lain".
- Warna proyek disimpan per papan di berkas `.blb` (`appState.lbColors`), tanpa perubahan database.
- Batas Excalidraw: sudut paling besar seperempat sisi terpendek, sama untuk keempat pojok. Bagian G menghapus batas ini.

## Bagian F: alat dan komponen tambahan ✅
- Bingkai tablet dan ukuran bebas.
- Komponen: ikon, tab, dialog, sakelar, kotak centang, menu bawah, foto profil.
- **Komponen saya:** simpan pilihan sendiri lalu pakai di papan lain.
- Kisi dan garis bantu yang mudah dinyalakan.
- Hasilnya (About #192): ikon berupa garis biasa sehingga warnanya bisa diatur seperti benda lain. Komponen saya bersifat pribadi, disimpan di tabel baru `design_components`, dan salinannya di papan tidak ikut berubah bila yang tersimpan diganti nama atau dihapus (itu tugas bagian J).

## Bagian G: gradasi, bayangan, dan sudut per pojok ✅
- Excalidraw tidak bisa menggambarnya, tetapi bisa menampilkan gambar SVG. Caranya sama dengan Rumus: kotaknya dibuat sebagai SVG, setelannya disimpan di `customData` supaya bisa diubah lagi.
- **Sudah diuji di editor 2026-12-25:** SVG berisi gradasi, bayangan, dan sudut berbeda tampil benar, tersimpan ke server, muncul lagi setelah dimuat ulang, dan tetap tajam di 250%.
- Hasilnya (About #191): bendanya tetap bentuk biasa dan efeknya digambar di elemen gambar terkunci di bawahnya. Jadi kotak pilihannya tidak melebar, sudutnya digambar ulang saat ukuran berubah, dan gambarnya tidak pernah diunggah sehingga tidak ada berkas lama yang perlu dibersihkan.

## Bagian H: susun otomatis (auto layout) ✅
- Sebuah kelompok punya arah (datar atau tegak), jarak antarbenda, dan jarak tepi. Isi berubah, susunannya ikut rapi.
- Dihitung sendiri di `packages/core`, lalu posisinya ditulis ke elemen biasa. Mulai dari satu tingkat dulu, belum kelompok di dalam kelompok.
- Hasilnya (About #193): berlaku untuk bingkai, kelompok, atau beberapa benda sekaligus, dan susunan di dalam susunan sudah ikut dirapikan. Urutannya tidak disimpan, tetapi dibaca dari susunan terakhir, supaya Urungkan mengembalikan semuanya persis. Belum ada: jarak tepi berbeda per sisi, isi yang melebar mengisi ruang, dan baris yang melipat.

## Bagian I: prototipe ✅
- Benda disambungkan ke bingkai tujuan, lalu **Coba prototipe** membuka rancangan layar penuh yang bisa diketuk, juga di HP.
- Sambungan disimpan di `customData` benda asalnya.
- Hasilnya (About #194): benda, kelompok, atau bingkai utuh bisa disambungkan; tujuannya halaman lain atau **Kembali ke sebelumnya**; enam gerakan. Belum ada: gulir di dalam halaman, lapisan yang muncul di atas halaman (dialog), pemicu selain ketukan, dan tautan prototipe untuk dibagikan.

## Bagian J: komponen induk ✅
- Ubah satu induk, semua salinannya ikut. Teks di tiap salinan boleh berbeda.
- Paling berisiko: harus tetap benar saat dua perangkat mengubah papan yang sama.
- Hasilnya (About #195): satu kelompok atau satu bentuk bisa dijadikan induk; salinannya dibuat dengan tombol, Ctrl+D, atau salin dan tempel. Belum ada: varian (misalnya tombol biasa dan tombol mati dalam satu induk), dan induk yang dipakai lintas papan.

Contoh gambar G, H, dan I: [PC](../../gaya-desain/desain-lengkap-pc.png). Gambar HP dibuat sebelum bagiannya dikerjakan.

## Bagian K: pena vektor, gabung dan potong bentuk ✅
- Pena dengan titik dan kurva, dan titiknya bisa diubah lagi.
- Dua bentuk atau lebih digabung, dipotong, atau diambil irisannya. Hitungannya ditulis sendiri, jadi tidak ada pustaka yang diunduh.
- Hasilnya (About #196): alat **Pena**, **Ubah titik**, dan **Gabung bentuk** (Satukan, Potong, Irisan, Kecualikan). Belum ada: gabungan yang bentuk asalnya masih bisa digeser (di sini hasilnya langsung jadi satu bentuk, Urungkan mengembalikannya), memilih beberapa titik sekaligus, dan menyambung lagi garis yang sudah selesai.

## Tidak termasuk
Menggambar bersama secara langsung dengan kursor anggota (rencana v2, 06 §9), plugin, Dev Mode, dan AI milik Figma.

## Mengapa tetap di papan yang sama
Pemilik ingin rancangan ala Figma dan coretan ala Excalidraw jadi satu. Editor desain terpisah atau mesin kanvas lain memberi lebih banyak kebebasan, tetapi memecah papan jadi dua, dan papan lama harus dipindah.

## Urutan yang disarankan
D ✅ → E ✅ → G ✅ → F ✅ → H ✅ → I ✅ → J ✅ → K ✅. Setiap bagian diuji lalu di-push; pemilik meninjau setelah semuanya selesai.

## Risiko
- Papan dengan ratusan elemen: daftar lapisan harus tetap ringan.
- Mengubah urutan harus tetap tergabung benar dengan perangkat lain; diuji di logika penggabungan dulu.
- HP sempit: panel tidak boleh menutupi kanvas.
