//! Ikon tray Windows. Fase 7 menambahkan sisa Waktu Santai, sesi berjalan, dan jeda Guard
//! (09-ui-ux §3); untuk sekarang hanya Buka dan Keluar.

use tauri::{
    AppHandle, Manager, Runtime,
    menu::{Menu, MenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
};

const MENU_OPEN: &str = "open";
const MENU_QUIT: &str = "quit";

#[derive(Debug, PartialEq, Eq)]
enum TrayAction {
    ShowMainWindow,
    Quit,
}

/// Menerjemahkan id menu tray menjadi aksi; id yang tidak dikenal diabaikan.
fn action_for_menu_id(id: &str) -> Option<TrayAction> {
    match id {
        MENU_OPEN => Some(TrayAction::ShowMainWindow),
        MENU_QUIT => Some(TrayAction::Quit),
        _ => None,
    }
}

pub fn setup_tray<R: Runtime>(app: &AppHandle<R>) -> tauri::Result<()> {
    let open = MenuItem::with_id(app, MENU_OPEN, "Buka Lazy Breaker", true, None::<&str>)?;
    let quit = MenuItem::with_id(app, MENU_QUIT, "Keluar", true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&open, &quit])?;

    let mut builder = TrayIconBuilder::with_id("main-tray")
        .tooltip("Lazy Breaker")
        .menu(&menu)
        // Klik kiri membuka jendela; menu hanya lewat klik kanan (kebiasaan Windows).
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| match action_for_menu_id(event.id().as_ref()) {
            Some(TrayAction::ShowMainWindow) => show_main_window(app),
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
    Ok(())
}

fn show_main_window<R: Runtime>(app: &AppHandle<R>) {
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

    #[test]
    fn menu_buka_memunculkan_jendela() {
        assert_eq!(action_for_menu_id("open"), Some(TrayAction::ShowMainWindow));
    }

    #[test]
    fn menu_keluar_menutup_aplikasi() {
        assert_eq!(action_for_menu_id("quit"), Some(TrayAction::Quit));
    }

    #[test]
    fn id_tidak_dikenal_diabaikan() {
        assert_eq!(action_for_menu_id("lainnya"), None);
    }
}
