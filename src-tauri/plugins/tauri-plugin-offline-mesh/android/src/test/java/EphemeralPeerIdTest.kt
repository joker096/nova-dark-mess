package com.messanger.offlinemesh

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Test

class EphemeralPeerIdTest {
    @Test
    fun sameDeviceInSameSessionGetsStableDeduplicationHandle() {
        val salt = ByteArray(32) { it.toByte() }
        val first = createEphemeralPeerId(salt, "AA:BB:CC:DD:EE:FF")
        val second = createEphemeralPeerId(salt, "AA:BB:CC:DD:EE:FF")

        assertEquals(first, second)
        assertEquals(32, first.length)
    }

    @Test
    fun newSessionSaltRotatesThePeerHandle() {
        val address = "AA:BB:CC:DD:EE:FF"
        val first = createEphemeralPeerId(ByteArray(32) { it.toByte() }, address)
        val second = createEphemeralPeerId(ByteArray(32) { (it + 1).toByte() }, address)

        assertNotEquals(first, second)
    }

    @Test
    fun peerHandleDoesNotExposeTheBluetoothAddress() {
        val address = "AA:BB:CC:DD:EE:FF"
        val peerId = createEphemeralPeerId(ByteArray(32) { (it * 3).toByte() }, address)

        assertFalse(peerId.contains(":"))
        assertFalse(peerId.contains(address))
    }
}
