//! Teks yang ditampilkan langsung oleh Rust (tray, toast, dialog konfirmasi). Teks layar blokir
//! ada di React (i18n `guard.block.*`). Dikumpulkan di sini agar mudah diterjemahkan nanti.

use chrono::{DateTime, Local, Utc};

use super::engine::TrayStatus;

pub const WARN_TITLE: &str = "Waktu Santai hampir habis";
pub const PAUSE_ITEM: &str = "Jeda Guard 15 menit";
pub const PAUSE_CONFIRM_TITLE: &str = "Jeda Lazy Guard?";
pub const PAUSE_CONFIRM_BODY: &str = "Selama 15 menit aplikasi tidak diblokir dan pemakaiannya tidak dihitung. \
     Jeda ini tercatat sebagai Guard berhenti di statistik kejujuran.";
pub const PAUSE_CONFIRM_OK: &str = "Jeda";
pub const PAUSE_CONFIRM_CANCEL: &str = "Batal";
pub const TERMINATED_TITLE: &str = "Aplikasi ditutup Lazy Guard";

pub fn warn_body(minutes: i64) -> String {
    format!("Waktu Santai tinggal {minutes} menit. Simpan permainanmu sekarang.")
}

pub fn terminated_body(app: &str) -> String {
    format!("{app} ditutup karena terus dibuka saat diblokir.")
}

fn clock(at: DateTime<Utc>) -> String {
    at.with_timezone(&Local).format("%H.%M").to_string()
}

/// Baris status di menu tray dan tooltip.
pub fn tray_status(status: &TrayStatus) -> String {
    match status {
        TrayStatus::Off => "Lazy Guard mati".to_owned(),
        TrayStatus::Paused { until } => format!("Guard dijeda sampai {}", clock(*until)),
        TrayStatus::LazyLock => "Lazy Lock aktif: fokus dulu untuk membuka".to_owned(),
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
                .starts_with("Guard dijeda sampai ")
        );
    }
}
