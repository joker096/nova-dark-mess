mod anon_net;
mod keychain;
mod push;

/// Bring the hidden main window back from the tray.
#[cfg(desktop)]
fn show_main_window(app: &tauri::AppHandle) {
  use tauri::Manager;

  if let Some(window) = app.get_webview_window("main") {
    let _ = window.show();
    let _ = window.unminimize();
    let _ = window.set_focus();
  }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .invoke_handler(tauri::generate_handler![
        anon_net::anon_socks_request,
        anon_net::anon_tor_check,
        keychain::keychain_available,
        keychain::keychain_get,
        keychain::keychain_set,
        keychain::keychain_remove,
        push::register_push_token,
        push::unregister_push_token,
        push::get_push_token,
    ])
    .on_permission_request(|_, kind| match kind {
      tauri::webview::PermissionKind::Camera
      | tauri::webview::PermissionKind::Microphone => {
        tauri::webview::PermissionResponse::Allow
      }
      tauri::webview::PermissionKind::Geolocation => {
        tauri::webview::PermissionResponse::Allow
      }
      _ => tauri::webview::PermissionResponse::Default,
    })
    .plugin(tauri_plugin_deep_link::init())
    .plugin(tauri_plugin_notification::init())
    // Closing the window must not stop the grant daemon. Keep the webview
    // alive and hide it; the tray icon restores it or exits the app.
    .on_window_event(|window, event| {
      #[cfg(desktop)]
      {
        if window.label() == "main" {
          if let tauri::WindowEvent::CloseRequested { api, .. } = event {
            api.prevent_close();
            let _ = window.hide();
          }
        }
      }

      #[cfg(not(desktop))]
      let _ = (window, event);
    })
    .setup(|app| {
      // Desktop tray: the app lives in the notification area so the paid
      // channel grant loop keeps polling while the window is hidden.
      #[cfg(desktop)]
      {
        use tauri::menu::{Menu, MenuItem};
        use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};

        let show = MenuItem::with_id(app, "show", "Show Nova", true, None::<&str>)?;
        let quit = MenuItem::with_id(app, "quit", "Quit Nova", true, None::<&str>)?;
        let menu = Menu::with_items(app, &[&show, &quit])?;

        let mut tray = TrayIconBuilder::with_id("nova-tray")
          .menu(&menu)
          .show_menu_on_left_click(false)
          .tooltip("Nova Dark Messenger")
          .on_menu_event(|app, event| match event.id.as_ref() {
            "show" => show_main_window(app),
            "quit" => app.exit(0),
            _ => {}
          })
          .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
              button: MouseButton::Left,
              button_state: MouseButtonState::Up,
              ..
            } = event
            {
              show_main_window(tray.app_handle());
            }
          });

        if let Some(icon) = app.default_window_icon() {
          tray = tray.icon(icon.clone());
        }

        tray.build(app)?;
      }

      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      }

      // Initialize push notifications on mobile
      #[cfg(mobile)]
      {
        let handle = app.handle().clone();
        tauri::async_runtime::spawn(async move {
          if let Err(e) = push::init_push(&handle).await {
            log::warn!("Failed to initialize push: {}", e);
          }
        });
      }

      // Desktop deep links (`nova://chat/<id>`) are only registered by the
      // installed bundle, so register the configured schemes during dev too.
      #[cfg(any(target_os = "linux", all(debug_assertions, windows)))]
      {
        use tauri_plugin_deep_link::DeepLinkExt;
        if let Err(err) = app.deep_link().register_all() {
          log::warn!("deep link registration failed: {err}");
        }
      }

      // Android: Keystore-backed keychain via JNI (AndroidKeyStore).
      // Grab the JavaVM and app Context from the WebView's JNI handle. This is
      // the supported way to reach the Android JVM in Tauri 2; there is no
      // public `android::activity()`.
      #[cfg(target_os = "android")]
      {
        use tauri::Manager;
        match app.get_webview_window("main") {
          Some(window) => {
            if let Err(err) = window.with_webview(|webview| {
              webview.jni_handle().exec(|env, context, _webview| {
                match env.get_java_vm() {
                  Ok(vm) => {
                    // Keep a global ref to the app Context so the keychain can
                    // reach getFilesDir() for its encrypted blob storage.
                    match env.new_global_ref(&context) {
                      Ok(ctx_ref) => crate::keychain::init_android(vm, ctx_ref),
                      Err(ref_err) => {
                        log::warn!("android keystore: context ref failed: {ref_err}")
                      }
                    }
                  }
                  Err(err) => log::warn!("android keystore: JavaVM unavailable: {err}"),
                }
              });
            }) {
              log::warn!("android keystore: with_webview failed: {err}");
            }
          }
          None => log::warn!("android keystore: main window not found"),
        }
      }

      Ok(())
    })
    .run(tauri::generate_context!())
    .expect("error while building tauri application");
}
