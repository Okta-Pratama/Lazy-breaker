//! Tipe data Guard yang sama bentuknya dengan TypeScript (`GuardDecisionState`, 04 §2.6) dan
//! Kotlin (`GuardState.kt`). Nama field JSON = camelCase, sama seperti di TS.

use chrono::{DateTime, Utc};
use chrono_tz::Tz;
use serde::{Deserialize, Serialize};
use std::collections::{HashMap, HashSet};

#[derive(Debug, Clone, PartialEq, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LimitedApp {
    /// Windows: nama exe huruf kecil (mis. `steam.exe`).
    pub app_id: String,
    #[serde(default)]
    pub name: Option<String>,
    #[serde(default = "default_category")]
    pub category: String,
    pub daily_cap_minutes: Option<i64>,
}

fn default_category() -> String {
    "other".to_owned()
}

impl LimitedApp {
    pub fn label(&self) -> &str {
        self.name.as_deref().unwrap_or(&self.app_id)
    }
}

#[derive(Debug, Clone, PartialEq, Deserialize, Serialize)]
pub struct LockWindow {
    pub start: DateTime<Utc>,
    pub end: DateTime<Utc>,
    /// `focus` | `strict`.
    pub mode: String,
    pub title: String,
    /// `event` | `prayer` | `sleep`.
    pub reason: String,
}

impl LockWindow {
    pub fn contains(&self, now: DateTime<Utc>) -> bool {
        now >= self.start && now < self.end
    }
}

#[derive(Debug, Clone, PartialEq, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LazyLock {
    pub enabled: bool,
    pub check_time: String,
    pub required_minutes: f64,
    pub productive_minutes_so_far: f64,
    #[serde(default = "default_unlock_minutes")]
    pub unlock_session_minutes: i64,
    pub cleared_at: Option<DateTime<Utc>>,
}

fn default_unlock_minutes() -> i64 {
    25
}

#[derive(Debug, Clone, PartialEq, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ActiveSession {
    pub activity_name: String,
    pub started_at: DateTime<Utc>,
    pub focus_lock: bool,
}

#[derive(Debug, Clone, PartialEq, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Emergency {
    pub enabled: bool,
    #[serde(default = "default_grant_minutes")]
    pub grant_minutes: i64,
    pub max_per_day: i64,
    #[serde(default = "default_wait_seconds")]
    pub wait_seconds: i64,
    pub used_today: i64,
    #[serde(default)]
    pub active_until: Option<DateTime<Utc>>,
}

fn default_grant_minutes() -> i64 {
    5
}

fn default_wait_seconds() -> i64 {
    30
}

/// Masukan [`super::decision::decide`]; setara `GuardState` di Kotlin.
#[derive(Debug, Clone, PartialEq)]
pub struct GuardState {
    pub timezone: Tz,
    pub day_start_time: String,
    pub limited_apps: Vec<LimitedApp>,
    pub always_allowed: HashSet<String>,
    pub lock_windows: Vec<LockWindow>,
    pub lazy_lock: LazyLock,
    pub active_session: Option<ActiveSession>,
    pub emergency: Emergency,
    pub granted_minutes: f64,
    pub used_minutes_other_devices: f64,
    pub used_seconds_this_device: i64,
    pub app_seconds: HashMap<String, i64>,
    pub warn_before_minutes: Vec<i64>,
}

impl GuardState {
    /// Sisa Waktu Santai dalam detik. `Math.round` JS dipakai agar angka sama dengan TS & Kotlin.
    pub fn remaining_seconds(&self) -> i64 {
        js_round(self.granted_minutes * 60.0)
            - js_round(self.used_minutes_other_devices * 60.0)
            - self.used_seconds_this_device
    }

    pub fn active_window(&self, now: DateTime<Utc>) -> Option<&LockWindow> {
        self.lock_windows.iter().find(|w| w.contains(now))
    }
}

/// `Math.round` JavaScript/Java: setengah selalu dibulatkan ke atas (Rust `round` menjauhi nol,
/// beda untuk bilangan negatif).
#[allow(clippy::cast_possible_truncation)] // menit × 60 jauh di bawah batas i64
pub fn js_round(value: f64) -> i64 {
    (value + 0.5).floor() as i64
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum Action {
    Allow,
    Warn,
    Block,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Decision {
    pub action: Action,
    pub reason: String,
    pub emergency_allowed: bool,
    pub remaining_seconds: Option<i64>,
}

impl Decision {
    pub fn allow(reason: &str, remaining: Option<i64>) -> Self {
        Self {
            action: Action::Allow,
            reason: reason.to_owned(),
            emergency_allowed: false,
            remaining_seconds: remaining,
        }
    }

    pub fn warn(remaining: i64) -> Self {
        Self {
            action: Action::Warn,
            reason: "warn_threshold".to_owned(),
            emergency_allowed: false,
            remaining_seconds: Some(remaining),
        }
    }

    pub fn block(reason: &str, emergency: bool, remaining: i64) -> Self {
        Self {
            action: Action::Block,
            reason: reason.to_owned(),
            emergency_allowed: emergency,
            remaining_seconds: Some(remaining),
        }
    }

    pub fn blocked(&self) -> bool {
        self.action == Action::Block
    }
}
