// The native shell: a window around the same static build the website serves (VITE_TARGET=shell, see scripts/shell-dist.mjs).
// Every capability a page may use is a plugin listed here AND a permission in capabilities/default.json; a feature that needs
// a new one adds an adapter method in src/platform/ (docs/gallery-shells.md, "adding a capability"), not a change to the shell.
//   store      settings (src/platform/tauri.ts `storage`)
//   os         platform info for the pages (`info`)
//   deep-link  https://world.yahwehword.com/p/<id> and yahwehsworld:// open the picture page
//   opener     links that leave the app for the HTTPS destinations and support address in the capability
use tauri_plugin_store::StoreExt;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .plugin(tauri_plugin_opener::init())
    .plugin(tauri_plugin_store::Builder::new().build())
    .plugin(tauri_plugin_os::init())
    .plugin(tauri_plugin_deep_link::init())
    .setup(|app| {
      // The WebView can look up this store, but only Rust can load a file. A damaged settings file must not stop the app
      // from opening: the page then finds no store and falls back exactly as it did when its own load failed.
      if let Err(e) = app.store("yw-settings.json") {
        eprintln!("settings store unavailable: {e}");
      }
      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      }

      let config = app.config();
      let window = &config.app.windows[0];
      let dev_url = config.build.dev_url.clone();
      let local_http_scheme = if window.use_https_scheme { "https" } else { "http" };
      tauri::WebviewWindowBuilder::from_config(app.handle(), window)?
        .on_navigation(move |url| {
          // Tauri serves bundled assets on its custom protocol or Wry's HTTP(S) equivalent.
          let bundled = url.port().is_none()
            && ((url.scheme() == "tauri" && url.host_str() == Some("localhost"))
              || (cfg!(any(windows, target_os = "android"))
                && url.scheme() == local_http_scheme
                && url.host_str() == Some("tauri.localhost")));
          bundled || (tauri::is_dev()
            && dev_url.as_ref().is_some_and(|dev| url.origin() == dev.origin()))
        })
        .build()?;
      Ok(())
    })
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}
