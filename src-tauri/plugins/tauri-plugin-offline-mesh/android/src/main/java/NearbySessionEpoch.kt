package com.messanger.offlinemesh

/**
 * Identifies one foreground Nearby discovery attempt.
 *
 * Android BLE callbacks are asynchronous; a result or failure from a stopped
 * scanner/advertiser can still be delivered after a new session has started.
 * Callers must check the captured token before publishing events or changing
 * session state.
 */
internal class NearbySessionEpoch {
    private var generation = 0L
    private var active = false

    @Synchronized
    fun begin(): Long {
        generation += 1
        active = true
        return generation
    }

    @Synchronized
    fun end() {
        active = false
        generation += 1
    }

    @Synchronized
    fun isActive(candidate: Long): Boolean = active && generation == candidate
}
