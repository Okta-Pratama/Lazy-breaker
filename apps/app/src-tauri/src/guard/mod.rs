//! Lazy Guard Windows (04 §5). Logika murni (keputusan, konfigurasi, pemakaian) bisa dites di
//! semua OS; pemanggilan API Windows ada di `win.rs` dan hanya dikompilasi di Windows.

// Sementara: modul belum tersambung ke perintah Tauri (tugas berikutnya Fase 7).
#![allow(dead_code)]

pub mod catalog;
pub mod config;
pub mod decision;
pub mod engine;
pub mod model;
pub mod os;
pub mod store;
pub mod usage;
#[cfg(windows)]
pub mod win;
