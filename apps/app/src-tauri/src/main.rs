// Mencegah jendela konsol tambahan di Windows pada build rilis. JANGAN DIHAPUS.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    lazy_breaker_lib::run();
}
