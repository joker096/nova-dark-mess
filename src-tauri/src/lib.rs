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

/// Update tray menu items dynamically
#[cfg(desktop)]
fn update_tray_menu(app: &tauri::AppHandle, app_locked: bool, muted: bool, disappearing: bool) {
  if let Some(tray) = app.tray_by_id("nova-tray") {
    if let Some(menu) = tray.menu() {
      let _ = menu.update_item("toggle_lock", |item| {
        let _ = item.set_text(if app_locked { "Unlock App" } else { "Lock App" });
      });
      let _ = menu.update_item("toggle_mute", |item| {
        let _ = item.set_text(if muted { "Unmute Notifications" } else { "Mute Notifications" });
      });
      let _ = menu.update_item("toggle_disappearing", |item| {
        let _ = item.set_text(if disappearing { "Disable Disappearing" } else { "Enable Disappearing" });
      });
    }
  }
}

/// Set tray icon based on app state
#[cfg(desktop)]
fn set_tray_icon_state(app: &tauri::AppHandle, state: TrayIconState) {
  if let Some(tray) = app.tray_by_id("nova-tray") {
    let tooltip = match state {
      TrayIconState::Normal => "Nova Dark Messenger",
      TrayIconState::Locked => "Nova Dark Messenger (Locked)",
      TrayIconState::Muted => "Nova Dark Messenger (Muted)",
      TrayIconState::Offline => "Nova Dark Messenger (Offline)",
    };
    let _ = tray.set_tooltip(Some(tooltip));
  }
}

#[derive(Clone, Copy, serde::Deserialize)]
#[cfg(desktop)]
#[serde(rename_all = "snake_case")]
enum TrayIconState {
  Normal,
  Locked,
  Muted,
  Offline,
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

/// Update tray menu state from frontend
#[cfg(desktop)]
#[tauri::command]
fn update_tray_menu_state(
  app: tauri::AppHandle, 
  app_locked: bool, 
  muted: bool, 
  disappearing: bool
) {
  update_tray_menu(&app, app_locked, muted, disappearing);
}

/// Set tray icon state from frontend
#[cfg(desktop)]
#[tauri::command]
fn set_tray_icon_state_cmd(app: tauri::AppHandle, state: TrayIconState) {
  set_tray_icon_state(&app, state);
}

/// Show window from tray (called via invoke)
#[cfg(desktop)]
#[tauri::command]
fn show_window(app: tauri::AppHandle) {
  show_main_window(&app);
}

/// Hide window to tray (called via invoke)
#[cfg(desktop)]
#[tauri::command]
fn hide_window(app: tauri::AppHandle) {
  if let Some(window) = app.get_webview_window("main") {
    let _ = window.hide();
  }
}

/// Minimize window to tray (called via invoke)
#[cfg(desktop)]
#[tauri::command]
fn minimize_window(app: tauri::AppHandle) {
  if let Some(window) = app.get_webview_window("main") {
    let _ = window.minimize();
  }
}

/// Window state for persistence
#[derive(serde::Serialize, serde::Deserialize, Default)]
struct WindowState {
  x: Option<f64>,
  y: Option<f64>,
  width: Option<f64>,
  height: Option<f64>,
  maximized: bool,
}

/// Save window state to store
#[cfg(desktop)]
fn save_window_state(app: &tauri::AppHandle, window: &tauri::WebviewWindow) {
  use tauri_plugin_store::StoreExt;
  let store = app.store("window-state.json").expect("failed to get store");
  
  let pos = window.outer_position().unwrap_or(tauri::PhysicalPosition { x: 0, y: 0 });
  let size = window.outer_size().unwrap_or(tauri::PhysicalSize { width: 800, height: 600 });
  let maximized = window.is_maximized().unwrap_or(false);
  
  let state = WindowState {
    x: Some(pos.x as f64),
    y: Some(pos.y as f64),
    width: Some(size.width as f64),
    height: Some(size.height as f64),
    maximized,
  };
  
  store.set("main", serde_json::to_value(state).unwrap());
  let _ = store.save();
}

/// Load and apply window state from store
#[cfg(desktop)]
fn load_window_state(app: &tauri::AppHandle, window: &tauri::WebviewWindow) {
  use tauri_plugin_store::StoreExt;
  let store = app.store("window-state.json").expect("failed to get store");
  let _ = store.reload();
  
  if let Some(value) = store.get("main") {
    if let Ok(state) = serde_json::from_value::<WindowState>(value.clone()) {
      if let (Some(x), Some(y)) = (state.x, state.y) {
        let _ = window.set_position(tauri::Position::Physical(tauri::PhysicalPosition { x: x as i32, y: y as i32 }));
      }
      if let (Some(width), Some(height)) = (state.width, state.height) {
        let _ = window.set_size(tauri::Size::Physical(tauri::PhysicalSize { width: width as u32, height: height as u32 }));
      }
      if state.maximized {
        let _ = window.maximize();
      }
    }
  }
}

/// Mobile stubs - no-op on non-desktop platforms
#[cfg(not(desktop))]
#[tauri::command]
fn set_unread_count(_app: tauri::AppHandle, _count: u32) {}

#[cfg(not(desktop))]
#[tauri::command]
fn send_native_notification(_app: tauri::AppHandle, _title: String, _body: String) {}

// Android-specific Tauri commands
#[cfg(target_os = "android")]
mod android {
    use tauri::{AppHandle, Manager};

    /// Show a chat bubble (chat head) for the given chat
    #[tauri::command]
    pub async fn show_bubble(
        app: AppHandle,
        chat_id: String,
        chat_name: String,
        avatar_uri: Option<String>,
        unread_count: u32,
    ) -> Result<(), String> {
        use jni::objects::{JClass, JObject, JString, JValue};
        use jni::sys::{jboolean, jint, jlong};
        use tauri_runtime::RuntimeHandle;

        let _ = app.runtime_handle().run_on_android_context(move |env, context, _webview| {
            let class_name = "com/messanger/e2e/BubbleService";
            let service_class = match env.find_class(class_name) {
                Ok(c) => c,
                Err(_) => {
                    log::warn!("BubbleService class not found");
                    return;
                }
            };

            let action_show = "com.messanger.e2e.action.SHOW_BUBBLE";
            let action_str = env.new_string(action_show).unwrap();
            let intent = env.new_object(
                "android/content/Intent",
                "(Landroid/content/Context;Ljava/lang/Class;)V",
                &[JValue::Object(&context), JValue::Object(&service_class.into())],
            ).unwrap();

            // Set action
            let _ = env.call_method(&intent, "setAction", "(Ljava/lang/String;)Landroid/content/Intent;", &[JValue::Object(&action_str)]);

            // Add extras
            let chat_id_str = env.new_string(&chat_id).unwrap();
            let _ = env.call_method(&intent, "putExtra", "(Ljava/lang/String;Ljava/lang/String;)Landroid/content/Intent;", &[JValue::Object(&env.new_string("chat_id").unwrap()), JValue::Object(&chat_id_str)]);

            let chat_name_str = env.new_string(&chat_name).unwrap();
            let _ = env.call_method(&intent, "putExtra", "(Ljava/lang/String;Ljava/lang/String;)Landroid/content/Intent;", &[JValue::Object(&env.new_string("chat_name").unwrap()), JValue::Object(&chat_name_str)]);

            if let Some(avatar) = avatar_uri {
                let avatar_str = env.new_string(&avatar).unwrap();
                let _ = env.call_method(&intent, "putExtra", "(Ljava/lang/String;Ljava/lang/String;)Landroid/content/Intent;", &[JValue::Object(&env.new_string("avatar_uri").unwrap()), JValue::Object(&avatar_str)]);
            }

            let _ = env.call_method(&intent, "putExtra", "(Ljava/lang/String;I)Landroid/content/Intent;", &[JValue::Object(&env.new_string("unread_count").unwrap()), JValue::Int(unread_count as jint)]);

            // Start the service
            let _ = env.call_method(&context, "startForegroundService", "(Landroid/content/Intent;)Landroid/content/ComponentName;", &[JValue::Object(&intent)]);
        });

        Ok(())
    }

    /// Hide the active chat bubble
    #[tauri::command]
    pub async fn hide_bubble(app: AppHandle, chat_id: Option<String>) -> Result<(), String> {
        use jni::objects::{JClass, JObject, JString, JValue};
        use tauri_runtime::RuntimeHandle;

        let _ = app.runtime_handle().run_on_android_context(move |env, context, _webview| {
            let class_name = "com/messanger/e2e/BubbleService";
            let service_class = match env.find_class(class_name) {
                Ok(c) => c,
                Err(_) => {
                    log::warn!("BubbleService class not found");
                    return;
                }
            };

            let action_hide = "com.messanger.e2e.action.HIDE_BUBBLE";
            let action_str = env.new_string(action_hide).unwrap();
            let intent = env.new_object(
                "android/content/Intent",
                "(Landroid/content/Context;Ljava/lang/Class;)V",
                &[JValue::Object(&context), JValue::Object(&service_class.into())],
            ).unwrap();

            let _ = env.call_method(&intent, "setAction", "(Ljava/lang/String;)Landroid/content/Intent;", &[JValue::Object(&action_str)]);

            if let Some(chat_id) = chat_id {
                let chat_id_str = env.new_string(&chat_id).unwrap();
                let _ = env.call_method(&intent, "putExtra", "(Ljava/lang/String;Ljava/lang/String;)Landroid/content/Intent;", &[JValue::Object(&env.new_string("chat_id").unwrap()), JValue::Object(&chat_id_str)]);
            }

            let _ = env.call_method(&context, "startService", "(Landroid/content/Intent;)Landroid/content/ComponentName;", &[JValue::Object(&intent)]);
        });

        Ok(())
    }

    /// Update the unread count badge on the bubble
    #[tauri::command]
    pub async fn update_bubble_badge(app: AppHandle, count: u32) -> Result<(), String> {
        use jni::objects::{JClass, JObject, JString, JValue};
        use tauri_runtime::RuntimeHandle;

        let _ = app.runtime_handle().run_on_android_context(move |env, context, _webview| {
            let class_name = "com/messanger/e2e/BubbleService";
            let service_class = match env.find_class(class_name) {
                Ok(c) => c,
                Err(_) => return,
            };

            let action_update = "com.messanger.e2e.action.UPDATE_BUBBLE";
            let action_str = env.new_string(action_update).unwrap();
            let intent = env.new_object(
                "android/content/Intent",
                "(Landroid/content/Context;Ljava/lang/Class;)V",
                &[JValue::Object(&context), JValue::Object(&service_class.into())],
            ).unwrap();

            let _ = env.call_method(&intent, "setAction", "(Ljava/lang/String;)Landroid/content/Intent;", &[JValue::Object(&action_str)]);
            let _ = env.call_method(&intent, "putExtra", "(Ljava/lang/String;I)Landroid/content/Intent;", &[JValue::Object(&env.new_string("unread_count").unwrap()), JValue::Int(count as i32)]);

            let _ = env.call_method(&context, "startService", "(Landroid/content/Intent;)Landroid/content/ComponentName;", &[JValue::Object(&intent)]);
        });

        Ok(())
    }

    /// Check if overlay permission is granted (required for bubbles)
    #[tauri::command]
    pub async fn check_overlay_permission(app: AppHandle) -> Result<bool, String> {
        use jni::objects::{JClass, JObject, JString, JValue};
        use tauri_runtime::RuntimeHandle;

        let result = std::sync::Arc::new(std::sync::Mutex::new(false));
        let result_clone = result.clone();

        let _ = app.runtime_handle().run_on_android_context(move |env, context, _webview| {
            let settings_class = match env.find_class("android/provider/Settings") {
                Ok(c) => c,
                Err(_) => return,
            };

            let can_draw = env.call_static_method(
                &settings_class,
                "canDrawOverlays",
                "(Landroid/content/Context;)Z",
                &[JValue::Object(&context)]
            ).unwrap().z().unwrap();

            *result_clone.lock().unwrap() = can_draw;
        });

        Ok(*result.lock().unwrap())
    }

    /// Request overlay permission for bubbles
    #[tauri::command]
    pub async fn request_overlay_permission(app: AppHandle) -> Result<(), String> {
        use jni::objects::{JClass, JObject, JString, JValue};
        use tauri_runtime::RuntimeHandle;

        let _ = app.runtime_handle().run_on_android_context(move |env, context, _webview| {
            let settings_class = match env.find_class("android/provider/Settings") {
                Ok(c) => c,
                Err(_) => return,
            };

            let action = env.new_string("android.settings.action.MANAGE_OVERLAY_PERMISSION").unwrap();
            let package_name = env.call_method(&context, "getPackageName", "()Ljava/lang/String;", &[]).unwrap().l().unwrap();
            let package_str: String = env.get_string(&package_name.into()).unwrap().into();
            let package = env.new_string(&format!("package:{}", package_str)).unwrap();
            let uri = env.call_static_method(
                "android/net/Uri",
                "parse",
                "(Ljava/lang/String;)Landroid/net/Uri;",
                &[JValue::Object(&package)]
            ).unwrap().l().unwrap();

            let intent = env.new_object(
                "android/content/Intent",
                "(Ljava/lang/String;Landroid/net/Uri;)V",
                &[JValue::Object(&action), JValue::Object(&uri)],
            ).unwrap();

            let _ = env.call_method(&intent, "addFlags", "(I)Landroid/content/Intent;", &[JValue::Int(0x10000000)]); // FLAG_ACTIVITY_NEW_TASK
            let _ = env.call_method(&context, "startActivity", "(Landroid/content/Intent;)V", &[JValue::Object(&intent)]);
        });

        Ok(())
    }

    /// Set bubbles enabled/disabled
    #[tauri::command]
    pub async fn set_bubbles_enabled(app: AppHandle, enabled: bool) -> Result<(), String> {
        use jni::objects::{JClass, JObject, JString, JValue};
        use tauri_runtime::RuntimeHandle;

        let _ = app.runtime_handle().run_on_android_context(move |env, context, _webview| {
            let prefs = env.call_method(
                &context,
                "getSharedPreferences",
                "(Ljava/lang/String;I)Landroid/content/SharedPreferences;",
                &[JValue::Object(&env.new_string("nova_bubbles").unwrap()), JValue::Int(0)]
            ).unwrap().l().unwrap();

            let editor = env.call_method(&prefs, "edit", "()Landroid/content/SharedPreferences$Editor;", &[]).unwrap().l().unwrap();
            let _ = env.call_method(&editor, "putBoolean", "(Ljava/lang/String;Z)Landroid/content/SharedPreferences$Editor;", &[JValue::Object(&env.new_string("bubbles_enabled").unwrap()), JValue::Bool(if enabled { 1 } else { 0 })]);
            let _ = env.call_method(&editor, "apply", "()V", &[]);

            if !enabled {
                let service_class = match env.find_class("com/messanger/e2e/BubbleService") {
                    Ok(c) => c,
                    Err(_) => return,
                };
                let intent = env.new_object(
                    "android/content/Intent",
                    "(Landroid/content/Context;Ljava/lang/Class;)V",
                    &[JValue::Object(&context), JValue::Object(&service_class.into())],
                ).unwrap();
                let _ = env.call_method(&context, "stopService", "(Landroid/content/Intent;)Z", &[JValue::Object(&intent)]);
            }
        });

        Ok(())
    }

    /// Update quick settings tile state
    #[tauri::command]
    pub async fn update_quick_settings_tile(
        app: AppHandle,
        tile_type: String, // "disappearing" | "app_lock" | "mute"
        enabled: bool,
        timer_seconds: Option<u32>,
    ) -> Result<(), String> {
        use jni::objects::{JClass, JObject, JString, JValue};
        use tauri_runtime::RuntimeHandle;

        let _ = app.runtime_handle().run_on_android_context(move |env, context, _webview| {
            let prefs = env.call_method(
                &context,
                "getSharedPreferences",
                "(Ljava/lang/String;I)Landroid/content/SharedPreferences;",
                &[JValue::Object(&env.new_string("nova_quick_settings").unwrap()), JValue::Int(0)]
            ).unwrap().l().unwrap();

            let editor = env.call_method(&prefs, "edit", "()Landroid/content/SharedPreferences$Editor;", &[]).unwrap().l().unwrap();

            match tile_type.as_str() {
                "disappearing" => {
                    let _ = env.call_method(&editor, "putBoolean", "(Ljava/lang/String;Z)Landroid/content/SharedPreferences$Editor;", &[JValue::Object(&env.new_string("disappearing_enabled").unwrap()), JValue::Bool(if enabled { 1 } else { 0 })]);
                    if let Some(timer) = timer_seconds {
                        let _ = env.call_method(&editor, "putInt", "(Ljava/lang/String;I)Landroid/content/SharedPreferences$Editor;", &[JValue::Object(&env.new_string("disappearing_timer_seconds").unwrap()), JValue::Int(timer as i32)]);
                    }
                }
                "app_lock" => {
                    let _ = env.call_method(&editor, "putBoolean", "(Ljava/lang/String;Z)Landroid/content/SharedPreferences$Editor;", &[JValue::Object(&env.new_string("app_lock_enabled").unwrap()), JValue::Bool(if enabled { 1 } else { 0 })]);
                }
                "mute" => {
                    let _ = env.call_method(&editor, "putBoolean", "(Ljava/lang/String;Z)Landroid/content/SharedPreferences$Editor;", &[JValue::Object(&env.new_string("mute_notifications").unwrap()), JValue::Bool(if enabled { 1 } else { 0 })]);
                }
                _ => {}
            }

            let _ = env.call_method(&editor, "apply", "()V", &[]);

            // Broadcast to refresh tile
            let action = env.new_string("com.messanger.e2e.action.REFRESH_QUICK_SETTINGS_TILE").unwrap();
            let intent = env.new_object("android/content/Intent", "(Ljava/lang/String;)V", &[JValue::Object(&action)]).unwrap();
            let _ = env.call_method(&context, "sendBroadcast", "(Landroid/content/Intent;)V", &[JValue::Object(&intent)]);
        });

        Ok(())
    }

    /// Get pending share data from ShareTargetActivity
    #[tauri::command]
    pub async fn get_pending_share(app: AppHandle) -> Result<Option<serde_json::Value>, String> {
        use jni::objects::{JClass, JObject, JString, JValue};
        use tauri_runtime::RuntimeHandle;

        let result = std::sync::Arc::new(std::sync::Mutex::new(None::<String>));
        let result_clone = result.clone();

        let _ = app.runtime_handle().run_on_android_context(move |env, context, _webview| {
            let prefs = env.call_method(
                &context,
                "getSharedPreferences",
                "(Ljava/lang/String;I)Landroid/content/SharedPreferences;",
                &[JValue::Object(&env.new_string("nova_share_target").unwrap()), JValue::Int(0)]
            ).unwrap().l().unwrap();

            let json = env.call_method(&prefs, "getString", "(Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;", &[
                JValue::Object(&env.new_string("pending_share_data").unwrap()),
                JValue::Object(&env.new_string("").unwrap())
            ]).unwrap().l().unwrap();

            let json_str: String = env.get_string(&json.into()).unwrap().into();
            if !json_str.is_empty() {
                *result_clone.lock().unwrap() = Some(json_str);
                // Clear after reading
                let editor = env.call_method(&prefs, "edit", "()Landroid/content/SharedPreferences$Editor;", &[]).unwrap().l().unwrap();
                let _ = env.call_method(&editor, "remove", "(Ljava/lang/String;)Landroid/content/SharedPreferences$Editor;", &[JValue::Object(&env.new_string("pending_share_data").unwrap())]);
                let _ = env.call_method(&editor, "apply", "()V", &[]);
            }
        });

        let json_str = result.lock().unwrap().take();
        if let Some(json) = json_str {
            Ok(Some(serde_json::from_str(&json).unwrap_or(serde_json::json!({}))))
        } else {
            Ok(None)
        }
    }

    /// Clear pending share data
    #[tauri::command]
    pub async fn clear_pending_share(app: AppHandle) -> Result<(), String> {
        use jni::objects::{JClass, JObject, JString, JValue};
        use tauri_runtime::RuntimeHandle;

        let _ = app.runtime_handle().run_on_android_context(move |env, context, _webview| {
            let prefs = env.call_method(
                &context,
                "getSharedPreferences",
                "(Ljava/lang/String;I)Landroid/content/SharedPreferences;",
                &[JValue::Object(&env.new_string("nova_share_target").unwrap()), JValue::Int(0)]
            ).unwrap().l().unwrap();

            let editor = env.call_method(&prefs, "edit", "()Landroid/content/SharedPreferences$Editor;", &[]).unwrap().l().unwrap();
            let _ = env.call_method(&editor, "remove", "(Ljava/lang/String;)Landroid/content/SharedPreferences$Editor;", &[JValue::Object(&env.new_string("pending_share_data").unwrap())]);
            let _ = env.call_method(&editor, "apply", "()V", &[]);
        });

        Ok(())
    }

    /// Revoke channel subscriber
    #[tauri::command]
    pub async fn channel_revoke_subscriber(
        app: AppHandle,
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

/// Show native context menu for chat list item
#[cfg(desktop)]
#[tauri::command]
fn show_chat_context_menu(app: tauri::AppHandle, chat_id: String, chat_name: String) {
  use tauri::{Emitter, Manager, menu::{Menu, MenuItem}};
  
  if let Some(window) = app.get_webview_window("main") {
    let menu = Menu::new(&app).unwrap();
    
    let open_chat = MenuItem::with_id(&app, format!("open_chat_{}", chat_id), "Open Chat", true, None::<&str>).unwrap();
    let mark_read = MenuItem::with_id(&app, format!("mark_read_{}", chat_id), "Mark as Read", true, None::<&str>).unwrap();
    let mute = MenuItem::with_id(&app, format!("mute_{}", chat_id), "Mute", true, None::<&str>).unwrap();
    let archive = MenuItem::with_id(&app, format!("archive_{}", chat_id), "Archive", true, None::<&str>).unwrap();
    let delete = MenuItem::with_id(&app, format!("delete_{}", chat_id), "Delete", true, None::<&str>).unwrap();
    
    menu.append(&open_chat).unwrap();
    menu.append(&mark_read).unwrap();
    menu.append(&mute).unwrap();
    menu.append(&archive).unwrap();
    menu.append(&delete).unwrap();
    
    let _ = window.emit("context-menu:chat", serde_json::json!({
      "chatId": chat_id,
      "chatName": chat_name,
    }));
    
    // Note: Native context menu popup requires Window type, not WebviewWindow.
    // The frontend will handle displaying a custom context menu using this data.
    // This command provides the menu structure for the frontend to render.
  }
}

/// Show native context menu for message
#[cfg(desktop)]
#[tauri::command]
fn show_message_context_menu(app: tauri::AppHandle, message_id: String, sender_id: String, is_own: bool) {
  use tauri::{Emitter, Manager, menu::{Menu, MenuItem}};
  
  if let Some(window) = app.get_webview_window("main") {
    let menu = Menu::new(&app).unwrap();
    
    let reply = MenuItem::with_id(&app, format!("reply_{}", message_id), "Reply", true, None::<&str>).unwrap();
    let forward = MenuItem::with_id(&app, format!("forward_{}", message_id), "Forward", true, None::<&str>).unwrap();
    let copy = MenuItem::with_id(&app, format!("copy_{}", message_id), "Copy", true, None::<&str>).unwrap();
    let edit = MenuItem::with_id(&app, format!("edit_{}", message_id), "Edit", true, None::<&str>).unwrap();
    let delete = MenuItem::with_id(&app, format!("delete_{}", message_id), "Delete", true, None::<&str>).unwrap();
    let pin = MenuItem::with_id(&app, format!("pin_{}", message_id), "Pin", true, None::<&str>).unwrap();
    
    menu.append(&reply).unwrap();
    menu.append(&forward).unwrap();
    menu.append(&copy).unwrap();
    
    if is_own {
      menu.append(&edit).unwrap();
      menu.append(&delete).unwrap();
    }
    
    menu.append(&pin).unwrap();
    
    let _ = window.emit("context-menu:message", serde_json::json!({
      "messageId": message_id,
      "senderId": sender_id,
      "isOwn": is_own,
    }));
  }
}

/// Show native context menu for general app
#[cfg(desktop)]
#[tauri::command]
fn show_app_context_menu(app: tauri::AppHandle) {
  use tauri::{Manager, menu::{Menu, MenuItem}};
  
  if let Some(window) = app.get_webview_window("main") {
    let menu = Menu::new(&app).unwrap();
    
    let new_chat = MenuItem::with_id(&app, "new_chat", "New Chat", true, Some("CmdOrCtrl+N")).unwrap();
    let settings = MenuItem::with_id(&app, "settings", "Settings", true, Some("CmdOrCtrl+,")).unwrap();
    let minimize = MenuItem::with_id(&app, "minimize", "Minimize", true, Some("CmdOrCtrl+M")).unwrap();
    
    menu.append(&new_chat).unwrap();
    menu.append(&settings).unwrap();
    menu.append(&minimize).unwrap();
  }
}

// Mobile stubs for context menus
#[cfg(not(desktop))]
#[tauri::command]
fn show_chat_context_menu(_app: tauri::AppHandle, _chat_id: String, _chat_name: String) {}

#[cfg(not(desktop))]
#[tauri::command]
fn show_message_context_menu(_app: tauri::AppHandle, _message_id: String, _sender_id: String, _is_own: bool) {}

#[cfg(not(desktop))]
#[tauri::command]
fn show_app_context_menu(_app: tauri::AppHandle) {}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  // Tauri's mobile dev proxy and the updater share a reqwest built with
  // `rustls-no-provider`, so any client construction panics unless a
  // process-wide crypto provider is installed first. Without this, mobile dev
  // loads `tauri.localhost` as chrome-error. Installing is idempotent.
  let _ = rustls::crypto::ring::default_provider().install_default();

  let builder = {
    let b = tauri::Builder::default()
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
          channel_rotate_epoch,
          show_chat_context_menu,
          show_message_context_menu,
          show_app_context_menu,
          // Desktop-specific commands
          #[cfg(desktop)]
          update_tray_menu_state,
          #[cfg(desktop)]
          set_tray_icon_state_cmd,
          #[cfg(desktop)]
          show_window,
          #[cfg(desktop)]
          hide_window,
          #[cfg(desktop)]
          minimize_window,
          // Android-specific commands
          #[cfg(target_os = "android")]
          android::show_bubble,
          #[cfg(target_os = "android")]
          android::hide_bubble,
          #[cfg(target_os = "android")]
          android::update_bubble_badge,
          #[cfg(target_os = "android")]
          android::check_overlay_permission,
          #[cfg(target_os = "android")]
          android::request_overlay_permission,
          #[cfg(target_os = "android")]
          android::set_bubbles_enabled,
          #[cfg(target_os = "android")]
          android::update_quick_settings_tile,
          #[cfg(target_os = "android")]
          android::get_pending_share,
          #[cfg(target_os = "android")]
          android::clear_pending_share,
          #[cfg(target_os = "android")]
          android::channel_revoke_subscriber,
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
      // .plugin(tauri_plugin_notification::init())
      .plugin(tauri_plugin_clipboard_manager::init())
      .plugin(tauri_plugin_opener::init())
      .plugin(tauri_plugin_biometric::init())
      .plugin(tauri_plugin_store::Builder::new().build())
      .runtime(tauri_runtime_wry::Wry::default());

    b
  };

  // Closing the window must not stop the grant daemon. Keep the webview
  // alive and hide it; the tray icon restores it or exits the app.
  builder
    .on_window_event(|window, event| {
      #[cfg(desktop)]
      {
        use tauri::Manager;
        if window.label() == "main" {
          if let tauri::WindowEvent::CloseRequested { api, .. } = event {
            api.prevent_close();
            let _ = window.hide();
          }
          // Save window state on move and resize
          if matches!(
            event,
            tauri::WindowEvent::Moved(_) | tauri::WindowEvent::Resized(_)
          ) {
            let app_handle = window.app_handle();
            if let Some(webview_window) = app_handle.get_webview_window("main") {
              save_window_state(&app_handle, &webview_window);
            }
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
        use tauri::{Emitter, Manager, menu::{Menu, MenuItem, PredefinedMenuItem}, tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent}};

        let show = MenuItem::with_id(app, "show", "Show Nova", true, None::<&str>)?;
        let new_chat = MenuItem::with_id(app, "new_chat", "New Chat", true, Some("CmdOrCtrl+N"))?;
        let new_private_chat = MenuItem::with_id(app, "new_private_chat", "New Private Chat", true, Some("CmdOrCtrl+Shift+N"))?;
        let settings = MenuItem::with_id(app, "settings", "Settings", true, Some("CmdOrCtrl+,"))?;
        let toggle_lock = MenuItem::with_id(app, "toggle_lock", "Lock App", true, Some("CmdOrCtrl+L"))?;
        let toggle_mute = MenuItem::with_id(app, "toggle_mute", "Mute Notifications", true, Some("CmdOrCtrl+M"))?;
        let toggle_disappearing = MenuItem::with_id(app, "toggle_disappearing", "Enable Disappearing", true, Some("CmdOrCtrl+D"))?;
        let separator1 = PredefinedMenuItem::separator(app)?;
        let separator2 = PredefinedMenuItem::separator(app)?;
        let quit = MenuItem::with_id(app, "quit", "Quit Nova", true, None::<&str>)?;
        
        let menu = Menu::with_items(app, &[
          &show, 
          &new_chat, 
          &new_private_chat, 
          &settings, 
          &separator1,
          &toggle_lock, 
          &toggle_mute, 
          &toggle_disappearing, 
          &separator2, 
          &quit
        ])?;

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
            "new_private_chat" => {
              if let Some(window) = app.get_webview_window("main") {
                let _ = window.emit("new-private-chat", ());
              }
              show_main_window(app);
            }
            "settings" => {
              if let Some(window) = app.get_webview_window("main") {
                let _ = window.emit("open-settings", ());
              }
              show_main_window(app);
            }
            "toggle_lock" => {
              if let Some(window) = app.get_webview_window("main") {
                let _ = window.emit("toggle-app-lock", ());
              }
            }
            "toggle_mute" => {
              if let Some(window) = app.get_webview_window("main") {
                let _ = window.emit("toggle-mute", ());
              }
            }
            "toggle_disappearing" => {
              if let Some(window) = app.get_webview_window("main") {
                let _ = window.emit("toggle-disappearing", ());
              }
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

        // Load and apply window state
        if let Some(window) = app.get_webview_window("main") {
          load_window_state(&app.handle(), &window);
        }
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
      // Use runtime_handle.run_on_android_context() in Tauri v3.
      #[cfg(target_os = "android")]
      {
        use tauri_runtime::RuntimeHandle;
        app.handle().runtime_handle().run_on_android_context(|env, context, _webview| {
          match env.get_java_vm() {
            Ok(vm) => {
              // Keep global refs to the app Context: one for the keychain
              // (getFilesDir) and one for Firebase Messaging.
              match env.new_global_ref(&context) {
                Ok(ctx_ref) => {
                  let push_context = env.new_global_ref(&context).ok();
                  #[cfg(target_os = "android")]
                  if let Some(push_ctx) = push_context {
                    // `JavaVM` is a lightweight, non-`Clone` wrapper around the
                    // raw JNI pointer, so request a fresh handle from JNI for
                    // the push bridge instead of duplicating the keychain's one.
                    match env.get_java_vm() {
                      Ok(push_vm) => crate::push::init_android(push_vm, push_ctx),
                      Err(err) => log::warn!("android push: JavaVM unavailable: {err}"),
                    }
                  }
                  crate::keychain::init_android(vm, ctx_ref);
                }
                Err(ref_err) => {
                  log::warn!("android keystore: context ref failed: {ref_err}")
                }
              }
            }
            Err(err) => log::warn!("android keystore: JavaVM unavailable: {err}"),
          }
        });
      }

      Ok(())
    })
    .run(tauri::generate_context!())
    .expect("error while building tauri application");
}
