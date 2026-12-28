use tauri::{
  plugin::{Builder, TauriPlugin},
  Runtime,
};

#[cfg(target_os = "android")]
use tauri::{plugin::PluginHandle, Manager};

#[cfg(target_os = "android")]
struct NativeOfflineMeshHandle<R: Runtime> {
  _handle: PluginHandle<R>,
}

/// Registers the Android-only native radio discovery plugin.
///
/// No desktop or iOS implementation is registered yet. Discovery is never
/// started automatically; the caller must explicitly start a nearby session.
pub fn init<R: Runtime>() -> TauriPlugin<R> {
  Builder::new("offline-mesh")
    .setup(|app, api| {
      #[cfg(target_os = "android")]
      {
        let handle = api.register_android_plugin(
          "com.messanger.offlinemesh",
          "OfflineMeshPlugin",
        )?;
        app.manage(NativeOfflineMeshHandle { _handle: handle });
      }

      #[cfg(not(target_os = "android"))]
      let _ = (app, api);

      Ok(())
    })
    .build()
}
