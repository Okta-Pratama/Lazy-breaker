//! Menjalankan Guard di aplikasi Tauri: thread latar tiap 1 detik memanggil [`Engine::tick`] lalu
//! menjalankan efeknya (layar blokir, minimize, tutup paksa, toast, event ke WebView, tray).
//!
//! Analogi Laravel: `engine.rs` adalah service class murni; file ini *queue worker* yang
//! memanggilnya terus-menerus dan berbicara dengan dunia luar (Windows, jendela, notifikasi).

use chrono::{Duration, Utc};
use serde_json::json;
use std::path::PathBuf;
use std::sync::{Arc, Mutex, MutexGuard};
use std::thread;
use std::time::Duration as StdDuration;
use tauri::{AppHandle, Emitter, Manager, WebviewUrl, WebviewWindowBuilder, WindowEvent};
use tauri_plugin_notification::NotificationExt;

use super::catalog::protected_set;
use super::engine::{BlockScreen, Effect, Engine, TickInput};
use super::os::{self, Os};
use super::store::Store;
use super::texts;

pub const BLOCK_WINDOW: &str = "block";
pub const EVENT_GUARD: &str = "guard://event";
pub const EVENT_BLOCK: &str = "guard://block";
pub const EVENT_NAVIGATE: &str = "guard://navigate";
const STORE_FILE: &str = "guard.json";
const TICK: StdDuration = StdDuration::from_secs(1);

pub struct Core {
    pub store: Store,
    pub engine: Engine,
    /// Isi layar blokir yang sedang/terakhir tampil (dibaca React saat jendela dibuka).
    pub block: Option<BlockScreen>,
}

pub struct GuardService {
    pub os: Box<dyn Os>,
    core: Mutex<Core>,
}

pub type SharedGuard = Arc<GuardService>;

impl GuardService {
    fn new(os: Box<dyn Os>, store: Store) -> Self {
        let self_exe = os.self_exe();
        let engine = Engine::new(&self_exe, protected_set(&self_exe));
        Self {
            os,
            core: Mutex::new(Core {
                store,
                engine,
                block: None,
            }),
        }
    }

    /// Mutex yang "teracuni" (thread panik saat memegangnya) tetap dipakai: datanya masih utuh
    /// dan lebih baik Guard jalan terus daripada ikut panik.
    pub fn core(&self) -> MutexGuard<'_, Core> {
        self.core
            .lock()
            .unwrap_or_else(std::sync::PoisonError::into_inner)
    }
}

fn store_path(app: &AppHandle) -> Option<PathBuf> {
    let dir = app.path().app_data_dir().ok()?;
    std::fs::create_dir_all(&dir).ok()?;
    Some(dir.join(STORE_FILE))
}

/// Dipanggil sekali dari `setup`: buka store, catat celah sejak terakhir jalan, mulai thread.
pub fn setup(app: &AppHandle) -> SharedGuard {
    let store = store_path(app).map_or_else(Store::in_memory, Store::open);
    let guard: SharedGuard = Arc::new(GuardService::new(os::current(), store));
    app.manage(guard.clone());

    let effects = {
        let mut core = guard.core();
        let boot = guard.os.boot_time();
        let Core { store, engine, .. } = &mut *core;
        engine.start(store, Utc::now(), boot)
    };
    apply(app, &guard, effects);

    // Di luar Windows tidak ada yang dipantau; thread tidak perlu jalan.
    if cfg!(windows) {
        let app = app.clone();
        let worker = guard.clone();
        let spawned = thread::Builder::new()
            .name("lazy-guard".into())
            .spawn(move || {
                loop {
                    thread::sleep(TICK);
                    tick(&app, &worker);
                }
            });
        if let Err(err) = spawned {
            log::error!("thread Lazy Guard gagal dimulai: {err}");
        }
    }
    guard
}

fn tick(app: &AppHandle, guard: &SharedGuard) {
    let input = TickInput {
        foreground: guard.os.foreground(),
        session_locked: guard.os.session_locked(),
    };
    let effects = {
        let mut core = guard.core();
        let Core { store, engine, .. } = &mut *core;
        engine.tick(store, Utc::now(), &input)
    };
    apply(app, guard, effects);
}

/// Simpan pemakaian tertunda saat aplikasi keluar.
pub fn shutdown(guard: &SharedGuard) {
    let mut core = guard.core();
    let Core { store, engine, .. } = &mut *core;
    let now = Utc::now();
    engine.flush(store, now);
    if store.data().enabled {
        store.heartbeat(now, false);
    }
}

pub fn apply(app: &AppHandle, guard: &SharedGuard, effects: Vec<Effect>) {
    for effect in effects {
        match effect {
            Effect::ShowBlock(screen) => show_block(app, guard, screen),
            Effect::HideBlock => hide_block(app, guard),
            Effect::Minimize { window } => guard.os.minimize(window),
            Effect::Terminate { pid, exe } => terminate(app, guard, pid, &exe),
            Effect::Warn { minutes } => notify(app, texts::WARN_TITLE, &texts::warn_body(minutes)),
            Effect::Live(event) => {
                if let Err(err) = app.emit(EVENT_GUARD, event) {
                    log::warn!("event Guard gagal dikirim: {err}");
                }
            }
            Effect::Tray(status) => crate::tray::set_guard_status(app, &status),
        }
    }
}

fn notify(app: &AppHandle, title: &str, body: &str) {
    if let Err(err) = app.notification().builder().title(title).body(body).show() {
        log::warn!("toast Guard gagal: {err}");
    }
}

fn terminate(app: &AppHandle, guard: &SharedGuard, pid: u32, exe: &str) {
    match guard.os.terminate(pid, exe) {
        Ok(()) => {
            let row = {
                let mut core = guard.core();
                core.store.record_event(
                    "blocked",
                    Some(exe),
                    json!({ "reason": "terminated" }),
                    Utc::now(),
                )
            };
            if let Err(err) = app.emit(EVENT_GUARD, row.to_json()) {
                log::warn!("event Guard gagal dikirim: {err}");
            }
            notify(app, texts::TERMINATED_TITLE, &texts::terminated_body(exe));
        }
        // Mis. game berjalan sebagai Administrator: layar blokir tetap menutupinya.
        Err(err) => log::warn!("{err}"),
    }
}

fn show_block(app: &AppHandle, guard: &SharedGuard, screen: BlockScreen) {
    guard.core().block = Some(screen.clone());
    let window = match app.get_webview_window(BLOCK_WINDOW) {
        Some(window) => window,
        None => {
            let built =
                WebviewWindowBuilder::new(app, BLOCK_WINDOW, WebviewUrl::App("block".into()))
                    .title("Lazybreaker")
                    .fullscreen(true)
                    .always_on_top(true)
                    .decorations(false)
                    .skip_taskbar(true)
                    .resizable(false)
                    .focused(true)
                    .build();
            match built {
                Ok(window) => {
                    let closed = guard.clone();
                    window.on_window_event(move |event| {
                        if matches!(event, WindowEvent::Destroyed) {
                            closed.core().engine.block_closed();
                        }
                    });
                    window
                }
                Err(err) => {
                    log::error!("layar blokir gagal dibuat: {err}");
                    return;
                }
            }
        }
    };
    if let Err(err) = window.show().and_then(|()| window.set_focus()) {
        log::warn!("layar blokir gagal dimunculkan: {err}");
    }
    if let Err(err) = app.emit_to(BLOCK_WINDOW, EVENT_BLOCK, &screen) {
        log::warn!("isi layar blokir gagal dikirim: {err}");
    }
}

pub fn hide_block(app: &AppHandle, guard: &SharedGuard) {
    {
        let mut core = guard.core();
        core.block = None;
        core.engine.block_closed();
    }
    if let Some(window) = app.get_webview_window(BLOCK_WINDOW)
        && let Err(err) = window.hide()
    {
        log::warn!("layar blokir gagal disembunyikan: {err}");
    }
}

/// Jeda Guard dari tray (setelah dikonfirmasi): tercatat sebagai `service_stopped`.
pub fn pause(app: &AppHandle, guard: &SharedGuard, minutes: i64) {
    let row = {
        let mut core = guard.core();
        if !core.store.data().enabled {
            return;
        }
        let now = Utc::now();
        core.store
            .set_paused_until(Some(now + Duration::minutes(minutes)));
        core.store.record_event(
            "service_stopped",
            None,
            json!({ "reason": "pause", "minutes": minutes }),
            now,
        )
    };
    if let Err(err) = app.emit(EVENT_GUARD, row.to_json()) {
        log::warn!("event Guard gagal dikirim: {err}");
    }
}
