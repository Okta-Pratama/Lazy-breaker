//! Ikon tray Windows (04 §5, 09-ui-ux §3): sisa Waktu Santai, buka aplikasi, jeda Guard 15 menit
//! (dengan konfirmasi), dan keluar. Tombol ✕ jendela utama menyembunyikan aplikasi ke sini.

use tauri::{
    AppHandle, Manager, Wry,
    menu::{Menu, MenuItem, PredefinedMenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
};
use tauri_plugin_dialog::{DialogExt, MessageDialogButtons};

use crate::guard::engine::TrayStatus;
use crate::guard::service::{self, SharedGuard};
use crate::guard::texts;

const TRAY_ID: &str = "main-tray";
const MENU_STATUS: &str = "status";
const MENU_OPEN: &str = "open";
const MENU_PAUSE: &str = "pause";
const MENU_QUIT: &str = "quit";
const PAUSE_MINUTES: i64 = 15;

#[derive(Debug, PartialEq, Eq)]
enum TrayAction {
    ShowMainWindow,
    PauseGuard,
    Quit,
}

/// Menerjemahkan id menu tray menjadi aksi; id yang tidak dikenal (termasuk baris status) diabaikan.
fn action_for_menu_id(id: &str) -> Option<TrayAction> {
    match id {
        MENU_OPEN => Some(TrayAction::ShowMainWindow),
        MENU_PAUSE => Some(TrayAction::PauseGuard),
        MENU_QUIT => Some(TrayAction::Quit),
        _ => None,
    }
}

/// Jeda hanya masuk akal saat Guard menyala dan belum dijeda.
fn pause_enabled(status: &TrayStatus) -> bool {
    !matches!(status, TrayStatus::Off | TrayStatus::Paused { .. })
}

/// Item menu yang teksnya berubah mengikuti status Guard.
struct TrayItems {
    status: MenuItem<Wry>,
    pause: MenuItem<Wry>,
}

pub fn setup_tray(app: &AppHandle) -> tauri::Result<()> {
    let status = MenuItem::with_id(
        app,
        MENU_STATUS,
        texts::tray_status(&TrayStatus::Off),
        false,
        None::<&str>,
    )?;
    let open = MenuItem::with_id(app, MENU_OPEN, "Buka Lazy Breaker", true, None::<&str>)?;
    let pause = MenuItem::with_id(app, MENU_PAUSE, texts::PAUSE_ITEM, false, None::<&str>)?;
    let quit = MenuItem::with_id(app, MENU_QUIT, "Keluar", true, None::<&str>)?;
    let separator = PredefinedMenuItem::separator(app)?;
    let menu = Menu::with_items(app, &[&status, &separator, &open, &pause, &quit])?;

    let mut builder = TrayIconBuilder::with_id(TRAY_ID)
        .tooltip("Lazy Breaker")
        .menu(&menu)
        // Klik kiri membuka jendela; menu hanya lewat klik kanan (kebiasaan Windows).
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| match action_for_menu_id(event.id().as_ref()) {
            Some(TrayAction::ShowMainWindow) => show_main_window(app),
            Some(TrayAction::PauseGuard) => confirm_pause(app),
            Some(TrayAction::Quit) => app.exit(0),
            None => {}
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                show_main_window(tray.app_handle());
            }
        });

    if let Some(icon) = app.default_window_icon() {
        builder = builder.icon(icon.clone());
    }
    builder.build(app)?;
    app.manage(TrayItems { status, pause });
    Ok(())
}

/// Dipanggil service Guard setiap status berubah (bukan tiap detik).
pub fn set_guard_status(app: &AppHandle, status: &TrayStatus) {
    let text = texts::tray_status(status);
    if let Some(items) = app.try_state::<TrayItems>() {
        if let Err(err) = items.status.set_text(&text) {
            log::warn!("status tray gagal diperbarui: {err}");
        }
        if let Err(err) = items.pause.set_enabled(pause_enabled(status)) {
            log::warn!("menu jeda gagal diperbarui: {err}");
        }
    }
    if let Some(tray) = app.tray_by_id(TRAY_ID)
        && let Err(err) = tray.set_tooltip(Some(format!("Lazy Breaker · {text}")))
    {
        log::warn!("tooltip tray gagal diperbarui: {err}");
    }
}

fn confirm_pause(app: &AppHandle) {
    let handle = app.clone();
    app.dialog()
        .message(texts::PAUSE_CONFIRM_BODY)
        .title(texts::PAUSE_CONFIRM_TITLE)
        .buttons(MessageDialogButtons::OkCancelCustom(
            texts::PAUSE_CONFIRM_OK.to_owned(),
            texts::PAUSE_CONFIRM_CANCEL.to_owned(),
        ))
        .show(move |confirmed| {
            if confirmed && let Some(guard) = handle.try_state::<SharedGuard>() {
                service::pause(&handle, guard.inner(), PAUSE_MINUTES);
            }
        });
}

pub fn show_main_window(app: &AppHandle) {
    let Some(window) = app.get_webview_window("main") else {
        log::warn!("jendela utama tidak ditemukan saat membuka dari tray");
        return;
    };
    // Gagal memunculkan jendela tidak fatal; cukup dicatat.
    if let Err(err) = window
        .unminimize()
        .and_then(|()| window.show())
        .and_then(|()| window.set_focus())
    {
        log::warn!("gagal memunculkan jendela utama: {err}");
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use chrono::Utc;

    #[test]
    fn menu_buka_memunculkan_jendela() {
        assert_eq!(action_for_menu_id("open"), Some(TrayAction::ShowMainWindow));
    }

    #[test]
    fn menu_jeda_meminta_konfirmasi_jeda() {
        assert_eq!(action_for_menu_id("pause"), Some(TrayAction::PauseGuard));
    }

    #[test]
    fn menu_keluar_menutup_aplikasi() {
        assert_eq!(action_for_menu_id("quit"), Some(TrayAction::Quit));
    }

    #[test]
    fn id_tidak_dikenal_dan_baris_status_diabaikan() {
        assert_eq!(action_for_menu_id("lainnya"), None);
        assert_eq!(action_for_menu_id("status"), None);
    }

    #[test]
    fn jeda_hanya_saat_guard_berjalan() {
        assert!(pause_enabled(&TrayStatus::Remaining { minutes: 10 }));
        assert!(pause_enabled(&TrayStatus::Exhausted));
        assert!(!pause_enabled(&TrayStatus::Off));
        assert!(!pause_enabled(&TrayStatus::Paused { until: Utc::now() }));
    }
}
