//! Penjadwal pengingat Windows (03 §6). Rencana dari JS disimpan ke berkas JSON di folder data
//! aplikasi, lalu sebuah thread latar memeriksa tiap 15 detik dan menembakkan toast Windows,
//! termasuk saat jendela tersembunyi di tray. Saat aplikasi ditutup penuh, tidak ada yang
//! berbunyi; autostart datang di Fase 7.

use std::{
    fs,
    path::PathBuf,
    sync::Mutex,
    thread,
    time::{Duration, SystemTime, UNIX_EPOCH},
};

use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Manager, Runtime, State};
use tauri_plugin_notification::NotificationExt;

const TICK: Duration = Duration::from_secs(15);
/// Pengingat yang terlewat lebih dari ini (PC tidur, aplikasi tertutup) dibuang diam-diam,
/// supaya tidak muncul tumpukan toast basi saat PC bangun.
const STALE_MS: i64 = 10 * 60 * 1000;
const PLAN_FILE: &str = "reminders.json";

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PlanItem {
    pub id: u32,
    pub title: String,
    pub body: String,
    pub at_ms: i64,
}

#[derive(Default)]
pub struct Scheduler {
    plan: Mutex<Vec<PlanItem>>,
}

/// Memisahkan rencana menjadi (yang harus tampil sekarang, sisanya). Yang basi tidak ikut keduanya.
pub fn split_due(plan: Vec<PlanItem>, now_ms: i64) -> (Vec<PlanItem>, Vec<PlanItem>) {
    let mut due = Vec::new();
    let mut rest = Vec::new();
    for item in plan {
        if item.at_ms > now_ms {
            rest.push(item);
        } else if now_ms - item.at_ms <= STALE_MS {
            due.push(item);
        }
    }
    (due, rest)
}

fn now_ms() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| i64::try_from(d.as_millis()).unwrap_or(i64::MAX))
        .unwrap_or(0)
}

fn plan_path<R: Runtime>(app: &AppHandle<R>) -> Result<PathBuf, String> {
    let dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Folder data aplikasi tidak ditemukan: {e}"))?;
    fs::create_dir_all(&dir).map_err(|e| format!("Folder data aplikasi gagal dibuat: {e}"))?;
    Ok(dir.join(PLAN_FILE))
}

fn save_plan<R: Runtime>(app: &AppHandle<R>, plan: &[PlanItem]) -> Result<(), String> {
    let json = serde_json::to_string(plan).map_err(|e| format!("Rencana gagal diubah: {e}"))?;
    fs::write(plan_path(app)?, json).map_err(|e| format!("Rencana pengingat gagal disimpan: {e}"))
}

fn load_plan<R: Runtime>(app: &AppHandle<R>) -> Vec<PlanItem> {
    plan_path(app)
        .ok()
        .and_then(|p| fs::read_to_string(p).ok())
        .and_then(|s| serde_json::from_str(&s).ok())
        .unwrap_or_default()
}

fn replace<R: Runtime>(
    app: &AppHandle<R>,
    state: &Scheduler,
    items: Vec<PlanItem>,
) -> Result<(), String> {
    let mut plan = state
        .plan
        .lock()
        .map_err(|_| "Penjadwal pengingat sedang bermasalah".to_string())?;
    *plan = items;
    save_plan(app, &plan)
}

#[tauri::command]
pub fn notifications_replace_plan<R: Runtime>(
    app: AppHandle<R>,
    state: State<'_, Scheduler>,
    items: Vec<PlanItem>,
) -> Result<(), String> {
    replace(&app, &state, items)
}

#[tauri::command]
pub fn notifications_cancel_all<R: Runtime>(
    app: AppHandle<R>,
    state: State<'_, Scheduler>,
) -> Result<(), String> {
    replace(&app, &state, Vec::new())
}

/// Toast seketika untuk kejadian ruang tim (ditugaskan, disebut). Tidak menyentuh rencana.
#[tauri::command]
pub fn notifications_show_now<R: Runtime>(
    app: AppHandle<R>,
    title: String,
    body: String,
) -> Result<(), String> {
    app.notification()
        .builder()
        .title(&title)
        .body(&body)
        .show()
        .map_err(|err| format!("Toast gagal ditampilkan: {err}"))
}

fn tick<R: Runtime>(app: &AppHandle<R>) {
    let state = app.state::<Scheduler>();
    let due = {
        let Ok(mut plan) = state.plan.lock() else {
            return;
        };
        let (due, rest) = split_due(std::mem::take(&mut *plan), now_ms());
        let changed = !due.is_empty() || rest.len() != plan.len();
        *plan = rest;
        if changed && let Err(err) = save_plan(app, &plan) {
            log::warn!("{err}");
        }
        due
    };
    for item in due {
        if let Err(err) = app
            .notification()
            .builder()
            .title(&item.title)
            .body(&item.body)
            .show()
        {
            log::warn!("Toast pengingat gagal ditampilkan: {err}");
        }
    }
}

/// Memuat rencana tersimpan dan menjalankan thread pemeriksa.
pub fn setup<R: Runtime>(app: &AppHandle<R>) {
    let saved = load_plan(app);
    if let Ok(mut plan) = app.state::<Scheduler>().plan.lock() {
        *plan = saved;
    }
    let handle = app.clone();
    thread::spawn(move || {
        loop {
            tick(&handle);
            thread::sleep(TICK);
        }
    });
}

#[cfg(test)]
mod tests {
    use super::*;

    fn item(id: u32, at_ms: i64) -> PlanItem {
        PlanItem {
            id,
            title: format!("t{id}"),
            body: String::new(),
            at_ms,
        }
    }

    #[test]
    fn memisahkan_yang_jatuh_tempo_dari_yang_belum() {
        let now = 1_000_000_000;
        let (due, rest) = split_due(
            vec![item(1, now - 1000), item(2, now + 1), item(3, now)],
            now,
        );
        assert_eq!(due.iter().map(|i| i.id).collect::<Vec<_>>(), vec![1, 3]);
        assert_eq!(rest.iter().map(|i| i.id).collect::<Vec<_>>(), vec![2]);
    }

    #[test]
    fn membuang_pengingat_basi() {
        let now = 1_000_000_000;
        let (due, rest) = split_due(
            vec![item(1, now - STALE_MS - 1), item(2, now - STALE_MS)],
            now,
        );
        assert_eq!(due.iter().map(|i| i.id).collect::<Vec<_>>(), vec![2]);
        assert!(rest.is_empty());
    }

    #[test]
    fn json_memakai_camel_case_dari_js() {
        let parsed: Vec<PlanItem> =
            serde_json::from_str(r#"[{"id":7,"title":"Mandi","body":"b","atMs":5}]"#)
                .expect("json valid");
        let expected = PlanItem {
            id: 7,
            title: "Mandi".into(),
            body: "b".into(),
            at_ms: 5,
        };
        assert_eq!(parsed, vec![expected]);
    }
}
