//! Penyimpanan lokal Guard Windows: satu berkas JSON di folder data aplikasi (setara DataStore +
//! Room di Android). Berisi konfigurasi terakhir dari TS, keadaan kecil native (Akses Darurat,
//! peringatan terkirim, detak jantung), log pemakaian per hari, dan event yang belum ditarik.
//!
//! Analogi Laravel: tabel `settings` + tabel log kecil yang dibaca worker, bukan dari request.
//! Ditulis atomik (berkas sementara lalu rename) supaya listrik mati tidak merusak isinya.

use chrono::{DateTime, Duration, NaiveDate, Utc};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::collections::{BTreeSet, HashMap};
use std::fs;
use std::path::PathBuf;

use super::config::GuardConfig;

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UsageRow {
    pub day: String,
    pub app_id: String,
    pub seconds: i64,
    pub launches: i64,
    pub blocked: i64,
    /// Kapan baris terakhir berubah (ms epoch), untuk `pullUsage(since)`.
    pub updated_at_ms: i64,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct EventRow {
    pub id: String,
    pub kind: String,
    pub app_id: Option<String>,
    pub at: DateTime<Utc>,
    pub details: Value,
    pub recorded_at_ms: i64,
}

impl EventRow {
    /// Bentuk `GuardEventRecord` di TS.
    pub fn to_json(&self) -> Value {
        serde_json::json!({
            "id": self.id,
            "kind": self.kind,
            "appId": self.app_id,
            "at": iso(self.at),
            "details": self.details,
        })
    }
}

/// Aplikasi terbatas terbuka saat sesi produktif berjalan (04 §2.7).
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Interruption {
    pub at: DateTime<Utc>,
    pub app_id: String,
    pub session_started_at: String,
}

impl Interruption {
    pub fn to_json(&self) -> Value {
        serde_json::json!({
            "at": iso(self.at),
            "appId": self.app_id,
            "sessionStartedAt": self.session_started_at,
        })
    }
}

/// ISO 8601 milidetik dengan `Z`, sama seperti `Date.toISOString()`.
pub fn iso(at: DateTime<Utc>) -> String {
    at.to_rfc3339_opts(chrono::SecondsFormat::Millis, true)
}

#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct StoreData {
    pub enabled: bool,
    pub config_json: Option<String>,
    pub emergency_day: Option<String>,
    pub emergency_used: i64,
    pub emergency_until: Option<DateTime<Utc>>,
    pub warned: BTreeSet<String>,
    pub test_until: Option<DateTime<Utc>>,
    pub paused_until: Option<DateTime<Utc>>,
    pub heartbeat_at: Option<DateTime<Utc>>,
    pub heartbeat_running: bool,
    pub interruption: Option<Interruption>,
    pub interrupted_session: Option<String>,
    pub usage: Vec<UsageRow>,
    pub events: Vec<EventRow>,
}

pub struct Store {
    path: Option<PathBuf>,
    data: StoreData,
    /// Konfigurasi ter-parse, dikunci oleh teks JSON-nya (tick membaca tiap detik).
    parsed: Option<(String, Option<GuardConfig>)>,
}

impl Store {
    const KEEP_EVENT_DAYS: i64 = 35;
    const KEEP_USAGE_DAYS: i64 = 35;
    const KEEP_WARNED_DAYS: i64 = 3;

    /// Berkas rusak/tidak ada = mulai kosong (Guard mati sampai pengguna menyalakan lagi).
    pub fn open(path: PathBuf) -> Self {
        let data = fs::read_to_string(&path)
            .ok()
            .and_then(|s| serde_json::from_str(&s).ok())
            .unwrap_or_default();
        Self {
            path: Some(path),
            data,
            parsed: None,
        }
    }

    /// Store tanpa berkas (tes & platform tanpa folder data).
    pub fn in_memory() -> Self {
        Self {
            path: None,
            data: StoreData::default(),
            parsed: None,
        }
    }

    pub fn data(&self) -> &StoreData {
        &self.data
    }

    pub fn save(&self) -> Result<(), String> {
        let Some(path) = &self.path else {
            return Ok(());
        };
        let json = serde_json::to_string(&self.data)
            .map_err(|e| format!("Data Guard gagal diubah: {e}"))?;
        let tmp = path.with_extension("json.tmp");
        fs::write(&tmp, json).map_err(|e| format!("Data Guard gagal ditulis: {e}"))?;
        fs::rename(&tmp, path).map_err(|e| format!("Data Guard gagal disimpan: {e}"))
    }

    fn save_logged(&self) {
        if let Err(err) = self.save() {
            log::warn!("{err}");
        }
    }

    pub fn set_enabled(&mut self, enabled: bool) {
        self.data.enabled = enabled;
        self.save_logged();
    }

    /// Menolak JSON tidak valid / versi tidak dikenal, supaya konfigurasi lama tetap dipakai.
    pub fn save_config(&mut self, json: String) -> Result<(), String> {
        let config = GuardConfig::parse(&json)?;
        self.parsed = Some((json.clone(), Some(config)));
        self.data.config_json = Some(json);
        self.save()
    }

    pub fn config(&mut self) -> Option<GuardConfig> {
        let json = self.data.config_json.as_ref()?;
        if let Some((key, value)) = &self.parsed
            && key == json
        {
            return value.clone();
        }
        let parsed = GuardConfig::parse(json).ok();
        self.parsed = Some((json.clone(), parsed.clone()));
        parsed
    }

    pub fn emergency_used_on(&self, day: &str) -> i64 {
        if self.data.emergency_day.as_deref() == Some(day) {
            self.data.emergency_used
        } else {
            0
        }
    }

    /// Memberi Akses Darurat; false bila jatah hari ini habis (dicek di sini, bukan hanya di UI).
    pub fn grant_emergency(
        &mut self,
        day: &str,
        now: DateTime<Utc>,
        grant_minutes: i64,
        max_per_day: i64,
    ) -> bool {
        let used = self.emergency_used_on(day);
        if used >= max_per_day {
            return false;
        }
        self.data.emergency_day = Some(day.to_owned());
        self.data.emergency_used = used + 1;
        self.data.emergency_until = Some(now + Duration::minutes(grant_minutes));
        self.save_logged();
        true
    }

    /// Menandai penanda `"<hari>:…"` sudah dikirim; false bila sudah pernah.
    pub fn mark_warned(&mut self, key: &str, today: NaiveDate) -> bool {
        if self.data.warned.contains(key) {
            return false;
        }
        self.data.warned.insert(key.to_owned());
        let oldest = today - Duration::days(Self::KEEP_WARNED_DAYS - 1);
        self.data.warned.retain(|k| {
            k.split(':')
                .next()
                .and_then(|d| d.parse::<NaiveDate>().ok())
                .is_some_and(|d| d >= oldest)
        });
        self.save_logged();
        true
    }

    pub fn start_test(&mut self, until: DateTime<Utc>) {
        self.data.test_until = Some(until);
        self.save_logged();
    }

    pub fn clear_test(&mut self) {
        self.data.test_until = None;
        self.save_logged();
    }

    pub fn set_paused_until(&mut self, until: Option<DateTime<Utc>>) {
        self.data.paused_until = until;
        self.save_logged();
    }

    pub fn heartbeat(&mut self, now: DateTime<Utc>, running: bool) {
        self.data.heartbeat_at = Some(now);
        self.data.heartbeat_running = running;
        self.save_logged();
    }

    /// Simpan interupsi; false bila sesi ini sudah pernah dilaporkan.
    pub fn record_interruption(&mut self, value: Interruption) -> bool {
        if self.data.interrupted_session.as_deref() == Some(value.session_started_at.as_str()) {
            return false;
        }
        self.data.interrupted_session = Some(value.session_started_at.clone());
        self.data.interruption = Some(value);
        self.save_logged();
        true
    }

    /// Ambil sekali (dibaca `pullUsage`, lalu dihapus; penanda sesi tetap supaya tidak dobel).
    pub fn take_interruption(&mut self) -> Option<Interruption> {
        let taken = self.data.interruption.take();
        if taken.is_some() {
            self.save_logged();
        }
        taken
    }

    /// Tambah detik/launch/blokir ke baris (hari, aplikasi). Tidak langsung disimpan (lihat `flush`).
    pub fn add_usage(
        &mut self,
        day: &str,
        app_id: &str,
        seconds: i64,
        launches: i64,
        blocked: i64,
        now_ms: i64,
    ) {
        if let Some(row) = self
            .data
            .usage
            .iter_mut()
            .find(|r| r.day == day && r.app_id == app_id)
        {
            row.seconds += seconds;
            row.launches += launches;
            row.blocked += blocked;
            row.updated_at_ms = now_ms;
        } else {
            self.data.usage.push(UsageRow {
                day: day.to_owned(),
                app_id: app_id.to_owned(),
                seconds,
                launches,
                blocked,
                updated_at_ms: now_ms,
            });
        }
    }

    pub fn usage_totals(&self, day: &str) -> HashMap<String, i64> {
        self.data
            .usage
            .iter()
            .filter(|r| r.day == day)
            .map(|r| (r.app_id.clone(), r.seconds))
            .collect()
    }

    pub fn record_event(
        &mut self,
        kind: &str,
        app_id: Option<&str>,
        details: Value,
        at: DateTime<Utc>,
    ) -> EventRow {
        let row = EventRow {
            id: uuid::Uuid::new_v4().to_string(),
            kind: kind.to_owned(),
            app_id: app_id.map(str::to_owned),
            at,
            details,
            recorded_at_ms: Utc::now().timestamp_millis(),
        };
        self.data.events.push(row.clone());
        self.save_logged();
        row
    }

    pub fn usage_since(&self, from_ms: i64) -> Vec<UsageRow> {
        self.data
            .usage
            .iter()
            .filter(|r| r.updated_at_ms >= from_ms)
            .cloned()
            .collect()
    }

    pub fn events_since(&self, from_ms: i64) -> Vec<EventRow> {
        self.data
            .events
            .iter()
            .filter(|e| e.recorded_at_ms >= from_ms)
            .cloned()
            .collect()
    }

    /// Event & pemakaian lebih dari 35 hari sudah tersinkron dan tidak dibutuhkan lagi.
    pub fn prune(&mut self, now: DateTime<Utc>, today: NaiveDate) {
        let event_cutoff = (now - Duration::days(Self::KEEP_EVENT_DAYS)).timestamp_millis();
        let usage_cutoff = (today - Duration::days(Self::KEEP_USAGE_DAYS)).to_string();
        self.data
            .events
            .retain(|e| e.recorded_at_ms >= event_cutoff);
        self.data.usage.retain(|r| r.day >= usage_cutoff);
        self.save_logged();
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::guard::config::tests::sample_json;

    fn at(s: &str) -> DateTime<Utc> {
        s.parse().expect("waktu sah")
    }

    fn day(s: &str) -> NaiveDate {
        s.parse().expect("tanggal sah")
    }

    #[test]
    fn data_bertahan_setelah_dibuka_ulang() {
        let dir = tempfile::tempdir().expect("folder sementara");
        let path = dir.path().join("guard.json");
        let mut store = Store::open(path.clone());
        store.set_enabled(true);
        store.save_config(sample_json()).expect("konfigurasi sah");
        store.add_usage("2026-12-20", "steam.exe", 30, 1, 0, 1000);
        store.save().expect("tersimpan");

        let mut reopened = Store::open(path);
        assert!(reopened.data().enabled);
        assert!(reopened.config().is_some());
        assert_eq!(
            reopened.usage_totals("2026-12-20").get("steam.exe"),
            Some(&30)
        );
    }

    #[test]
    fn berkas_rusak_mulai_kosong() {
        let dir = tempfile::tempdir().expect("folder sementara");
        let path = dir.path().join("guard.json");
        fs::write(&path, "{bukan json").expect("tulis");
        assert!(!Store::open(path).data().enabled);
    }

    #[test]
    fn konfigurasi_tidak_valid_tidak_menimpa_yang_lama() {
        let mut store = Store::in_memory();
        store.save_config(sample_json()).expect("sah");
        assert!(store.save_config("{\"version\":9}".to_owned()).is_err());
        assert!(store.config().is_some());
    }

    #[test]
    fn akses_darurat_dibatasi_per_hari() {
        let mut store = Store::in_memory();
        let now = at("2026-12-20T10:00:00Z");
        assert!(store.grant_emergency("2026-12-20", now, 5, 2));
        assert!(store.grant_emergency("2026-12-20", now, 5, 2));
        assert!(!store.grant_emergency("2026-12-20", now, 5, 2));
        assert_eq!(
            store.data().emergency_until,
            Some(at("2026-12-20T10:05:00Z"))
        );
        // Hari berikutnya jatahnya kembali.
        assert!(store.grant_emergency("2026-12-21", now, 5, 2));
        assert_eq!(store.emergency_used_on("2026-12-21"), 1);
    }

    #[test]
    fn peringatan_hanya_sekali_dan_yang_lama_dibuang() {
        let mut store = Store::in_memory();
        assert!(store.mark_warned("2026-12-15:warn:5", day("2026-12-15")));
        assert!(!store.mark_warned("2026-12-15:warn:5", day("2026-12-15")));
        store.mark_warned("2026-12-20:warn:5", day("2026-12-20"));
        assert!(!store.data().warned.contains("2026-12-15:warn:5"));
    }

    #[test]
    fn interupsi_sekali_per_sesi() {
        let mut store = Store::in_memory();
        let value = Interruption {
            at: at("2026-12-20T10:00:00Z"),
            app_id: "steam.exe".to_owned(),
            session_started_at: "2026-12-20T09:30:00.000Z".to_owned(),
        };
        assert!(store.record_interruption(value.clone()));
        assert!(!store.record_interruption(value));
        assert!(store.take_interruption().is_some());
        assert!(store.take_interruption().is_none());
    }

    #[test]
    fn tarik_pemakaian_dan_event_sejak_waktu_tertentu() {
        let mut store = Store::in_memory();
        store.add_usage("2026-12-20", "steam.exe", 10, 1, 0, 1_000);
        store.add_usage("2026-12-20", "roblox.exe", 10, 1, 0, 5_000);
        assert_eq!(store.usage_since(2_000).len(), 1);
        let event = store.record_event(
            "blocked",
            Some("steam.exe"),
            serde_json::json!({}),
            at("2026-12-20T10:00:00Z"),
        );
        assert_eq!(store.events_since(0).len(), 1);
        assert_eq!(event.to_json()["at"], "2026-12-20T10:00:00.000Z");
    }

    #[test]
    fn data_lama_dipangkas() {
        let mut store = Store::in_memory();
        store.add_usage("2026-10-01", "steam.exe", 10, 1, 0, 0);
        store.add_usage("2026-12-20", "steam.exe", 10, 1, 0, 0);
        store.prune(at("2026-12-20T10:00:00Z"), day("2026-12-20"));
        assert_eq!(store.data().usage.len(), 1);
    }
}
