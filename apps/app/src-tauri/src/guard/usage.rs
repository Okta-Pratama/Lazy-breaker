//! Penghitung waktu pemakaian (setara `UsageTracking.kt`) + pendeteksi "dibuka ulang berkali-kali"
//! untuk penutupan paksa (04 §5).

use chrono::{DateTime, Duration, Utc};
use std::collections::HashMap;

/// Detik antar-tick; dibatasi supaya jeda panjang (PC tidur, thread tertahan) tidak terhitung.
#[derive(Debug, Default)]
pub struct TickClock {
    last: Option<DateTime<Utc>>,
}

impl TickClock {
    const MAX_TICK_SECONDS: i64 = 5;

    pub fn elapsed(&mut self, now: DateTime<Utc>, tracking: bool) -> i64 {
        let previous = self.last;
        self.last = tracking.then_some(now);
        match previous {
            Some(prev) if tracking => {
                (now.timestamp() - prev.timestamp()).clamp(0, Self::MAX_TICK_SECONDS)
            }
            _ => 0,
        }
    }

    pub fn reset(&mut self) {
        self.last = None;
    }
}

/// Pemakaian hari produktif yang sedang berjalan (cache memori; sumbernya tetap berkas store).
#[derive(Debug, Default)]
pub struct DailyUsage {
    day: Option<String>,
    seconds: HashMap<String, i64>,
}

impl DailyUsage {
    pub fn add(&mut self, day: &str, app_id: &str, delta: i64) {
        if self.day.as_deref() != Some(day) {
            self.day = Some(day.to_owned());
            self.seconds.clear();
        }
        *self.seconds.entry(app_id.to_owned()).or_insert(0) += delta;
    }

    pub fn load(&mut self, day: &str, totals: HashMap<String, i64>) {
        self.day = Some(day.to_owned());
        self.seconds = totals;
    }

    pub fn current_day(&self) -> Option<&str> {
        self.day.as_deref()
    }

    pub fn total_for(&self, day: &str) -> i64 {
        if self.day.as_deref() == Some(day) {
            self.seconds.values().sum()
        } else {
            0
        }
    }

    pub fn apps_for(&self, day: &str) -> HashMap<String, i64> {
        if self.day.as_deref() == Some(day) {
            self.seconds.clone()
        } else {
            HashMap::new()
        }
    }
}

/// Mencatat kapan aplikasi terblokir muncul lagi di depan. Dibuka ulang 3× dalam 5 menit =
/// pengguna mencoba mengakali minimize → hitung mundur lalu ditutup paksa (04 §5).
#[derive(Debug, Default)]
pub struct ReopenTracker {
    entries: HashMap<String, Vec<DateTime<Utc>>>,
}

impl ReopenTracker {
    pub const LIMIT: usize = 3;
    const WINDOW_MINUTES: i64 = 5;

    /// Catat satu kemunculan; kembalikan true bila batas tercapai.
    pub fn record(&mut self, app_id: &str, now: DateTime<Utc>) -> bool {
        let since = now - Duration::minutes(Self::WINDOW_MINUTES);
        let list = self.entries.entry(app_id.to_owned()).or_default();
        list.retain(|at| *at > since);
        list.push(now);
        list.len() >= Self::LIMIT
    }

    pub fn clear(&mut self, app_id: &str) {
        self.entries.remove(app_id);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn at(s: &str) -> DateTime<Utc> {
        s.parse().expect("waktu sah")
    }

    #[test]
    fn detik_dihitung_antar_tick_dan_dibatasi() {
        let mut clock = TickClock::default();
        assert_eq!(clock.elapsed(at("2026-12-20T01:00:00Z"), true), 0);
        assert_eq!(clock.elapsed(at("2026-12-20T01:00:01Z"), true), 1);
        // PC tidur 10 menit: hanya 5 detik yang terhitung.
        assert_eq!(clock.elapsed(at("2026-12-20T01:10:01Z"), true), 5);
    }

    #[test]
    fn berhenti_melacak_memutus_hitungan() {
        let mut clock = TickClock::default();
        clock.elapsed(at("2026-12-20T01:00:00Z"), true);
        assert_eq!(clock.elapsed(at("2026-12-20T01:00:01Z"), false), 0);
        assert_eq!(clock.elapsed(at("2026-12-20T01:00:02Z"), true), 0);
        assert_eq!(clock.elapsed(at("2026-12-20T01:00:03Z"), true), 1);
    }

    #[test]
    fn pemakaian_harian_reset_saat_hari_berganti() {
        let mut usage = DailyUsage::default();
        usage.add("2026-12-20", "steam.exe", 30);
        usage.add("2026-12-20", "roblox.exe", 10);
        assert_eq!(usage.total_for("2026-12-20"), 40);
        usage.add("2026-12-21", "steam.exe", 5);
        assert_eq!(usage.total_for("2026-12-20"), 0);
        assert_eq!(usage.apps_for("2026-12-21").get("steam.exe"), Some(&5));
    }

    #[test]
    fn dibuka_ulang_tiga_kali_dalam_lima_menit() {
        let mut tracker = ReopenTracker::default();
        assert!(!tracker.record("steam.exe", at("2026-12-20T01:00:00Z")));
        assert!(!tracker.record("steam.exe", at("2026-12-20T01:02:00Z")));
        assert!(tracker.record("steam.exe", at("2026-12-20T01:04:00Z")));
    }

    #[test]
    fn kemunculan_lama_tidak_dihitung() {
        let mut tracker = ReopenTracker::default();
        tracker.record("steam.exe", at("2026-12-20T01:00:00Z"));
        tracker.record("steam.exe", at("2026-12-20T01:01:00Z"));
        // 6 menit setelah yang pertama: hanya 2 kemunculan di jendela 5 menit.
        assert!(!tracker.record("steam.exe", at("2026-12-20T01:06:30Z")));
    }
}
