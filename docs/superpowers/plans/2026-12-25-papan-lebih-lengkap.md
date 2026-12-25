# Rencana: papan tulis lebih lengkap seperti Figma

> **Status:** ide pemilik 2026-12-25 ("fitur excalidraw nanti ditambah agar lebih lengkap seperti di figma, terutama di tools dan layernya"). **Bagian D selesai** (About #186); bagian E dan F belum disetujui. Lanjutan dari [papan rancangan](2026-12-25-papan-rancangan.md) bagian A sampai C.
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

## Bagian E: panel Ukuran dan Gaya
- Angka pasti untuk posisi, lebar, tinggi, putaran, dan sudut.
- Tombol perataan dan jarak merata yang langsung terlihat, tidak lagi di menu klik kanan.
- Warna proyek: simpan beberapa warna lalu pakai lagi di semua elemen.
- Contoh gambar: [PC](../../gaya-desain/ukuran-gaya-pc.png) · [HP](../../gaya-desain/ukuran-gaya-hp.png). **Menunggu persetujuan pemilik.**
- Usulan tata letak: Gaya dan Komponen jadi satu panel di kanan dengan dua tab, menggantikan kotak gaya melayang bawaan Excalidraw. HP: lembar dari bawah dengan tab Ukuran, Warna, dan Garis.
- Satu benda di dalam bingkai diratakan ke bingkainya; beberapa benda diratakan satu sama lain, dan jaraknya bisa disamakan.
- Setelan yang jarang dipakai (gaya coretan, pola isian, jenis huruf) masuk "Pengaturan lain".
- Usulan: warna proyek disimpan per papan, tanpa perubahan database.
- Batas Excalidraw: sudut paling besar seperempat sisi terpendek, sama untuk keempat pojok.

## Bagian F: alat dan komponen tambahan
- Bingkai tablet dan ukuran bebas.
- Komponen: ikon, tab, dialog, sakelar, kotak centang, menu bawah, foto profil.
- **Komponen saya:** simpan pilihan sendiri lalu pakai di papan lain.
- Kisi dan garis bantu yang mudah dinyalakan.

## Bisa menyusul, tetapi besar
| Kemampuan | Catatan |
| --- | --- |
| Komponen induk (ubah satu, semua salinan ikut) | Mungkin; harus aman saat dua perangkat mengubah papan yang sama |
| Prototipe yang bisa diklik antar bingkai | Mungkin, sebagai mode lihat terpisah |
| Auto layout | Berat; Excalidraw tidak mengatur tata letak |

## Tidak bisa dengan Excalidraw
Pena vektor dengan titik kurva seperti Figma, gabung dan potong bentuk, gradasi, serta sudut berbeda di tiap pojok. Itu butuh mesin kanvas lain, dan mengganti mesin berarti memindahkan semua papan lama. Tidak disarankan.

## Urutan yang disarankan
D → E → F, masing-masing diuji dan dicoba pemilik sebelum lanjut.

## Risiko
- Papan dengan ratusan elemen: daftar lapisan harus tetap ringan.
- Mengubah urutan harus tetap tergabung benar dengan perangkat lain; diuji di logika penggabungan dulu.
- HP sempit: panel tidak boleh menutupi kanvas.

## Yang perlu diputuskan pemilik
1. Bagian E dikerjakan sesuai gambar?
2. Dari tabel "besar" di atas, mana yang paling dibutuhkan?
