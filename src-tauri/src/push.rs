use tauri::{AppHandle, Emitter, Runtime};
use tauri_plugin_notifications::NotificationsExt;

/// Initialize push notifications on mobile
pub async fn init_push<R: Runtime>(app: &AppHandle<R>) -> Result<(), String> {
    // Request permission for notifications
    let _ = app.notifications().request_permission().await.map_err(|e| e.to_string())?;

    // Register for push notifications - token is returned directly
    let token = app.notifications().register_for_push_notifications().await.map_err(|e| e.to_string())?;
    
    // Emit token to frontend
    let _ = app.emit("push-token", &token);
    log::info!("Push token registered: {}", token);

    Ok(())
}

/// Tauri command: Register for push notifications and return token
#[tauri::command]
pub async fn register_push_token<R: Runtime>(app: AppHandle<R>) -> Result<String, String> {
    // Request permission
    let _ = app.notifications().request_permission().await.map_err(|e| e.to_string())?;
    
    // Register for push notifications - returns token directly
    let token = app.notifications()
        .register_for_push_notifications()
        .await
        .map_err(|e| e.to_string())?;

    // Emit to frontend
    let _ = app.emit("push-token", &token);
    log::info!("Push token registered via command: {}", token);

    Ok(token)
}

/// Tauri command: Unregister from push notifications
#[tauri::command]
pub fn unregister_push_token<R: Runtime>(app: AppHandle<R>) -> Result<(), String> {
    app.notifications()
        .unregister_for_push_notifications()
        .map_err(|e| e.to_string())?;
    Ok(())
}

/// Tauri command: Get stored push token
#[tauri::command]
pub async fn get_push_token<R: Runtime>(_app: AppHandle<R>) -> Result<Option<String>, String> {
    // Note: Token storage not implemented - would need persistent storage
    Ok(None)
}