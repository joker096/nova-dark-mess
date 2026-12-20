#[cfg(target_os = "ios")]
tauri::ios_plugin_binding!(init_plugin_nova_dynamic_type);

use tauri::{
  plugin::{Builder, PluginHandle, TauriPlugin},
  Manager, Runtime,
};

/// Keep the native Swift plugin handle alive for the lifetime of the app.
#[cfg(target_os = "ios")]
struct NativeDynamicTypeHandle<R: Runtime>(PluginHandle<R>);

/// Registers the native iOS Dynamic Type observer.
///
/// The plugin is intentionally a no-op on non-iOS platforms. Android keeps
/// using its existing Configuration.fontScale integration in MainActivity.
pub fn init<R: Runtime>() -> TauriPlugin<R> {
  Builder::new("nova-dynamic-type")
    .setup(|app, api| {
      #[cfg(target_os = "ios")]
      {
        // Keep the handle managed by Tauri, matching the standard mobile-plugin
        // lifecycle. The Swift observer attaches directly to the trusted WKWebView.
        let handle = api.register_ios_plugin(init_plugin_nova_dynamic_type)?;
        app.manage(NativeDynamicTypeHandle(handle));
      }
      #[cfg(not(target_os = "ios"))]
      let _ = (app, api);
      Ok(())
    })
    .build()
}
