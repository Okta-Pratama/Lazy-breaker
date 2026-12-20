mod export;
mod guard;
mod scheduler;
mod tray;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let result = tauri::Builder::default()
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_dialog::init())
        .manage(scheduler::Scheduler::default())
        .invoke_handler(tauri::generate_handler![
            scheduler::notifications_replace_plan,
            scheduler::notifications_cancel_all,
            scheduler::notifications_show_now,
            export::save_file_as
        ])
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
            Ok(())
        })
        .run(tauri::generate_context!());

    if let Err(err) = result {
        // Belum ada jendela untuk menampilkan pesan; catat dan keluar dengan kode gagal.
        eprintln!("Lazy Breaker gagal dijalankan: {err}");
        std::process::exit(1);
    }
}
