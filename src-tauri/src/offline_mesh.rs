//! Android-first, read-only capability probe for the planned Offline Neighbourhood Mesh.
//!
//! This module deliberately does not enable radios, request permissions, scan,
//! advertise, connect, or send packets. It reports hardware/service support and
//! the runtime permissions a later discovery implementation will need.

use serde::Serialize;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PermissionProbe {
    pub name: String,
    pub granted: bool,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RadioProbe {
    pub hardware_supported: bool,
    pub service_available: bool,
    pub enabled: Option<bool>,
    pub permissions_granted: bool,
    pub required_permissions: Vec<PermissionProbe>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct OfflineMeshCapabilities {
    pub platform: String,
    pub api_level: Option<i32>,
    pub bluetooth_le: RadioProbe,
    pub wifi_direct: RadioProbe,
    pub wifi_aware: RadioProbe,
    /// This probe is intentionally passive; these remain false until a later
    /// user-initiated discovery flow is implemented.
    pub scanning_started: bool,
    pub advertising_started: bool,
    pub probe_only: bool,
    pub note: String,
}

#[derive(Debug, Clone, Copy)]
enum Transport {
    BluetoothLe,
    WifiDirect,
    WifiAware,
}

fn required_permissions(api_level: i32, transport: Transport) -> &'static [&'static str] {
    const BLE_LEGACY: &[&str] = &["android.permission.ACCESS_FINE_LOCATION"];
    const BLE_MODERN: &[&str] = &[
        "android.permission.BLUETOOTH_SCAN",
        "android.permission.BLUETOOTH_CONNECT",
        "android.permission.BLUETOOTH_ADVERTISE",
    ];
    const WIFI_LEGACY: &[&str] = &["android.permission.ACCESS_FINE_LOCATION"];
    const WIFI_MODERN: &[&str] = &["android.permission.NEARBY_WIFI_DEVICES"];

    match transport {
        Transport::BluetoothLe if api_level >= 31 => BLE_MODERN,
        Transport::BluetoothLe => BLE_LEGACY,
        Transport::WifiDirect | Transport::WifiAware if api_level >= 33 => WIFI_MODERN,
        Transport::WifiDirect | Transport::WifiAware => WIFI_LEGACY,
    }
}

fn wifi_aware_api_supported(api_level: i32, has_hardware_feature: bool) -> bool {
    api_level >= 26 && has_hardware_feature
}

#[cfg(not(target_os = "android"))]
fn empty_radio() -> RadioProbe {
    RadioProbe {
        hardware_supported: false,
        service_available: false,
        enabled: None,
        permissions_granted: false,
        required_permissions: Vec::new(),
    }
}

#[cfg(not(target_os = "android"))]
fn unsupported(platform: impl Into<String>) -> OfflineMeshCapabilities {
    OfflineMeshCapabilities {
        platform: platform.into(),
        api_level: None,
        bluetooth_le: empty_radio(),
        wifi_direct: empty_radio(),
        wifi_aware: empty_radio(),
        scanning_started: false,
        advertising_started: false,
        probe_only: true,
        note: "Native radio discovery is not implemented on this platform yet.".to_string(),
    }
}

#[cfg(target_os = "android")]
mod android {
    use super::{
        required_permissions, wifi_aware_api_supported, OfflineMeshCapabilities, PermissionProbe,
        RadioProbe, Transport,
    };
    use jni::{
        objects::{GlobalRef, JObject, JValue},
        JNIEnv,
    };
    use std::sync::OnceLock;

    struct AndroidHandles {
        vm: jni::JavaVM,
        context: GlobalRef,
    }

    static HANDLES: OnceLock<AndroidHandles> = OnceLock::new();

    /// Captures the app JVM and application Context once during Tauri setup.
    pub fn init_android(vm: jni::JavaVM, context: GlobalRef) {
        let _ = HANDLES.set(AndroidHandles { vm, context });
    }

    fn api_level(env: &mut JNIEnv<'_>) -> Result<i32, String> {
        let version = env
            .find_class("android/os/Build$VERSION")
            .map_err(|error| error.to_string())?;
        env.get_static_field(version, "SDK_INT", "I")
            .and_then(|value| value.i())
            .map_err(|error| error.to_string())
    }

    fn package_manager<'local>(
        env: &mut JNIEnv<'local>,
        context: &JObject<'local>,
    ) -> Result<JObject<'local>, String> {
        env.call_method(
            context,
            "getPackageManager",
            "()Landroid/content/pm/PackageManager;",
            &[],
        )
        .and_then(|value| value.l())
        .map_err(|error| error.to_string())
    }

    fn has_feature(
        env: &mut JNIEnv<'_>,
        manager: &JObject<'_>,
        feature_name: &str,
    ) -> Result<bool, String> {
        let feature: JObject = env
            .new_string(feature_name)
            .map_err(|error| error.to_string())?
            .into();
        env.call_method(
            manager,
            "hasSystemFeature",
            "(Ljava/lang/String;)Z",
            &[JValue::Object(&feature)],
        )
        .and_then(|value| value.z())
        .map_err(|error| error.to_string())
    }

    fn system_service<'local>(
        env: &mut JNIEnv<'local>,
        context: &JObject<'local>,
        service_name: &str,
    ) -> Result<JObject<'local>, String> {
        let name: JObject = env
            .new_string(service_name)
            .map_err(|error| error.to_string())?
            .into();
        env.call_method(
            context,
            "getSystemService",
            "(Ljava/lang/String;)Ljava/lang/Object;",
            &[JValue::Object(&name)],
        )
        .and_then(|value| value.l())
        .map_err(|error| error.to_string())
    }

    fn permission_granted(
        env: &mut JNIEnv<'_>,
        context: &JObject<'_>,
        permission: &str,
    ) -> Result<bool, String> {
        let name: JObject = env
            .new_string(permission)
            .map_err(|error| error.to_string())?
            .into();
        let result = env
            .call_method(
                context,
                "checkSelfPermission",
                "(Ljava/lang/String;)I",
                &[JValue::Object(&name)],
            )
            .and_then(|value| value.i())
            .map_err(|error| error.to_string())?;
        // PackageManager.PERMISSION_GRANTED
        Ok(result == 0)
    }

    fn permission_probes(
        env: &mut JNIEnv<'_>,
        context: &JObject<'_>,
        api: i32,
        transport: Transport,
    ) -> Result<Vec<PermissionProbe>, String> {
        required_permissions(api, transport)
            .iter()
            .map(|permission| {
                Ok(PermissionProbe {
                    name: (*permission).to_string(),
                    granted: permission_granted(env, context, permission)?,
                })
            })
            .collect()
    }

    fn make_radio(
        supported: bool,
        service_available: bool,
        enabled: Option<bool>,
        required_permissions: Vec<PermissionProbe>,
    ) -> RadioProbe {
        let permissions_granted = required_permissions.iter().all(|permission| permission.granted);
        RadioProbe {
            hardware_supported: supported,
            service_available,
            enabled,
            permissions_granted,
            required_permissions,
        }
    }

    pub fn probe() -> Result<OfflineMeshCapabilities, String> {
        let handles = HANDLES.get().ok_or_else(|| {
            "Android radio capability probe is not initialized yet.".to_string()
        })?;
        let mut env = handles
            .vm
            .attach_current_thread()
            .map_err(|error| error.to_string())?;
        let context = handles.context.as_obj();
        let api = api_level(&mut env)?;
        let manager = package_manager(&mut env, context)?;

        let ble_supported =
            has_feature(&mut env, &manager, "android.hardware.bluetooth_le")?;
        let bluetooth_manager = system_service(&mut env, context, "bluetooth")?;
        let bluetooth_adapter = if bluetooth_manager.is_null() {
            JObject::null()
        } else {
            match env
                .call_method(
                    &bluetooth_manager,
                    "getAdapter",
                    "()Landroid/bluetooth/BluetoothAdapter;",
                    &[],
                )
                .and_then(|value| value.l())
            {
                Ok(adapter) => adapter,
                Err(_) => {
                    let _ = env.exception_clear();
                    JObject::null()
                }
            }
        };
        let ble_permissions = if ble_supported {
            permission_probes(&mut env, context, api, Transport::BluetoothLe)?
        } else {
            Vec::new()
        };
        let can_read_bluetooth_state = api < 31
            || ble_permissions.iter().any(|permission| {
                permission.name == "android.permission.BLUETOOTH_CONNECT" && permission.granted
            });
        let bluetooth_enabled = if !bluetooth_adapter.is_null() && can_read_bluetooth_state {
            match env.call_method(&bluetooth_adapter, "isEnabled", "()Z", &[]) {
                Ok(value) => value.z().ok(),
                Err(_) => {
                    let _ = env.exception_clear();
                    None
                }
            }
        } else {
            None
        };
        let bluetooth_le = make_radio(
            ble_supported,
            !bluetooth_manager.is_null() && !bluetooth_adapter.is_null(),
            bluetooth_enabled,
            ble_permissions,
        );

        let wifi_direct_supported =
            has_feature(&mut env, &manager, "android.hardware.wifi.direct")?;
        let wifi_p2p_manager = system_service(&mut env, context, "wifip2p")?;
        let wifi_direct_permissions = if wifi_direct_supported {
            permission_probes(&mut env, context, api, Transport::WifiDirect)?
        } else {
            Vec::new()
        };
        let wifi_direct = make_radio(
            wifi_direct_supported,
            !wifi_p2p_manager.is_null(),
            None,
            wifi_direct_permissions,
        );

        let wifi_aware_feature = if api >= 26 {
            has_feature(&mut env, &manager, "android.hardware.wifi.aware")?
        } else {
            false
        };
        let wifi_aware_supported = wifi_aware_api_supported(api, wifi_aware_feature);
        let wifi_aware_manager = if wifi_aware_supported {
            system_service(&mut env, context, "wifiaware")?
        } else {
            JObject::null()
        };
        let wifi_aware_permissions = if wifi_aware_supported {
            permission_probes(&mut env, context, api, Transport::WifiAware)?
        } else {
            Vec::new()
        };
        let wifi_aware = make_radio(
            wifi_aware_supported,
            !wifi_aware_manager.is_null(),
            None,
            wifi_aware_permissions,
        );

        Ok(OfflineMeshCapabilities {
            platform: "android".to_string(),
            api_level: Some(api),
            bluetooth_le,
            wifi_direct,
            wifi_aware,
            scanning_started: false,
            advertising_started: false,
            probe_only: true,
            note: "Read-only capability check. No radio was enabled, no permission dialog was shown, and no scan or advertisement was started.".to_string(),
        })
    }
}

#[cfg(target_os = "android")]
pub fn init_android(vm: jni::JavaVM, context: jni::objects::GlobalRef) {
    android::init_android(vm, context);
}

/// Read device radio support without activating any radio or prompting the user.
#[tauri::command]
pub fn offline_mesh_capabilities() -> Result<OfflineMeshCapabilities, String> {
    #[cfg(target_os = "android")]
    {
        return android::probe();
    }

    #[cfg(target_os = "ios")]
    {
        return Ok(unsupported("ios"));
    }

    #[cfg(not(any(target_os = "android", target_os = "ios")))]
    {
        Ok(unsupported(std::env::consts::OS))
    }
}

#[cfg(test)]
mod tests {
    use super::{required_permissions, wifi_aware_api_supported, Transport};

    #[test]
    fn ble_uses_legacy_location_permission_before_android_12() {
        assert_eq!(
            required_permissions(30, Transport::BluetoothLe),
            &["android.permission.ACCESS_FINE_LOCATION"]
        );
    }

    #[test]
    fn ble_uses_nearby_devices_permissions_from_android_12() {
        assert_eq!(
            required_permissions(31, Transport::BluetoothLe),
            &[
                "android.permission.BLUETOOTH_SCAN",
                "android.permission.BLUETOOTH_CONNECT",
                "android.permission.BLUETOOTH_ADVERTISE"
            ]
        );
    }

    #[test]
    fn wifi_direct_uses_nearby_wifi_permission_from_android_13() {
        assert_eq!(
            required_permissions(33, Transport::WifiDirect),
            &["android.permission.NEARBY_WIFI_DEVICES"]
        );
    }

    #[test]
    fn wifi_aware_uses_location_permission_before_android_13() {
        assert_eq!(
            required_permissions(32, Transport::WifiAware),
            &["android.permission.ACCESS_FINE_LOCATION"]
        );
    }

    #[test]
    fn wifi_aware_requires_api_26_and_hardware_support() {
        assert!(!wifi_aware_api_supported(25, true));
        assert!(!wifi_aware_api_supported(26, false));
        assert!(wifi_aware_api_supported(26, true));
    }
}
