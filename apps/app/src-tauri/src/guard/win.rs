//! Pemanggilan API Win32 untuk Guard (04 §5). Hanya dikompilasi di Windows; diuji lewat CI
//! `windows-latest` dan uji manual (docs/manual-tests/fase-7-guard-windows.md).
//!
//! Semua pemanggilan `unsafe` di sini hanya membaca info jendela/proses atau memanggil fungsi
//! Win32 dengan handle yang kita buka sendiri dan tutup lagi (`ProcessHandle` + `Drop`).

use chrono::{DateTime, Duration, Utc};
use std::collections::HashSet;
use std::ffi::c_void;
use std::path::{Path, PathBuf};

use windows::Win32::Foundation::{CloseHandle, HANDLE, HWND, LPARAM, MAX_PATH};
use windows::Win32::Storage::FileSystem::WIN32_FIND_DATAW;
use windows::Win32::System::Com::{
    CLSCTX_INPROC_SERVER, COINIT_APARTMENTTHREADED, CoCreateInstance, CoInitializeEx,
    CoUninitialize, IPersistFile, STGM_READ,
};
use windows::Win32::System::StationsAndDesktops::{
    CloseDesktop, DESKTOP_CONTROL_FLAGS, DESKTOP_SWITCHDESKTOP, OpenInputDesktop, SwitchDesktop,
};
use windows::Win32::System::SystemInformation::{GetTickCount, GetTickCount64};
use windows::Win32::System::Threading::{
    OpenProcess, PROCESS_NAME_WIN32, PROCESS_QUERY_LIMITED_INFORMATION, PROCESS_TERMINATE,
    QueryFullProcessImageNameW, TerminateProcess,
};
use windows::Win32::UI::Input::KeyboardAndMouse::{GetLastInputInfo, LASTINPUTINFO};
use windows::Win32::UI::Shell::{IShellLinkW, ShellLink};
use windows::Win32::UI::WindowsAndMessaging::{
    EnumWindows, GW_OWNER, GWL_EXSTYLE, GetForegroundWindow, GetWindow, GetWindowLongW,
    GetWindowTextLengthW, GetWindowThreadProcessId, IsIconic, IsWindowVisible, SW_MINIMIZE,
    ShowWindow, WS_EX_TOOLWINDOW,
};
use windows::core::{BOOL, Interface, PCWSTR, PWSTR};

use super::catalog::{InstalledApp, exe_name, merge_apps, protected_set};
use super::engine::ForegroundWindow;
use super::os::Os;

pub struct WindowsOs;

/// Handle proses yang otomatis ditutup.
struct ProcessHandle(HANDLE);

impl Drop for ProcessHandle {
    fn drop(&mut self) {
        // SAFETY: handle dibuka oleh OpenProcess di bawah dan hanya ditutup sekali di sini.
        unsafe {
            let _ = CloseHandle(self.0);
        }
    }
}

fn hwnd_from(window: u64) -> HWND {
    HWND(window as usize as *mut c_void)
}

fn hwnd_to_u64(hwnd: HWND) -> u64 {
    hwnd.0 as usize as u64
}

/// Path exe lengkap dari pid; `None` bila proses sudah hilang atau milik sistem.
fn process_path(pid: u32) -> Option<String> {
    // SAFETY: OpenProcess dengan hak baca terbatas; handle dibungkus ProcessHandle.
    let handle = unsafe { OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, false, pid) }.ok()?;
    let handle = ProcessHandle(handle);
    let mut buffer = [0u16; 1024];
    let mut size = buffer.len() as u32;
    // SAFETY: buffer & size valid selama panggilan; Windows menulis paling banyak `size` karakter.
    unsafe {
        QueryFullProcessImageNameW(
            handle.0,
            PROCESS_NAME_WIN32,
            PWSTR(buffer.as_mut_ptr()),
            &mut size,
        )
    }
    .ok()?;
    Some(String::from_utf16_lossy(&buffer[..size as usize]))
}

fn window_pid(hwnd: HWND) -> u32 {
    let mut pid = 0u32;
    // SAFETY: hanya membaca pid pemilik jendela ke variabel lokal.
    unsafe { GetWindowThreadProcessId(hwnd, Some(&mut pid)) };
    pid
}

/// Jendela aplikasi "sungguhan": terlihat, punya judul, bukan tool window, tidak punya pemilik.
fn is_app_window(hwnd: HWND) -> bool {
    // SAFETY: fungsi baca-saja untuk handle jendela yang diberikan EnumWindows.
    unsafe {
        if !IsWindowVisible(hwnd).as_bool() || GetWindowTextLengthW(hwnd) == 0 {
            return false;
        }
        if GetWindow(hwnd, GW_OWNER).is_ok_and(|owner| !owner.0.is_null()) {
            return false;
        }
        (GetWindowLongW(hwnd, GWL_EXSTYLE) as u32 & WS_EX_TOOLWINDOW.0) == 0
    }
}

unsafe extern "system" fn collect_window(hwnd: HWND, lparam: LPARAM) -> BOOL {
    // SAFETY: lparam adalah &mut Vec<u32> yang kita kirim dari `windowed_pids` dan hidup
    // selama EnumWindows berjalan (pemanggilan sinkron).
    let pids = unsafe { &mut *(lparam.0 as *mut Vec<u32>) };
    if is_app_window(hwnd) {
        pids.push(window_pid(hwnd));
    }
    BOOL(1)
}

fn windowed_pids() -> Vec<u32> {
    let mut pids: Vec<u32> = Vec::new();
    // SAFETY: callback hanya memakai `pids` selama panggilan sinkron ini.
    let result = unsafe {
        EnumWindows(
            Some(collect_window),
            LPARAM(&mut pids as *mut Vec<u32> as isize),
        )
    };
    if let Err(err) = result {
        log::warn!("EnumWindows gagal: {err}");
    }
    pids.sort_unstable();
    pids.dedup();
    pids
}

fn start_menu_dirs() -> Vec<PathBuf> {
    ["ProgramData", "APPDATA"]
        .iter()
        .filter_map(std::env::var_os)
        .map(|base| PathBuf::from(base).join(r"Microsoft\Windows\Start Menu\Programs"))
        .collect()
}

fn collect_shortcuts(dir: &Path, depth: u8, out: &mut Vec<PathBuf>) {
    let Ok(entries) = std::fs::read_dir(dir) else {
        return;
    };
    for entry in entries.flatten() {
        let path = entry.path();
        if path.is_dir() && depth < 4 {
            collect_shortcuts(&path, depth + 1, out);
        } else if path
            .extension()
            .is_some_and(|e| e.eq_ignore_ascii_case("lnk"))
        {
            out.push(path);
        }
    }
}

fn wide(text: &str) -> Vec<u16> {
    text.encode_utf16().chain(std::iter::once(0)).collect()
}

/// Target exe dari shortcut `.lnk` lewat IShellLinkW (COM).
fn shortcut_target(link: &IShellLinkW, path: &Path) -> Option<String> {
    let file: IPersistFile = link.cast().ok()?;
    let wide_path = wide(&path.to_string_lossy());
    // SAFETY: `wide_path` diakhiri nol dan hidup selama panggilan.
    unsafe { file.Load(PCWSTR(wide_path.as_ptr()), STGM_READ) }.ok()?;
    let mut buffer = [0u16; MAX_PATH as usize];
    let mut data = WIN32_FIND_DATAW::default();
    // SAFETY: buffer berukuran MAX_PATH sesuai kontrak GetPath.
    unsafe { link.GetPath(&mut buffer, &mut data, 0) }.ok()?;
    let len = buffer.iter().position(|c| *c == 0).unwrap_or(buffer.len());
    let target = String::from_utf16_lossy(&buffer[..len]);
    (!target.is_empty()).then_some(target)
}

fn shortcut_apps() -> Vec<(String, Option<String>)> {
    let mut links = Vec::new();
    for dir in start_menu_dirs() {
        collect_shortcuts(&dir, 0, &mut links);
    }
    // SAFETY: COM diinisialisasi untuk thread ini dan dilepas di akhir fungsi.
    let initialized = unsafe { CoInitializeEx(None, COINIT_APARTMENTTHREADED) }.is_ok();
    // SAFETY: membuat objek ShellLink standar Windows.
    let link: Option<IShellLinkW> =
        unsafe { CoCreateInstance(&ShellLink, None, CLSCTX_INPROC_SERVER) }.ok();
    let mut apps = Vec::new();
    if let Some(link) = link {
        for path in links {
            if let Some(target) = shortcut_target(&link, &path) {
                let label = path.file_stem().map(|s| s.to_string_lossy().into_owned());
                apps.push((exe_name(&target), label));
            }
        }
    }
    if initialized {
        // SAFETY: berpasangan dengan CoInitializeEx yang berhasil di atas.
        unsafe { CoUninitialize() };
    }
    apps
}

impl Os for WindowsOs {
    fn foreground(&self) -> Option<ForegroundWindow> {
        // SAFETY: fungsi baca-saja.
        let hwnd = unsafe { GetForegroundWindow() };
        if hwnd.0.is_null() {
            return None;
        }
        let pid = window_pid(hwnd);
        let path = process_path(pid)?;
        Some(ForegroundWindow {
            exe: exe_name(&path),
            pid,
            window: hwnd_to_u64(hwnd),
            // SAFETY: fungsi baca-saja untuk handle jendela yang valid.
            minimized: unsafe { IsIconic(hwnd) }.as_bool(),
        })
    }

    /// Saat terkunci (Win+L) desktop input adalah Winlogon: membuka/beralih ke sana ditolak.
    fn session_locked(&self) -> bool {
        // SAFETY: handle desktop dibuka di sini dan selalu ditutup.
        unsafe {
            match OpenInputDesktop(DESKTOP_CONTROL_FLAGS(0), false, DESKTOP_SWITCHDESKTOP) {
                Ok(desktop) => {
                    let locked = SwitchDesktop(desktop).is_err();
                    let _ = CloseDesktop(desktop);
                    locked
                }
                Err(_) => true,
            }
        }
    }

    fn minimize(&self, window: u64) {
        // SAFETY: HWND berasal dari GetForegroundWindow; jendela yang sudah hilang diabaikan Windows.
        let _ = unsafe { ShowWindow(hwnd_from(window), SW_MINIMIZE) };
    }

    fn terminate(&self, pid: u32, exe: &str) -> Result<(), String> {
        let current = process_path(pid).map(|p| exe_name(&p));
        if current.as_deref() != Some(exe) {
            return Err(format!("Proses {pid} bukan {exe} lagi; tidak ditutup"));
        }
        // SAFETY: handle dibuka dengan hak terminate dan ditutup lewat ProcessHandle.
        let handle = unsafe { OpenProcess(PROCESS_TERMINATE, false, pid) }.map_err(|e| {
            format!("Tidak bisa membuka {exe} (mungkin berjalan sebagai Administrator): {e}")
        })?;
        let handle = ProcessHandle(handle);
        // SAFETY: handle valid; kode keluar 1 = ditutup Lazy Guard.
        unsafe { TerminateProcess(handle.0, 1) }.map_err(|e| format!("{exe} gagal ditutup: {e}"))
    }

    fn boot_time(&self) -> Option<DateTime<Utc>> {
        // SAFETY: fungsi baca-saja.
        let uptime_ms = unsafe { GetTickCount64() };
        Some(Utc::now() - Duration::milliseconds(i64::try_from(uptime_ms).ok()?))
    }

    fn last_input_at(&self) -> Option<i64> {
        let mut info = LASTINPUTINFO {
            cbSize: size_of::<LASTINPUTINFO>() as u32,
            dwTime: 0,
        };
        // SAFETY: struktur lokal dengan cbSize terisi sesuai kontrak.
        if !unsafe { GetLastInputInfo(&mut info) }.as_bool() {
            return None;
        }
        // Keduanya hitungan ms 32-bit sejak boot; wrapping_sub aman saat melewati ±49 hari.
        // SAFETY: fungsi baca-saja.
        let idle_ms = unsafe { GetTickCount() }.wrapping_sub(info.dwTime);
        Some(Utc::now().timestamp_millis() - i64::from(idle_ms))
    }

    fn list_apps(&self) -> Vec<InstalledApp> {
        let mut candidates: Vec<(String, Option<String>)> = windowed_pids()
            .into_iter()
            .filter_map(process_path)
            .map(|p| (exe_name(&p), None))
            .collect();
        candidates.extend(shortcut_apps());
        let protected: HashSet<String> = protected_set(&self.self_exe());
        merge_apps(candidates, &protected)
    }

    fn self_exe(&self) -> String {
        std::env::current_exe()
            .ok()
            .and_then(|p| p.file_name().map(|n| n.to_string_lossy().to_lowercase()))
            .unwrap_or_else(|| "lazy-breaker.exe".to_owned())
    }
}
