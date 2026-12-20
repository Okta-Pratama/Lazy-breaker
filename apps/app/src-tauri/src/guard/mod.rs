//! Lazy Guard Windows (04 §5). Logika murni (keputusan, konfigurasi, pemakaian) bisa dites di
//! semua OS; pemanggilan API Windows ada di `win.rs` dan hanya dikompilasi di Windows.

pub mod catalog;
pub mod commands;
pub mod config;
pub mod decision;
pub mod engine;
pub mod model;
pub mod os;
pub mod service;
pub mod store;
pub mod texts;
pub mod usage;
#[cfg(windows)]
pub mod win;
