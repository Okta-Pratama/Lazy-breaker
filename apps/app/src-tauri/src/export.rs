//! Ekspor file ke lokasi pilihan pengguna (FileExportPort di Windows).
//!
//! Sengaja satu perintah ini saja, bukan plugin fs: WebView hanya bisa menulis file yang baru
//! dipilih pengguna di dialog "Simpan sebagai", tidak ke folder lain.

use tauri::AppHandle;
use tauri_plugin_dialog::DialogExt;

/// Ekstensi dari nama file ("Rencana.png" -> "png") untuk filter dialog.
fn extension_of(name: &str) -> Option<&str> {
    let (stem, ext) = name.rsplit_once('.')?;
    (!stem.is_empty() && !ext.is_empty() && ext.chars().all(|c| c.is_ascii_alphanumeric()))
        .then_some(ext)
}

/// Buka dialog simpan lalu tulis `data`. `Ok(false)` = pengguna membatalkan.
#[tauri::command]
pub async fn save_file_as(app: AppHandle, name: String, data: Vec<u8>) -> Result<bool, String> {
    let mut dialog = app.dialog().file().set_file_name(&name);
    if let Some(ext) = extension_of(&name) {
        dialog = dialog.add_filter(ext.to_uppercase(), &[ext]);
    }
    // Perintah async berjalan di luar thread utama, jadi dialog pemblokir aman dipakai.
    let Some(chosen) = dialog.blocking_save_file() else {
        return Ok(false);
    };
    let path = chosen
        .into_path()
        .map_err(|err| format!("Lokasi simpan tidak valid: {err}"))?;
    std::fs::write(&path, data)
        .map_err(|err| format!("Gagal menyimpan {}: {err}", path.display()))?;
    Ok(true)
}

#[cfg(test)]
mod tests {
    use super::extension_of;

    #[test]
    fn ekstensi_dari_nama_file() {
        assert_eq!(extension_of("Rencana Mingguan.png"), Some("png"));
        assert_eq!(extension_of("papan.v2.blb"), Some("blb"));
        assert_eq!(extension_of("tanpa-ekstensi"), None);
        assert_eq!(extension_of(".gitignore"), None);
        assert_eq!(extension_of("aneh.p n g"), None);
    }
}
