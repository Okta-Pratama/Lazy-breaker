//! Port 1:1 dari `decideBlock` (packages/core/src/guard/decide.ts) dan `DecisionEngine.kt`.
//!
//! Tidak memakai API Windows sama sekali, jadi dites di Mac/Linux/Windows dengan fixture JSON
//! yang sama persis dengan Vitest dan JUnit. Kalau urutan di sini berubah, ubah juga versi
//! TypeScript dan Kotlin, lalu jalankan ketiga tes.

use chrono::{DateTime, Duration, Utc};
use chrono_tz::Tz;

use super::model::{Decision, GuardState};

pub fn decide(app_id: &str, now: DateTime<Utc>, state: &GuardState) -> Decision {
    // 1. Pengecualian: aplikasi sistem, aplikasi pilihan pengguna, dan Lazy Breaker sendiri.
    if state.always_allowed.contains(app_id) {
        return Decision::allow("always_allowed", None);
    }
    let Some(limited) = state.limited_apps.iter().find(|a| a.app_id == app_id) else {
        return Decision::allow("not_limited", None);
    };

    let remaining = state.remaining_seconds();
    let emergency_active = state
        .emergency
        .active_until
        .is_some_and(|until| now < until);
    let emergency_available =
        state.emergency.enabled && state.emergency.used_today < state.emergency.max_per_day;

    // Kunci yang boleh dibuka Akses Darurat (focus, sesi, kuota, batas aplikasi).
    let unlockable = |reason: &str| {
        if emergency_active {
            Decision::allow("emergency", Some(remaining))
        } else {
            Decision::block(reason, emergency_available, remaining)
        }
    };

    let active: Vec<_> = state
        .lock_windows
        .iter()
        .filter(|w| w.contains(now))
        .collect();
    // 2. Jadwal strict: tidak bisa dibuka apa pun.
    if active.iter().any(|w| w.mode == "strict") {
        return Decision::block("schedule_strict", false, remaining);
    }
    // 3. Jadwal focus.
    if active.iter().any(|w| w.mode == "focus") {
        return unlockable("schedule_focus");
    }
    // 4. Lazy Lock: hanya dibuka dengan sesi produktif.
    if lazy_lock_active(now, state) {
        return Decision::block("lazy_lock", false, remaining);
    }
    // 5. Sesi produktif dengan kunci fokus.
    if state.active_session.as_ref().is_some_and(|s| s.focus_lock) {
        return unlockable("session_focus");
    }
    // 6–7. Kuota habis.
    if remaining <= 0 {
        return unlockable("quota_exhausted");
    }
    // 8. Batas per aplikasi.
    if let Some(cap) = limited.daily_cap_minutes
        && state.app_seconds.get(app_id).copied().unwrap_or(0) >= cap * 60
    {
        return unlockable("app_cap");
    }
    if emergency_active {
        return Decision::allow("emergency", Some(remaining));
    }
    // 9. Peringatan 5/1 menit.
    let warn_at = state
        .warn_before_minutes
        .iter()
        .copied()
        .max()
        .unwrap_or(0)
        .max(0)
        * 60;
    if remaining <= warn_at {
        return Decision::warn(remaining);
    }
    // 10. Bebas.
    Decision::allow("ok", Some(remaining))
}

/// Lazy Lock aktif sejak `checkTime` lokal sampai awal hari produktif berikutnya (04 §2.5).
pub fn lazy_lock_active(now: DateTime<Utc>, state: &GuardState) -> bool {
    let lock = &state.lazy_lock;
    if !lock.enabled || lock.productive_minutes_so_far >= lock.required_minutes {
        return false;
    }
    let (day, minutes) = since_day_start(now, state.timezone, &state.day_start_time);
    if let Some(cleared) = lock.cleared_at
        && since_day_start(cleared, state.timezone, &state.day_start_time).0 == day
    {
        return false;
    }
    let check =
        (clock_minutes(&lock.check_time) - clock_minutes(&state.day_start_time)).rem_euclid(1440);
    minutes >= check
}

/// Hari produktif (`YYYY-MM-DD`) + menit sejak `day_start_time` untuk satu instan.
pub fn since_day_start(
    instant: DateTime<Utc>,
    timezone: Tz,
    day_start_time: &str,
) -> (String, i64) {
    let local = instant.with_timezone(&timezone);
    let shifted = i64::from(chrono::Timelike::hour(&local)) * 60
        + i64::from(chrono::Timelike::minute(&local))
        - clock_minutes(day_start_time);
    if shifted >= 0 {
        (local.date_naive().to_string(), shifted)
    } else {
        let previous = local.date_naive() - Duration::days(1);
        (previous.to_string(), shifted + 1440)
    }
}

/// `"HH:MM"` → menit sejak tengah malam. Format sudah divalidasi saat konfigurasi diterima;
/// nilai rusak dianggap 0 daripada membuat thread Guard panik.
pub fn clock_minutes(clock: &str) -> i64 {
    let mut parts = clock
        .split(':')
        .map(|p| p.trim().parse::<i64>().unwrap_or(0));
    let hours = parts.next().unwrap_or(0);
    let minutes = parts.next().unwrap_or(0);
    hours * 60 + minutes
}

/// Format `HH:MM` 24 jam yang sah.
pub fn is_valid_clock(clock: &str) -> bool {
    let Some((h, m)) = clock.split_once(':') else {
        return false;
    };
    matches!((h.parse::<u32>(), m.parse::<u32>()), (Ok(h), Ok(m)) if h < 24 && m < 60 && clock.len() == 5)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::guard::model::{ActiveSession, Emergency, LazyLock, LimitedApp, LockWindow};
    use serde::Deserialize;
    use std::collections::HashMap;

    /// Fixture bersama TS (Vitest) + Kotlin (JUnit) + Rust.
    const FIXTURE: &str =
        include_str!("../../../../../packages/core/fixtures/guard-decisions.json");

    #[derive(Deserialize)]
    struct Fixture {
        cases: Vec<Case>,
    }

    #[derive(Deserialize)]
    #[serde(rename_all = "camelCase")]
    struct Case {
        name: String,
        app_id: String,
        now: DateTime<Utc>,
        state: FixtureState,
        expected: Expected,
    }

    /// Bentuk `GuardDecisionState` di TS (kuota & pemakaian bersarang).
    #[derive(Deserialize)]
    #[serde(rename_all = "camelCase")]
    struct FixtureState {
        timezone: String,
        day_start_time: String,
        limited_apps: Vec<LimitedApp>,
        always_allowed: Vec<String>,
        lock_windows: Vec<LockWindow>,
        lazy_lock: LazyLock,
        active_session: Option<ActiveSession>,
        emergency: Emergency,
        quota: Quota,
        usage: Usage,
        warn_before_minutes: Vec<i64>,
    }

    #[derive(Deserialize)]
    #[serde(rename_all = "camelCase")]
    struct Quota {
        granted_minutes: f64,
        used_minutes_other_devices: f64,
    }

    #[derive(Deserialize)]
    #[serde(rename_all = "camelCase")]
    struct Usage {
        used_seconds_this_device: i64,
        #[serde(default)]
        app_seconds: HashMap<String, i64>,
    }

    #[derive(Deserialize, Debug)]
    #[serde(rename_all = "camelCase")]
    struct Expected {
        action: String,
        reason: String,
        emergency_allowed: bool,
        remaining_seconds: Option<i64>,
    }

    fn to_state(s: FixtureState) -> GuardState {
        GuardState {
            timezone: s.timezone.parse().expect("zona waktu fixture sah"),
            day_start_time: s.day_start_time,
            limited_apps: s.limited_apps,
            always_allowed: s.always_allowed.into_iter().collect(),
            lock_windows: s.lock_windows,
            lazy_lock: s.lazy_lock,
            active_session: s.active_session,
            emergency: s.emergency,
            granted_minutes: s.quota.granted_minutes,
            used_minutes_other_devices: s.quota.used_minutes_other_devices,
            used_seconds_this_device: s.usage.used_seconds_this_device,
            app_seconds: s.usage.app_seconds,
            warn_before_minutes: s.warn_before_minutes,
        }
    }

    fn fixture() -> Fixture {
        serde_json::from_str(FIXTURE).expect("fixture bisa dibaca")
    }

    #[test]
    fn fixture_punya_minimal_40_kasus() {
        assert!(fixture().cases.len() >= 40);
    }

    #[test]
    fn semua_kasus_fixture_sama_dengan_typescript() {
        let mut failures = Vec::new();
        for case in fixture().cases {
            let actual = decide(&case.app_id, case.now, &to_state(case.state));
            let want = &case.expected;
            let action = serde_json::to_value(actual.action).expect("action jadi JSON");
            if action != want.action
                || actual.reason != want.reason
                || actual.emergency_allowed != want.emergency_allowed
                || actual.remaining_seconds != want.remaining_seconds
            {
                failures.push(format!("{}: ingin {want:?}, dapat {actual:?}", case.name));
            }
        }
        assert!(failures.is_empty(), "{}", failures.join("\n"));
    }

    #[test]
    fn hari_produktif_mundur_sebelum_jam_mulai() {
        let tz: Tz = "Asia/Jakarta".parse().expect("zona sah");
        // 02:30 WIB 15 Des = sebelum 04:00 → masih hari produktif 14 Des, 22,5 jam sejak mulai.
        let at: DateTime<Utc> = "2026-12-14T19:30:00Z".parse().expect("waktu sah");
        assert_eq!(
            since_day_start(at, tz, "04:00"),
            ("2026-12-14".to_owned(), 1350)
        );
    }

    #[test]
    fn jam_sah_dan_tidak_sah() {
        assert!(is_valid_clock("04:00"));
        assert!(is_valid_clock("23:59"));
        assert!(!is_valid_clock("24:00"));
        assert!(!is_valid_clock("4:00"));
        assert!(!is_valid_clock("abc"));
    }

    #[test]
    fn pembulatan_seperti_javascript() {
        use crate::guard::model::js_round;
        assert_eq!(js_round(2.5), 3);
        assert_eq!(js_round(-2.5), -2);
        assert_eq!(js_round(59.4), 59);
    }
}
