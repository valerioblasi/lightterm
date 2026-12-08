fn main() {
    // busybox.exe viene incorporato nell'eseguibile solo se è stato scaricato
    // (npm run fetch-busybox). Senza, l'app funziona lo stesso ma senza la scheda Linux.
    println!("cargo::rustc-check-cfg=cfg(has_busybox)");
    println!("cargo:rerun-if-changed=resources/busybox.exe");
    if std::path::Path::new("resources/busybox.exe").exists() {
        println!("cargo:rustc-cfg=has_busybox");
    }
    tauri_build::build()
}
