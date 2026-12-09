//! Modalità portable: un solo LightTerm.exe.
//!
//! - busybox.exe e il profilo della shell sono incorporati nell'eseguibile e
//!   vengono estratti al primo avvio in `LightTerm-data\bin` accanto all'exe.
//! - Anche le impostazioni (dati della WebView) stanno in `LightTerm-data`,
//!   così basta copiare la cartella su una chiavetta per portarsi tutto dietro.
//! - Se la cartella dell'exe non è scrivibile si ripiega su %LOCALAPPDATA%\LightTerm.

use std::path::{Path, PathBuf};
use std::sync::OnceLock;

#[cfg(has_busybox)]
const BUSYBOX: &[u8] = include_bytes!("../resources/busybox.exe");
#[cfg(not(has_busybox))]
const BUSYBOX: &[u8] = &[];
/// Client legacy per apparati vecchi (SSH-1, chiavi DSA, cifrari tolti da OpenSSH): PuTTY, licenza MIT.
#[cfg(has_putty)]
const PLINK: &[u8] = include_bytes!("../resources/plink.exe");
#[cfg(has_putty)]
const PSCP: &[u8] = include_bytes!("../resources/pscp.exe");
#[cfg(not(has_putty))]
const PLINK: &[u8] = &[];
#[cfg(not(has_putty))]
const PSCP: &[u8] = &[];

const PROFILE: &str = include_str!("../resources/lightterm-profile.sh");
const M_SCRIPT: &str = include_str!("../resources/m.sh");
/// Texts of `m` in every language (bin/lang/m-<code>.sh).
const M_LANGS: [(&str, &str); 5] = [
    ("en", include_str!("../resources/lang/m-en.sh")),
    ("it", include_str!("../resources/lang/m-it.sh")),
    ("fr", include_str!("../resources/lang/m-fr.sh")),
    ("es", include_str!("../resources/lang/m-es.sh")),
    ("de", include_str!("../resources/lang/m-de.sh")),
];

fn writable(dir: &Path) -> bool {
    if std::fs::create_dir_all(dir).is_err() {
        return false;
    }
    let probe = dir.join(".write-test");
    let ok = std::fs::write(&probe, b"ok").is_ok();
    let _ = std::fs::remove_file(probe);
    ok
}

/// Cartella dei dati: accanto all'exe se possibile.
pub fn data_dir() -> &'static Path {
    static DIR: OnceLock<PathBuf> = OnceLock::new();
    DIR.get_or_init(|| {
        if let Some(exe_dir) = std::env::current_exe().ok().and_then(|p| p.parent().map(Path::to_path_buf)) {
            let d = dunce::simplified(&exe_dir).join("LightTerm-data");
            if writable(&d) {
                return d;
            }
        }
        let base = std::env::var_os("LOCALAPPDATA")
            .or_else(|| std::env::var_os("HOME"))
            .map(PathBuf::from)
            .unwrap_or_else(std::env::temp_dir);
        let d = base.join("LightTerm");
        let _ = std::fs::create_dir_all(&d);
        d
    })
}

/// Scrive il file solo se manca o se il contenuto è cambiato (nuova versione).
fn extract(path: &Path, data: &[u8]) -> bool {
    if std::fs::metadata(path).map(|m| m.len() == data.len() as u64).unwrap_or(false) {
        return true;
    }
    if let Some(parent) = path.parent() {
        let _ = std::fs::create_dir_all(parent);
    }
    std::fs::write(path, data).is_ok()
}

/// Percorso di busybox.exe estratto, se incluso nella build.
pub fn busybox() -> Option<PathBuf> {
    if BUSYBOX.is_empty() {
        return None;
    }
    let p = data_dir().join("bin").join("busybox.exe");
    extract(&p, BUSYBOX).then_some(p)
}

/// plink.exe e pscp.exe estratti in bin/ (se inclusi nella build): `m` usa plink, i trasferimenti pscp.
pub fn putty() -> Option<(PathBuf, PathBuf)> {
    if PLINK.is_empty() || PSCP.is_empty() {
        return None;
    }
    let bin = data_dir().join("bin");
    let (plink, pscp) = (bin.join("plink.exe"), bin.join("pscp.exe"));
    (extract(&plink, PLINK) && extract(&pscp, PSCP)).then_some((plink, pscp))
}

pub fn shell_profile() -> Option<PathBuf> {
    let p = data_dir().join("bin").join("lightterm-profile.sh");
    extract(&p, PROFILE.as_bytes()).then_some(p)
}

/// Script del comando `m` (gestore sessioni SSH/Telnet).
pub fn m_script() -> Option<PathBuf> {
    let bin = data_dir().join("bin");
    for (code, text) in M_LANGS {
        extract(&bin.join("lang").join(format!("m-{code}.sh")), text.as_bytes());
    }
    let p = bin.join("m.sh");
    extract(&p, M_SCRIPT.as_bytes()).then_some(p)
}

/// Languages supported by the interface and by `m`.
pub fn valid_lang(code: &str) -> bool {
    M_LANGS.iter().any(|(c, _)| *c == code)
}

/// Percorso con le barre "/" (più comodo dentro la shell BusyBox).
pub fn unix(p: &Path) -> String {
    p.to_string_lossy().replace('\\', "/")
}

/// Nomi delle sessioni salvate con `m` (prima colonna di sessions.conf).
pub fn saved_sessions() -> Vec<String> {
    let Ok(text) = std::fs::read_to_string(data_dir().join("sessions.conf")) else { return vec![] };
    text.lines()
        .filter(|l| !l.trim().is_empty() && !l.starts_with('#'))
        .filter_map(|l| l.split('|').next().map(|s| s.trim().to_string()))
        .filter(|s| !s.is_empty())
        .collect()
}
