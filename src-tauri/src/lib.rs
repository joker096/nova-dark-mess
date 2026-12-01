mod anon_net;
mod keychain;
mod push;

#[cfg(target_os = "android")]
mod background_service {
    use tauri_plugin_background_service::{BackgroundService, ServiceContext, ServiceError, ServiceFactory};
    use tauri::Runtime;
    use async_trait::async_trait;
    use std::sync::Arc;

    /// Minimal background service that does nothing but keeps the foreground service alive.
    pub struct NoopBackgroundService;

    #[async_trait]
    impl<R: Runtime> BackgroundService<R> for NoopBackgroundService {
        async fn init(&mut self, _ctx: &ServiceContext<R>) -> Result<(), ServiceError> {
            Ok(())
        }

        async fn run(&mut self, ctx: &ServiceContext<R>) -> Result<(), ServiceError> {
            // Just wait for shutdown signal
            ctx.shutdown.cancelled().await;
            Ok(())
        }
    }

    pub fn background_service_factory() -> ServiceFactory<tauri::Wry> {
        Arc::new(|| Box::new(NoopBackgroundService))
    }
}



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

/// Update tray icon badge with unread count
#[cfg(desktop)]
fn update_tray_badge(app: &tauri::AppHandle, count: u32) {
  if let Some(tray) = app.tray_by_id("nova-tray") {
    if count > 0 {
      let _ = tray.set_title(Some(count.to_string()));
    } else {
      let _ = tray.set_title::<String>(None);
    }
  }
}

/// Send a native OS notification
#[cfg(desktop)]
fn send_notification(app: &tauri::AppHandle, title: &str, body: &str) {
  use tauri_plugin_notification::NotificationExt;
  let _ = app.notification().builder()
    .title(title)
    .body(body)
    .show();
}

/// Set unread count from frontend (called via invoke)
#[cfg(desktop)]
#[tauri::command]
fn set_unread_count(app: tauri::AppHandle, count: u32) {
  update_tray_badge(&app, count);
}

/// Send native notification from frontend (called via invoke)
#[cfg(desktop)]
#[tauri::command]
fn send_native_notification(app: tauri::AppHandle, title: String, body: String) {
  send_notification(&app, &title, &body);
}

/// Mobile stubs - no-op on non-desktop platforms
#[cfg(not(desktop))]
#[tauri::command]
fn set_unread_count(_app: tauri::AppHandle, _count: u32) {}

#[cfg(not(desktop))]
#[tauri::command]
fn send_native_notification(_app: tauri::AppHandle, _title: String, _body: String) {}

/// Revoke a channel subscriber (called via invoke)
#[tauri::command]
async fn channel_revoke_subscriber(
  app: tauri::AppHandle,
  channel_id: String,
  fingerprint: String,
  rotate: bool,
) -> Result<(), String> {
  use tauri::{Emitter, Manager};
  let window = app.get_webview_window("main").ok_or("No main window")?;
  
  // Emit event to trigger the revocation in the frontend
  window.emit("channel:revoke:subscriber", serde_json::json!({
    "channelId": channel_id,
    "fingerprint": fingerprint,
    "rotate": rotate,
  })).map_err(|e| e.to_string())?;
  
  Ok(())
}

/// Rotate channel epoch (called via invoke)
#[tauri::command]
async fn channel_rotate_epoch(
  app: tauri::AppHandle,
  channel_id: String,
) -> Result<(), String> {
  use tauri::{Emitter, Manager};
  let window = app.get_webview_window("main").ok_or("No main window")?;
  
  // Emit event to trigger the epoch rotation in the frontend
  window.emit("channel:rotate:epoch", serde_json::json!({
    "channelId": channel_id,
  })).map_err(|e| e.to_string())?;
  
  Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  let builder = {
    let mut b = tauri::Builder::default()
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
          set_unread_count,
          send_native_notification,
          channel_revoke_subscriber,
          channel_rotate_epoch,
      ])
      .on_permission_request(|_, kind| match kind {
        tauri::webview::PermissionKind::Camera
        | tauri::webview::PermissionKind::Microphone
        | tauri::webview::PermissionKind::Geolocation => {
          tauri::webview::PermissionResponse::Default
        }
        _ => tauri::webview::PermissionResponse::Default,
      })
      .plugin(tauri_plugin_deep_link::init())
      .plugin(tauri_plugin_notification::init());

    #[cfg(target_os = "android")]
    {
      b = b
        .plugin(tauri_plugin_share::init())
        .plugin(tauri_plugin_camera::init())
        .plugin(tauri_plugin_mic_recorder::init())
        .plugin(tauri_plugin_background_service::init_with_service(background_service::background_service_factory()));
    }

    b
  };

  // Closing the window must not stop the grant daemon. Keep the webview
  // alive and hide it; the tray icon restores it or exits the app.
  builder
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
        use tauri::{Emitter, Manager, menu::{Menu, MenuItem}, tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent}};

        let show = MenuItem::with_id(app, "show", "Show Nova", true, None::<&str>)?;
        let new_chat = MenuItem::with_id(app, "new_chat", "New Chat", true, Some("CmdOrCtrl+N"))?;
        let settings = MenuItem::with_id(app, "settings", "Settings", true, Some("CmdOrCtrl+,"))?;
        let quit = MenuItem::with_id(app, "quit", "Quit Nova", true, None::<&str>)?;
        let menu = Menu::with_items(app, &[&show, &new_chat, &settings, &quit])?;

        let mut tray = TrayIconBuilder::with_id("nova-tray")
          .menu(&menu)
          .show_menu_on_left_click(false)
          .tooltip("Nova Dark Messenger")
          .on_menu_event(|app, event| match event.id.as_ref() {
            "show" => show_main_window(app),
            "new_chat" => {
              if let Some(window) = app.get_webview_window("main") {
                let _ = window.emit("new-chat", ());
              }
              show_main_window(app);
            }
            "settings" => {
              if let Some(window) = app.get_webview_window("main") {
                let _ = window.emit("open-settings", ());
              }
              show_main_window(app);
            }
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

      // Native menu bar (desktop)
      #[cfg(desktop)]
      {
        use tauri::{Emitter, Manager};
        use tauri::menu::{Menu, MenuItem, PredefinedMenuItem, Submenu};

        let app_menu = Submenu::with_items(
          app,
          "Nova Dark Messenger",
          true,
          &[
            &MenuItem::with_id(app, "about", "About Nova", true, None::<&str>)?,
            &PredefinedMenuItem::separator(app)?,
            &MenuItem::with_id(app, "settings", "Settings...", true, Some("CmdOrCtrl+,"))?,
            &PredefinedMenuItem::separator(app)?,
            &MenuItem::with_id(app, "hide", "Hide", true, Some("CmdOrCtrl+H"))?,
            &MenuItem::with_id(app, "hide_others", "Hide Others", true, Some("CmdOrCtrl+Shift+H"))?,
            &MenuItem::with_id(app, "show_all", "Show All", true, None::<&str>)?,
            &PredefinedMenuItem::separator(app)?,
            &MenuItem::with_id(app, "quit", "Quit Nova", true, Some("CmdOrCtrl+Q"))?,
          ],
        )?;

        let file_menu = Submenu::with_items(
          app,
          "File",
          true,
          &[
            &MenuItem::with_id(app, "new_chat", "New Chat", true, Some("CmdOrCtrl+N"))?,
            &PredefinedMenuItem::separator(app)?,
            &MenuItem::with_id(app, "close_window", "Close Window", true, Some("CmdOrCtrl+W"))?,
          ],
        )?;

        let edit_menu = Submenu::with_items(
          app,
          "Edit",
          true,
          &[
            &PredefinedMenuItem::undo(app, None)?,
            &PredefinedMenuItem::redo(app, None)?,
            &PredefinedMenuItem::separator(app)?,
            &PredefinedMenuItem::cut(app, None)?,
            &PredefinedMenuItem::copy(app, None)?,
            &PredefinedMenuItem::paste(app, None)?,
            &PredefinedMenuItem::select_all(app, None)?,
          ],
        )?;

        let view_menu = Submenu::with_items(
          app,
          "View",
          true,
          &[
            &MenuItem::with_id(app, "reload", "Reload", true, Some("CmdOrCtrl+R"))?,
            &MenuItem::with_id(app, "toggle_devtools", "Toggle DevTools", true, Some("CmdOrCtrl+Alt+I"))?,
            &PredefinedMenuItem::separator(app)?,
            &MenuItem::with_id(app, "toggle_fullscreen", "Toggle Fullscreen", true, Some("CmdOrCtrl+F"))?,
          ],
        )?;

        let window_menu = Submenu::with_items(
          app,
          "Window",
          true,
          &[
            &MenuItem::with_id(app, "minimize", "Minimize", true, Some("CmdOrCtrl+M"))?,
            &MenuItem::with_id(app, "zoom", "Zoom", true, None::<&str>)?,
            &PredefinedMenuItem::separator(app)?,
            &MenuItem::with_id(app, "show_main", "Show Nova", true, None::<&str>)?,
          ],
        )?;

        let help_menu = Submenu::with_items(
          app,
          "Help",
          true,
          &[
            &MenuItem::with_id(app, "documentation", "Documentation", true, None::<&str>)?,
            &MenuItem::with_id(app, "report_issue", "Report Issue", true, None::<&str>)?,
            &MenuItem::with_id(app, "check_updates", "Check for Updates...", true, None::<&str>)?,
          ],
        )?;

        let menu = Menu::with_items(
          app,
          &[&app_menu, &file_menu, &edit_menu, &view_menu, &window_menu, &help_menu],
        )?;

        app.set_menu(menu)?;

        app.on_menu_event(|app, event| match event.id.as_ref() {
          "about" => {
            if let Some(window) = app.get_webview_window("main") {
              let _ = window.emit("show-about", ());
            }
          }
          "settings" => {
            if let Some(window) = app.get_webview_window("main") {
              let _ = window.emit("open-settings", ());
            }
          }
          "hide" => {
            if let Some(window) = app.get_webview_window("main") {
              let _ = window.hide();
            }
          }
          "quit" => app.exit(0),
          "new_chat" => {
            if let Some(window) = app.get_webview_window("main") {
              let _ = window.emit("new-chat", ());
            }
          }
          "close_window" => {
            if let Some(window) = app.get_webview_window("main") {
              let _ = window.close();
            }
          }
          "reload" => {
            if let Some(window) = app.get_webview_window("main") {
              let _ = window.eval("window.location.reload()");
            }
          }
          "toggle_devtools" => {
            if let Some(window) = app.get_webview_window("main") {
              #[cfg(debug_assertions)]
              {
                let _ = window.open_devtools();
              }
            }
          }
          "toggle_fullscreen" => {
            if let Some(window) = app.get_webview_window("main") {
              let is_fullscreen = window.is_fullscreen().unwrap_or(false);
              let _ = window.set_fullscreen(!is_fullscreen);
            }
          }
          "minimize" => {
            if let Some(window) = app.get_webview_window("main") {
              let _ = window.minimize();
            }
          }
          "show_main" => show_main_window(app),
          "check_updates" => {
            if let Some(window) = app.get_webview_window("main") {
              let _ = window.emit("check-updates", ());
            }
          }
          _ => {}
        });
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
