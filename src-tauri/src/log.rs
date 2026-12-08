//! Registrazione delle sessioni su file (log del terminale).

use serde::Serialize;
use std::collections::HashMap;
use std::fs::{File, OpenOptions};
use std::io::{BufWriter, Write};
use std::path::PathBuf;
use std::sync::atomic::{AtomicU32, Ordering};
use std::sync::Mutex;
use tauri::{AppHandle, Manager, State};

#[derive(Default)]
pub struct LogState {
    files: Mutex<HashMap<u32, BufWriter<File>>>,
    next_id: AtomicU32,
}

#[derive(Serialize)]
pub struct LogFile {
    id: u32,
    path: String,
}

/// Cartella predefinita: Documenti\LightTerm\Log (segue anche Documenti spostati su OneDrive)
#[tauri::command]
pub fn log_default_dir(app: AppHandle) -> String {
    let docs = app
        .path()
        .document_dir()
        .ok()
        .or_else(|| std::env::var_os("USERPROFILE").map(|h| PathBuf::from(h).join("Documents")))
        .unwrap_or_else(|| PathBuf::from("."));
    docs.join("LightTerm").join("Log").to_string_lossy().into_owned()
}

/// Nome file valido su Windows: niente \ / : * ? " < > | né caratteri di controllo.
fn safe_name(name: &str) -> String {
    let mut s: String = name
        .chars()
        .map(|c| if c.is_control() || c.is_whitespace() || "\\/:*?\"<>|".contains(c) { '_' } else { c })
        .collect();
    s = s.trim().trim_matches('.').to_string();
    while s.contains("__") {
        s = s.replace("__", "_");
    }
    let s: String = s.chars().take(60).collect();
    let s = s.trim_matches(|c| c == '_' || c == ' ').to_string();
    if s.is_empty() { "sessione".into() } else { s }
}

#[tauri::command]
pub fn log_open(
    state: State<'_, LogState>,
    dir: String,
    tab_name: String,
    timestamp: String,
    header: String,
) -> Result<LogFile, String> {
    let dir = PathBuf::from(dir.trim());
    if dir.as_os_str().is_empty() {
        return Err("log folder not set".into());
    }
    std::fs::create_dir_all(&dir).map_err(|e| format!("cannot create {}: {e}", dir.display()))?;
    let base = format!("{}_{}", safe_name(&tab_name), safe_name(&timestamp));
    let mut path = dir.join(format!("{base}.log"));
    let mut n = 2;
    while path.exists() {
        path = dir.join(format!("{base}-{n}.log"));
        n += 1;
    }
    let file = OpenOptions::new()
        .create_new(true)
        .write(true)
        .open(&path)
        .map_err(|e| format!("cannot create the file: {e}"))?;
    let mut w = BufWriter::new(file);
    w.write_all(header.as_bytes()).map_err(|e| e.to_string())?;
    w.flush().map_err(|e| e.to_string())?;
    let id = state.next_id.fetch_add(1, Ordering::SeqCst) + 1;
    state.files.lock().unwrap().insert(id, w);
    Ok(LogFile { id, path: dunce::simplified(&path).to_string_lossy().into_owned() })
}

#[tauri::command]
pub fn log_write(state: State<'_, LogState>, id: u32, text: String) -> Result<(), String> {
    let mut map = state.files.lock().unwrap();
    let w = map.get_mut(&id).ok_or("registrazione chiusa")?;
    w.write_all(text.as_bytes()).map_err(|e| e.to_string())?;
    w.flush().map_err(|e| e.to_string())
}

#[tauri::command]
pub fn log_close(state: State<'_, LogState>, id: u32, footer: String) -> Result<(), String> {
    if let Some(mut w) = state.files.lock().unwrap().remove(&id) {
        let _ = w.write_all(footer.as_bytes());
        w.flush().map_err(|e| e.to_string())?;
    }
    Ok(())
}

/// Apre una cartella in Esplora file.
#[tauri::command]
pub fn open_folder(path: String) -> Result<(), String> {
    let p = PathBuf::from(path.trim());
    std::fs::create_dir_all(&p).map_err(|e| e.to_string())?;
    let opener = if cfg!(windows) { "explorer" } else { "xdg-open" };
    std::process::Command::new(opener).arg(&p).spawn().map_err(|e| e.to_string())?;
    Ok(())
}

/// Apre un indirizzo web nel browser predefinito. Solo http/https e senza caratteri
/// di controllo o spazi: l'indirizzo arriva dall'output dei server, quindi non è fidato.
#[tauri::command]
pub fn open_url(url: String) -> Result<(), String> {
    let u = url.trim();
    let lower = u.to_ascii_lowercase();
    let ok_scheme = lower.starts_with("https://") || lower.starts_with("http://");
    if !ok_scheme || u.len() > 2048 || u.chars().any(|c| c.is_control() || c.is_whitespace() || c == '"') {
        return Err("invalid address".into());
    }
    #[cfg(windows)]
    let r = std::process::Command::new("rundll32").args(["url.dll,FileProtocolHandler", u]).spawn();
    #[cfg(not(windows))]
    let r = std::process::Command::new("xdg-open").arg(u).spawn();
    r.map(|_| ()).map_err(|e| e.to_string())
}
