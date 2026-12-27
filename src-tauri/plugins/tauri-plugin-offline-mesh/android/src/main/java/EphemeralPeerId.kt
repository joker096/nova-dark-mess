package com.messanger.offlinemesh

import java.security.MessageDigest

/**
 * Creates an in-memory peer handle that is stable only within one local
 * discovery session. The Bluetooth address is never returned to the WebView,
 * logged, persisted, or advertised over the radio.
 */
internal fun createEphemeralPeerId(sessionSalt: ByteArray, deviceAddress: String): String {
    require(sessionSalt.size >= 16) { "A fresh session salt of at least 128 bits is required" }

    val digest = MessageDigest.getInstance("SHA-256")
    digest.update(sessionSalt)
    digest.update(0.toByte())
    digest.update(deviceAddress.toByteArray(Charsets.UTF_8))

    return digest.digest()
        .take(16)
        .joinToString(separator = "") { byte -> "%02x".format(byte.toInt() and 0xff) }
}
