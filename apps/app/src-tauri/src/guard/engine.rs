//! Satu putaran pemantauan Guard (setara `GuardService.tick` di Android), tanpa API OS.
//!
//! Masukan: jendela di depan + status layar terkunci. Keluaran: daftar [`Effect`] (tampilkan
//! layar blokir, minimize, tutup paksa, toast, event) yang dijalankan `runner.rs` lewat API
//! Windows. Dengan pemisahan ini semua skenario blokir bisa dites di Mac/Linux.
//!
//! Analogi Laravel: ini seperti *service class* murni; `runner.rs` adalah controller yang
//! memanggilnya dan menjalankan efek samping (menulis respons, mengirim notifikasi).

use chrono::{DateTime, Duration, NaiveDate, Utc};
use serde::Serialize;
use serde_json::{Value, json};
use std::collections::{HashMap, HashSet};

use super::config::{GuardConfig, GuardRuntime};
use super::decision::{decide, lazy_lock_active, since_day_start};
use super::model::{Action, Decision, GuardState};
use super::store::{Interruption, Store, iso};
use super::usage::{DailyUsage, ReopenTracker, TickClock};

pub const REASON_TEST: &str = "test";
const FLUSH_SECONDS: i64 = 15;
const GAP_SECONDS: i64 = 60;
const KILL_COUNTDOWN_SECONDS: i64 = 10;

/// Jendela di depan menurut OS. `window` = HWND sebagai angka (buram bagi engine).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ForegroundWindow {
    /// Nama exe huruf kecil, mis. `steam.exe`.
    pub exe: String,
    pub pid: u32,
    pub window: u64,
    pub minimized: bool,
}

#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct TickInput {
    pub foreground: Option<ForegroundWindow>,
    /// Sesi Windows terkunci (Win+L) atau layar login: waktu tidak dihitung.
    pub session_locked: bool,
}

/// Isi layar blokir (React, rute `/block`). Setara `BlockActivity.Content`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BlockScreen {
    pub app_id: String,
    pub app_name: String,
    pub reason: String,
    pub emergency_allowed: bool,
    pub window_title: Option<String>,
    pub session_name: Option<String>,
    pub productive_minutes: i64,
    pub required_minutes: i64,
    pub unlock_minutes: i64,
    pub wait_seconds: i64,
    pub grant_minutes: i64,
    pub max_per_day: i64,
    pub day: String,
    /// Kapan aplikasi ditutup paksa (ISO), bila hitung mundur berjalan.
    pub kill_at: Option<String>,
}

/// Ringkasan untuk menu tray.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum TrayStatus {
    Off,
    Paused { until: DateTime<Utc> },
    LazyLock,
    Exhausted,
    Remaining { minutes: i64 },
}

#[derive(Debug, Clone, PartialEq)]
pub enum Effect {
    ShowBlock(BlockScreen),
    HideBlock,
    Minimize {
        window: u64,
    },
    Terminate {
        pid: u32,
        exe: String,
    },
    /// Toast "Waktu Santai tinggal N menit".
    Warn {
        minutes: i64,
    },
    /// Event untuk WebView (`GuardEventRecord`).
    Live(Value),
    Tray(TrayStatus),
}

#[derive(Debug, Clone, PartialEq, Eq)]
struct PendingKill {
    pid: u32,
    exe: String,
    at: DateTime<Utc>,
}

pub struct Engine {
    self_exe: String,
    /// Exe sistem yang tidak pernah diblokir (explorer, taskmgr, …), dari `win.rs`.
    protected: HashSet<String>,
    clock: TickClock,
    usage: DailyUsage,
    /// Detik/launch/blokir yang belum ditulis ke store, per (hari, aplikasi).
    pending: HashMap<(String, String), [i64; 3]>,
    last_blocked: Option<String>,
    last_foreground: Option<String>,
    blocked_entry: Option<String>,
    block_visible: Option<String>,
    reopen: ReopenTracker,
    kill: Option<PendingKill>,
    last_flush: Option<DateTime<Utc>>,
    locked: bool,
    last_tray: Option<TrayStatus>,
}

impl Engine {
    pub fn new(self_exe: &str, protected: HashSet<String>) -> Self {
        Self {
            self_exe: self_exe.to_lowercase(),
            protected,
            clock: TickClock::default(),
            usage: DailyUsage::default(),
            pending: HashMap::new(),
            last_blocked: None,
            last_foreground: None,
            blocked_entry: None,
            block_visible: None,
            reopen: ReopenTracker::default(),
            kill: None,
            last_flush: None,
            locked: false,
            last_tray: None,
        }
    }

    pub fn self_exe(&self) -> &str {
        &self.self_exe
    }

    pub fn protected(&self) -> &HashSet<String> {
        &self.protected
    }

    /// Guard mulai berjalan (aplikasi dibuka / autostart). Mencatat celah bila sebelumnya proses
    /// dimatikan paksa saat masih aktif. Celah sebelum `boot_time` = PC dimatikan/restart, wajar.
    pub fn start(
        &mut self,
        store: &mut Store,
        now: DateTime<Utc>,
        boot_time: Option<DateTime<Utc>>,
    ) -> Vec<Effect> {
        let mut effects = Vec::new();
        if !store.data().enabled {
            return effects;
        }
        let data = store.data();
        if let Some(last) = data.heartbeat_at {
            let gap = (now - last).num_seconds();
            let before_boot = boot_time.is_some_and(|boot| last < boot);
            if data.heartbeat_running && gap > GAP_SECONDS && !before_boot {
                let details = json!({ "reason": "killed", "gapSeconds": gap, "since": iso(last) });
                let row = store.record_event("service_stopped", None, details, last);
                effects.push(Effect::Live(row.to_json()));
            }
        }
        let row = store.record_event("service_started", None, json!({}), now);
        effects.push(Effect::Live(row.to_json()));
        store.heartbeat(now, true);
        effects
    }

    /// Layar blokir ditutup pengguna (tombol kembali / hitung mundur uji selesai).
    pub fn block_closed(&mut self) {
        self.block_visible = None;
    }

    /// Simpan pemakaian yang tertunda (dipanggil berkala, saat terkunci, dan saat keluar).
    pub fn flush(&mut self, store: &mut Store, now: DateTime<Utc>) {
        if self.pending.is_empty() {
            return;
        }
        let now_ms = now.timestamp_millis();
        for ((day, app), [seconds, launches, blocked]) in self.pending.drain() {
            store.add_usage(&day, &app, seconds, launches, blocked, now_ms);
        }
        if let Err(err) = store.save() {
            log::warn!("{err}");
        }
    }

    fn add_pending(&mut self, day: &str, app: &str, index: usize, amount: i64) {
        self.pending
            .entry((day.to_owned(), app.to_owned()))
            .or_insert([0; 3])[index] += amount;
    }

    fn hide_block(&mut self, effects: &mut Vec<Effect>) {
        if self.block_visible.take().is_some() {
            effects.push(Effect::HideBlock);
        }
    }

    fn tray(&mut self, status: TrayStatus, effects: &mut Vec<Effect>) {
        if self.last_tray.as_ref() != Some(&status) {
            self.last_tray = Some(status.clone());
            effects.push(Effect::Tray(status));
        }
    }

    /// Satu putaran (tiap 1 detik dari runner).
    pub fn tick(
        &mut self,
        store: &mut Store,
        now: DateTime<Utc>,
        input: &TickInput,
    ) -> Vec<Effect> {
        let mut effects = Vec::new();
        if !store.data().enabled {
            self.clock.reset();
            self.kill = None;
            self.hide_block(&mut effects);
            self.tray(TrayStatus::Off, &mut effects);
            return effects;
        }

        // Jeda Guard 15 menit dari tray: tidak menghitung dan tidak memblokir.
        if let Some(until) = store.data().paused_until {
            if now < until {
                self.clock.reset();
                self.kill = None;
                self.hide_block(&mut effects);
                self.tray(TrayStatus::Paused { until }, &mut effects);
                return effects;
            }
            store.set_paused_until(None);
            let row = store.record_event(
                "service_started",
                None,
                json!({ "reason": "pause_end" }),
                now,
            );
            effects.push(Effect::Live(row.to_json()));
        }

        if input.session_locked {
            if !self.locked {
                self.locked = true;
                self.flush(store, now);
                store.heartbeat(now, false);
            }
            self.clock.reset();
            self.last_foreground = None;
            return effects;
        }
        if self.locked {
            self.locked = false;
            store.heartbeat(now, true);
        }

        let Some(config) = store.config() else {
            return effects;
        };
        let Ok(tz) = config.tz() else { return effects };
        let day = since_day_start(now, tz, &config.day_start_time).0;
        if self.usage.current_day() != Some(day.as_str()) {
            self.flush(store, now);
            self.usage.load(&day, store.usage_totals(&day));
        }

        let foreground = input.foreground.as_ref().filter(|f| f.exe != self.self_exe);
        let own_in_front = input
            .foreground
            .as_ref()
            .is_some_and(|f| f.exe == self.self_exe);
        let fg_exe = foreground.map(|f| f.exe.clone());
        let limited = foreground.is_some_and(|f| {
            !f.minimized
                && !self.protected.contains(&f.exe)
                && !config.always_allowed.contains(&f.exe)
                && config.limited_apps.iter().any(|a| a.app_id == f.exe)
        });
        // Masih di depan setelah diblokir (minimize gagal, mis. aplikasi Administrator): waktunya
        // tertutup layar blokir, jadi tidak dihitung sebagai pemakaian.
        let counting = limited && fg_exe != self.last_blocked;
        let seconds = self.clock.elapsed(now, counting);
        if let (true, Some(exe)) = (limited, fg_exe.as_deref()) {
            if counting && seconds > 0 {
                self.usage.add(&day, exe, seconds);
                self.add_pending(&day, exe, 0, seconds);
            }
            if fg_exe != self.last_foreground {
                self.add_pending(&day, exe, 1, 1);
            }
        }
        if !own_in_front {
            if fg_exe != self.last_foreground {
                self.blocked_entry = None;
            }
            self.last_foreground = fg_exe.clone();
        }

        let state = self.state(store, &config, &day);
        self.check_kill(&state, now, &mut effects);

        if let Some(fg) = foreground {
            let mut decision = decide(&fg.exe, now, &state);
            if limited && !decision.blocked() && store.data().test_until.is_some_and(|t| t > now) {
                decision =
                    Decision::block(REASON_TEST, false, decision.remaining_seconds.unwrap_or(0));
                store.clear_test();
            }
            if limited && !decision.blocked() {
                self.report_interruption(store, &fg.exe, &state, now, &mut effects);
            }
            self.last_blocked = decision.blocked().then(|| fg.exe.clone());
            match decision.action {
                Action::Block => self.on_blocked(
                    store,
                    fg,
                    &decision,
                    &state,
                    &config,
                    &day,
                    now,
                    &mut effects,
                ),
                Action::Warn => {
                    self.on_warn(store, &fg.exe, &decision, &config, &day, &mut effects)
                }
                Action::Allow => {
                    // Pindah ke aplikasi lain yang boleh: layar blokir tidak relevan lagi.
                    if self.block_visible.as_deref() != Some(fg.exe.as_str()) {
                        self.hide_block(&mut effects);
                    }
                }
            }
        }

        let status = Self::tray_status(&state, now);
        self.tray(status, &mut effects);
        if self
            .last_flush
            .is_none_or(|last| (now - last).num_seconds() >= FLUSH_SECONDS)
        {
            self.flush(store, now);
            store.heartbeat(now, true);
            self.last_flush = Some(now);
        }
        effects
    }

    fn state(&self, store: &Store, config: &GuardConfig, day: &str) -> GuardState {
        let runtime = GuardRuntime {
            used_seconds_today: self.usage.total_for(day),
            app_seconds_today: self.usage.apps_for(day),
            emergency_used_today: store.emergency_used_on(day),
            emergency_active_until: store.data().emergency_until,
        };
        let mut state = config.to_state(&runtime, day, &self.self_exe);
        state.always_allowed.extend(self.protected.iter().cloned());
        state
    }

    /// Hitung mundur tutup paksa: batal bila sudah tidak diblokir (Akses Darurat), jalankan bila waktunya.
    fn check_kill(&mut self, state: &GuardState, now: DateTime<Utc>, effects: &mut Vec<Effect>) {
        let Some(kill) = self.kill.clone() else {
            return;
        };
        if !decide(&kill.exe, now, state).blocked() {
            self.kill = None;
            return;
        }
        if now >= kill.at {
            self.kill = None;
            self.reopen.clear(&kill.exe);
            effects.push(Effect::Terminate {
                pid: kill.pid,
                exe: kill.exe,
            });
        }
    }

    #[allow(clippy::too_many_arguments)] // setara satu blok di GuardService.onBlocked
    fn on_blocked(
        &mut self,
        store: &mut Store,
        fg: &ForegroundWindow,
        decision: &Decision,
        state: &GuardState,
        config: &GuardConfig,
        day: &str,
        now: DateTime<Utc>,
        effects: &mut Vec<Effect>,
    ) {
        let exe = fg.exe.as_str();
        let fresh = self.blocked_entry.as_deref() != Some(exe);
        if fresh {
            self.blocked_entry = Some(exe.to_owned());
            self.add_pending(day, exe, 2, 1);
            let row = store.record_event(
                "blocked",
                Some(exe),
                json!({ "reason": decision.reason }),
                now,
            );
            effects.push(Effect::Live(row.to_json()));
            self.record_once_per_day(store, decision, state, exe, day, now, effects);
            let reopened = self.reopen.record(exe, now);
            let forced = decision.reason == "schedule_strict" || reopened;
            if decision.reason != REASON_TEST && forced && self.kill.is_none() {
                self.kill = Some(PendingKill {
                    pid: fg.pid,
                    exe: exe.to_owned(),
                    at: now + Duration::seconds(KILL_COUNTDOWN_SECONDS),
                });
            }
        }
        effects.push(Effect::Minimize { window: fg.window });
        if fresh || self.block_visible.as_deref() != Some(exe) {
            self.block_visible = Some(exe.to_owned());
            effects.push(Effect::ShowBlock(
                self.block_screen(exe, decision, state, config, day, now),
            ));
        }
    }

    #[allow(clippy::too_many_arguments)]
    fn record_once_per_day(
        &self,
        store: &mut Store,
        decision: &Decision,
        state: &GuardState,
        exe: &str,
        day: &str,
        now: DateTime<Utc>,
        effects: &mut Vec<Effect>,
    ) {
        let today = day
            .parse::<NaiveDate>()
            .unwrap_or_else(|_| now.date_naive());
        let row = match decision.reason.as_str() {
            "quota_exhausted" if store.mark_warned(&format!("{day}:quota"), today) => {
                Some(store.record_event("quota_exhausted", Some(exe), json!({}), now))
            }
            "lazy_lock" if store.mark_warned(&format!("{day}:lazy"), today) => {
                let details = json!({
                    "productiveMinutes": state.lazy_lock.productive_minutes_so_far,
                    "requiredMinutes": state.lazy_lock.required_minutes,
                });
                Some(store.record_event("lazy_lock", Some(exe), details, now))
            }
            _ => None,
        };
        if let Some(row) = row {
            effects.push(Effect::Live(row.to_json()));
        }
    }

    #[allow(clippy::cast_possible_truncation)] // menit produktif ≤ 1440
    fn block_screen(
        &self,
        exe: &str,
        decision: &Decision,
        state: &GuardState,
        config: &GuardConfig,
        day: &str,
        now: DateTime<Utc>,
    ) -> BlockScreen {
        let app_name = config
            .limited_apps
            .iter()
            .find(|a| a.app_id == exe)
            .map_or_else(|| exe.to_owned(), |a| a.label().to_owned());
        BlockScreen {
            app_id: exe.to_owned(),
            app_name,
            reason: decision.reason.clone(),
            emergency_allowed: decision.emergency_allowed,
            window_title: state.active_window(now).map(|w| w.title.clone()),
            session_name: state
                .active_session
                .as_ref()
                .map(|s| s.activity_name.clone()),
            productive_minutes: state.lazy_lock.productive_minutes_so_far as i64,
            required_minutes: state.lazy_lock.required_minutes as i64,
            unlock_minutes: state.lazy_lock.unlock_session_minutes,
            wait_seconds: state.emergency.wait_seconds,
            grant_minutes: state.emergency.grant_minutes,
            max_per_day: state.emergency.max_per_day,
            day: day.to_owned(),
            kill_at: self
                .kill
                .as_ref()
                .filter(|k| k.exe == exe)
                .map(|k| iso(k.at)),
        }
    }

    /// Anti-curang 04 §2.7: aplikasi terbatas terbuka saat sesi berjalan → JS mengakhiri sesi.
    fn report_interruption(
        &self,
        store: &mut Store,
        exe: &str,
        state: &GuardState,
        now: DateTime<Utc>,
        effects: &mut Vec<Effect>,
    ) {
        let Some(session) = &state.active_session else {
            return;
        };
        let interruption = Interruption {
            at: now,
            app_id: exe.to_owned(),
            session_started_at: iso(session.started_at),
        };
        if store.record_interruption(interruption.clone()) {
            effects.push(Effect::Live(json!({
                "id": uuid::Uuid::new_v4().to_string(),
                "kind": "session_interrupted",
                "appId": exe,
                "at": iso(now),
                "details": interruption.to_json(),
            })));
        }
    }

    fn on_warn(
        &self,
        store: &mut Store,
        exe: &str,
        decision: &Decision,
        config: &GuardConfig,
        day: &str,
        effects: &mut Vec<Effect>,
    ) {
        let Some(remaining) = decision.remaining_seconds else {
            return;
        };
        let crossed: Vec<i64> = config
            .warn_before_minutes
            .iter()
            .copied()
            .filter(|m| remaining <= m * 60)
            .collect();
        let Some(minutes) = crossed.iter().copied().min() else {
            return;
        };
        let today = day.parse::<NaiveDate>().unwrap_or_default();
        // Tandai semua ambang yang terlewati; satu toast untuk ambang terkecil.
        let mut fresh = false;
        for m in &crossed {
            fresh |= store.mark_warned(&format!("{day}:warn:{m}"), today);
        }
        if !fresh {
            return;
        }
        effects.push(Effect::Warn { minutes });
        let row = store.record_event(
            "warning",
            Some(exe),
            json!({ "minutesLeft": minutes }),
            Utc::now(),
        );
        effects.push(Effect::Live(row.to_json()));
    }

    fn tray_status(state: &GuardState, now: DateTime<Utc>) -> TrayStatus {
        if lazy_lock_active(now, state) {
            return TrayStatus::LazyLock;
        }
        let remaining = state.remaining_seconds().max(0);
        let minutes = (remaining + 59) / 60;
        if minutes == 0 {
            TrayStatus::Exhausted
        } else {
            TrayStatus::Remaining { minutes }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::guard::config::tests::sample_json;

    const SELF: &str = "lazy-breaker.exe";

    fn at(s: &str) -> DateTime<Utc> {
        s.parse().expect("waktu sah")
    }

    /// Store dengan konfigurasi contoh yang diubah lewat `patch` (JSON pointer → nilai).
    fn store_with(patch: &[(&str, Value)]) -> Store {
        let mut value: Value = serde_json::from_str(&sample_json()).expect("json sah");
        for (pointer, new) in patch {
            *value.pointer_mut(pointer).expect("field ada") = new.clone();
        }
        let mut store = Store::in_memory();
        store.set_enabled(true);
        store
            .save_config(value.to_string())
            .expect("konfigurasi sah");
        store
    }

    fn engine() -> Engine {
        Engine::new(SELF, ["explorer.exe".to_owned()].into_iter().collect())
    }

    fn front(exe: &str) -> TickInput {
        TickInput {
            foreground: Some(ForegroundWindow {
                exe: exe.to_owned(),
                pid: 42,
                window: 7,
                minimized: false,
            }),
            session_locked: false,
        }
    }

    /// Jalankan tick tiap detik dari `start` selama `seconds`; kembalikan semua efek.
    fn run(
        engine: &mut Engine,
        store: &mut Store,
        start: &str,
        seconds: i64,
        input: &TickInput,
    ) -> Vec<Effect> {
        let start = at(start);
        (0..=seconds)
            .flat_map(|s| engine.tick(store, start + Duration::seconds(s), input))
            .collect()
    }

    fn has_block(effects: &[Effect], reason: &str) -> bool {
        effects
            .iter()
            .any(|e| matches!(e, Effect::ShowBlock(b) if b.reason == reason))
    }

    #[test]
    fn aplikasi_tidak_dibatasi_tidak_dihitung() {
        let (mut e, mut s) = (engine(), store_with(&[]));
        let effects = run(
            &mut e,
            &mut s,
            "2026-12-20T03:00:00Z",
            10,
            &front("code.exe"),
        );
        e.flush(&mut s, at("2026-12-20T03:00:20Z"));
        assert!(s.usage_totals("2026-12-20").is_empty());
        assert!(!effects.iter().any(|x| matches!(x, Effect::ShowBlock(_))));
    }

    #[test]
    fn aplikasi_dibatasi_dihitung_per_detik() {
        let (mut e, mut s) = (engine(), store_with(&[]));
        run(
            &mut e,
            &mut s,
            "2026-12-20T03:00:00Z",
            10,
            &front("steam.exe"),
        );
        e.flush(&mut s, at("2026-12-20T03:00:20Z"));
        assert_eq!(s.usage_totals("2026-12-20").get("steam.exe"), Some(&10));
        assert_eq!(s.data().usage[0].launches, 1);
    }

    #[test]
    fn jendela_minimize_dan_sesi_terkunci_tidak_dihitung() {
        let (mut e, mut s) = (engine(), store_with(&[]));
        let mut input = front("steam.exe");
        if let Some(fg) = input.foreground.as_mut() {
            fg.minimized = true;
        }
        run(&mut e, &mut s, "2026-12-20T03:00:00Z", 5, &input);
        let locked = TickInput {
            session_locked: true,
            ..front("steam.exe")
        };
        run(&mut e, &mut s, "2026-12-20T03:01:00Z", 5, &locked);
        e.flush(&mut s, at("2026-12-20T03:02:00Z"));
        assert!(s.usage_totals("2026-12-20").is_empty());
        assert!(!s.data().heartbeat_running);
    }

    #[test]
    fn kuota_habis_memblokir_dan_meminimize() {
        let (mut e, mut s) = (
            engine(),
            store_with(&[("/quota/grantedMinutes", json!(10))]),
        );
        let effects = run(
            &mut e,
            &mut s,
            "2026-12-20T03:00:00Z",
            3,
            &front("steam.exe"),
        );
        assert!(has_block(&effects, "quota_exhausted"));
        assert!(effects.contains(&Effect::Minimize { window: 7 }));
        let blocked_events = s
            .data()
            .events
            .iter()
            .filter(|x| x.kind == "blocked")
            .count();
        assert_eq!(
            blocked_events, 1,
            "satu event per kemunculan, bukan per tick"
        );
        assert!(s.data().events.iter().any(|x| x.kind == "quota_exhausted"));
        // Waktu di balik layar blokir tidak dihitung.
        e.flush(&mut s, at("2026-12-20T03:00:10Z"));
        assert_eq!(
            s.usage_totals("2026-12-20")
                .get("steam.exe")
                .copied()
                .unwrap_or(0),
            0
        );
        // Kuota habis biasa: belum ada tutup paksa.
        assert!(
            !effects
                .iter()
                .any(|x| matches!(x, Effect::Terminate { .. }))
        );
    }

    #[test]
    fn dibuka_ulang_tiga_kali_ditutup_paksa_setelah_10_detik() {
        let (mut e, mut s) = (
            engine(),
            store_with(&[("/quota/grantedMinutes", json!(10))]),
        );
        let mut effects = Vec::new();
        for start in [
            "2026-12-20T03:00:00Z",
            "2026-12-20T03:01:00Z",
            "2026-12-20T03:02:00Z",
        ] {
            effects.extend(run(&mut e, &mut s, start, 1, &front("steam.exe")));
            // Pengguna pindah ke Lazy Breaker (layar blokir) lalu membuka steam lagi.
            effects.extend(run(&mut e, &mut s, start, 0, &front("code.exe")));
        }
        assert!(
            effects
                .iter()
                .any(|x| matches!(x, Effect::ShowBlock(b) if b.kill_at.is_some())),
            "kemunculan ketiga menampilkan hitung mundur"
        );
        let later = run(
            &mut e,
            &mut s,
            "2026-12-20T03:02:11Z",
            0,
            &front("code.exe"),
        );
        assert!(later.contains(&Effect::Terminate {
            pid: 42,
            exe: "steam.exe".to_owned()
        }));
    }

    #[test]
    fn jadwal_ketat_langsung_hitung_mundur_tutup_paksa() {
        let window = json!([{
            "start": "2026-12-20T02:00:00.000Z", "end": "2026-12-20T05:00:00.000Z",
            "mode": "strict", "title": "Tidur", "reason": "sleep"
        }]);
        let (mut e, mut s) = (engine(), store_with(&[("/lockWindows", window)]));
        let effects = run(
            &mut e,
            &mut s,
            "2026-12-20T03:00:00Z",
            11,
            &front("steam.exe"),
        );
        assert!(effects.iter().any(|x| matches!(x, Effect::ShowBlock(b)
            if b.reason == "schedule_strict" && b.window_title.as_deref() == Some("Tidur") && !b.emergency_allowed)));
        assert!(
            effects
                .iter()
                .any(|x| matches!(x, Effect::Terminate { .. }))
        );
    }

    #[test]
    fn akses_darurat_membatalkan_tutup_paksa() {
        let (mut e, mut s) = (
            engine(),
            store_with(&[("/quota/grantedMinutes", json!(10))]),
        );
        for start in [
            "2026-12-20T03:00:00Z",
            "2026-12-20T03:01:00Z",
            "2026-12-20T03:02:00Z",
        ] {
            run(&mut e, &mut s, start, 0, &front("steam.exe"));
            run(&mut e, &mut s, start, 0, &front("code.exe"));
        }
        assert!(s.grant_emergency("2026-12-20", at("2026-12-20T03:02:05Z"), 5, 2));
        let effects = run(
            &mut e,
            &mut s,
            "2026-12-20T03:02:05Z",
            10,
            &front("steam.exe"),
        );
        assert!(
            !effects
                .iter()
                .any(|x| matches!(x, Effect::Terminate { .. }))
        );
        assert!(!has_block(&effects, "quota_exhausted"));
    }

    #[test]
    fn peringatan_lima_menit_sekali_saja() {
        // Sisa 50 menit kuota − 46 menit perangkat lain = 4 menit < 5.
        let (mut e, mut s) = (
            engine(),
            store_with(&[("/quota/usedMinutesOtherDevices", json!(56))]),
        );
        let effects = run(
            &mut e,
            &mut s,
            "2026-12-20T03:00:00Z",
            5,
            &front("steam.exe"),
        );
        let warns: Vec<_> = effects
            .iter()
            .filter(|x| matches!(x, Effect::Warn { .. }))
            .collect();
        assert_eq!(warns, vec![&Effect::Warn { minutes: 5 }]);
    }

    #[test]
    fn jeda_guard_tidak_memblokir_lalu_aktif_lagi() {
        let (mut e, mut s) = (
            engine(),
            store_with(&[("/quota/grantedMinutes", json!(10))]),
        );
        s.set_paused_until(Some(at("2026-12-20T03:15:00Z")));
        let paused = run(
            &mut e,
            &mut s,
            "2026-12-20T03:00:00Z",
            3,
            &front("steam.exe"),
        );
        assert!(!has_block(&paused, "quota_exhausted"));
        let resumed = run(
            &mut e,
            &mut s,
            "2026-12-20T03:15:00Z",
            1,
            &front("steam.exe"),
        );
        assert!(has_block(&resumed, "quota_exhausted"));
        assert!(s.data().paused_until.is_none());
    }

    #[test]
    fn aplikasi_terbatas_saat_sesi_berjalan_dilaporkan_sekali() {
        let session = json!({ "activityName": "Belajar", "startedAt": "2026-12-20T02:30:00.000Z", "focusLock": false });
        let (mut e, mut s) = (engine(), store_with(&[("/activeSession", session)]));
        let effects = run(
            &mut e,
            &mut s,
            "2026-12-20T03:00:00Z",
            5,
            &front("steam.exe"),
        );
        let live = effects
            .iter()
            .filter(|x| matches!(x, Effect::Live(v) if v["kind"] == "session_interrupted"))
            .count();
        assert_eq!(live, 1);
        assert!(s.take_interruption().is_some());
    }

    #[test]
    fn sesi_dengan_kunci_fokus_memblokir() {
        let session = json!({ "activityName": "Belajar", "startedAt": "2026-12-20T02:30:00.000Z", "focusLock": true });
        let (mut e, mut s) = (engine(), store_with(&[("/activeSession", session)]));
        let effects = run(
            &mut e,
            &mut s,
            "2026-12-20T03:00:00Z",
            1,
            &front("steam.exe"),
        );
        assert!(effects.iter().any(|x| matches!(x, Effect::ShowBlock(b)
            if b.reason == "session_focus" && b.session_name.as_deref() == Some("Belajar"))));
    }

    #[test]
    fn uji_coba_memblokir_tanpa_tutup_paksa() {
        let (mut e, mut s) = (engine(), store_with(&[]));
        s.start_test(at("2026-12-20T03:01:00Z"));
        let effects = run(
            &mut e,
            &mut s,
            "2026-12-20T03:00:00Z",
            15,
            &front("steam.exe"),
        );
        assert!(has_block(&effects, REASON_TEST));
        assert!(
            !effects
                .iter()
                .any(|x| matches!(x, Effect::Terminate { .. }))
        );
        assert!(s.data().test_until.is_none());
    }

    #[test]
    fn aplikasi_sistem_dan_lazy_breaker_tidak_pernah_diblokir() {
        let (mut e, mut s) = (
            engine(),
            store_with(&[("/quota/grantedMinutes", json!(10))]),
        );
        let mut effects = run(
            &mut e,
            &mut s,
            "2026-12-20T03:00:00Z",
            2,
            &front("explorer.exe"),
        );
        effects.extend(run(&mut e, &mut s, "2026-12-20T03:00:05Z", 2, &front(SELF)));
        assert!(
            !effects
                .iter()
                .any(|x| matches!(x, Effect::ShowBlock(_) | Effect::Minimize { .. }))
        );
    }

    #[test]
    fn pindah_ke_aplikasi_lain_menyembunyikan_layar_blokir() {
        let (mut e, mut s) = (
            engine(),
            store_with(&[("/quota/grantedMinutes", json!(10))]),
        );
        run(
            &mut e,
            &mut s,
            "2026-12-20T03:00:00Z",
            1,
            &front("steam.exe"),
        );
        let effects = run(
            &mut e,
            &mut s,
            "2026-12-20T03:00:05Z",
            0,
            &front("code.exe"),
        );
        assert!(effects.contains(&Effect::HideBlock));
    }

    #[test]
    fn guard_mati_tidak_melakukan_apa_pun() {
        let (mut e, mut s) = (
            engine(),
            store_with(&[("/quota/grantedMinutes", json!(10))]),
        );
        s.set_enabled(false);
        let effects = run(
            &mut e,
            &mut s,
            "2026-12-20T03:00:00Z",
            2,
            &front("steam.exe"),
        );
        assert_eq!(effects, vec![Effect::Tray(TrayStatus::Off)]);
    }

    #[test]
    fn proses_dimatikan_paksa_tercatat_saat_mulai() {
        let (mut e, mut s) = (engine(), store_with(&[]));
        s.heartbeat(at("2026-12-20T03:00:00Z"), true);
        let effects = e.start(
            &mut s,
            at("2026-12-20T03:10:00Z"),
            Some(at("2026-12-19T00:00:00Z")),
        );
        assert!(effects.iter().any(|x| matches!(x, Effect::Live(v)
            if v["kind"] == "service_stopped" && v["details"]["reason"] == "killed")));
    }

    #[test]
    fn pc_dimatikan_bukan_dianggap_dimatikan_paksa() {
        let (mut e, mut s) = (engine(), store_with(&[]));
        s.heartbeat(at("2026-12-20T03:00:00Z"), true);
        // PC menyala lagi 03:30, setelah detak jantung terakhir.
        let effects = e.start(
            &mut s,
            at("2026-12-20T03:31:00Z"),
            Some(at("2026-12-20T03:30:00Z")),
        );
        assert!(
            !effects
                .iter()
                .any(|x| matches!(x, Effect::Live(v) if v["kind"] == "service_stopped"))
        );
        assert!(
            effects
                .iter()
                .any(|x| matches!(x, Effect::Live(v) if v["kind"] == "service_started"))
        );
    }

    #[test]
    fn status_tray_berubah_saja_yang_dikirim() {
        let (mut e, mut s) = (engine(), store_with(&[]));
        let effects = run(
            &mut e,
            &mut s,
            "2026-12-20T03:00:00Z",
            3,
            &front("code.exe"),
        );
        let trays: Vec<_> = effects
            .iter()
            .filter(|x| matches!(x, Effect::Tray(_)))
            .collect();
        assert_eq!(
            trays,
            vec![&Effect::Tray(TrayStatus::Remaining { minutes: 50 })]
        );
    }
}
