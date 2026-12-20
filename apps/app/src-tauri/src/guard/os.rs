//! Antarmuka ke sistem operasi. Di Windows memakai `win.rs`; di OS lain (mis. `tauri dev` di Mac)
//! semua fungsi kosong sehingga Guard diam dan aplikasi tetap jalan.
//!
//! Analogi Laravel: *interface* + dua implementasi yang dipilih service container, hanya saja
//! pemilihannya terjadi saat kompilasi (`#[cfg(windows)]`), bukan saat runtime.

use chrono::{DateTime, Utc};

use super::catalog::InstalledApp;
use super::engine::ForegroundWindow;

pub trait Os: Send + Sync {
    fn foreground(&self) -> Option<ForegroundWindow>;
    fn session_locked(&self) -> bool;
    fn minimize(&self, window: u64);
    /// Tutup paksa proses `pid` hanya bila nama exe-nya masih `exe` (pid bisa dipakai ulang).
    fn terminate(&self, pid: u32, exe: &str) -> Result<(), String>;
    /// Kapan Windows terakhir menyala (untuk membedakan PC mati dan Guard dibunuh).
    fn boot_time(&self) -> Option<DateTime<Utc>>;
    /// Input keyboard/mouse terakhir di seluruh sistem (ms epoch).
    fn last_input_at(&self) -> Option<i64>;
    /// Aplikasi berjendela + shortcut Start Menu.
    fn list_apps(&self) -> Vec<InstalledApp>;
    /// Nama exe aplikasi ini (huruf kecil).
    fn self_exe(&self) -> String;
}

pub fn current() -> Box<dyn Os> {
    #[cfg(windows)]
    {
        Box::new(super::win::WindowsOs)
    }
    #[cfg(not(windows))]
    {
        Box::new(NoopOs)
    }
}

/// Bukan Windows: tidak ada yang dipantau atau diblokir.
#[cfg(not(windows))]
pub struct NoopOs;

#[cfg(not(windows))]
impl Os for NoopOs {
    fn foreground(&self) -> Option<ForegroundWindow> {
        None
    }
    fn session_locked(&self) -> bool {
        false
    }
    fn minimize(&self, _window: u64) {}
    fn terminate(&self, _pid: u32, _exe: &str) -> Result<(), String> {
        Err("Tutup paksa hanya tersedia di Windows".to_owned())
    }
    fn boot_time(&self) -> Option<DateTime<Utc>> {
        None
    }
    fn last_input_at(&self) -> Option<i64> {
        None
    }
    fn list_apps(&self) -> Vec<InstalledApp> {
        Vec::new()
    }
    fn self_exe(&self) -> String {
        std::env::current_exe()
            .ok()
            .and_then(|p| p.file_name().map(|n| n.to_string_lossy().to_lowercase()))
            .unwrap_or_else(|| "lazy-breaker.exe".to_owned())
    }
}
