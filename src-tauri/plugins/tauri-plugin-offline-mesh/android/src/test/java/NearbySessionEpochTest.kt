package com.messanger.offlinemesh

import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class NearbySessionEpochTest {
    @Test
    fun stoppedSessionCallbacksCannotActOnANewerSession() {
        val epochs = NearbySessionEpoch()
        val previous = epochs.begin()

        assertTrue(epochs.isActive(previous))

        epochs.end()
        assertFalse(epochs.isActive(previous))

        val current = epochs.begin()
        assertNotEquals(previous, current)
        assertTrue(epochs.isActive(current))
        assertFalse(epochs.isActive(previous))
    }

    @Test
    fun endingAnInactiveEpochDoesNotReactivateAnOldCallback() {
        val epochs = NearbySessionEpoch()
        val previous = epochs.begin()

        epochs.end()
        epochs.end()

        assertFalse(epochs.isActive(previous))
        val current = epochs.begin()
        assertTrue(epochs.isActive(current))
        assertFalse(epochs.isActive(previous))
    }
}
