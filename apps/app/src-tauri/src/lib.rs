mod tray;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let result = tauri::Builder::default()
        .setup(|app| {
            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }
            tray::setup_tray(app.handle())?;
            Ok(())
        })
        .run(tauri::generate_context!());

    if let Err(err) = result {
        // Belum ada jendela untuk menampilkan pesan; catat dan keluar dengan kode gagal.
        eprintln!("Lazy Breaker gagal dijalankan: {err}");
        std::process::exit(1);
    }
}
