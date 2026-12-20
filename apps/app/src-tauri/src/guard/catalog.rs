//! Katalog aplikasi Windows: kategori saran untuk launcher populer dan exe sistem yang tidak
//! pernah diblokir (CLAUDE.md §9). Murni, jadi dites di semua OS.

use serde::Serialize;
use std::collections::{BTreeMap, HashSet};

/// Bentuk `InstalledApp` di TS (`packages/platform/src/ports/guard.ts`).
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InstalledApp {
    pub id: String,
    pub label: String,
    pub category: String,
    pub icon_data_url: Option<String>,
}

/// Exe yang tidak pernah diblokir: shell Windows, pengaturan, pengelola tugas, layar kunci,
/// Phone Link (telepon & SMS dari PC), Peta, dan Lazy Breaker sendiri. `applicationframehost.exe`
/// menampung semua aplikasi Store, jadi memblokirnya akan memblokir semuanya sekaligus.
pub const PROTECTED_EXES: &[&str] = &[
    "explorer.exe",
    "taskmgr.exe",
    "lazy-breaker.exe",
    "systemsettings.exe",
    "applicationframehost.exe",
    "searchhost.exe",
    "searchapp.exe",
    "startmenuexperiencehost.exe",
    "shellexperiencehost.exe",
    "textinputhost.exe",
    "lockapp.exe",
    "logonui.exe",
    "dwm.exe",
    "sihost.exe",
    "ctfmon.exe",
    "phoneexperiencehost.exe",
    "maps.exe",
    "consent.exe",
];

pub fn protected_set(self_exe: &str) -> HashSet<String> {
    let mut set: HashSet<String> = PROTECTED_EXES.iter().map(|s| (*s).to_owned()).collect();
    set.insert(self_exe.to_lowercase());
    set
}

/// Kategori saran (preset 04 §5: Steam, Epic, Riot, Roblox, Minecraft + yang umum dibatasi).
pub fn category_for(exe: &str) -> &'static str {
    match exe {
        "steam.exe"
        | "steamwebhelper.exe"
        | "epicgameslauncher.exe"
        | "riotclientservices.exe"
        | "riotclientux.exe"
        | "leagueclient.exe"
        | "league of legends.exe"
        | "valorant.exe"
        | "valorant-win64-shipping.exe"
        | "robloxplayerbeta.exe"
        | "minecraftlauncher.exe"
        | "minecraft.windows.exe"
        | "javaw.exe"
        | "genshinimpact.exe"
        | "battle.net.exe"
        | "eadesktop.exe"
        | "ubisoftconnect.exe"
        | "gog galaxy.exe"
        | "xboxapp.exe"
        | "dota2.exe"
        | "cs2.exe"
        | "fortniteclient-win64-shipping.exe" => "game",
        "discord.exe" | "telegram.exe" | "whatsapp.exe" | "line.exe" => "chat",
        "spotify.exe" | "netflix.exe" | "vlc.exe" | "tiktok.exe" => "video",
        "instagram.exe" | "facebook.exe" | "x.exe" => "social",
        "chrome.exe" | "msedge.exe" | "firefox.exe" | "opera.exe" | "brave.exe" => "browser",
        _ => "other",
    }
}

/// Label dari nama berkas: `epicgameslauncher.exe` → `epicgameslauncher`. Shortcut Start Menu
/// biasanya memberi label yang lebih baik dan menimpanya di [`merge_apps`].
pub fn label_from_exe(exe: &str) -> String {
    exe.strip_suffix(".exe").unwrap_or(exe).to_owned()
}

/// Gabungkan kandidat (exe, label opsional) dari jendela terbuka dan shortcut. Exe dilindungi
/// dibuang; label shortcut diutamakan; hasil urut menurut label.
#[cfg_attr(not(windows), allow(dead_code))] // dipakai win.rs
pub fn merge_apps(
    candidates: Vec<(String, Option<String>)>,
    protected: &HashSet<String>,
) -> Vec<InstalledApp> {
    let mut by_exe: BTreeMap<String, Option<String>> = BTreeMap::new();
    for (exe, label) in candidates {
        let exe = exe.to_lowercase();
        if !exe.ends_with(".exe") || protected.contains(&exe) {
            continue;
        }
        let entry = by_exe.entry(exe).or_insert(None);
        if entry.is_none() {
            *entry = label.filter(|l| !l.trim().is_empty());
        }
    }
    let mut apps: Vec<InstalledApp> = by_exe
        .into_iter()
        .map(|(exe, label)| InstalledApp {
            label: label.unwrap_or_else(|| label_from_exe(&exe)),
            category: category_for(&exe).to_owned(),
            id: exe,
            icon_data_url: None,
        })
        .collect();
    apps.sort_by_key(|a| a.label.to_lowercase());
    apps
}

/// Nama exe huruf kecil dari path lengkap (`C:\Games\Steam\steam.exe` → `steam.exe`).
pub fn exe_name(path: &str) -> String {
    path.rsplit(['\\', '/'])
        .next()
        .unwrap_or(path)
        .to_lowercase()
}

/// Aplikasi dari file `.exe` yang dipilih pengguna; exe dilindungi atau bukan `.exe` ditolak
/// supaya Guard tidak pernah bisa diarahkan ke Explorer, Task Manager, atau Lazy Breaker.
pub fn picked_app(path: &str, protected: &HashSet<String>) -> Result<InstalledApp, String> {
    let exe = exe_name(path);
    if !exe.ends_with(".exe") {
        return Err("Pilih file aplikasi berakhiran .exe.".to_owned());
    }
    if protected.contains(&exe) {
        return Err(format!(
            "{exe} adalah aplikasi penting dan tidak bisa dibatasi."
        ));
    }
    Ok(InstalledApp {
        label: label_from_exe(&exe),
        category: category_for(&exe).to_owned(),
        id: exe,
        icon_data_url: None,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn exe_pilihan_pengguna() {
        let protected = protected_set("lazy-breaker.exe");
        let app = picked_app(r"D:\Games\Genshin Impact\GenshinImpact.exe", &protected);
        assert_eq!(
            app.map(|a| (a.id, a.label)),
            Ok(("genshinimpact.exe".to_owned(), "genshinimpact".to_owned()))
        );
        assert!(picked_app(r"C:\Windows\explorer.exe", &protected).is_err());
        assert!(
            picked_app(
                r"C:\Program Files\Lazy Breaker\Lazy-Breaker.exe",
                &protected
            )
            .is_err()
        );
        assert!(picked_app(r"C:\Games\setup.msi", &protected).is_err());
    }

    #[test]
    fn nama_exe_dari_path_windows() {
        assert_eq!(
            exe_name(r"C:\Program Files (x86)\Steam\Steam.exe"),
            "steam.exe"
        );
        assert_eq!(exe_name("roblox.exe"), "roblox.exe");
    }

    #[test]
    fn launcher_game_populer_disarankan() {
        for exe in [
            "steam.exe",
            "epicgameslauncher.exe",
            "riotclientservices.exe",
            "robloxplayerbeta.exe",
            "minecraftlauncher.exe",
        ] {
            assert_eq!(category_for(exe), "game", "{exe}");
        }
        assert_eq!(category_for("code.exe"), "other");
    }

    #[test]
    fn exe_dilindungi_tidak_muncul_di_daftar() {
        let protected = protected_set("lazy-breaker.exe");
        let apps = merge_apps(
            vec![
                ("Explorer.EXE".to_owned(), None),
                (
                    "lazy-breaker.exe".to_owned(),
                    Some("Lazy Breaker".to_owned()),
                ),
                ("steam.exe".to_owned(), None),
            ],
            &protected,
        );
        assert_eq!(
            apps.iter().map(|a| a.id.as_str()).collect::<Vec<_>>(),
            vec!["steam.exe"]
        );
    }

    #[test]
    fn label_shortcut_diutamakan_dan_tidak_dobel() {
        let apps = merge_apps(
            vec![
                ("steam.exe".to_owned(), None),
                ("steam.exe".to_owned(), Some("Steam".to_owned())),
                (
                    "robloxplayerbeta.exe".to_owned(),
                    Some("Roblox Player".to_owned()),
                ),
                ("setup.msi".to_owned(), Some("Installer".to_owned())),
            ],
            &HashSet::new(),
        );
        assert_eq!(apps.len(), 2);
        assert_eq!(apps[0].label, "Roblox Player");
        assert_eq!(apps[1].label, "Steam");
        assert_eq!(apps[1].category, "game");
    }

    #[test]
    fn telepon_peta_dan_lazy_breaker_dilindungi() {
        let protected = protected_set("Lazy-Breaker.exe");
        for exe in [
            "phoneexperiencehost.exe",
            "maps.exe",
            "lazy-breaker.exe",
            "explorer.exe",
            "taskmgr.exe",
        ] {
            assert!(protected.contains(exe), "{exe}");
        }
    }
}
