mod export;
mod guard;
mod scheduler;
mod tray;

use tauri::{Manager, RunEvent, WindowEvent};

/// Argumen saat Windows menjalankan aplikasi lewat autostart: mulai tersembunyi di tray.
const AUTOSTART_ARG: &str = "--autostart";

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let app = tauri::Builder::default()
        // Harus plugin pertama: instance kedua langsung menyerahkan diri ke yang sudah berjalan.
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            tray::show_main_window(app)
        }))
        .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            Some(vec![AUTOSTART_ARG]),
        ))
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_dialog::init())
        .manage(scheduler::Scheduler::default())
        .invoke_handler(tauri::generate_handler![
            scheduler::notifications_replace_plan,
            scheduler::notifications_cancel_all,
            scheduler::notifications_show_now,
            export::save_file_as,
            guard::commands::guard_get_permission_status,
            guard::commands::guard_get_device_info,
            guard::commands::guard_list_installed_apps,
            guard::commands::guard_pick_app,
            guard::commands::guard_get_protected_apps,
            guard::commands::guard_apply_config,
            guard::commands::guard_start,
            guard::commands::guard_stop,
            guard::commands::guard_get_status,
            guard::commands::guard_pull_usage,
            guard::commands::guard_test_block,
            guard::commands::guard_block_state,
            guard::commands::guard_block_close,
            guard::commands::guard_emergency_unlock,
            guard::commands::guard_open_route,
            guard::commands::idle_last_input_at,
        ])
        .on_window_event(|window, event| {
            // ✕ di jendela utama = sembunyi ke tray, supaya Guard dan pengingat tetap jalan.
            // Keluar sungguhan lewat menu tray "Keluar".
            if window.label() == "main"
                && let WindowEvent::CloseRequested { api, .. } = event
            {
                api.prevent_close();
                if let Err(err) = window.hide() {
                    log::warn!("jendela utama gagal disembunyikan: {err}");
                }
            }
        })
        .setup(|app| {
            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }
            tray::setup_tray(app.handle())?;
            scheduler::setup(app.handle());
            guard::service::setup(app.handle());
            // Jendela utama dibuat tersembunyi (tauri.conf.json); tampilkan kecuali dari autostart.
            if !std::env::args().any(|arg| arg == AUTOSTART_ARG) {
                tray::show_main_window(app.handle());
            }
            Ok(())
        })
        .build(tauri::generate_context!());

    let app = match app {
        Ok(app) => app,
        Err(err) => {
            // Belum ada jendela untuk menampilkan pesan; catat dan keluar dengan kode gagal.
            eprintln!("Lazy Breaker gagal dijalankan: {err}");
            std::process::exit(1);
        }
    };
    app.run(|handle, event| {
        if let RunEvent::Exit = event
            && let Some(guard) = handle.try_state::<guard::service::SharedGuard>()
        {
            guard::service::shutdown(guard.inner());
        }
    });
}
