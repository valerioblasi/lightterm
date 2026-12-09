fn main() {
    // busybox.exe viene incorporato nell'eseguibile solo se è stato scaricato
    // (npm run fetch-busybox). Senza, l'app funziona lo stesso ma senza la scheda Linux.
    println!("cargo::rustc-check-cfg=cfg(has_busybox)");
    println!("cargo:rerun-if-changed=resources/busybox.exe");
    if std::path::Path::new("resources/busybox.exe").exists() {
        println!("cargo:rustc-cfg=has_busybox");
    }
    // PuTTY plink.exe e pscp.exe (client legacy per apparati vecchi): inclusi se scaricati
    println!("cargo::rustc-check-cfg=cfg(has_putty)");
    println!("cargo:rerun-if-changed=resources/plink.exe");
    println!("cargo:rerun-if-changed=resources/pscp.exe");
    if std::path::Path::new("resources/plink.exe").exists() && std::path::Path::new("resources/pscp.exe").exists() {
        println!("cargo:rustc-cfg=has_putty");
    }
    tauri_build::build()
}
