package com.messanger.offlinemesh

import android.Manifest
import android.app.Activity
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothManager
import android.bluetooth.le.AdvertiseCallback
import android.bluetooth.le.AdvertiseData
import android.bluetooth.le.AdvertiseSettings
import android.bluetooth.le.BluetoothLeAdvertiser
import android.bluetooth.le.BluetoothLeScanner
import android.bluetooth.le.ScanCallback
import android.bluetooth.le.ScanFilter
import android.bluetooth.le.ScanResult
import android.bluetooth.le.ScanSettings
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import android.os.ParcelUuid
import androidx.appcompat.app.AppCompatActivity
import app.tauri.PermissionState
import app.tauri.annotation.Command
import app.tauri.annotation.Permission
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.Invoke
import app.tauri.plugin.JSObject
import app.tauri.plugin.Plugin
import java.security.SecureRandom
import java.util.UUID
import java.util.concurrent.ConcurrentHashMap

@TauriPlugin(
    permissions = [
        Permission(
            strings = [
                Manifest.permission.BLUETOOTH_SCAN,
                Manifest.permission.BLUETOOTH_ADVERTISE,
                Manifest.permission.BLUETOOTH_CONNECT,
            ],
            alias = "bluetooth",
        ),
        Permission(
            strings = [Manifest.permission.ACCESS_FINE_LOCATION],
            alias = "legacyLocation",
        ),
    ],
)
class OfflineMeshPlugin(private val activity: Activity) : Plugin(activity) {
    companion object {
        // A public service marker only. It contains no account, key, or device identity.
        private val serviceUuid =
            ParcelUuid(UUID.fromString("6b4c2f18-1d5a-4b43-9f6e-4e4f56414d01"))
        private const val PEER_REDISCOVERY_INTERVAL_MS = 5_000L
        private const val PEER_CACHE_TTL_MS = 60_000L
        private const val MAX_TRACKED_PEERS = 256
    }

    @Volatile
    private var sessionActive = false

    private val sessionEpoch = NearbySessionEpoch()

    @Volatile
    private var sessionSalt: ByteArray? = null

    @Volatile
    private var sessionId: String? = null

    private var activeScanner: BluetoothLeScanner? = null
    private var activeAdvertiser: BluetoothLeAdvertiser? = null
    private var scanCallback: ScanCallback? = null
    private var advertiseCallback: AdvertiseCallback? = null
    private var originalKeepScreenOn: Boolean? = null

    private val lastSeenAt = ConcurrentHashMap<String, Long>()

    override fun getPermissionStates(): Map<String, PermissionState> {
        val states = super.getPermissionStates().toMutableMap()
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            states.remove("legacyLocation")
        } else {
            states.remove("bluetooth")
        }
        return states
    }

    @Command
    fun getCapabilities(invoke: Invoke) {
        val packageManager = activity.packageManager
        val adapter = bluetoothAdapter()
        val connectPermissionGranted =
            Build.VERSION.SDK_INT < Build.VERSION_CODES.S ||
                hasPermission(Manifest.permission.BLUETOOTH_CONNECT)

        val bluetoothEnabled = if (connectPermissionGranted) {
            try {
                adapter?.isEnabled == true
            } catch (_: SecurityException) {
                false
            }
        } else {
            false
        }

        val scannerAvailable = if (connectPermissionGranted) {
            try {
                adapter?.bluetoothLeScanner != null
            } catch (_: SecurityException) {
                false
            }
        } else {
            false
        }

        val advertiserAvailable = if (connectPermissionGranted) {
            try {
                adapter?.bluetoothLeAdvertiser != null
            } catch (_: SecurityException) {
                false
            }
        } else {
            false
        }

        val wifiAwareSupported =
            Build.VERSION.SDK_INT >= Build.VERSION_CODES.O &&
                packageManager.hasSystemFeature(PackageManager.FEATURE_WIFI_AWARE)

        val wifiAwareAvailable = if (wifiAwareSupported) {
            try {
                val manager = activity.getSystemService("wifiaware")
                manager?.javaClass?.getMethod("isAvailable")?.invoke(manager) as? Boolean ?: false
            } catch (_: ReflectiveOperationException) {
                false
            } catch (_: RuntimeException) {
                false
            }
        } else {
            false
        }

        val permissions = JSObject().apply {
            put(
                "scan",
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                    hasPermission(Manifest.permission.BLUETOOTH_SCAN)
                } else {
                    hasPermission(Manifest.permission.ACCESS_FINE_LOCATION)
                },
            )
            put(
                "advertise",
                Build.VERSION.SDK_INT < Build.VERSION_CODES.S ||
                    hasPermission(Manifest.permission.BLUETOOTH_ADVERTISE),
            )
            put("connect", connectPermissionGranted)
            put(
                "legacyLocation",
                Build.VERSION.SDK_INT < Build.VERSION_CODES.S &&
                    hasPermission(Manifest.permission.ACCESS_FINE_LOCATION),
            )
        }

        invoke.resolve(
            JSObject().apply {
                put("platform", "android")
                put("apiLevel", Build.VERSION.SDK_INT)
                put(
                    "bleSupported",
                    packageManager.hasSystemFeature(PackageManager.FEATURE_BLUETOOTH_LE),
                )
                put("bluetoothEnabled", bluetoothEnabled)
                put("bleScannerAvailable", scannerAvailable)
                put("bleAdvertiserAvailable", advertiserAvailable)
                put(
                    "wifiDirectSupported",
                    packageManager.hasSystemFeature(PackageManager.FEATURE_WIFI_DIRECT),
                )
                put("wifiAwareSupported", wifiAwareSupported)
                put("wifiAwareAvailable", wifiAwareAvailable)
                put("backgroundScanningSupported", false)
                put("screenAwakeRequired", true)
                put("stableIdentityAdvertised", false)
                put("sessionActive", sessionActive)
                put("permissions", permissions)
            },
        )
    }

    @Command
    @Synchronized
    fun startNearby(invoke: Invoke) {
        if (sessionActive) {
            invoke.resolve(sessionStatus("already-active"))
            return
        }

        val packageManager = activity.packageManager
        if (!packageManager.hasSystemFeature(PackageManager.FEATURE_BLUETOOTH_LE)) {
            invoke.reject("bluetooth_le_unsupported")
            return
        }

        if (!hasRequiredBluetoothPermissions()) {
            invoke.reject("bluetooth_permissions_required")
            return
        }

        val adapter = bluetoothAdapter()
        if (adapter == null) {
            invoke.reject("bluetooth_adapter_unavailable")
            return
        }

        val bluetoothEnabled = try {
            adapter.isEnabled
        } catch (_: SecurityException) {
            false
        }
        if (!bluetoothEnabled) {
            invoke.reject("bluetooth_disabled")
            return
        }

        val scanner = try {
            adapter.bluetoothLeScanner
        } catch (_: SecurityException) {
            null
        }
        if (scanner == null) {
            invoke.reject("ble_scanning_unavailable")
            return
        }

        val advertiser = try {
            adapter.bluetoothLeAdvertiser
        } catch (_: SecurityException) {
            null
        }
        if (advertiser == null) {
            invoke.reject("ble_advertising_unavailable")
            return
        }

        val freshSalt = ByteArray(32)
        SecureRandom().nextBytes(freshSalt)
        sessionSalt = freshSalt
        sessionId = UUID.randomUUID().toString()
        lastSeenAt.clear()
        val activeEpoch = sessionEpoch.begin()

        val newScanCallback = object : ScanCallback() {
            override fun onScanResult(callbackType: Int, result: ScanResult) {
                if (!sessionEpoch.isActive(activeEpoch)) return

                val address = try {
                    result.device.address
                } catch (_: SecurityException) {
                    return
                }

                val salt = sessionSalt?.copyOf() ?: return
                val peerId = createEphemeralPeerId(salt, address)
                salt.fill(0)
                if (!sessionEpoch.isActive(activeEpoch)) return

                val now = System.currentTimeMillis()
                val shouldEmit = synchronized(lastSeenAt) {
                    if (!sessionActive || !sessionEpoch.isActive(activeEpoch)) return@synchronized false

                    // Keep discovery memory bounded even in a dense or hostile radio environment.
                    val expired = lastSeenAt.entries
                        .filter { now - it.value > PEER_CACHE_TTL_MS }
                        .map { it.key }
                    expired.forEach(lastSeenAt::remove)

                    val previous = lastSeenAt[peerId]
                    if (previous == null && lastSeenAt.size >= MAX_TRACKED_PEERS) {
                        val oldest = lastSeenAt.entries.minByOrNull { it.value }
                        if (oldest != null) {
                            lastSeenAt.remove(oldest.key, oldest.value)
                        }
                    }
                    lastSeenAt[peerId] = now
                    previous == null || now - previous >= PEER_REDISCOVERY_INTERVAL_MS
                }

                if (shouldEmit) {
                    emitDiscoveredPeer(activeEpoch, peerId, now)
                }
            }

            override fun onScanFailed(errorCode: Int) {
                handleScanFailure(activeEpoch, errorCode)
            }
        }

        val newAdvertiseCallback = object : AdvertiseCallback() {
            override fun onStartSuccess(settingsInEffect: AdvertiseSettings?) {
                handleAdvertisingStarted(activeEpoch)
            }

            override fun onStartFailure(errorCode: Int) {
                handleAdvertisingFailure(activeEpoch, errorCode)
            }
        }

        activeScanner = scanner
        activeAdvertiser = advertiser
        scanCallback = newScanCallback
        advertiseCallback = newAdvertiseCallback
        sessionActive = true

        try {
            val filter = ScanFilter.Builder()
                .setServiceUuid(serviceUuid)
                .build()
            val scanSettings = ScanSettings.Builder()
                .setScanMode(ScanSettings.SCAN_MODE_BALANCED)
                .build()

            val advertiseSettings = AdvertiseSettings.Builder()
                .setAdvertiseMode(AdvertiseSettings.ADVERTISE_MODE_BALANCED)
                .setTxPowerLevel(AdvertiseSettings.ADVERTISE_TX_POWER_MEDIUM)
                .setConnectable(false)
                .build()
            val advertiseData = AdvertiseData.Builder()
                .addServiceUuid(serviceUuid)
                .setIncludeDeviceName(false)
                .setIncludeTxPowerLevel(false)
                .build()

            scanner.startScan(listOf(filter), scanSettings, newScanCallback)
            advertiser.startAdvertising(
                advertiseSettings,
                advertiseData,
                newAdvertiseCallback,
            )
            setScreenAwake(true)
            invoke.resolve(sessionStatus("starting"))
        } catch (_: SecurityException) {
            stopNearbyInternal()
            invoke.reject("bluetooth_permission_denied")
        } catch (_: IllegalStateException) {
            stopNearbyInternal()
            invoke.reject("ble_session_unavailable")
        }
    }

    @Command
    @Synchronized
    fun stopNearby(invoke: Invoke) {
        stopNearbyInternal()
        invoke.resolve(sessionStatus("stopped"))
    }

    override fun onStop(activity: AppCompatActivity) {
        stopNearbyInternal()
    }

    override fun onDestroy(activity: AppCompatActivity) {
        stopNearbyInternal()
    }

    /**
     * BLE callbacks are asynchronous and may arrive after stop/restart. Keep
     * generation checks and state transitions under the plugin monitor so an
     * old callback cannot emit stale UI state or stop a newer session.
     */
    @Synchronized
    private fun emitDiscoveredPeer(epoch: Long, peerId: String, seenAtMs: Long) {
        if (!sessionActive || !sessionEpoch.isActive(epoch)) return

        // The WebView receives only a session-scoped opaque handle, never the MAC,
        // device name, RSSI, account ID, or long-term public-key fingerprint.
        trigger(
            "peer-discovered",
            JSObject().apply {
                put("peerId", peerId)
                put("seenAtMs", seenAtMs)
            },
        )
    }

    @Synchronized
    private fun handleScanFailure(epoch: Long, errorCode: Int) {
        if (!sessionActive || !sessionEpoch.isActive(epoch)) return
        emitSessionError("ble_scan_failed", errorCode)
        stopNearbyInternal()
    }

    @Synchronized
    private fun handleAdvertisingStarted(epoch: Long) {
        if (!sessionActive || !sessionEpoch.isActive(epoch)) return
        emitSessionState("advertising")
    }

    @Synchronized
    private fun handleAdvertisingFailure(epoch: Long, errorCode: Int) {
        if (!sessionActive || !sessionEpoch.isActive(epoch)) return
        emitSessionError("ble_advertising_failed", errorCode)
        stopNearbyInternal()
    }

    private fun bluetoothAdapter(): BluetoothAdapter? {
        return try {
            val manager = activity.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
            manager?.adapter
        } catch (_: SecurityException) {
            // On Android 12+, reading the adapter may be restricted until CONNECT is granted.
            null
        }
    }

    private fun hasPermission(permission: String): Boolean =
        activity.checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED

    private fun hasRequiredBluetoothPermissions(): Boolean =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            hasPermission(Manifest.permission.BLUETOOTH_SCAN) &&
                hasPermission(Manifest.permission.BLUETOOTH_ADVERTISE) &&
                hasPermission(Manifest.permission.BLUETOOTH_CONNECT)
        } else {
            hasPermission(Manifest.permission.ACCESS_FINE_LOCATION)
        }

    @Synchronized
    private fun stopNearbyInternal() {
        val wasActive = sessionActive
        // Invalidate queued callbacks before touching the platform resources.
        sessionEpoch.end()
        sessionActive = false

        val scanner = activeScanner
        val scan = scanCallback
        if (scanner != null && scan != null) {
            try {
                scanner.stopScan(scan)
            } catch (_: SecurityException) {
                // Permission may have been revoked while the session was running.
            } catch (_: IllegalStateException) {
                // The Android stack may already have stopped the scan.
            }
        }

        val advertiser = activeAdvertiser
        val advertise = advertiseCallback
        if (advertiser != null && advertise != null) {
            try {
                advertiser.stopAdvertising(advertise)
            } catch (_: SecurityException) {
                // Permission may have been revoked while the session was running.
            } catch (_: IllegalStateException) {
                // The Android stack may already have stopped advertising.
            }
        }

        activeScanner = null
        activeAdvertiser = null
        scanCallback = null
        advertiseCallback = null
        sessionSalt?.fill(0)
        sessionSalt = null
        sessionId = null
        lastSeenAt.clear()
        setScreenAwake(false)

        if (wasActive) {
            emitSessionState("stopped")
        }
    }

    private fun sessionStatus(status: String): JSObject =
        JSObject().apply {
            put("active", sessionActive)
            put("status", status)
            put("sessionId", sessionId)
        }

    private fun emitSessionState(status: String) {
        trigger("session-state", sessionStatus(status))
    }

    private fun emitSessionError(code: String, platformCode: Int) {
        trigger(
            "session-error",
            JSObject().apply {
                put("code", code)
                put("platformCode", platformCode)
            },
        )
    }

    private fun setScreenAwake(enabled: Boolean) {
        activity.runOnUiThread {
            val decorView = activity.window?.decorView ?: return@runOnUiThread
            if (enabled) {
                if (originalKeepScreenOn == null) {
                    originalKeepScreenOn = decorView.keepScreenOn
                }
                decorView.keepScreenOn = true
            } else {
                val original = originalKeepScreenOn
                if (original != null) {
                    decorView.keepScreenOn = original
                    originalKeepScreenOn = null
                }
            }
        }
    }
}
