//! Trasferimento file con le sessioni salvate di `m` (scp di Windows, nessuna dipendenza).
//!
//! scp gira in una pseudo-console nascosta: così mostra l'avanzamento e, se il server
//! chiede la password, la scriviamo noi dal portachiavi cifrato (mai mostrata a schermo).

use portable_pty::{native_pty_system, ChildKiller, CommandBuilder, PtySize};
use serde::Serialize;
use std::collections::HashMap;
use std::io::{Read, Write};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU32, Ordering};
use std::sync::{Arc, Mutex};
use tauri::ipc::Channel;
use tauri::{AppHandle, Manager, State};

#[derive(Default)]
pub struct TransferState {
    killers: Arc<Mutex<HashMap<u32, Box<dyn ChildKiller + Send + Sync>>>>,
    next_id: AtomicU32,
}

#[derive(Serialize, Clone)]
#[serde(tag = "event", content = "data", rename_all = "camelCase")]
pub enum XferEvent {
    #[serde(rename_all = "camelCase")]
    Progress { percent: u8, speed: String, eta: String, file: String },
    #[serde(rename_all = "camelCase")]
    Done { ok: bool, message: String },
}

/// Cartella Download di Windows (predefinita per i file scaricati).
#[tauri::command]
pub fn download_dir(app: AppHandle) -> String {
    app.path()
        .download_dir()
        .ok()
        .or_else(|| std::env::var_os("USERPROFILE").map(|h| PathBuf::from(h).join("Downloads")))
        .unwrap_or_else(|| PathBuf::from("."))
        .to_string_lossy()
        .into_owned()
}

/// Percorso libero nella cartella: "file.txt", poi "file (1).txt", "file (2).txt"...
#[tauri::command]
pub fn unique_path(dir: String, name: String) -> Result<String, String> {
    let dir = PathBuf::from(dir.trim());
    std::fs::create_dir_all(&dir).map_err(|e| format!("cannot create {}: {e}", dir.display()))?;
    let name: String = name
        .chars()
        .map(|c| if c.is_control() || "\\/:*?\"<>|".contains(c) { '_' } else { c })
        .collect();
    let name = if name.trim().is_empty() { "file".to_string() } else { name };
    let p = Path::new(&name);
    let (stem, ext) = match (p.file_stem(), p.extension()) {
        (Some(s), Some(e)) if !s.is_empty() => (s.to_string_lossy().into_owned(), format!(".{}", e.to_string_lossy())),
        _ => (name.clone(), String::new()),
    };
    let mut path = dir.join(&name);
    let mut n = 1;
    while path.exists() {
        path = dir.join(format!("{stem} ({n}){ext}"));
        n += 1;
    }
    Ok(dunce::simplified(&path).to_string_lossy().into_owned())
}

#[tauri::command]
pub fn path_is_dir(path: String) -> bool {
    Path::new(&path).is_dir()
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LocalInfo {
    exists: bool,
    is_dir: bool,
    size: u64,
    files: u64,
    full: String,
}

fn dir_size(p: &Path, depth: u32, files: &mut u64) -> u64 {
    if depth > 12 {
        return 0;
    }
    let Ok(rd) = std::fs::read_dir(p) else { return 0 };
    rd.flatten()
        .map(|e| match e.metadata() {
            Ok(m) if m.is_dir() => dir_size(&e.path(), depth + 1, files),
            Ok(m) => {
                *files += 1;
                m.len()
            }
            Err(_) => 0,
        })
        .sum()
}

/// Dimensione e percorso completo di un file o di una cartella del PC (per la conferma).
#[tauri::command]
pub fn local_info(path: String) -> LocalInfo {
    let p = Path::new(&path);
    let full = std::fs::canonicalize(p).map(|c| dunce::simplified(&c).to_path_buf()).unwrap_or_else(|_| p.to_path_buf());
    let mut files = 0;
    match std::fs::metadata(p) {
        Ok(m) if m.is_dir() => {
            let size = dir_size(p, 0, &mut files);
            LocalInfo { exists: true, is_dir: true, size, files, full: full.to_string_lossy().into_owned() }
        }
        Ok(m) => LocalInfo { exists: true, is_dir: false, size: m.len(), files: 1, full: full.to_string_lossy().into_owned() },
        Err(_) => LocalInfo { exists: false, is_dir: false, size: 0, files: 0, full: full.to_string_lossy().into_owned() },
    }
}

/// Ultima riga (senza codici di controllo) per riconoscere i prompt.
fn tail_line(buf: &str) -> String {
    let last = buf.rsplit(['\n', '\r']).find(|l| !l.trim().is_empty()).unwrap_or("");
    strip_ansi(last)
}

fn strip_ansi(s: &str) -> String {
    let mut out = String::with_capacity(s.len());
    let mut it = s.chars().peekable();
    while let Some(c) = it.next() {
        if c == '\x1b' {
            if it.peek() == Some(&'[') {
                it.next();
                while let Some(&n) = it.peek() {
                    it.next();
                    if n.is_ascii_alphabetic() || n == '~' {
                        break;
                    }
                }
            } else if it.peek() == Some(&']') {
                for n in it.by_ref() {
                    if n == '\x07' {
                        break;
                    }
                }
            }
        } else if !c.is_control() || c == '\t' {
            out.push(c);
        }
    }
    out
}

/// "nome   37%  1024KB   1.2MB/s   00:03 ETA" -> (37, "1.2MB/s", "00:03", "nome")
fn parse_progress(line: &str) -> Option<(u8, String, String, String)> {
    if line.contains('|') {
        return parse_pscp_progress(line);
    }
    let parts: Vec<&str> = line.split_whitespace().collect();
    let i = parts.iter().position(|p| p.ends_with('%') && p[..p.len() - 1].parse::<u8>().is_ok())?;
    let pct: u8 = parts[i][..parts[i].len() - 1].parse().ok()?;
    let speed = parts.iter().skip(i).find(|p| p.ends_with("/s")).map(|s| s.to_string()).unwrap_or_default();
    let eta = parts.get(parts.len().saturating_sub(2)).filter(|_| line.contains("ETA")).map(|s| s.to_string()).unwrap_or_default();
    let file = parts[..i].join(" ");
    Some((pct.min(100), speed, eta, file))
}

/// Opzioni `-o` della modalità compatibilità ("KexAlgorithms=+a,b;Ciphers=+c"): solo nomi
/// di opzioni noti e valori fatti di caratteri da nome di algoritmo.
fn legacy_options(legacy: &str) -> Vec<String> {
    const KEYS: [&str; 5] = ["KexAlgorithms", "HostKeyAlgorithms", "PubkeyAcceptedAlgorithms", "Ciphers", "MACs"];
    legacy
        .split(';')
        .filter_map(|o| {
            let (k, v) = o.split_once('=')?;
            let ok = KEYS.contains(&k)
                && v.starts_with('+')
                && v.len() > 1
                && v[1..].chars().all(|c| c.is_ascii_alphanumeric() || "@.,_-".contains(c));
            ok.then(|| format!("{k}={v}"))
        })
        .collect()
}

/// pscp: "nome | 1234 kB | 617.0 kB/s | ETA: 00:00:02 |  45%"
fn parse_pscp_progress(line: &str) -> Option<(u8, String, String, String)> {
    let f: Vec<&str> = line.split('|').map(str::trim).collect();
    if f.len() < 5 || !f[3].starts_with("ETA") {
        return None;
    }
    let pct: u8 = f[4].trim_end_matches('%').trim().parse().ok()?;
    let eta = f[3].trim_start_matches("ETA:").trim().to_string();
    Some((pct.min(100), f[2].to_string(), eta, f[0].to_string()))
}

/// Domande di pscp a cui rispondere da soli: chiave del server nuova (come accept-new di scp)
/// e cifrario debole (la sessione è stata messa in compatibilità apposta). Una chiave
/// *cambiata* ("Update cached key?") non riceve risposta: il trasferimento si ferma.
fn pscp_answer(line: &str) -> bool {
    line.contains("Store key in cache?") || line.contains("Continue with connection? (y/n)")
}

fn is_password_prompt(line: &str) -> bool {
    let l = line.to_lowercase();
    (l.contains("password") || l.contains("passphrase")) && l.trim_end().ends_with(':')
}

/// Avvia un trasferimento. direction: "get" (server -> PC) o "put" (PC -> server).
/// remote: percorso sul server (vuoto = home). local: file/cartella sul PC.
#[tauri::command]
pub fn transfer_start(
    state: State<'_, TransferState>,
    session: String,
    direction: String,
    remote: String,
    local: String,
    on_event: Channel<XferEvent>,
) -> Result<u32, String> {
    let s = crate::vault::find_session(&session).ok_or(format!("session {session} not found"))?;
    if s.proto != "ssh" {
        return Err("file transfer works only with SSH sessions".into());
    }
    let target = format!("{}{}:{}", if s.user.is_empty() { String::new() } else { format!("{}@", s.user) }, s.host, remote);

    // apparati vecchi: pscp di PuTTY (SSH-1, DSA…) oppure scp con gli algoritmi vecchi riattivati
    let legacy_client = s.legacy == "plink" || s.legacy == "plink1";
    let mut cmd = if legacy_client {
        let (_, pscp) = crate::portable::putty().ok_or("pscp.exe is not included in this build")?;
        let mut c = CommandBuilder::new(pscp);
        c.args(["-scp", if s.legacy == "plink1" { "-1" } else { "-2" }]);
        c.args(["-P", if s.port.is_empty() { "22" } else { &s.port }]);
        c
    } else {
        let mut c = CommandBuilder::new(if cfg!(windows) { "scp.exe" } else { "scp" });
        c.args(["-P", if s.port.is_empty() { "22" } else { &s.port }]);
        c.args(["-o", "StrictHostKeyChecking=accept-new", "-o", "ConnectTimeout=15"]);
        for opt in legacy_options(&s.legacy) {
            c.args(["-o", &opt]);
        }
        c
    };
    match direction.as_str() {
        "get" => {
            cmd.arg("-r"); // funziona sia per i file sia per le cartelle
            cmd.arg(&target);
            cmd.arg(&local);
        }
        "put" => {
            if Path::new(&local).is_dir() {
                cmd.arg("-r");
            }
            cmd.arg(&local);
            cmd.arg(&target);
        }
        _ => return Err("invalid direction".into()),
    }
    if let Some(home) = std::env::var_os("USERPROFILE").or_else(|| std::env::var_os("HOME")) {
        cmd.cwd(home);
    }

    let pair = native_pty_system()
        .openpty(PtySize { rows: 10, cols: 220, pixel_width: 0, pixel_height: 0 })
        .map_err(|e| e.to_string())?;
    let mut child = pair.slave.spawn_command(cmd).map_err(|e| format!("cannot start scp: {e}"))?;
    drop(pair.slave);
    let mut reader = pair.master.try_clone_reader().map_err(|e| e.to_string())?;
    let mut writer = pair.master.take_writer().map_err(|e| e.to_string())?;

    let id = state.next_id.fetch_add(1, Ordering::SeqCst) + 1;
    state.killers.lock().unwrap().insert(id, child.clone_killer());

    // uscita di scp: avanzamento, prompt della password, messaggi d'errore
    let log = Arc::new(Mutex::new(String::new()));
    let log_r = log.clone();
    let ev = on_event.clone();
    let name = s.name.clone();
    std::thread::spawn(move || {
        let mut buf = [0u8; 8192];
        let mut pw_sent = false;
        let mut last_question = String::new();
        let mut last_pct: i16 = -1;
        let mut last_file = String::new();
        let mut carry = String::new();
        loop {
            let n = match reader.read(&mut buf) {
                Ok(0) | Err(_) => break,
                Ok(n) => n,
            };
            let chunk = String::from_utf8_lossy(&buf[..n]).into_owned();
            // ConPTY all'avvio chiede la posizione del cursore (ESC[6n) e aspetta la risposta
            // prima di far partire il programma: senza un terminale che risponda, scp resta fermo.
            let probe = format!("{carry}{chunk}");
            for _ in 0..probe.matches("\x1b[6n").count() {
                let _ = writer.write_all(b"\x1b[1;1R");
                let _ = writer.flush();
            }
            carry = probe.chars().rev().take(3).collect::<Vec<_>>().into_iter().rev().collect();
            if carry.contains("[6n") || !carry.contains('\x1b') {
                carry.clear();
            }
            let mut all = log_r.lock().unwrap();
            all.push_str(&chunk);
            if all.len() > 64 * 1024 {
                let cut = all.len() - 16 * 1024;
                let cut = (cut..all.len()).find(|i| all.is_char_boundary(*i)).unwrap_or(cut);
                all.drain(..cut);
            }
            let tail = tail_line(&all);
            drop(all);
            if legacy_client && pscp_answer(&tail) && tail != last_question {
                last_question = tail.clone(); // una risposta per domanda
                let _ = writer.write_all(b"y\r");
                let _ = writer.flush();
            }
            if !pw_sent && is_password_prompt(&tail) {
                pw_sent = true; // una sola volta: niente blocchi dell'account
                match crate::vault::get(&name) {
                    Ok(Some(pw)) => {
                        let _ = writer.write_all(format!("{pw}\r").as_bytes());
                        let _ = writer.flush();
                    }
                    _ => {
                        let _ = writer.write_all(b"\r"); // nessuna password salvata: scp fallirà con un messaggio chiaro
                    }
                }
            }
            for piece in chunk.split(['\r', '\n']) {
                if let Some((pct, speed, eta, file)) = parse_progress(&strip_ansi(piece)) {
                    // con tanti file piccoli: un aggiornamento al cambio di file o di percentuale
                    if pct as i16 != last_pct || file != last_file {
                        last_pct = pct as i16;
                        last_file = file.clone();
                        let _ = ev.send(XferEvent::Progress { percent: pct, speed, eta, file });
                    }
                }
            }
        }
    });

    let killers = state.killers.clone();
    std::thread::spawn(move || {
        let status = child.wait();
        let ok = status.as_ref().map(|s| s.success()).unwrap_or(false);
        killers.lock().unwrap().remove(&id);
        std::thread::sleep(std::time::Duration::from_millis(150));
        drop(pair.master); // chiude la pseudo-console: il lettore termina
        let raw = log.lock().unwrap().clone();
        let message = if ok {
            String::new()
        } else {
            // righe pulite, senza il prompt della password e senza l'avanzamento
            let cleaned: Vec<String> = raw
                .split(['\n', '\r'])
                .map(|l| {
                    let l = strip_ansi(l);
                    match l.to_lowercase().find("password:") {
                        Some(i) => l[i + 9..].trim().to_string(),
                        None => l.trim().to_string(),
                    }
                })
                .filter(|l| !l.is_empty() && parse_progress(l).is_none())
                .collect();
            let lines: Vec<&str> = cleaned.iter().map(String::as_str).collect();
            let msg = lines.iter().rev().take(2).rev().cloned().collect::<Vec<_>>().join(" · ");
            if msg.is_empty() { "transfer failed".into() } else { msg }
        };
        let _ = on_event.send(XferEvent::Done { ok, message });
    });

    Ok(id)
}

#[tauri::command]
pub fn transfer_cancel(state: State<'_, TransferState>, id: u32) {
    if let Some(mut k) = state.killers.lock().unwrap().remove(&id) {
        let _ = k.kill();
    }
}
