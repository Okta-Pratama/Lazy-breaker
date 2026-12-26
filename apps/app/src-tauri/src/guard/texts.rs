//! Teks yang ditampilkan langsung oleh Rust (tray, toast, dialog konfirmasi). Teks layar blokir
//! ada di React (i18n `guard.block.*`). Dikumpulkan di sini agar mudah diterjemahkan nanti.

use chrono::{DateTime, Local, Utc};

use super::engine::TrayStatus;

pub const WARN_TITLE: &str = "Waktu Santai hampir habis";
pub const PAUSE_ITEM: &str = "Jeda kunci 15 menit";
pub const PAUSE_CONFIRM_TITLE: &str = "Jeda kunci aplikasi?";
pub const PAUSE_CONFIRM_BODY: &str = "Selama 15 menit semua aplikasi bisa dibuka dan pemakaiannya tidak dihitung. \
     Jeda ini tercatat sebagai waktu kunci mati.";
pub const PAUSE_CONFIRM_OK: &str = "Jeda";
pub const PAUSE_CONFIRM_CANCEL: &str = "Batal";
pub const TERMINATED_TITLE: &str = "Aplikasi ditutup";

pub fn warn_body(minutes: i64) -> String {
    format!("Waktu Santai tinggal {minutes} menit. Simpan permainanmu sekarang.")
}

pub fn terminated_body(app: &str) -> String {
    format!("{app} terus dibuka saat terkunci.")
}

fn clock(at: DateTime<Utc>) -> String {
    at.with_timezone(&Local).format("%H.%M").to_string()
}

/// Baris status di menu tray dan tooltip.
pub fn tray_status(status: &TrayStatus) -> String {
    match status {
        TrayStatus::Off => "Kunci aplikasi mati".to_owned(),
        TrayStatus::Paused { until } => format!("Kunci dijeda sampai {}", clock(*until)),
        TrayStatus::LazyLock => "Kunci malam aktif: fokus dulu untuk membukanya".to_owned(),
        TrayStatus::Exhausted => "Waktu Santai hari ini habis".to_owned(),
        TrayStatus::Remaining { minutes } => format!("Sisa Waktu Santai {minutes} menit"),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn teks_status_tray() {
        assert_eq!(
            tray_status(&TrayStatus::Remaining { minutes: 50 }),
            "Sisa Waktu Santai 50 menit"
        );
        assert_eq!(
            tray_status(&TrayStatus::Exhausted),
            "Waktu Santai hari ini habis"
        );
        assert!(
            tray_status(&TrayStatus::Paused { until: Utc::now() })
                .starts_with("Kunci dijeda sampai ")
        );
    }
}
