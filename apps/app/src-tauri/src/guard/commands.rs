//! Perintah Tauri untuk `GuardPort`, `IdlePort`, dan `BlockScreenPort` di TypeScript
//! (`packages/platform/src/adapters/desktop`). Kontraknya sama dengan `GuardPlugin.kt`.
//!
//! Analogi Laravel: controller API tipis; setiap fungsi `#[tauri::command]` = satu endpoint.

use chrono::{DateTime, Duration, Utc};
use serde_json::{Value, json};
use tauri::{AppHandle, Emitter, State};
use tauri_plugin_autostart::ManagerExt;

use super::catalog::{self, InstalledApp, PROTECTED_EXES};
use super::engine::BlockScreen;
use super::service::{self, Core, EVENT_GUARD, EVENT_NAVIGATE, SharedGuard};
use super::store::iso;

/// Tumpang tindih 2 menit: tulisan yang selesai bersamaan dengan tarikan tetap ikut berikutnya.
const PULL_OVERLAP_MINUTES: i64 = 2;
const TEST_WINDOW_SECONDS: i64 = 60;

#[tauri::command]
pub fn guard_get_permission_status() -> Value {
    // Windows tidak punya izin per aplikasi untuk membaca jendela aktif atau menampilkan jendela.
    json!({ "usageAccess": true, "overlay": true, "notifications": true, "ignoringBatteryOptimizations": true })
}

#[tauri::command]
pub fn guard_get_device_info() -> Value {
    json!({ "manufacturer": "microsoft", "brand": "windows", "model": "PC", "sdkInt": 0, "store": "sideload" })
}

#[tauri::command]
pub async fn guard_list_installed_apps(
    guard: State<'_, SharedGuard>,
) -> Result<Vec<InstalledApp>, String> {
    let guard = guard.inner().clone();
    // Membaca shortcut Start Menu lewat COM bisa beberapa ratus ms: jangan di thread UI.
    tauri::async_runtime::spawn_blocking(move || guard.os.list_apps())
        .await
        .map_err(|e| format!("Daftar aplikasi gagal dibaca: {e}"))
}

#[tauri::command]
pub async fn guard_pick_app(
    app: AppHandle,
    guard: State<'_, SharedGuard>,
) -> Result<Option<InstalledApp>, String> {
    use tauri_plugin_dialog::DialogExt;
    // Dialog blocking hanya boleh di luar thread utama (perintah async berjalan di pool).
    let picked = app
        .dialog()
        .file()
        .set_title("Pilih aplikasi yang ingin dibatasi")
        .add_filter("Aplikasi", &["exe"])
        .blocking_pick_file();
    let Some(file) = picked else {
        return Ok(None);
    };
    let path = file
        .into_path()
        .map_err(|e| format!("Lokasi file tidak terbaca: {e}"))?;
    let protected = catalog::protected_set(&guard.os.self_exe());
    catalog::picked_app(&path.to_string_lossy(), &protected).map(Some)
}

#[tauri::command]
pub fn guard_get_protected_apps(guard: State<'_, SharedGuard>) -> Vec<String> {
    let mut apps: Vec<String> = PROTECTED_EXES.iter().map(|s| (*s).to_owned()).collect();
    let own = guard.os.self_exe();
    if !apps.contains(&own) {
        apps.push(own);
    }
    apps
}

#[tauri::command]
pub fn guard_apply_config(config: Value, guard: State<'_, SharedGuard>) -> Result<(), String> {
    guard.core().store.save_config(config.to_string())
}

#[tauri::command]
pub fn guard_start(app: AppHandle, guard: State<'_, SharedGuard>) -> Result<(), String> {
    if !cfg!(windows) {
        return Err("Kunci aplikasi di komputer hanya berjalan di Windows".to_owned());
    }
    let effects = {
        let mut core = guard.core();
        let was_enabled = core.store.data().enabled;
        core.store.set_enabled(true);
        if was_enabled {
            Vec::new()
        } else {
            let boot = guard.os.boot_time();
            let Core { store, engine, .. } = &mut *core;
            engine.start(store, Utc::now(), boot)
        }
    };
    service::apply(&app, guard.inner(), effects);
    set_autostart(&app, true);
    Ok(())
}

/// Guard hanya bekerja bila aplikasi berjalan, jadi ikut menyala saat Windows masuk (tersembunyi
/// di tray). Gagal mengatur autostart tidak menggagalkan Guard; cukup dicatat.
fn set_autostart(app: &AppHandle, enabled: bool) {
    let launcher = app.autolaunch();
    let result = if enabled {
        launcher.enable()
    } else {
        launcher.disable()
    };
    if let Err(err) = result {
        log::warn!("autostart gagal diatur: {err}");
    }
}

#[tauri::command]
pub fn guard_stop(app: AppHandle, guard: State<'_, SharedGuard>) {
    let row = {
        let mut core = guard.core();
        let Core { store, engine, .. } = &mut *core;
        engine.flush(store, Utc::now());
        store.set_enabled(false);
        store.set_paused_until(None);
        store.record_event(
            "service_stopped",
            None,
            json!({ "reason": "user" }),
            Utc::now(),
        )
    };
    service::hide_block(&app, guard.inner());
    set_autostart(&app, false);
    if let Err(err) = app.emit(EVENT_GUARD, row.to_json()) {
        log::warn!("event Guard gagal dikirim: {err}");
    }
}

#[tauri::command]
pub fn guard_get_status(guard: State<'_, SharedGuard>) -> Value {
    let mut core = guard.core();
    let enabled = core.store.data().enabled;
    let generated = core.store.config().map(|c| iso(c.generated_at));
    json!({
        "enabled": enabled,
        // Thread pemantau selalu hidup di Windows selama aplikasi (atau tray) berjalan.
        "running": enabled && cfg!(windows),
        "canBlock": cfg!(windows),
        "configGeneratedAt": generated,
    })
}

/// Pemakaian & event sejak `since` (ISO). Upsert di TS idempoten, jadi tumpang tindih aman.
#[tauri::command]
pub fn guard_pull_usage(since: Option<String>, guard: State<'_, SharedGuard>) -> Value {
    let since = since
        .and_then(|s| s.parse::<DateTime<Utc>>().ok())
        .unwrap_or(DateTime::UNIX_EPOCH);
    let cursor = Utc::now();
    let from = (since - Duration::minutes(PULL_OVERLAP_MINUTES))
        .timestamp_millis()
        .max(0);
    let mut core = guard.core();
    let Core { store, engine, .. } = &mut *core;
    engine.flush(store, cursor);
    let usage: Vec<Value> = store
        .usage_since(from)
        .into_iter()
        .map(|r| {
            json!({ "day": r.day, "appId": r.app_id, "seconds": r.seconds, "launches": r.launches, "blocked": r.blocked })
        })
        .collect();
    let events: Vec<Value> = store
        .events_since(from)
        .iter()
        .map(super::store::EventRow::to_json)
        .collect();
    store.prune(cursor, cursor.date_naive());
    let interruption = store.take_interruption().map(|i| i.to_json());
    json!({ "usage": usage, "events": events, "interruption": interruption, "cursor": iso(cursor) })
}

#[tauri::command]
pub fn guard_test_block(guard: State<'_, SharedGuard>) {
    guard
        .core()
        .store
        .start_test(Utc::now() + Duration::seconds(TEST_WINDOW_SECONDS));
}

#[tauri::command]
pub fn guard_block_state(guard: State<'_, SharedGuard>) -> Option<BlockScreen> {
    guard.core().block.clone()
}

#[tauri::command]
pub fn guard_block_close(app: AppHandle, guard: State<'_, SharedGuard>) {
    service::hide_block(&app, guard.inner());
}

/// Akses Darurat dari layar blokir. Jatah dicek ulang di store, bukan hanya di UI.
#[tauri::command]
pub fn guard_emergency_unlock(
    app: AppHandle,
    guard: State<'_, SharedGuard>,
) -> Result<bool, String> {
    let (granted, row) = {
        let mut core = guard.core();
        let Some(screen) = core.block.clone() else {
            return Err("Tidak ada layar blokir yang aktif".to_owned());
        };
        if !screen.emergency_allowed {
            return Ok(false);
        }
        let now = Utc::now();
        let granted =
            core.store
                .grant_emergency(&screen.day, now, screen.grant_minutes, screen.max_per_day);
        let row = granted.then(|| {
            let details = json!({ "reason": screen.reason, "grantMinutes": screen.grant_minutes });
            core.store
                .record_event("emergency_unlock", Some(&screen.app_id), details, now)
        });
        (granted, row)
    };
    if let Some(row) = row {
        if let Err(err) = app.emit(EVENT_GUARD, row.to_json()) {
            log::warn!("event Guard gagal dikirim: {err}");
        }
        service::hide_block(&app, guard.inner());
    }
    Ok(granted)
}

/// Tombol "Mulai fokus" / "Buka sesi" di layar blokir: buka jendela utama di rute itu.
#[tauri::command]
pub fn guard_open_route(
    route: String,
    app: AppHandle,
    guard: State<'_, SharedGuard>,
) -> Result<(), String> {
    if !route.starts_with('/') {
        return Err("Rute harus diawali /".to_owned());
    }
    service::hide_block(&app, guard.inner());
    crate::tray::show_main_window(&app);
    app.emit_to("main", EVENT_NAVIGATE, route)
        .map_err(|e| format!("Rute gagal dikirim: {e}"))
}

/// Input terakhir di seluruh Windows (ms epoch); `None` di OS lain (TS memakai idle web).
#[tauri::command]
pub fn idle_last_input_at(guard: State<'_, SharedGuard>) -> Option<i64> {
    guard.os.last_input_at()
}
