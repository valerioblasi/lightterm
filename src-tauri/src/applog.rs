//! Log diagnostico dell'app: LightTerm-data\lightterm.log
//! Serve a capire cosa è successo in caso di blocchi o crash (avvio, errori,
//! perdita del contesto grafico, panic del backend).

use std::io::Write;
use std::time::{SystemTime, UNIX_EPOCH};

const MAX_BYTES: u64 = 1024 * 1024;

fn path() -> std::path::PathBuf {
    crate::portable::data_dir().join("lightterm.log")
}

pub fn write(line: &str) {
    let p = path();
    // oltre 1 MB si riparte da capo (tenendo la copia precedente)
    if std::fs::metadata(&p).map(|m| m.len() > MAX_BYTES).unwrap_or(false) {
        let _ = std::fs::rename(&p, p.with_extension("log.old"));
    }
    if let Ok(mut f) = std::fs::OpenOptions::new().create(true).append(true).open(&p) {
        let _ = writeln!(f, "{line}");
    }
}

fn epoch() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_secs()).unwrap_or(0)
}

/// Registra i panic del backend prima che l'app si chiuda.
pub fn install_panic_hook() {
    let prev = std::panic::take_hook();
    std::panic::set_hook(Box::new(move |info| {
        write(&format!("[epoch {}] PANIC backend: {info}", epoch()));
        prev(info);
    }));
}

#[derive(serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AppInfo {
    version: String,
    data_dir: String,
    log_file: String,
    exe: String,
    computer: String,
}

/// Versione e percorsi principali (Impostazioni → Info).
#[tauri::command]
pub fn app_info(app: tauri::AppHandle) -> AppInfo {
    let data = crate::portable::data_dir();
    AppInfo {
        version: app.package_info().version.to_string(),
        data_dir: data.to_string_lossy().into_owned(),
        log_file: path().to_string_lossy().into_owned(),
        exe: std::env::current_exe().map(|p| p.to_string_lossy().into_owned()).unwrap_or_default(),
        computer: std::env::var("COMPUTERNAME").or_else(|_| std::env::var("HOSTNAME")).unwrap_or_else(|_| "PC".into()),
    }
}

/// Riga di log inviata dall'interfaccia (già con data e ora locale).
#[tauri::command]
pub fn app_log(line: String) {
    let line: String = line.chars().filter(|c| !c.is_control() || *c == '\t').take(2000).collect();
    write(&line);
}
