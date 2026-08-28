package com.acn.callmonitor

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.telephony.TelephonyManager

class CallStateReceiver : BroadcastReceiver() {

    override fun onReceive(context: Context, intent: Intent?) {
        if (intent == null) return

        val stateManager = CallStateManager.getInstance(context)

        when (intent.action) {
            TelephonyManager.ACTION_PHONE_STATE_CHANGED -> {
                val state = intent.getStringExtra(TelephonyManager.EXTRA_STATE)
                @Suppress("DEPRECATION")
                val incomingNumber = intent.getStringExtra(TelephonyManager.EXTRA_INCOMING_NUMBER)
                val slotId = detectSim(intent.extras)
                stateManager.onPhoneStateChanged(state, incomingNumber, slotId)
            }
            @Suppress("DEPRECATION")
            Intent.ACTION_NEW_OUTGOING_CALL -> {
                @Suppress("DEPRECATION")
                val outgoingNumber = intent.getStringExtra(Intent.EXTRA_PHONE_NUMBER)
                val slotId = detectSim(intent.extras)
                stateManager.onOutgoingCallInitiated(outgoingNumber, slotId)
            }
            Intent.ACTION_BOOT_COMPLETED,
            Intent.ACTION_MY_PACKAGE_REPLACED,
            "android.intent.action.QUICKBOOT_POWERON",
            "com.htc.intent.action.QUICKBOOT_POWERON" -> {
                stateManager.onBoot()
            }
        }
    }

    private fun detectSim(bundle: Bundle?): Int {
        if (bundle == null) return -1
        val keys = bundle.keySet()
        for (key in keys) {
            when (key) {
                "phone", "slot", "simId", "simSlot", "slot_id", "simnum", "slotId", "slotIdx", "android.telephony.extra.SLOT_INDEX" -> {
                    val slot = bundle.getInt(key, -1)
                    if (slot != -1) return slot
                }
            }
        }
        return -1
    }
}
