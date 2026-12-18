#[cfg(target_os = "ios")]
tauri::ios_plugin_binding!(init_plugin_nova_dynamic_type);

use tauri::{
  plugin::{Builder, TauriPlugin},
  Runtime,
};

/// Registers the native iOS Dynamic Type observer.
///
/// The plugin is intentionally a no-op on non-iOS platforms. Android keeps
/// using its existing Configuration.fontScale integration in MainActivity.
pub fn init<R: Runtime>() -> TauriPlugin<R> {
  Builder::new("nova-dynamic-type")
    .setup(|_app, api| {
      #[cfg(target_os = "ios")]
      {
        // The native Swift plugin attaches directly to Tauri's trusted WKWebView.
        // It does not expose any JavaScript-callable native methods.
        let _plugin = api.register_ios_plugin(init_plugin_nova_dynamic_type)?;
      }
      Ok(())
    })
    .build()
}
