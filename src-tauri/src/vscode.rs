//! Temi colore installati in VS Code (e VSCodium / Cursor / Insiders).
//! Legge i `package.json` delle estensioni (contributes.themes) e restituisce il
//! testo dei file di tema; il parsing JSONC e la conversione avvengono nel frontend.

use serde::Serialize;
use serde_json::Value;
use std::path::{Path, PathBuf};

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct VsTheme {
    label: String,
    ui_theme: String,
    path: String,
    source: String,
}

fn ext_dirs() -> Vec<(PathBuf, &'static str)> {
    let home = std::env::var_os("USERPROFILE")
        .or_else(|| std::env::var_os("HOME"))
        .map(PathBuf::from)
        .unwrap_or_default();
    let mut v = vec![
        (home.join(".vscode").join("extensions"), "VS Code"),
        (home.join(".vscode-insiders").join("extensions"), "VS Code Insiders"),
        (home.join(".vscode-oss").join("extensions"), "VSCodium"),
        (home.join(".cursor").join("extensions"), "Cursor"),
    ];
    // temi predefiniti di VS Code (Monokai, Solarized, Abyss, ...)
    for var in ["LOCALAPPDATA", "ProgramFiles"] {
        if let Some(base) = std::env::var_os(var).map(PathBuf::from) {
            let dir = if var == "LOCALAPPDATA" { base.join("Programs") } else { base };
            v.push((dir.join("Microsoft VS Code").join("resources").join("app").join("extensions"), "VS Code"));
        }
    }
    v.into_iter().filter(|(d, _)| d.is_dir()).collect()
}

/// Le etichette possono essere "%chiave%" tradotte in package.nls.json
fn localize(label: &str, ext: &Path) -> String {
    if let Some(key) = label.strip_prefix('%').and_then(|s| s.strip_suffix('%')) {
        if let Ok(text) = std::fs::read_to_string(ext.join("package.nls.json")) {
            if let Ok(v) = serde_json::from_str::<Value>(&text) {
                if let Some(s) = v.get(key).and_then(|x| x.as_str().or_else(|| x.get("message").and_then(|m| m.as_str()))) {
                    return s.to_string();
                }
            }
        }
        return key.to_string();
    }
    label.to_string()
}

#[tauri::command]
pub fn vscode_themes() -> Vec<VsTheme> {
    let mut out: Vec<VsTheme> = vec![];
    for (dir, source) in ext_dirs() {
        let Ok(entries) = std::fs::read_dir(&dir) else { continue };
        for e in entries.flatten() {
            let ext = e.path();
            let Ok(text) = std::fs::read_to_string(ext.join("package.json")) else { continue };
            let Ok(pkg) = serde_json::from_str::<Value>(&text) else { continue };
            let Some(themes) = pkg.pointer("/contributes/themes").and_then(|t| t.as_array()) else { continue };
            for th in themes {
                let (Some(label), Some(rel)) = (th.get("label").and_then(|x| x.as_str()), th.get("path").and_then(|x| x.as_str())) else { continue };
                let file = ext.join(rel.trim_start_matches("./"));
                if !file.is_file() {
                    continue;
                }
                let label = localize(label, &ext);
                if out.iter().any(|t| t.label == label) {
                    continue;
                }
                out.push(VsTheme {
                    label,
                    ui_theme: th.get("uiTheme").and_then(|x| x.as_str()).unwrap_or("vs-dark").to_string(),
                    path: dunce::simplified(&file).to_string_lossy().into_owned(),
                    source: source.to_string(),
                });
            }
        }
    }
    out.sort_by(|a, b| a.label.to_lowercase().cmp(&b.label.to_lowercase()));
    out
}

fn allowed(p: &Path) -> bool {
    let Ok(p) = p.canonicalize() else { return false };
    ext_dirs().iter().any(|(d, _)| d.canonicalize().map(|d| p.starts_with(d)).unwrap_or(false))
        && p.extension().map(|e| e.eq_ignore_ascii_case("json")).unwrap_or(false)
}

/// Cerca `"include": "..."` (temi che estendono un tema base)
fn include_of(text: &str) -> Option<String> {
    let i = text.find("\"include\"")?;
    let rest = &text[i + 9..];
    let rest = rest[rest.find(':')? + 1..].trim_start();
    let rest = rest.strip_prefix('"')?;
    Some(rest[..rest.find('"')?].to_string())
}

/// Testo del tema e dei temi che include, dal più generico al più specifico.
#[tauri::command]
pub fn vscode_theme_load(path: String) -> Result<Vec<String>, String> {
    let mut chain = vec![];
    let mut cur = PathBuf::from(path);
    for _ in 0..4 {
        if !allowed(&cur) {
            return Err("file di tema non valido".into());
        }
        let text = std::fs::read_to_string(&cur).map_err(|e| e.to_string())?;
        let next = include_of(&text).and_then(|inc| cur.parent().map(|d| d.join(inc)));
        chain.push(text);
        match next {
            Some(n) => cur = n,
            None => break,
        }
    }
    chain.reverse();
    Ok(chain)
}
