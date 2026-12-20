//! `GuardNativeConfig` dari TypeScript (04 §3, `guardNativeConfigSchema`). Native bekerja dengan
//! salinan ini walau jendela aplikasi ditutup ke tray. Setara `GuardConfig.kt` + `GuardJson.kt`.

use chrono::{DateTime, Utc};
use chrono_tz::Tz;
use serde::Deserialize;
use std::collections::{HashMap, HashSet};

use super::decision::is_valid_clock;
use super::model::{ActiveSession, Emergency, GuardState, LazyLock, LimitedApp, LockWindow};

pub const SUPPORTED_VERSION: u32 = 1;

#[derive(Debug, Clone, PartialEq, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct QuotaConfig {
    pub date: String,
    pub granted_minutes: f64,
    pub used_minutes_other_devices: f64,
}

#[derive(Debug, Clone, PartialEq, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GuardConfig {
    pub version: u32,
    pub generated_at: DateTime<Utc>,
    pub device_id: String,
    pub timezone: String,
    pub day_start_time: String,
    pub limited_apps: Vec<LimitedApp>,
    pub always_allowed: Vec<String>,
    pub quota: QuotaConfig,
    pub next_day_base_estimate: i64,
    pub lock_windows: Vec<LockWindow>,
    pub lazy_lock: LazyLock,
    pub emergency: Emergency,
    pub warn_before_minutes: Vec<i64>,
    pub active_session: Option<ActiveSession>,
}

/// Keadaan yang hanya diketahui native untuk hari produktif yang sedang berjalan.
#[derive(Debug, Clone, Default, PartialEq)]
pub struct GuardRuntime {
    pub used_seconds_today: i64,
    pub app_seconds_today: HashMap<String, i64>,
    pub emergency_used_today: i64,
    pub emergency_active_until: Option<DateTime<Utc>>,
}

impl GuardConfig {
    /// Membaca dan memvalidasi JSON. Ditolak = konfigurasi lama tetap dipakai (pesan jelas ke JS).
    pub fn parse(json: &str) -> Result<Self, String> {
        let config: Self = serde_json::from_str(json)
            .map_err(|e| format!("Konfigurasi Guard tidak valid: {e}"))?;
        if config.version != SUPPORTED_VERSION {
            return Err(format!(
                "Versi konfigurasi {} tidak didukung",
                config.version
            ));
        }
        config.tz()?;
        for clock in [&config.day_start_time, &config.lazy_lock.check_time] {
            if !is_valid_clock(clock) {
                return Err(format!("Jam \"{clock}\" tidak valid"));
            }
        }
        Ok(config)
    }

    pub fn tz(&self) -> Result<Tz, String> {
        self.timezone
            .parse::<Tz>()
            .map_err(|_| format!("Zona waktu \"{}\" tidak dikenal", self.timezone))
    }

    /// Gabungkan dengan keadaan runtime. Bila hari produktif sudah berganti tetapi aplikasi belum
    /// mengirim konfigurasi baru, pakai `nextDayBaseEstimate` dan anggap belum ada pemakaian di
    /// perangkat lain / progres produktif (sama seperti Kotlin, Fokus Review #1).
    pub fn to_state(&self, runtime: &GuardRuntime, today: &str, self_id: &str) -> GuardState {
        let stale = today != self.quota.date;
        let mut always_allowed: HashSet<String> = self.always_allowed.iter().cloned().collect();
        always_allowed.insert(self_id.to_owned());
        let mut lazy_lock = self.lazy_lock.clone();
        if stale {
            lazy_lock.productive_minutes_so_far = 0.0;
            lazy_lock.cleared_at = None;
        }
        let mut emergency = self.emergency.clone();
        emergency.used_today = runtime.emergency_used_today;
        emergency.active_until = runtime.emergency_active_until;
        GuardState {
            // Zona sudah divalidasi di `parse`; UTC hanya jaring pengaman.
            timezone: self.tz().unwrap_or(Tz::UTC),
            day_start_time: self.day_start_time.clone(),
            limited_apps: self.limited_apps.iter().filter(|a| a.app_id != self_id).cloned().collect(),
            always_allowed,
            lock_windows: self.lock_windows.clone(),
            lazy_lock,
            active_session: self.active_session.clone(),
            emergency,
            #[allow(clippy::cast_precision_loss)] // estimasi menit ≤ 1440
            granted_minutes: if stale { self.next_day_base_estimate as f64 } else { self.quota.granted_minutes },
            used_minutes_other_devices: if stale { 0.0 } else { self.quota.used_minutes_other_devices },
            used_seconds_this_device: runtime.used_seconds_today,
            app_seconds: runtime.app_seconds_today.clone(),
            warn_before_minutes: self.warn_before_minutes.clone(),
        }
    }
}

#[cfg(test)]
pub(crate) mod tests {
    use super::*;

    pub fn sample_json() -> String {
        serde_json::json!({
            "version": 1,
            "generatedAt": "2026-12-20T01:00:00.000Z",
            "deviceId": "dev-1",
            "timezone": "Asia/Jakarta",
            "dayStartTime": "04:00",
            "limitedApps": [
                { "appId": "steam.exe", "name": "Steam", "category": "game", "dailyCapMinutes": null },
                { "appId": "lazy-breaker.exe", "name": "Lazy Breaker", "category": "other", "dailyCapMinutes": null }
            ],
            "alwaysAllowed": ["explorer.exe"],
            "quota": { "date": "2026-12-20", "grantedMinutes": 60, "usedMinutesOtherDevices": 10 },
            "nextDayBaseEstimate": 45,
            "lockWindows": [],
            "lazyLock": {
                "enabled": true, "checkTime": "20:00", "requiredMinutes": 54,
                "productiveMinutesSoFar": 30, "unlockSessionMinutes": 25, "clearedAt": null
            },
            "emergency": { "enabled": true, "grantMinutes": 5, "maxPerDay": 2, "waitSeconds": 30, "usedToday": 0 },
            "warnBeforeMinutes": [5, 1],
            "activeSession": null
        })
        .to_string()
    }

    #[test]
    fn konfigurasi_sah_dibaca() {
        let config = GuardConfig::parse(&sample_json()).expect("konfigurasi sah");
        assert_eq!(config.limited_apps.len(), 2);
        assert_eq!(config.quota.granted_minutes, 60.0);
    }

    #[test]
    fn versi_tidak_dikenal_ditolak() {
        let json = sample_json().replace("\"version\":1", "\"version\":2");
        let err = GuardConfig::parse(&json).expect_err("versi 2 ditolak");
        assert!(err.contains("Versi"), "{err}");
    }

    #[test]
    fn zona_waktu_tidak_dikenal_ditolak() {
        let json = sample_json().replace("Asia/Jakarta", "Mars/Olympus");
        assert!(GuardConfig::parse(&json).is_err());
    }

    #[test]
    fn jam_rusak_ditolak() {
        let json = sample_json().replace("\"20:00\"", "\"25:00\"");
        assert!(GuardConfig::parse(&json).is_err());
    }

    #[test]
    fn lazy_breaker_sendiri_tidak_pernah_dibatasi() {
        let config = GuardConfig::parse(&sample_json()).expect("sah");
        let state = config.to_state(&GuardRuntime::default(), "2026-12-20", "lazy-breaker.exe");
        assert!(state.always_allowed.contains("lazy-breaker.exe"));
        assert!(
            state
                .limited_apps
                .iter()
                .all(|a| a.app_id != "lazy-breaker.exe")
        );
    }

    #[test]
    fn hari_berganti_memakai_estimasi_besok() {
        let config = GuardConfig::parse(&sample_json()).expect("sah");
        let runtime = GuardRuntime {
            emergency_used_today: 1,
            ..GuardRuntime::default()
        };
        let state = config.to_state(&runtime, "2026-12-21", "lazy-breaker.exe");
        assert_eq!(state.granted_minutes, 45.0);
        assert_eq!(state.used_minutes_other_devices, 0.0);
        assert_eq!(state.lazy_lock.productive_minutes_so_far, 0.0);
        assert_eq!(state.emergency.used_today, 1);
    }

    #[test]
    fn hari_sama_memakai_kuota_konfigurasi() {
        let config = GuardConfig::parse(&sample_json()).expect("sah");
        let state = config.to_state(&GuardRuntime::default(), "2026-12-20", "lazy-breaker.exe");
        assert_eq!(state.granted_minutes, 60.0);
        assert_eq!(state.remaining_seconds(), 3000);
    }
}
